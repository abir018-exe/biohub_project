'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';
import {
  Clock,
  Lock,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ChatMessageDTO, ChatRoomSummary } from '@/lib/chat-cleanup';

function formatTimeShort(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatExpiresRemaining(expiresAtIso: string) {
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Expiring soon';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours >= 1) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

export function BatchChatPanel({
  portal,
  initialRooms,
  initialRoomId,
  initialMessages,
  currentUserId,
}: {
  portal: 'admin' | 'student';
  initialRooms: ChatRoomSummary[];
  initialRoomId: string;
  initialMessages: ChatMessageDTO[];
  currentUserId: string;
}) {
  const isAdmin = portal === 'admin';
  const [rooms, setRooms] = useState<ChatRoomSummary[]>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string>(initialRoomId);
  const [messages, setMessages] = useState<ChatMessageDTO[]>(initialMessages);
  const [draft, setDraft] = useState('');
  const [postAsNotice, setPostAsNotice] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ChatMessageDTO | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollBottomRef = useRef(true);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0] || null;
  const enrolledBatchRoomsCount = rooms.filter((r) => !r.isGeneral).length;

  const scrollToBottom = useCallback(() => {
    if (!feedRef.current) return;
    feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, []);

  useEffect(() => {
    if (shouldScrollBottomRef.current) {
      scrollToBottom();
      shouldScrollBottomRef.current = false;
    }
  }, [messages, scrollToBottom]);

  const fetchRoomData = useCallback(
    async (roomId: string, showSpinner = false, autoScroll = false) => {
      if (showSpinner) setLoadingRoom(true);
      try {
        const res = await fetch(
          `/api/chat?portal=${portal}&batchId=${encodeURIComponent(roomId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.rooms)) setRooms(data.rooms);
        if (Array.isArray(data.messages)) {
          if (autoScroll) shouldScrollBottomRef.current = true;
          setMessages(data.messages);
        }
      } catch {
        // Ignore transient network polling errors
      } finally {
        if (showSpinner) setLoadingRoom(false);
      }
    },
    [portal]
  );

  // Sync automatically every 6 seconds while tab is visible
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchRoomData(activeRoomId, false, false);
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [activeRoomId, fetchRoomData]);

  const handleSelectRoom = (roomId: string) => {
    if (roomId === activeRoomId) return;
    setActiveRoomId(roomId);
    setReplyTarget(null);
    setErrorMsg(null);
    setPostAsNotice(isAdmin && roomId === 'GENERAL');
    shouldScrollBottomRef.current = true;
    fetchRoomData(roomId, true, true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending || !activeRoom?.canSend) return;

    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/chat?portal=${portal}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: activeRoom.id,
          message: text,
          isNotice: isAdmin ? postAsNotice || activeRoom.isGeneral : false,
          replyToId: replyTarget?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Could not send message.');
        return;
      }

      setDraft('');
      setReplyTarget(null);
      shouldScrollBottomRef.current = true;
      await fetchRoomData(activeRoom.id, false, true);
    } catch {
      setErrorMsg('Network error while sending message.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/chat?portal=${portal}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        fetchRoomData(activeRoomId, false, false);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="rounded-2xl sm:rounded-3xl border border-border/80 bg-card shadow-card overflow-hidden flex flex-col md:flex-row min-h-[540px] max-h-[76dvh]">
      {/* Left Channels Sidebar (Desktop) */}
      <aside className="hidden md:flex md:w-72 lg:w-80 flex-col border-r border-border bg-background/40 shrink-0">
        <div className="px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span className="font-heading font-bold text-sm text-navy">
              {isAdmin ? 'All Batch Chats' : 'Your Batch Chats'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-light text-primary text-[10px] font-bold">
            <Clock className="w-3 h-3" />
            24h TTL
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {rooms.map((room) => {
            const active = room.id === activeRoom?.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleSelectRoom(room.id)}
                className={`relative w-full text-left px-3 py-2.5 rounded-xl transition-colors duration-200 flex items-center justify-between gap-2 active:scale-[0.98] ${
                  active
                    ? 'text-white'
                    : 'hover:bg-primary-light/60 text-foreground'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="chat-room-desktop"
                    transition={SLIDING_SPRING}
                    className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                  />
                )}
                <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      active
                        ? 'bg-white/15 text-lime'
                        : room.isGeneral
                        ? 'bg-accent-light text-navy'
                        : 'bg-primary-light text-primary'
                    }`}
                  >
                    {room.isGeneral ? (
                      <Megaphone className="w-4 h-4" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`font-heading font-bold text-xs truncate transition-colors ${
                        active ? 'text-white' : 'text-navy'
                      }`}
                    >
                      {room.name}
                    </p>
                    <p
                      className={`text-[10px] truncate transition-colors ${
                        active ? 'text-white/75' : 'text-muted-foreground'
                      }`}
                    >
                      {room.isGeneral
                        ? isAdmin
                          ? 'Post notice to all batches'
                          : 'Admin notices'
                        : `${room.mode || 'BATCH'} • ${room.code || ''}`}
                    </p>
                  </div>
                </div>

                {room.messageCount > 0 && (
                  <span
                    className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 transition-colors ${
                      active ? 'bg-lime text-navy' : 'bg-muted text-navy'
                    }`}
                  >
                    {room.messageCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-border text-[11px] text-muted-foreground flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>Chats &amp; notices auto-delete after 24 hours.</span>
        </div>
      </aside>

      {/* Main Chat Pane */}
      <div className="flex-1 flex flex-col min-w-0 bg-card">
        {/* Mobile Channel Switcher */}
        <div className="md:hidden px-3 py-2.5 border-b border-border bg-background/50 flex gap-1.5 overflow-x-auto scrollbar-hide">
          {rooms.map((room) => {
            const active = room.id === activeRoom?.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => handleSelectRoom(room.id)}
                className={`relative px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors duration-200 shrink-0 active:scale-[0.97] ${
                  active
                    ? 'text-lime dark:text-white'
                    : 'bg-card border border-border text-navy'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="chat-room-mobile"
                    transition={SLIDING_SPRING}
                    className="absolute inset-0 rounded-full bg-navy dark:bg-primary shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {room.isGeneral ? (
                    <Megaphone className="w-3 h-3" />
                  ) : (
                    <Users className="w-3 h-3" />
                  )}
                  <span>{room.isGeneral ? 'General Notices' : room.name}</span>
                  {room.messageCount > 0 && (
                    <span className="opacity-75 tabular-nums">({room.messageCount})</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Room Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-background/30">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-bold text-navy text-sm sm:text-base truncate">
                {activeRoom?.name || 'Batch Chat'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-light text-success text-[10px] font-bold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-primary shrink-0" />
              <span>Messages &amp; notices automatically delete 24 hours after posting</span>
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchRoomData(activeRoomId, true, false)}
            disabled={loadingRoom}
            className="h-8 px-2.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRoom ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </Button>
        </div>

        {/* Non-enrolled student hint */}
        {!isAdmin && enrolledBatchRoomsCount === 0 && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              You are viewing General Notices. Join and get Admin approval in a batch to unlock your Batch Chat room.
            </span>
          </div>
        )}

        {/* Messages Feed */}
        <div
          ref={feedRef}
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 bg-background/25"
        >
          <AnimatedPanel panelKey={activeRoomId} className="space-y-3 min-h-full">
          {loadingRoom && messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground py-12">
              Loading batch messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="font-heading font-bold text-navy text-sm sm:text-base">
                No active messages in this room
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {activeRoom?.canSend
                  ? isAdmin
                    ? 'Post an official batch notice or start a conversation with students below.'
                    : 'Say hello, ask a doubt, or reply to your instructor below!'
                  : 'Official notices posted by Admin within the last 24 hours will appear here.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUserId;
              const fromStaff = msg.senderRole === 'ADMIN' || msg.senderRole === 'TEACHER';
              const canDelete = isAdmin || isMine;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`group relative max-w-[88%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-sm border ${
                      msg.isNotice
                        ? 'bg-amber-500/10 border-amber-500/35 text-foreground rounded-tl-sm'
                        : isMine
                        ? 'bg-primary text-white border-primary rounded-br-sm'
                        : 'bg-card text-foreground border-border/80 rounded-bl-sm'
                    }`}
                  >
                    {/* Header line */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {msg.isNotice && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold uppercase tracking-wider">
                          <Megaphone className="w-2.5 h-2.5" />
                          Notice
                        </span>
                      )}
                      <span
                        className={`text-xs font-bold ${
                          isMine && !msg.isNotice ? 'text-lime' : 'text-navy'
                        }`}
                      >
                        {isMine ? 'You' : msg.senderName}
                      </span>
                      {fromStaff && (
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isMine && !msg.isNotice
                              ? 'bg-white/15 text-white'
                              : 'bg-navy text-lime'
                          }`}
                        >
                          <ShieldCheck className="w-2.5 h-2.5" />
                          Admin
                        </span>
                      )}
                      <span
                        className={`text-[10px] tabular-nums ml-auto ${
                          isMine && !msg.isNotice ? 'text-white/75' : 'text-muted-foreground'
                        }`}
                      >
                        {formatTimeShort(msg.createdAt)} · {formatExpiresRemaining(msg.expiresAt)}
                      </span>
                    </div>

                    {/* Quoted Reply Snippet */}
                    {msg.replyTo && (
                      <div
                        className={`mb-2 px-2.5 py-1.5 rounded-lg border-l-2 text-xs ${
                          isMine && !msg.isNotice
                            ? 'bg-white/15 border-lime text-white/90'
                            : 'bg-muted/70 border-primary text-muted-foreground'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{msg.replyTo.senderName}</div>
                        <div className="line-clamp-2 opacity-90">{msg.replyTo.message}</div>
                      </div>
                    )}

                    {/* Message Text */}
                    <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed">
                      {msg.message}
                    </p>

                    {/* Hover / Touch Actions */}
                    <div
                      className={`mt-1.5 flex items-center gap-2 ${
                        isMine && !msg.isNotice ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {activeRoom?.canSend && (
                        <button
                          type="button"
                          onClick={() => setReplyTarget(msg)}
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold transition-opacity ${
                            isMine && !msg.isNotice
                              ? 'text-white/80 hover:text-lime'
                              : 'text-muted-foreground hover:text-primary'
                          }`}
                        >
                          <Reply className="w-3 h-3" />
                          Reply
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(msg.id)}
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold transition-opacity ${
                            isMine && !msg.isNotice
                              ? 'text-white/80 hover:text-red-200'
                              : 'text-muted-foreground hover:text-destructive'
                          }`}
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          </AnimatedPanel>
        </div>

        {/* Composer */}
        <div className="border-t border-border p-3 sm:p-4 bg-background/40">
          {errorMsg && (
            <div className="mb-2 px-3 py-2 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <AnimatePresence initial={false}>
            {replyTarget && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="mb-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary-light/60 border border-primary/20 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-primary">Replying to {replyTarget.senderName}: </span>
                  <span className="text-muted-foreground truncate inline-block max-w-[260px] sm:max-w-md align-bottom">
                    {replyTarget.message}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="p-1 rounded-lg hover:bg-primary/10 text-muted-foreground shrink-0"
                  aria-label="Cancel reply"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {activeRoom?.canSend ? (
            <form onSubmit={handleSend} className="space-y-2.5">
              {isAdmin && !activeRoom.isGeneral && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={postAsNotice}
                    onClick={() => setPostAsNotice((prev) => !prev)}
                    className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border transition-all duration-200 active:scale-[0.97] ${
                      postAsNotice
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-card text-muted-foreground border-border hover:border-amber-500/40 hover:text-navy'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ${
                        postAsNotice ? 'bg-white/25 justify-end' : 'bg-muted justify-start'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={SLIDING_SPRING}
                        className={`w-3 h-3 rounded-full shadow-sm ${
                          postAsNotice ? 'bg-white' : 'bg-muted-foreground/70'
                        }`}
                      />
                    </span>
                    <Megaphone className="w-3.5 h-3.5" />
                    {postAsNotice
                      ? 'Posting as Official Batch Notice (Sends Live Alert)'
                      : 'Post as Official Notice?'}
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder={
                    isAdmin
                      ? postAsNotice || activeRoom.isGeneral
                        ? `Write an official notice for ${activeRoom.name}...`
                        : `Reply or send a message to ${activeRoom.name}...`
                      : `Message or reply in ${activeRoom.name}...`
                  }
                  className="input min-h-[42px] max-h-28 py-2.5 resize-none flex-1"
                  maxLength={2000}
                />
                <Button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="h-[42px] px-4 sm:px-5 rounded-xl shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
                </Button>
              </div>
            </form>
          ) : (
            <div className="px-3.5 py-2.5 rounded-xl bg-muted/60 border border-border/70 text-xs text-muted-foreground flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Only Admin can post in General Notices. Select your enrolled batch channel above to reply and chat!
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
