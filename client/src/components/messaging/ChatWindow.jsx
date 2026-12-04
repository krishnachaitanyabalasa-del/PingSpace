import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ChevronUp,
  Info,
  Loader2,
  Mail,
  MessageCircle,
  Radio,
  RefreshCw,
  Sparkles,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import { MessageThreadSkeleton } from '@/components/messaging/LoadingSkeletons';
import MessageBubble from '@/components/messaging/MessageBubble';
import MessageComposer from '@/components/messaging/MessageComposer';
import { formatDateDivider, formatPresence } from '@/utils/formatters';

const QUICK_GREETINGS = ['👋 Hey there!', "How's it going?", 'Got a quick minute?'];
const GROUP_WINDOW_MS = 3 * 60 * 1000;

const ChatWindow = memo(
  ({
    currentUser,
    conversation,
    messages,
    loadingMessages,
    hasMoreMessages = false,
    loadingOlderMessages = false,
    sendingMessage,
    isDemo = false,
    connectionStatus = 'connected',
    typingUsers = [],
    onTypingChange,
    onBack,
    onRefreshMessages,
    onLoadOlderMessages,
    onSendMessage,
    onSendMedia,
    onRetryMediaUpload,
    onDismissFailedMessage,
    onMediaError,
    conversationsCount,
    friendsCount,
    incomingCount,
    onOpenFriends,
    onOpenDiscover,
  }) => {
    const [replyTo, setReplyTo] = useState(null);
    const [showInfoDrawer, setShowInfoDrawer] = useState(false);
    const [showScrollBottom, setShowScrollBottom] = useState(false);
    const [focusSignal, setFocusSignal] = useState(0);

    const scrollContainerRef = useRef(null);
    const messagesEndRef = useRef(null);
    const prevScrollHeightRef = useRef(null);
    const prevConversationIdRef = useRef(null);
    const prevTailMessageIdRef = useRef(null);

    const peer = conversation?.otherParticipant;
    const peerName = peer?.name || conversation?.name || 'Direct Chat';
    const isPeerTyping = typingUsers.length > 0;

    useEffect(() => {
      setReplyTo(null);
      setShowInfoDrawer(false);
      setShowScrollBottom(false);
      prevScrollHeightRef.current = null;
    }, [conversation?._id]);

    const handleTriggerLoadOlder = useCallback(() => {
      if (!hasMoreMessages || loadingOlderMessages || !onLoadOlderMessages) return;
      const container = scrollContainerRef.current;
      if (container) {
        prevScrollHeightRef.current = container.scrollHeight;
      }
      onLoadOlderMessages();
    }, [hasMoreMessages, loadingOlderMessages, onLoadOlderMessages]);

    // Preserve exact viewport scroll position when older messages are prepended
    useLayoutEffect(() => {
      const container = scrollContainerRef.current;
      if (container && prevScrollHeightRef.current !== null && !loadingOlderMessages) {
        const delta = container.scrollHeight - prevScrollHeightRef.current;
        if (delta > 0) {
          container.scrollTop += delta;
        }
        prevScrollHeightRef.current = null;
      }
    }, [messages, loadingOlderMessages]);

    // Smooth-scroll to bottom only when opening a conversation or receiving/sending at tail
    useEffect(() => {
      if (loadingMessages) return;
      const convId = conversation?._id || null;
      const tailId = messages.length > 0 ? messages[messages.length - 1]._id : null;

      const switchedConversation = convId !== prevConversationIdRef.current;
      const tailChanged = tailId !== prevTailMessageIdRef.current;

      prevConversationIdRef.current = convId;
      prevTailMessageIdRef.current = tailId;

      if ((switchedConversation || tailChanged || isPeerTyping) && messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({
          behavior: switchedConversation ? 'auto' : 'smooth',
          block: 'end',
        });
      }
    }, [conversation?._id, messages, isPeerTyping, loadingMessages]);

    const handleScroll = useCallback(() => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      setShowScrollBottom(distanceFromBottom > 160);

      if (container.scrollTop < 72 && hasMoreMessages && !loadingOlderMessages) {
        handleTriggerLoadOlder();
      }
    }, [hasMoreMessages, loadingOlderMessages, handleTriggerLoadOlder]);

    const scrollToLatest = useCallback(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, []);

    const handleReply = useCallback((msg) => {
      setReplyTo(msg);
      setFocusSignal((prev) => prev + 1);
    }, []);

    const handleCancelReply = useCallback(() => {
      setReplyTo(null);
    }, []);

    const timelineItems = useMemo(() => {
      const items = [];
      let lastDayLabel = '';

      messages.forEach((msg, index) => {
        const dayLabel = formatDateDivider(msg.createdAt);
        if (dayLabel && dayLabel !== lastDayLabel) {
          items.push({ type: 'divider', id: `day-${dayLabel}-${index}`, label: dayLabel });
          lastDayLabel = dayLabel;
        }

        const senderId = (msg.sender?._id || msg.sender || '').toString();
        const prevMsg = messages[index - 1];
        const nextMsg = messages[index + 1];

        const prevSenderId = prevMsg
          ? (prevMsg.sender?._id || prevMsg.sender || '').toString()
          : '';
        const nextSenderId = nextMsg
          ? (nextMsg.sender?._id || nextMsg.sender || '').toString()
          : '';

        const sameDayAsPrev =
          prevMsg && formatDateDivider(prevMsg.createdAt) === dayLabel;
        const sameDayAsNext =
          nextMsg && formatDateDivider(nextMsg.createdAt) === dayLabel;

        const closeToPrev =
          sameDayAsPrev &&
          prevSenderId === senderId &&
          new Date(msg.createdAt) - new Date(prevMsg.createdAt) < GROUP_WINDOW_MS;

        const closeToNext =
          sameDayAsNext &&
          nextSenderId === senderId &&
          new Date(nextMsg.createdAt) - new Date(msg.createdAt) < GROUP_WINDOW_MS;

        items.push({
          type: 'message',
          id: msg._id,
          message: msg,
          isOwn: senderId === currentUser?._id?.toString(),
          isFirstInGroup: !closeToPrev,
          isLastInGroup: !closeToNext,
        });
      });

      return items;
    }, [messages, currentUser?._id]);

    if (!conversation) {
      return (
        <main className="ps-chat-canvas flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md rounded-3xl border border-sky-200/80 bg-white/90 p-8 shadow-lg shadow-sky-900/5 backdrop-blur-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 ring-1 ring-sky-200">
              <Radio className="h-7 w-7" />
            </div>

            <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
              Welcome to PingSpace
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Select a conversation on the left to continue messaging, or connect with friends and new people across the workspace.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-3 py-2.5">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums">
                  {conversationsCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500">Chats</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-3 py-2.5">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums">
                  {friendsCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500">Friends</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-3 py-2.5">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums">
                  {incomingCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500">Requests</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onOpenFriends}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <Users className="h-4 w-4" />
                Message a Friend
              </button>
              <button
                type="button"
                onClick={onOpenDiscover}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <Sparkles className="h-4 w-4" />
                Find People
              </button>
            </div>
          </div>
        </main>
      );
    }

    return (
      <main className="relative flex h-full min-w-0 flex-1 flex-col bg-[#F3F9FF]">
        {/* Chat Header */}
        <header className="z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-sky-200/80 bg-white/95 px-3 backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none md:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <UserAvatar
              src={peer?.profilePicture}
              name={peerName}
              size="md"
              showStatus
              isOnline={Boolean(peer?.isOnline)}
            />

            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
                {peerName}
              </h2>
              <p className="truncate text-xs text-slate-500">
                {isPeerTyping ? (
                  <span className="font-semibold text-sky-600">typing...</span>
                ) : peer?.isOnline ? (
                  <span className="font-medium text-emerald-600">Active now</span>
                ) : (
                  formatPresence(peer)
                )}
                {!isPeerTyping && peer?.username && (
                  <span className="ml-1.5 text-slate-400">• @{peer.username}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onRefreshMessages}
              disabled={loadingMessages}
              title="Sync messages"
              aria-label="Refresh messages"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingMessages ? 'animate-spin text-sky-600' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setShowInfoDrawer((prev) => !prev)}
              title="Contact info"
              aria-label="Toggle contact details"
              aria-expanded={showInfoDrawer}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                showInfoDrawer
                  ? 'bg-sky-100 text-sky-700'
                  : 'text-slate-500 hover:bg-sky-50 hover:text-sky-700'
              }`}
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Network / Reconnection Banner */}
        {!isDemo && connectionStatus !== 'connected' && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800"
          >
            {connectionStatus === 'offline' ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                <span>You are offline. Waiting for network connection to restore...</span>
              </>
            ) : connectionStatus === 'reconnecting' || connectionStatus === 'connecting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                <span>Reconnecting to real-time messaging...</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                <span>Real-time socket paused — messages will send via API fallback.</span>
              </>
            )}
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="ps-chat-canvas ps-scroll flex-1 overflow-y-auto px-3 py-4 sm:px-6"
            >
              {loadingMessages ? (
                <MessageThreadSkeleton />
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <div className="max-w-sm rounded-3xl border border-sky-200/80 bg-white/95 p-6 shadow-sm">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
                      <MessageCircle className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3.5 font-display text-sm font-bold text-slate-900">
                      Say hello to {peerName}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      This is the beginning of your direct conversation. Send a quick greeting below!
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {QUICK_GREETINGS.map((greeting) => (
                        <button
                          key={greeting}
                          type="button"
                          onClick={() => onSendMessage(greeting)}
                          className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                        >
                          {greeting}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl pb-2">
                  {/* Cursor Pagination Trigger */}
                  {hasMoreMessages && (
                    <div className="mb-3 flex justify-center">
                      <button
                        type="button"
                        disabled={loadingOlderMessages}
                        onClick={handleTriggerLoadOlder}
                        className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-2xs transition hover:bg-sky-50 disabled:opacity-60"
                      >
                        {loadingOlderMessages ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        )}
                        {loadingOlderMessages ? 'Loading earlier...' : 'Load earlier messages'}
                      </button>
                    </div>
                  )}

                  {timelineItems.map((item) =>
                    item.type === 'divider' ? (
                      <div key={item.id} className="my-4 flex justify-center">
                        <span className="rounded-full border border-sky-200/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-sky-800 shadow-2xs backdrop-blur-xs">
                          {item.label}
                        </span>
                      </div>
                    ) : (
                      <MessageBubble
                        key={item.id}
                        message={item.message}
                        isOwn={item.isOwn}
                        isFirstInGroup={item.isFirstInGroup}
                        isLastInGroup={item.isLastInGroup}
                        peerId={peer?._id}
                        onReply={handleReply}
                        onRetryUpload={onRetryMediaUpload}
                        onDismissFailed={onDismissFailedMessage}
                      />
                    )
                  )}

                  {isPeerTyping && (
                    <div className="mt-3 flex items-center gap-2">
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-xs border border-sky-100 bg-white px-3.5 py-2.5 shadow-xs shadow-sky-900/5">
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500" />
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {typingUsers[0]?.userName?.split(' ')[0] || peerName.split(' ')[0]} is typing
                        </span>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {showScrollBottom && (
              <button
                type="button"
                onClick={scrollToLatest}
                aria-label="Scroll to latest messages"
                className="absolute right-5 bottom-24 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-sky-200 bg-white text-sky-700 shadow-md transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}

            <MessageComposer
              conversationId={conversation._id}
              peerName={peerName}
              sendingMessage={sendingMessage}
              replyTo={replyTo}
              onCancelReply={handleCancelReply}
              onTypingChange={onTypingChange}
              onSendMessage={onSendMessage}
              onSendMedia={onSendMedia}
              onMediaError={onMediaError}
              focusSignal={focusSignal}
            />
          </div>

          {showInfoDrawer && peer && (
            <aside
              aria-label="Contact details"
              className="ps-scroll absolute inset-y-0 right-0 z-20 w-72 overflow-y-auto border-l border-sky-200 bg-white p-5 shadow-xl lg:static lg:shadow-none"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Contact Info
                </h3>
                <button
                  type="button"
                  onClick={() => setShowInfoDrawer(false)}
                  aria-label="Close contact info"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-sky-50 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 flex flex-col items-center text-center">
                <UserAvatar
                  src={peer.profilePicture}
                  name={peer.name}
                  size="xl"
                  showStatus
                  isOnline={Boolean(peer.isOnline)}
                />
                <h4 className="mt-3 font-display text-base font-bold text-slate-900">
                  {peer.name}
                </h4>
                {peer.username && (
                  <p className="text-xs font-medium text-sky-700">@{peer.username}</p>
                )}
                <span
                  className={`mt-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    peer.isOnline
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {peer.isOnline ? 'Active now' : formatPresence(peer)}
                </span>
              </div>

              <div className="mt-6 space-y-3 border-t border-sky-100 pt-5">
                <div className="rounded-2xl bg-sky-50/70 p-3.5">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                    About
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {peer.bio || 'No bio added yet.'}
                  </p>
                </div>

                {peer.email && (
                  <div className="rounded-2xl bg-sky-50/70 p-3.5">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                      Email
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 break-all">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                      {peer.email}
                    </p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </main>
    );
  }
);

ChatWindow.displayName = 'ChatWindow';

export default ChatWindow;
