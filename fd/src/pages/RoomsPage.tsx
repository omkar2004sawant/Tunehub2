import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Radio, Plus, Users, Play, X, Send,
  Loader2, Search, Music2, Trash2, LogOut, Headphones,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { playSong, togglePlay } from '@/features/player/playerSlice';
import { roomsApi } from '@/features/rooms/roomsService';
import { songsApi } from '@/features/music/musicService';
import { useSocket } from '@/hooks/useSocket';
import { Button } from '@/components/ui/Button';
import { cn, formatDuration, formatRelativeTime } from '@/utils/format';
import type { ListeningRoom, Song, RoomMessage } from '@/types';

export function RoomsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { joinRoom, leaveRoom, sendRoomChat, onRoomEvent } = useSocket();
  const [rooms, setRooms] = useState<ListeningRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<ListeningRoom | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const data = await roomsApi.list();
      setRooms(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!createName.trim()) return;
    setCreating(true);
    try {
      const room = await roomsApi.create({
        name: createName.trim(),
        description: createDesc.trim() || undefined,
      });
      setRooms((prev) => [room, ...prev]);
      setShowCreate(false);
      setCreateName('');
      setCreateDesc('');
      await handleJoinRoom(room);
    } catch {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = useCallback(async (room: ListeningRoom) => {
    try {
      const joined = await roomsApi.join(room._id);
      setSelectedRoom(joined);
      joinRoom(joined._id);
    } catch {
      setSelectedRoom(room);
      joinRoom(room._id);
    }
  }, [joinRoom]);

  const handleLeaveRoom = async () => {
    if (!selectedRoom) return;
    leaveRoom(selectedRoom._id);
    try {
      await roomsApi.leave(selectedRoom._id);
    } catch {
      // ignore
    }
    setSelectedRoom(null);
  };

  const handleDeleteRoom = async (id: string) => {
    try {
      await roomsApi.delete(id);
      setRooms((prev) => prev.filter((r) => r._id !== id));
      if (selectedRoom?._id === id) {
        leaveRoom(id);
        setSelectedRoom(null);
      }
    } catch {
      // ignore
    }
  };

  if (selectedRoom) {
    return (
      <RoomDetail
        room={selectedRoom}
        onLeave={handleLeaveRoom}
        onDelete={() => handleDeleteRoom(selectedRoom._id)}
        isHost={typeof selectedRoom.host === 'object' ? selectedRoom.host._id === user?.id : selectedRoom.host === user?.id}
        sendRoomChat={sendRoomChat}
        onRoomEvent={onRoomEvent}
        dispatch={dispatch}
      />
    );
  }

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Listening Rooms</h1>
          <p className="text-sm text-gray-400">Join a room or create your own to listen together in real-time.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={18} />
          <span className="hidden sm:inline">Create Room</span>
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-primary-400" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Radio size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm mb-1">No active rooms right now.</p>
          <p className="text-gray-500 text-xs mb-4">Create one and invite friends to listen together.</p>
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} />
            Create a Room
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => {
            const host = typeof room.host === 'object' ? room.host : null;
            const isHost = host?._id === user?.id;
            return (
              <div
                key={room._id}
                className="group p-5 rounded-xl bg-surface-100/60 border border-white/5 hover:border-white/10 hover:bg-surface-100 transition-all cursor-pointer"
                onClick={() => handleJoinRoom(room)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary-500/10 text-primary-400">
                      <Headphones size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-white">{room.name}</h3>
                      <p className="text-2xs text-gray-500">{formatRelativeTime(room.createdAt)}</p>
                    </div>
                  </div>
                  {isHost && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteRoom(room._id); }}
                      className="p-1.5 rounded-md text-gray-400 hover:text-error-400 hover:bg-error-500/10 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                {room.description && (
                  <p className="text-xs text-gray-400 mb-3 line-clamp-2">{room.description}</p>
                )}

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-1.5">
                    <Users size={14} />
                    <span>{room.memberCount || 0} listening</span>
                  </div>
                  {host && <span>by {host.displayName || host.username}</span>}
                </div>

                <div className="mt-4 flex items-center justify-end">
                  <span className="flex items-center gap-1 text-xs font-medium text-primary-400 group-hover:gap-2 transition-all">
                    Join room
                    <Play size={12} fill="currentColor" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create room modal */}
      {showCreate && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-surface-100 border border-white/10 shadow-2xl p-6 animate-fade-in-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-display font-bold text-white">Create Listening Room</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Room name</label>
                <input
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  maxLength={80}
                  placeholder="Friday Night Vibes"
                  className="w-full px-3 py-2.5 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50 transition-colors"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Description (optional)</label>
                <textarea
                  value={createDesc}
                  onChange={(e) => setCreateDesc(e.target.value)}
                  maxLength={300}
                  rows={2}
                  placeholder="What kind of music will you be playing?"
                  className="w-full px-3 py-2.5 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50 transition-colors resize-none"
                />
              </div>
              <Button onClick={handleCreate} disabled={!createName.trim() || creating} className="w-full">
                {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                Create Room
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type RoomDetailProps = {
  room: ListeningRoom;
  onLeave: () => void;
  onDelete: () => void;
  isHost: boolean;
  sendRoomChat: (roomId: string, text: string) => void;
  onRoomEvent: (event: string, handler: (data: unknown) => void) => () => void;
  dispatch: ReturnType<typeof useAppDispatch>;
};

function RoomDetail({ room, onLeave, onDelete, isHost, sendRoomChat, onRoomEvent, dispatch }: RoomDetailProps) {
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [queue, setQueue] = useState(room.queue || []);
  const [showAddSong, setShowAddSong] = useState(false);
  const [browseSongs, setBrowseSongs] = useState<Song[]>([]);
  const [songSearch, setSongSearch] = useState('');
  const [members, setMembers] = useState(room.members || []);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    roomsApi.getMessages(room._id).then((data) => setMessages(data)).catch(() => {});
  }, [room._id]);

  useEffect(() => {
    songsApi.browse({ limit: 100 }).then((res) => setBrowseSongs(res.songs)).catch(() => {});
  }, []);

  useEffect(() => {
    const off1 = onRoomEvent('room:message', (data) => {
      const msg = data as RoomMessage;
      setMessages((prev) => [...prev, msg]);
    });
    const off2 = onRoomEvent('room:memberJoined', (data) => {
      const d = data as { user: ListeningRoom['members'][0] };
      setMembers((prev) => prev.some((m) => m._id === d.user._id) ? prev : [...prev, d.user]);
    });
    const off3 = onRoomEvent('room:memberLeft', (data) => {
      const d = data as { userId: string };
      setMembers((prev) => prev.filter((m) => m._id !== d.userId));
    });
    return () => { off1(); off2(); off3(); };
  }, [onRoomEvent]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    sendRoomChat(room._id, chatInput.trim());
    setChatInput('');
  };

  const handleAddSong = async (song: Song) => {
    try {
      await roomsApi.addQueueSong(room._id, song._id);
      setQueue((prev) => [...prev, { song, addedBy: '' }]);
    } catch {
      // ignore
    }
  };

  const handleRemoveSong = async (songId: string) => {
    try {
      await roomsApi.removeQueueSong(room._id, songId);
      setQueue((prev) => prev.filter((q) => q.song._id !== songId));
    } catch {
      // ignore
    }
  };

  const handlePlayFromQueue = (song: Song) => {
    dispatch(playSong({ song, queue: queue.map((q) => q.song), source: 'room' }));
    roomsApi.syncPlayback(room._id, { action: 'play', songId: song._id }).catch(() => {});
  };

  const filteredSongs = browseSongs.filter((s) =>
    s.title.toLowerCase().includes(songSearch.toLowerCase()) ||
    s.artist.toLowerCase().includes(songSearch.toLowerCase())
  );

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Room header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary-500/10 text-primary-400">
            <Headphones size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-white">{room.name}</h1>
            <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
              <Users size={12} />
              <span>{members.length} listening</span>
              {isHost && <span className="text-primary-400 font-medium">• You're the host</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isHost && (
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-error-400 hover:text-error-300">
              <Trash2 size={14} />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onLeave}>
            <LogOut size={14} />
            Leave
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_350px] gap-6">
        {/* Queue section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-white">Queue</h2>
            <Button variant="secondary" size="sm" onClick={() => setShowAddSong(!showAddSong)}>
              <Plus size={14} />
              Add Song
            </Button>
          </div>

          {showAddSong && (
            <div className="mb-4 p-4 rounded-xl bg-surface-100 border border-white/5">
              <div className="relative mb-3">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={songSearch}
                  onChange={(e) => setSongSearch(e.target.value)}
                  placeholder="Search songs to add..."
                  className="w-full pl-10 pr-3 py-2 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50"
                />
              </div>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {filteredSongs.slice(0, 20).map((song) => {
                  const inQueue = queue.some((q) => q.song._id === song._id);
                  return (
                    <div key={song._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-all">
                      <img src={song.coverImage} alt="" className="w-9 h-9 rounded-md object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-white truncate">{song.title}</p>
                        <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                      </div>
                      <button
                        onClick={() => handleAddSong(song)}
                        disabled={inQueue}
                        className={cn(
                          'flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all',
                          inQueue ? 'bg-success-500/10 text-success-400 cursor-default' : 'bg-primary-500/10 text-primary-400 hover:bg-primary-500/20'
                        )}
                      >
                        {inQueue ? 'Added' : <><Plus size={12} /> Add</>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {queue.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Music2 size={32} className="text-gray-600 mb-3" />
              <p className="text-gray-400 text-sm">The queue is empty.</p>
              <p className="text-gray-500 text-xs mt-1">Add songs for everyone to listen together.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {queue.map((item, index) => (
                <div
                  key={`${item.song._id}-${index}`}
                  className="group flex items-center gap-3 p-3 rounded-xl bg-surface-100/60 border border-white/5 hover:bg-surface-100 transition-all"
                >
                  <span className="text-xs text-gray-500 w-5 text-center">{index + 1}</span>
                  <img src={item.song.coverImage} alt="" className="w-11 h-11 rounded-md object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{item.song.title}</p>
                    <p className="text-xs text-gray-400 truncate">{item.song.artist}</p>
                  </div>
                  <span className="text-xs text-gray-500 tabular-nums hidden sm:block">{formatDuration(item.song.duration)}</span>
                  <button
                    onClick={() => handlePlayFromQueue(item.song)}
                    className="p-2 rounded-lg text-primary-400 hover:bg-primary-500/10 transition-all"
                    title="Play"
                  >
                    <Play size={16} fill="currentColor" />
                  </button>
                  <button
                    onClick={() => handleRemoveSong(item.song._id)}
                    className="p-2 rounded-lg text-gray-400 hover:text-error-400 hover:bg-error-500/10 transition-all opacity-0 group-hover:opacity-100"
                    title="Remove"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Members */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-white mb-3">Members ({members.length})</h3>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => (
                <div key={m._id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-surface-100 border border-white/5">
                  {m.avatar ? (
                    <img src={m.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-medium">
                      {m.displayName?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <span className="text-xs text-gray-300">{m.displayName || m.username}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chat panel */}
        <div className="flex flex-col rounded-xl bg-surface-100/60 border border-white/5 overflow-hidden h-[500px] lg:h-auto lg:max-h-[600px]">
          <div className="px-4 py-3 border-b border-white/5">
            <h3 className="text-sm font-semibold text-white">Room Chat</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-xs text-gray-500 text-center pt-4">No messages yet. Say something!</p>
            ) : (
              messages.map((msg) => (
                <div key={msg._id} className="flex items-start gap-2">
                  {msg.sender.avatar ? (
                    <img src={msg.sender.avatar} alt="" className="w-7 h-7 rounded-full object-cover mt-0.5 shrink-0" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-medium mt-0.5 shrink-0">
                      {msg.sender.displayName?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-white">{msg.sender.displayName || msg.sender.username}</span>
                      <span className="text-2xs text-gray-500">{formatRelativeTime(msg.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-300 break-words">{msg.text}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-white/5 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendChat(); }}
              placeholder="Send a message..."
              maxLength={1000}
              className="flex-1 px-3 py-2 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50"
            />
            <button
              onClick={handleSendChat}
              disabled={!chatInput.trim()}
              className="p-2 rounded-lg bg-primary-500 text-white disabled:opacity-40 hover:bg-primary-600 transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
