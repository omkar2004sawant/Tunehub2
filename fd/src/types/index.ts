export type User = {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string | null;
  bio: string | null;
  role: 'user' | 'admin';
  isVerified: boolean;
  followers: string[];
  following: string[];
  createdAt: string;
};

export type UserProfile = {
  _id: string;
  username: string;
  displayName: string;
  avatar: string | null;
  bio: string | null;
  role: 'user' | 'admin';
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isBlocked: boolean;
  createdAt: string;
};

export type SongStatus = 'draft' | 'published';

export type Song = {
  _id: string;
  title: string;
  artist: string;
  album: string;
  albumId?: string;
  genre: string;
  duration: number;
  audioUrl: string;
  coverImage: string;
  status: SongStatus;
  isFeatured: boolean;
  plays: number;
  likes: number;
  likedBy?: string[];
  lyrics?: string;
  reason?: string;
  createdAt: string;
  updatedAt: string;
};

export type Album = {
  _id: string;
  title: string;
  artist: string;
  releaseYear: number;
  genre?: string;
  coverImage: string;
  songs: Song[];
  songCount?: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PlaylistOwner = {
  _id: string;
  username: string;
  displayName: string;
  avatar: string | null;
};

export type Collaborator = {
  _id: string;
  username: string;
  displayName: string;
  avatar: string | null;
};

export type Playlist = {
  _id: string;
  name: string;
  description?: string;
  owner: PlaylistOwner | string;
  isPublic: boolean;
  isCollaborative?: boolean;
  collaborators?: Collaborator[];
  coverImage?: string;
  songs?: Song[];
  songCount?: number;
  shareId?: string;
  createdAt: string;
  updatedAt: string;
};

export type Comment = {
  _id: string;
  song: string;
  author: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  };
  text: string;
  parentComment?: string | null;
  replyCount?: number;
  likeCount?: number;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NotificationItem = {
  _id: string;
  type: 'follow' | 'comment_reply' | 'playlist_collab' | 'announcement' | 'room_invite';
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  } | null;
};

export type Message = {
  _id: string;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  } | string;
  recipient?: string;
  room?: string;
  text: string;
  readBy?: string[];
  createdAt: string;
};

export type Conversation = {
  partner: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  };
  lastMessage: {
    _id: string;
    text: string;
    createdAt: string;
    senderId: string;
  };
  unreadCount: number;
};

export type ListeningRoom = {
  _id: string;
  name: string;
  description?: string;
  host: PlaylistOwner | string;
  members: PlaylistOwner[];
  memberCount: number;
  queue: Array<{ song: Song; addedBy: string }>;
  currentSong?: string | null;
  currentPosition?: number;
  isPlaying?: boolean;
  isPrivate?: boolean;
  createdAt: string;
};

export type RoomMessage = {
  _id: string;
  sender: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  };
  text: string;
  createdAt: string;
};

export type ListeningActivity = {
  userId: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string | null;
  };
  song: {
    _id: string;
    title: string;
    artist: string;
    coverImage: string;
  };
  startedAt: string;
};

export type Report = {
  _id: string;
  reporter: {
    _id: string;
    username: string;
    displayName: string;
  } | null;
  comment: {
    _id: string;
    text: string;
    author: {
      _id: string;
      username: string;
      displayName: string;
    } | null;
  } | null;
  reason: string;
  description: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
  resolvedAt?: string;
};

export type UserStats = {
  totalListeningTime: number;
  totalPlays: number;
  topSongs: Array<{
    _id: string;
    title: string;
    artist: string;
    coverImage: string;
    playCount: number;
  }>;
  topArtists: Array<{
    artist: string;
    playCount: number;
    totalSeconds: number;
  }>;
  monthlyData: Array<{
    month: string;
    playCount: number;
    totalSeconds: number;
  }>;
  dailyActivity?: Array<{
    date: string;
    playCount: number;
    totalSeconds: number;
  }>;
};

export type AdminStats = {
  totalSongs: number;
  publishedSongs: number;
  draftSongs: number;
  totalAlbums: number;
  totalUsers: number;
  totalPlays: number;
};

export type AnalyticsOverview = {
  totalUsers: number;
  activeUsers: number;
  totalSongs: number;
  totalAlbums: number;
  totalPlays: number;
  totalLikes: number;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  pages: number;
};

export type SearchResult = {
  songs: Song[];
  albums: Album[];
};
