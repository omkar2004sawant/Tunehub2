import { api } from '@/lib/api';
import type { Song, Album, Playlist, Pagination, SearchResult } from '@/types';

// ---- Public song endpoints ----

type SongsResponse = { songs: Song[]; pagination: Pagination };
type SongsListResponse = { songs: Song[] };

export const songsApi = {
  browse: async (params?: { page?: number; limit?: number; genre?: string; sort?: string; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.genre) query.set('genre', params.genre);
    if (params?.sort) query.set('sort', params.sort);
    if (params?.q) query.set('q', params.q);
    const res = await api.get<SongsResponse>(`/songs?${query}`);
    return res.data!;
  },

  featured: async () => {
    const res = await api.get<SongsListResponse>('/songs/featured');
    return res.data!.songs;
  },

  trending: async () => {
    const res = await api.get<SongsListResponse>('/songs/trending');
    return res.data!.songs;
  },

  newReleases: async () => {
    const res = await api.get<SongsListResponse>('/songs/new-releases');
    return res.data!.songs;
  },

  genres: async () => {
    const res = await api.get<{ genres: string[] }>('/songs/genres');
    return res.data!.genres;
  },

  search: async (q: string) => {
    const res = await api.get<SearchResult>(`/songs/search?q=${encodeURIComponent(q)}`);
    return res.data!;
  },

  getById: async (id: string) => {
    const res = await api.get<{ song: Song }>(`/songs/${id}`);
    return res.data!.song;
  },

  like: async (id: string) => {
    const res = await api.post<{ isLiked: boolean; likes: number }>(`/songs/${id}/like`);
    return res.data!;
  },

  play: async (id: string, source?: string) => {
    await api.post(`/songs/${id}/play`, source ? { source } : undefined);
  },

  likedSongs: async () => {
    const res = await api.get<SongsListResponse>('/songs/liked');
    return res.data!.songs;
  },

  history: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const res = await api.get<{
      history: Array<{
        _id: string;
        song: Song;
        playedAt: string;
        source: string;
        listenedDuration: number;
        completionPercentage: number;
      }>;
      pagination: Pagination;
    }>(`/songs/history?${query}`);
    return res.data!;
  },

  forYou: async () => {
    const res = await api.get<{ recommendations: Song[] }>('/songs/foryou');
    return res.data!.recommendations;
  },
};

// ---- Playlist endpoints ----

type PlaylistResponse = { playlist: Playlist };
type PlaylistsListResponse = { playlists: Playlist[] };

export const playlistsApi = {
  mine: async () => {
    const res = await api.get<PlaylistsListResponse>('/playlists');
    return res.data!.playlists;
  },

  getById: async (id: string) => {
    const res = await api.get<PlaylistResponse>(`/playlists/${id}`);
    return res.data!.playlist;
  },

  create: async (data: { name: string; description?: string; isPublic?: boolean; coverImage?: string }) => {
    const res = await api.post<PlaylistResponse>('/playlists', data);
    return res.data!.playlist;
  },

  update: async (id: string, data: { name?: string; description?: string; coverImage?: string; isPublic?: boolean }) => {
    const res = await api.patch<PlaylistResponse>(`/playlists/${id}`, data);
    return res.data!.playlist;
  },

  delete: async (id: string) => {
    await api.delete(`/playlists/${id}`);
  },

  addSong: async (id: string, songId: string) => {
    const res = await api.post<{ songCount: number }>(`/playlists/${id}/songs`, { songId });
    return res.data!.songCount;
  },

  removeSong: async (id: string, songId: string) => {
    const res = await api.delete<{ songCount: number }>(`/playlists/${id}/songs/${songId}`);
    return res.data!.songCount;
  },

  reorder: async (id: string, from: number, to: number) => {
    const res = await api.patch<{ songCount: number }>(`/playlists/${id}/reorder`, { from, to });
    return res.data!.songCount;
  },

  share: async (id: string) => {
    const res = await api.post<{ shareId: string }>(`/playlists/${id}/share`);
    return res.data!.shareId;
  },

  addCollaborator: async (id: string, userId: string) => {
    const res = await api.post<{ collaborator: { _id: string; username: string; displayName: string; avatar: string | null } }>(
      `/playlists/${id}/collaborators`,
      { userId }
    );
    return res.data!.collaborator;
  },

  removeCollaborator: async (id: string, userId: string) => {
    await api.delete(`/playlists/${id}/collaborators/${userId}`);
  },

  endCollaboration: async (id: string) => {
    await api.post(`/playlists/${id}/end-collaboration`);
  },
};

