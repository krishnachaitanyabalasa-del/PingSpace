import { memo, useMemo } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import EmptyState from '@/components/messaging/EmptyState';
import { ConversationSkeletonList } from '@/components/messaging/LoadingSkeletons';
import { formatConversationTime } from '@/utils/formatters';

const ConversationList = memo(
  ({
    conversations,
    loading,
    activeConversationId,
    currentUserId,
    searchQuery,
    typingByConversation = {},
    onSelectConversation,
    onOpenDiscover,
  }) => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = useMemo(() => {
      if (!normalizedQuery) return conversations;
      return conversations.filter((conv) => {
        const peerName = conv.otherParticipant?.name || conv.name || '';
        const peerUsername = conv.otherParticipant?.username || '';
        const preview = conv.lastMessage?.content || '';
        return (
          peerName.toLowerCase().includes(normalizedQuery) ||
          peerUsername.toLowerCase().includes(normalizedQuery) ||
          preview.toLowerCase().includes(normalizedQuery)
        );
      });
    }, [conversations, normalizedQuery]);

    if (loading) {
      return <ConversationSkeletonList />;
    }

  if (filtered.length === 0) {
    if (normalizedQuery) {
      return (
        <EmptyState
          compact
          icon={MessageSquarePlus}
          title="No matching conversations"
          description={`No chats matched "${searchQuery.trim()}". Try searching in People to start a new chat.`}
          actionLabel="Find People"
          onAction={onOpenDiscover}
        />
      );
    }

    return (
      <EmptyState
        compact
        icon={MessageSquarePlus}
        title="No recent conversations"
        description="Start a direct chat with one of your friends or discover new people on PingSpace."
        actionLabel="Browse Friends"
        onAction={onOpenDiscover}
      />
    );
  }

  return (
    <div className="space-y-1 p-2" role="list" aria-label="Recent conversations">
      {filtered.map((conv) => {
        const peer = conv.otherParticipant;
        const displayName = peer?.name || conv.name || 'Direct Chat';
        const isActive = conv._id === activeConversationId;
        const unreadCount = conv.unreadCount || 0;
        const lastMsg = conv.lastMessage;
        const sentByMe =
          lastMsg?.sender?._id === currentUserId || lastMsg?.sender === currentUserId;
        const typingList = typingByConversation[conv._id] || [];
        const isTypingHere = typingList.length > 0;
        const mediaFallback =
          lastMsg?.messageType === 'image'
            ? '📷 Photo'
            : lastMsg?.messageType === 'video'
              ? '🎬 Video'
              : lastMsg?.messageType === 'audio'
                ? '🎤 Voice message'
                : '';
        const bodyPreview = lastMsg?.content || mediaFallback;
        const previewText = isTypingHere
          ? `${typingList[0].userName?.split(' ')[0] || displayName.split(' ')[0]} is typing...`
          : bodyPreview
            ? `${sentByMe ? 'You: ' : ''}${bodyPreview}`
            : 'No messages yet — say hello!';

        return (
          <button
            key={conv._id}
            type="button"
            role="listitem"
            onClick={() => onSelectConversation(conv)}
            className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
              isActive
                ? 'bg-sky-100/90 ring-1 ring-sky-300/80 dark:bg-sky-500/15 dark:ring-sky-500/30'
                : 'hover:bg-sky-50/90 active:bg-sky-100/70 dark:hover:bg-slate-800/70 dark:active:bg-slate-800'
            }`}
          >
            <UserAvatar
              src={peer?.profilePicture}
              name={displayName}
              size="md"
              showStatus
              isOnline={Boolean(peer?.isOnline)}
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p
                  className={`truncate text-sm font-semibold ${
                    isActive
                      ? 'text-sky-950 dark:text-white'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {displayName}
                </p>
                <span
                  className={`shrink-0 text-[11px] tabular-nums ${
                    unreadCount > 0
                      ? 'font-semibold text-sky-700 dark:text-sky-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {formatConversationTime(conv.lastMessageAt || conv.updatedAt)}
                </span>
              </div>

              <div className="mt-0.5 flex items-center justify-between gap-2">
                <p
                  className={`truncate text-xs ${
                    isTypingHere
                      ? 'font-semibold text-sky-600 dark:text-sky-400'
                      : unreadCount > 0
                        ? 'font-medium text-slate-800 dark:text-slate-200'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {previewText}
                </p>

                {unreadCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
});

ConversationList.displayName = 'ConversationList';

export default ConversationList;
