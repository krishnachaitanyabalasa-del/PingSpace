import { memo } from 'react';
import { Check, Loader2, MessageCircle, Search, UserPlus, X } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import EmptyState from '@/components/messaging/EmptyState';
import { DirectorySkeletonList } from '@/components/messaging/LoadingSkeletons';

const UserSearchSection = memo(
  ({
    query,
    results,
    searching,
    hasSearched,
    busyKey,
    onSendRequest,
    onCancelRequest,
    onAcceptRequest,
    onRejectRequest,
    onStartChat,
  }) => {
  if (searching) {
    return <DirectorySkeletonList count={4} />;
  }

  if (!hasSearched && !query.trim()) {
    return (
      <EmptyState
        compact
        icon={Search}
        title="Discover PingSpace users"
        description="Type a name or email address above to find people, send friend requests, or start chatting."
      />
    );
  }

  if (hasSearched && results.length === 0) {
    return (
      <EmptyState
        compact
        icon={Search}
        title="No users found"
        description={`No PingSpace accounts matched "${query.trim()}". Check the spelling or try an email address.`}
      />
    );
  }

  return (
    <div className="space-y-2 p-3" role="list" aria-label="User search results">
      {results.map((person) => {
        const rel = person.relationship || { status: 'none', requestId: null };

        return (
          <div
            key={person._id}
            role="listitem"
            className="flex items-center justify-between gap-2.5 rounded-2xl border border-sky-100 bg-white p-3 transition hover:border-sky-200 hover:shadow-xs dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
          >
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar
                src={person.profilePicture}
                name={person.name}
                size="md"
                showStatus
                isOnline={Boolean(person.isOnline)}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {person.name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {person.username ? `@${person.username}` : person.email}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {rel.status === 'friends' && (
                <button
                  type="button"
                  disabled={busyKey === `chat-${person._id}`}
                  onClick={() => onStartChat(person)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-60"
                >
                  {busyKey === `chat-${person._id}` ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MessageCircle className="h-3.5 w-3.5" />
                  )}
                  <span>Message</span>
                </button>
              )}

              {rel.status === 'outgoing_pending' && (
                <button
                  type="button"
                  disabled={busyKey === `cancel-${rel.requestId}`}
                  onClick={() => onCancelRequest(rel.requestId)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-medium text-amber-800 transition hover:bg-amber-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-60 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60"
                >
                  {busyKey === `cancel-${rel.requestId}` ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <X className="h-3 w-3" />
                  )}
                  <span>Pending</span>
                </button>
              )}

              {rel.status === 'incoming_pending' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={busyKey === `accept-${rel.requestId}`}
                    onClick={() => onAcceptRequest(rel.requestId)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-600 px-2.5 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `reject-${rel.requestId}`}
                    onClick={() => onRejectRequest(rel.requestId)}
                    aria-label="Reject request"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {rel.status === 'none' && (
                <button
                  type="button"
                  disabled={busyKey === `send-${person._id}`}
                  onClick={() => onSendRequest(person._id, person.name)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                >
                  {busyKey === `send-${person._id}` ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" />
                  )}
                  <span>Add</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
});

UserSearchSection.displayName = 'UserSearchSection';

export default UserSearchSection;