// ---- Public album endpoints ----

type AlbumsResponse = { albums: Album[]; pagination: Pagination };
type AlbumsListResponse = { albums: Album[] };

export const albumsApi = {
  browse: async (params?: { page?: number; limit?: number; genre?: string; sort?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.genre) query.set('genre', params.genre);
    if (params?.sort) query.set('sort', params.sort);
    const res = await api.get<AlbumsResponse>(`/albums?${query}`);
    return res.data!;
  },

  featured: async () => {
    const res = await api.get<AlbumsListResponse>('/albums/featured');
    return res.data!.albums;
  },

  getById: async (id: string) => {
    const res = await api.get<{ album: Album }>(`/albums/${id}`);
    return res.data!.album;
  },
};

// ---- Admin song endpoints ----

export const adminSongsApi = {
  list: async (params?: { page?: number; limit?: number; status?: string; genre?: string; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.genre) query.set('genre', params.genre);
    if (params?.q) query.set('q', params.q);
    const res = await api.get<SongsResponse>(`/admin/songs?${query}`);
    return res.data!;
  },

  create: async (formData: FormData) => {
    const res = await api.upload<{ song: Song }>('/songs', formData);
    return res.data!.song;
  },

  update: async (id: string, formData: FormData) => {
    const res = await api.upload<{ song: Song }>(`/songs/${id}`, formData);
    return res.data!.song;
  },

  setStatus: async (id: string, status: 'draft' | 'published') => {
    const res = await api.patch<{ song: Song }>(`/songs/${id}/status`, { status });
    return res.data!.song;
  },

  delete: async (id: string) => {
    await api.delete(`/songs/${id}`);
  },

  feature: async (id: string) => {
    const res = await api.post<{ song: Song }>(`/admin/feature/song/${id}`);
    return res.data!.song;
  },

  unfeature: async (id: string) => {
    const res = await api.delete<{ song: Song }>(`/admin/feature/song/${id}`);
    return res.data!.song;
  },
};

// ---- Admin album endpoints ----

export const adminAlbumsApi = {
  list: async (params?: { page?: number; limit?: number; q?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.q) query.set('q', params.q);
    const res = await api.get<AlbumsResponse>(`/admin/albums?${query}`);
    return res.data!;
  },

  create: async (formData: FormData) => {
    const res = await api.upload<{ album: Album }>('/albums', formData);
    return res.data!.album;
  },

  update: async (id: string, formData: FormData) => {
    const res = await api.upload<{ album: Album }>(`/albums/${id}`, formData);
    return res.data!.album;
  },

  delete: async (id: string) => {
    await api.delete(`/albums/${id}`);
  },

  feature: async (id: string) => {
    const res = await api.post<{ album: Album }>(`/admin/feature/album/${id}`);
    return res.data!.album;
  },

  unfeature: async (id: string) => {
    const res = await api.delete<{ album: Album }>(`/admin/feature/album/${id}`);
    return res.data!.album;
  },
};

// ---- Admin stats ----

export const adminStatsApi = {
  get: async () => {
    const res = await api.get<{
      stats: {
        totalSongs: number;
        publishedSongs: number;
        draftSongs: number;
        totalAlbums: number;
        totalUsers: number;
        totalPlays: number;
      };
    }>('/admin/stats');
    return res.data!.stats;
  },
};
