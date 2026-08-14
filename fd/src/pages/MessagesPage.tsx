import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Send, Search, ArrowLeft, Loader2, MessageSquare,
} from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { messagesApi } from '@/features/messaging/messagingService';
import { socialApi } from '@/features/social/socialService';
import { useSocket } from '@/hooks/useSocket';
import { cn, formatRelativeTime } from '@/utils/format';
import type { Conversation, Message, UserProfile } from '@/types';

export function MessagesPage() {
  const currentUser = useAppSelector((s) => s.auth.user);
  const { onMessage, emitTyping, emitStopTyping } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<Conversation['partner'] | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [typingPartner, setTypingPartner] = useState<string | null>(null);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    messagesApi.getConversations()
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const results = await socialApi.searchUsers(searchQuery);
        setSearchResults(results);
      } catch {
        // ignore
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const openConversation = useCallback(async (partner: Conversation['partner']) => {
    setSelectedPartner(partner);
    setMessagesLoading(true);
    setMessages([]);
    try {
      const { messages: msgs } = await messagesApi.getConversation(partner._id);
      setMessages(msgs);
    } catch {
      // ignore
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Listen for incoming messages and typing events
  useEffect(() => {
    if (!selectedPartner) return;
    const offMessage = onMessage('message:received', (data) => {
      const msg = data as Message;
      if (typeof msg.sender === 'object' && msg.sender._id === selectedPartner._id) {
        setMessages((prev) => [...prev, msg]);
      }
    });
    const offTyping = onMessage('message:typing', (data) => {
      const d = data as { senderId: string };
      if (d.senderId === selectedPartner._id) setPartnerTyping(true);
    });
    const offStopTyping = onMessage('message:stopTyping', (data) => {
      const d = data as { senderId: string };
      if (d.senderId === selectedPartner._id) setPartnerTyping(false);
    });
    return () => { offMessage(); offTyping(); offStopTyping(); };
  }, [selectedPartner, onMessage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!chatInput.trim() || !selectedPartner) return;
    const text = chatInput.trim();
    setChatInput('');
    emitStopTyping(selectedPartner._id);

    // Optimistic
    const optimistic: Message = {
      _id: `temp_${Date.now()}`,
      sender: { _id: currentUser?.id || '', username: currentUser?.username || '', displayName: currentUser?.displayName || '', avatar: currentUser?.avatar || null },
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const msg = await messagesApi.send(selectedPartner._id, text);
      setMessages((prev) => prev.map((m) => (m._id === optimistic._id ? msg : m)));
      // Update conversations list
      setConversations((prev) => {
        const existing = prev.find((c) => c.partner._id === selectedPartner._id);
        const updatedConv: Conversation = {
          partner: selectedPartner,
          lastMessage: { _id: msg._id, text: msg.text, createdAt: msg.createdAt, senderId: currentUser?.id || '' },
          unreadCount: 0,
        };
        if (existing) {
          return [updatedConv, ...prev.filter((c) => c.partner._id !== selectedPartner._id)];
        }
        return [updatedConv, ...prev];
      });
    } catch {
      // Remove optimistic on failure
      setMessages((prev) => prev.filter((m) => m._id !== optimistic._id));
    }
  };

  const handleTyping = () => {
    if (!selectedPartner) return;
    emitTyping(selectedPartner._id);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitStopTyping(selectedPartner._id);
    }, 2000);
  };

  const startNewChat = (user: UserProfile) => {
    const partner: Conversation['partner'] = {
      _id: user._id,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
    };
    openConversation(partner);
    setShowSearch(false);
    setSearchQuery('');
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Messages</h1>
        <p className="text-sm text-gray-400">Chat privately with your friends on TuneHub.</p>
      </div>

      <div className="grid md:grid-cols-[320px_1fr] gap-4 h-[600px]">
        {/* Conversations sidebar */}
        <div className="flex flex-col rounded-xl bg-surface-100/60 border border-white/5 overflow-hidden">
          <div className="p-3 border-b border-white/5">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowSearch(true); }}
                onFocus={() => setShowSearch(true)}
                placeholder="Search people to chat..."
                className="w-full pl-10 pr-3 py-2 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 size={20} className="animate-spin text-primary-400" />
              </div>
            ) : showSearch && searchQuery.trim() ? (
              <div className="p-2 space-y-1">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4">No users found.</p>
                ) : (
                  searchResults.map((u) => (
                    <button
                      key={u._id}
                      onClick={() => startNewChat(u)}
                      className="flex items-center gap-3 w-full p-2.5 rounded-lg hover:bg-white/5 transition-all text-left"
                    >
                      {u.avatar ? (
                        <img src={u.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-medium">
                          {u.displayName?.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{u.displayName || u.username}</p>
                        <p className="text-xs text-gray-500 truncate">@{u.username}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4">
                <MessageSquare size={28} className="text-gray-600 mb-2" />
                <p className="text-xs text-gray-500">No conversations yet.</p>
                <p className="text-xs text-gray-600 mt-1">Search for someone to start chatting.</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {conversations.map((conv) => (
                  <button
                    key={conv.partner._id}
                    onClick={() => openConversation(conv.partner)}
                    className={cn(
                      'flex items-center gap-3 w-full p-2.5 rounded-lg transition-all text-left',
                      selectedPartner?._id === conv.partner._id ? 'bg-white/10' : 'hover:bg-white/5'
                    )}
                  >
                    <div className="relative shrink-0">
                      {conv.partner.avatar ? (
                        <img src={conv.partner.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-medium">
                          {conv.partner.displayName?.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                      {conv.unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-500 rounded-full flex items-center justify-center text-white text-2xs font-bold">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{conv.partner.displayName || conv.partner.username}</p>
                      <p className="text-xs text-gray-500 truncate">{conv.lastMessage.text}</p>
                    </div>
                    <span className="text-2xs text-gray-600 shrink-0">{formatRelativeTime(conv.lastMessage.createdAt)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat area */}
        {selectedPartner ? (
          <div className="flex flex-col rounded-xl bg-surface-100/60 border border-white/5 overflow-hidden">
            {/* Chat header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
              <button onClick={() => setSelectedPartner(null)} className="md:hidden p-1 rounded-md text-gray-400 hover:text-white">
                <ArrowLeft size={18} />
              </button>
              {selectedPartner.avatar ? (
                <img src={selectedPartner.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-medium">
                  {selectedPartner.displayName?.charAt(0).toUpperCase() || '?'}
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-white">{selectedPartner.displayName || selectedPartner.username}</p>
                <p className={cn('text-xs', partnerTyping ? 'text-primary-400' : 'text-gray-500')}>
                  {partnerTyping ? 'typing...' : `@${selectedPartner.username}`}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messagesLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-primary-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare size={28} className="text-gray-600 mb-2" />
                  <p className="text-xs text-gray-500">No messages yet. Say hello!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = typeof msg.sender === 'object' ? msg.sender._id === currentUser?.id : msg.sender === currentUser?.id;
                  return (
                    <div key={msg._id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
                      <div
                        className={cn(
                          'max-w-[75%] px-3.5 py-2 rounded-2xl',
                          isMine
                            ? 'bg-primary-500 text-white rounded-br-sm'
                            : 'bg-surface-200 text-gray-200 rounded-bl-sm'
                        )}
                      >
                        <p className="text-sm break-words">{msg.text}</p>
                        <p className={cn('text-2xs mt-0.5', isMine ? 'text-primary-200' : 'text-gray-500')}>
                          {formatRelativeTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-white/5 flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => { setChatInput(e.target.value); handleTyping(); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                placeholder="Type a message..."
                maxLength={1000}
                className="flex-1 px-3 py-2 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50"
              />
              <button
                onClick={handleSend}
                disabled={!chatInput.trim()}
                className="p-2 rounded-lg bg-primary-500 text-white disabled:opacity-40 hover:bg-primary-600 transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center rounded-xl bg-surface-100/60 border border-white/5 text-center">
            <MessageSquare size={40} className="text-gray-600 mb-4" />
            <p className="text-gray-400 text-sm">Select a conversation or search for someone to start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
}
