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
  Plus,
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

const ChatWatermark = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
  >
    <img
      src="/pingspace-logo.png"
      alt=""
      decoding="async"
      draggable={false}
      className="h-auto w-64 max-h-[70%] max-w-[70%] object-contain opacity-[0.05] sm:w-80 md:w-96 lg:w-[28rem] xl:w-[32rem] dark:opacity-[0.045]"
    />
  </div>
);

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
    tabDraft = '',
    onTabDraftChange,
    tabReplyTo = null,
    onTabReplyToChange,
    tabStagedMedia = null,
    onTabStagedMediaChange,
    savedScrollState = null,
    onSaveScrollState,
    onOpenNewTab,
    conversationsCount,
    friendsCount,
    incomingCount,
    onOpenFriends,
    onOpenDiscover,
  }) => {
    const [showInfoDrawer, setShowInfoDrawer] = useState(false);
    const [showScrollBottom, setShowScrollBottom] = useState(false);
    const [focusSignal, setFocusSignal] = useState(0);

    const scrollContainerRef = useRef(null);
    const messagesEndRef = useRef(null);
    const prevScrollHeightRef = useRef(null);
    const pendingScrollRestoreRef = useRef(null);
    const prevTailMessageIdRef = useRef(null);
    const isAtBottomRef = useRef(true);

    const peer = conversation?.otherParticipant;
    const peerName = peer?.name || conversation?.name || 'Direct Chat';
    const isPeerTyping = typingUsers.length > 0;

    useEffect(() => {
      setShowInfoDrawer(false);
      setShowScrollBottom(false);
      prevScrollHeightRef.current = null;
      prevTailMessageIdRef.current = null;
      pendingScrollRestoreRef.current = conversation?._id || null;
      isAtBottomRef.current = savedScrollState ? savedScrollState.isAtBottom : true;
    }, [conversation?._id, savedScrollState]);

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

    // Restore exact per-tab scroll position on switch, or scroll to bottom if pinned/new
    useLayoutEffect(() => {
      if (loadingMessages || !conversation?._id) return;
      const container = scrollContainerRef.current;
      if (!container) return;

      const convId = conversation._id;
      const tailMessage = messages.length > 0 ? messages[messages.length - 1] : null;
      const tailId = tailMessage?._id || null;

      if (pendingScrollRestoreRef.current === convId) {
        pendingScrollRestoreRef.current = null;
        prevTailMessageIdRef.current = tailId;

        if (savedScrollState && !savedScrollState.isAtBottom) {
          container.scrollTop = savedScrollState.scrollTop;
          const dist = container.scrollHeight - container.scrollTop - container.clientHeight;
          setShowScrollBottom(dist > 160);
          isAtBottomRef.current = false;
        } else {
          container.scrollTop = container.scrollHeight;
          setShowScrollBottom(false);
          isAtBottomRef.current = true;
        }
        return;
      }

      const tailChanged = tailId !== prevTailMessageIdRef.current;
      prevTailMessageIdRef.current = tailId;

      const sentByCurrentUser =
        tailMessage &&
        (tailMessage.sender?._id || tailMessage.sender || '').toString() ===
          currentUser?._id?.toString();

      if (
        ((tailChanged && (isAtBottomRef.current || sentByCurrentUser)) ||
          (isPeerTyping && isAtBottomRef.current)) &&
        messagesEndRef.current
      ) {
        messagesEndRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'end',
        });
      }
    }, [
      conversation?._id,
      messages,
      isPeerTyping,
      loadingMessages,
      savedScrollState,
      currentUser?._id,
    ]);

    const handleScroll = useCallback(() => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      const isAtBottom = distanceFromBottom <= 48;
      isAtBottomRef.current = isAtBottom;
      setShowScrollBottom(distanceFromBottom > 160);

      if (conversation?._id) {
        onSaveScrollState?.(conversation._id, container.scrollTop, isAtBottom);
      }

      if (container.scrollTop < 72 && hasMoreMessages && !loadingOlderMessages) {
        handleTriggerLoadOlder();
      }
    }, [conversation?._id, onSaveScrollState, hasMoreMessages, loadingOlderMessages, handleTriggerLoadOlder]);

    const scrollToLatest = useCallback(() => {
      isAtBottomRef.current = true;
      if (conversation?._id && scrollContainerRef.current) {
        onSaveScrollState?.(
          conversation._id,
          scrollContainerRef.current.scrollHeight,
          true
        );
      }
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [conversation?._id, onSaveScrollState]);

    const handleReply = useCallback(
      (msg) => {
        if (conversation?._id) {
          onTabReplyToChange?.(conversation._id, msg);
        }
        setFocusSignal((prev) => prev + 1);
      },
      [conversation?._id, onTabReplyToChange]
    );

    const handleCancelReply = useCallback(() => {
      if (conversation?._id) {
        onTabReplyToChange?.(conversation._id, null);
      }
    }, [conversation?._id, onTabReplyToChange]);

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
        <main className="ps-chat-canvas relative flex flex-1 flex-col items-center justify-center overflow-hidden p-4 text-center sm:p-6">
          <ChatWatermark />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-sky-200/80 bg-white/90 p-5 shadow-lg shadow-sky-900/5 backdrop-blur-md sm:p-8 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/40">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30">
              <Radio className="h-7 w-7" />
            </div>

            <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              No Conversation Tabs Open
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Open a new tab to chat with friends, or pick a conversation from the sidebar. Each tab preserves its own draft, scroll position, and unread updates.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-2.5">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-2 py-2.5 sm:px-3 dark:border-slate-800 dark:bg-slate-800/70">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums dark:text-sky-400">
                  {conversationsCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Chats</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-2 py-2.5 sm:px-3 dark:border-slate-800 dark:bg-slate-800/70">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums dark:text-sky-400">
                  {friendsCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Friends</p>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-2 py-2.5 sm:px-3 dark:border-slate-800 dark:bg-slate-800/70">
                <p className="font-display text-lg font-bold text-sky-700 tabular-nums dark:text-sky-400">
                  {incomingCount}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Requests
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {onOpenNewTab && (
                <button
                  type="button"
                  onClick={onOpenNewTab}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-offset-slate-900"
                >
                  <Plus className="h-4 w-4" />
                  Start New Chat
                </button>
              )}
              <button
                type="button"
                onClick={onOpenFriends}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 text-xs font-semibold text-sky-700 transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 dark:focus-visible:ring-offset-slate-900"
              >
                <Users className="h-4 w-4" />
                Friends
              </button>
              <button
                type="button"
                onClick={onOpenDiscover}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 text-xs font-semibold text-sky-700 transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 dark:focus-visible:ring-offset-slate-900"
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
      <main className="relative flex h-full min-w-0 flex-1 flex-col bg-[#F3F9FF] dark:bg-[#0B1120]">
        {/* Chat Header */}
        <header className="z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-sky-200/80 bg-white/95 px-3 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-5 lg:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:h-10 sm:w-10 md:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-400"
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
              <h2 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                {peerName}
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {isPeerTyping ? (
                  <span className="font-semibold text-sky-600 dark:text-sky-400">typing...</span>
                ) : peer?.isOnline ? (
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    Active now
                  </span>
                ) : (
                  formatPresence(peer)
                )}
                {!isPeerTyping && peer?.username && (
                  <span className="ml-1.5 hidden text-slate-400 sm:inline dark:text-slate-500">
                    • @{peer.username}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onRefreshMessages}
              disabled={loadingMessages}
              title="Sync messages"
              aria-label="Refresh messages"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingMessages ? 'animate-spin text-sky-600 dark:text-sky-400' : ''}`}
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
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                  : 'text-slate-500 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400'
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
            className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
          >
            {connectionStatus === 'offline' ? (
              <>
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>You are offline. Waiting for network connection to restore...</span>
              </>
            ) : connectionStatus === 'reconnecting' || connectionStatus === 'connecting' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-600 dark:text-amber-400" />
                <span>Reconnecting to real-time messaging...</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Real-time socket paused — messages will send via API fallback.</span>
              </>
            )}
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="ps-chat-canvas relative flex min-h-0 flex-1 flex-col">
              <ChatWatermark />
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="ps-scroll relative z-10 flex-1 overflow-x-hidden overflow-y-auto px-3.5 py-3 sm:px-6 lg:px-10"
              >
              {loadingMessages ? (
                <div className="w-full">
                  <MessageThreadSkeleton />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                  <div className="w-full max-w-sm rounded-3xl border border-sky-200/80 bg-white/95 p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/95">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
                      <MessageCircle className="h-6 w-6" />
                    </div>
                    <h3 className="mt-3.5 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Say hello to {peerName}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      This is the beginning of your direct conversation. Send a quick greeting below!
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {QUICK_GREETINGS.map((greeting) => (
                        <button
                          key={greeting}
                          type="button"
                          onClick={() => onSendMessage(greeting)}
                          className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                        >
                          {greeting}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full pb-2">
                  {/* Cursor Pagination Trigger */}
                  {hasMoreMessages && (
                    <div className="mb-3 flex justify-center">
                      <button
                        type="button"
                        disabled={loadingOlderMessages}
                        onClick={handleTriggerLoadOlder}
                        className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-2xs transition hover:bg-sky-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/95 dark:text-sky-400 dark:hover:bg-slate-800"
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
                        <span className="rounded-full border border-sky-200/80 bg-white/90 px-3 py-1 text-[11px] font-semibold text-sky-800 shadow-2xs backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/90 dark:text-sky-300">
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
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-xs border border-sky-100 bg-white px-3.5 py-2.5 shadow-xs shadow-sky-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500" />
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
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
                  className="absolute right-3 bottom-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-sky-200 bg-white text-sky-700 shadow-md transition hover:bg-sky-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:right-5 lg:right-6 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400 dark:hover:bg-slate-800"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              )}
            </div>

            <MessageComposer
              conversationId={conversation._id}
              peerName={peerName}
              sendingMessage={sendingMessage}
              initialDraft={tabDraft}
              onDraftChange={onTabDraftChange}
              stagedMedia={tabStagedMedia}
              onStagedMediaChange={onTabStagedMediaChange}
              replyTo={tabReplyTo}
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
              className="ps-scroll absolute inset-y-0 right-0 z-20 w-72 max-w-[85vw] overflow-y-auto border-l border-sky-200 bg-white p-5 shadow-xl lg:static lg:shadow-none dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Contact Info
                </h3>
                <button
                  type="button"
                  onClick={() => setShowInfoDrawer(false)}
                  aria-label="Close contact info"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-sky-50 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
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
                <h4 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {peer.name}
                </h4>
                {peer.username && (
                  <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                    @{peer.username}
                  </p>
                )}
                <span
                  className={`mt-2 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    peer.isOnline
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {peer.isOnline ? 'Active now' : formatPresence(peer)}
                </span>
              </div>

              <div className="mt-6 space-y-3 border-t border-sky-100 pt-5 dark:border-slate-800">
                <div className="rounded-2xl bg-sky-50/70 p-3.5 dark:bg-slate-800/70">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                    About
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {peer.bio || 'No bio added yet.'}
                  </p>
                </div>

                {peer.email && (
                  <div className="rounded-2xl bg-sky-50/70 p-3.5 dark:bg-slate-800/70">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                      Email
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-700 break-all dark:text-slate-200">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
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
