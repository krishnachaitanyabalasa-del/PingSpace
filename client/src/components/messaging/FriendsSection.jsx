import { memo, useMemo } from 'react';
import { Loader2, MessageCircle, UserMinus, Users } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import EmptyState from '@/components/messaging/EmptyState';
import { DirectorySkeletonList } from '@/components/messaging/LoadingSkeletons';
import { formatPresence } from '@/utils/formatters';

const FriendsSection = memo(
  ({
    friends,
    loading,
    searchQuery,
    busyKey,
    onStartChat,
    onRemoveFriend,
    onOpenDiscover,
  }) => {
    const normalized = searchQuery.trim().toLowerCase();
    const filtered = useMemo(() => {
      if (!normalized) return friends;
      return friends.filter(
        (friend) =>
          friend.name?.toLowerCase().includes(normalized) ||
          friend.username?.toLowerCase().includes(normalized) ||
          friend.email?.toLowerCase().includes(normalized)
      );
    }, [friends, normalized]);

    if (loading) {
      return <DirectorySkeletonList count={5} />;
    }

  if (filtered.length === 0) {
    if (normalized) {
      return (
        <EmptyState
          compact
          icon={Users}
          title="No matching friends"
          description={`None of your friends matched "${searchQuery.trim()}".`}
          actionLabel="Search All Users"
          onAction={onOpenDiscover}
        />
      );
    }

    return (
      <EmptyState
        compact
        icon={Users}
        title="No friends connected yet"
        description="Find people on PingSpace and send a friend request to build your network."
        actionLabel="Find People"
        onAction={onOpenDiscover}
      />
    );
  }

  return (
    <div className="space-y-2 p-3" role="list" aria-label="Friends list">
      {filtered.map((friend) => {
        const openingChat = busyKey === `chat-${friend._id}`;
        const removing = busyKey === `remove-${friend._id}`;

        return (
          <div
            key={friend._id}
            role="listitem"
            className="flex items-center justify-between gap-2.5 rounded-2xl border border-sky-100 bg-white p-3 transition hover:border-sky-200 hover:shadow-xs dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar
                src={friend.profilePicture}
                name={friend.name}
                size="md"
                showStatus
                isOnline={Boolean(friend.isOnline)}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {friend.name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {friend.isOnline ? (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      Active now
                    </span>
                  ) : (
                    formatPresence(friend)
                  )}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={openingChat || removing}
                onClick={() => onStartChat(friend)}
                title={`Message ${friend.name}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                {openingChat ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageCircle className="h-3.5 w-3.5" />
                )}
                <span>Chat</span>
              </button>

              <button
                type="button"
                disabled={openingChat || removing}
                onClick={() => onRemoveFriend(friend)}
                title={`Remove ${friend.name} from friends`}
                aria-label={`Remove ${friend.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50/70 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                {removing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserMinus className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
});

FriendsSection.displayName = 'FriendsSection';

export default FriendsSection;
