import Album from '../models/Album.js';
import Song from '../models/Song.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import cloudinary from '../config/cloudinary.js';

const transformAlbum = (album) => ({
  _id: album._id,
  title: album.title,
  artist: album.artist,
  releaseYear: album.releaseYear,
  genre: album.genre,
  coverImage: album.coverImage,
  songs: (album.songs || []).map((s) => {
    if (s._doc) {
      // Populated song document
      return {
        _id: s._id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        duration: s.duration,
        audioUrl: s.audioUrl,
        coverImage: s.coverImage,
        genre: s.genre,
        status: s.status,
        plays: s.plays,
        likes: s.likedBy?.length || 0,
      };
    }
    return { _id: s };
  }),
  isFeatured: album.isFeatured,
  songCount: album.songs?.length || 0,
  createdAt: album.createdAt,
  updatedAt: album.updatedAt,
});

// GET /api/albums — browse albums with pagination
export const getAlbums = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 24;
  const skip = (page - 1) * limit;
  const { genre, sort } = req.query;

  const filter = {};
  if (genre && genre !== 'all') filter.genre = genre.toLowerCase();

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  if (sort === 'title') sortOption = { title: 1 };
  if (sort === 'year') sortOption = { releaseYear: -1 };

  const albums = await Album.find(filter)
    .sort(sortOption)
    .skip(skip)
    .limit(limit)
    .populate({
      path: 'songs',
      match: { status: 'published' },
      select: '_id title artist album duration audioUrl coverImage genre status plays likedBy',
    });

  const total = await Album.countDocuments(filter);

  res.status(200).json({
    success: true,
    message: 'Albums fetched',
    data: {
      albums: albums.map(transformAlbum),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// GET /api/albums/featured
export const getFeaturedAlbums = asyncHandler(async (_req, res) => {
  const albums = await Album.find({ isFeatured: true })
    .sort({ featuredAt: -1 })
    .limit(12)
    .populate({
      path: 'songs',
      match: { status: 'published' },
      select: '_id title duration audioUrl coverImage',
    });

  res.status(200).json({
    success: true,
    message: 'Featured albums',
    data: { albums: albums.map(transformAlbum) },
  });
});

// GET /api/albums/:id
export const getAlbumById = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id).populate({
    path: 'songs',
    match: { status: 'published' },
    select: '_id title artist album duration audioUrl coverImage genre status plays likedBy',
  });

  if (!album) throw new AppError('Album not found', 404);

  res.status(200).json({
    success: true,
    message: 'Album fetched',
    data: { album: transformAlbum(album) },
  });
});

// POST /api/albums — admin: create album (multipart form with cover)
export const createAlbum = asyncHandler(async (req, res) => {
  const { title, artist, releaseYear, genre } = req.body;

  if (!title || !artist || !releaseYear) {
    throw new AppError('Title, artist, and release year are required', 400);
  }

  const coverFile = req.file;
  if (!coverFile) throw new AppError('Cover image is required', 400);

  const album = await Album.create({
    title,
    artist,
    releaseYear: parseInt(releaseYear),
    genre: genre ? genre.toLowerCase() : '',
    coverImage: coverFile.path,
    coverPublicId: coverFile.filename,
  });

  res.status(201).json({
    success: true,
    message: 'Album created',
    data: { album: transformAlbum(album) },
  });
});

// PATCH /api/albums/:id — admin: edit album (optionally with new cover)
export const updateAlbum = asyncHandler(async (req, res) => {
  const { title, artist, releaseYear, genre } = req.body;

  const album = await Album.findById(req.params.id);
  if (!album) throw new AppError('Album not found', 404);

  const coverFile = req.file;

  if (coverFile && album.coverPublicId) {
    try {
      await cloudinary.uploader.destroy(album.coverPublicId);
    } catch {
      // non-fatal
    }
  }

  album.title = title ?? album.title;
  album.artist = artist ?? album.artist;
  album.releaseYear = releaseYear ? parseInt(releaseYear) : album.releaseYear;
  album.genre = genre !== undefined ? genre.toLowerCase() : album.genre;

  if (coverFile) {
    album.coverImage = coverFile.path;
    album.coverPublicId = coverFile.filename;
  }

  await album.save();

  res.status(200).json({
    success: true,
    message: 'Album updated',
    data: { album: transformAlbum(album) },
  });
});

// DELETE /api/albums/:id — admin: delete album (also deletes cover, unlinks songs)
export const deleteAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) throw new AppError('Album not found', 404);

  // Delete cover from Cloudinary
  if (album.coverPublicId) {
    try {
      await cloudinary.uploader.destroy(album.coverPublicId);
    } catch {
      // non-fatal
    }
  }

  // Unlink songs from this album
  await Song.updateMany(
    { albumId: album._id },
    { $unset: { albumId: '' }, $set: { album: 'Single' } }
  );

  await album.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Album deleted',
  });
});
