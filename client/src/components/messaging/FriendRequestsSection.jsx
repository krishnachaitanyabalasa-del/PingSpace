import { memo } from 'react';
import { Check, Clock, Loader2, UserPlus, Users, X } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import EmptyState from '@/components/messaging/EmptyState';
import { DirectorySkeletonList } from '@/components/messaging/LoadingSkeletons';

const FriendRequestsSection = memo(
  ({
    incoming,
    outgoing,
    loading,
    busyKey,
    onAccept,
    onReject,
    onCancel,
    onOpenDiscover,
  }) => {
  if (loading) {
    return <DirectorySkeletonList count={4} />;
  }

  if (incoming.length === 0 && outgoing.length === 0) {
    return (
      <EmptyState
        compact
        icon={UserPlus}
        title="No pending friend requests"
        description="When someone sends you a request or you invite others, they will appear right here."
        actionLabel="Find People"
        onAction={onOpenDiscover}
      />
    );
  }

  return (
    <div className="space-y-5 p-3">
      {/* Incoming Requests */}
      <section aria-labelledby="incoming-requests-heading">
        <div className="mb-2 flex items-center justify-between px-1">
          <h3
            id="incoming-requests-heading"
            className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
          >
            <Users className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            Incoming
          </h3>
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 tabular-nums dark:bg-sky-500/20 dark:text-sky-300">
            {incoming.length}
          </span>
        </div>

        {incoming.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-400">
            No incoming requests waiting for your response.
          </p>
        ) : (
          <div className="space-y-2">
            {incoming.map((req) => {
              const accepting = busyKey === `accept-${req._id}`;
              const rejecting = busyKey === `reject-${req._id}`;
              const disabled = accepting || rejecting;

              return (
                <div
                  key={req._id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-sky-100 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      src={req.sender?.profilePicture}
                      name={req.sender?.name}
                      size="sm"
                      showStatus
                      isOnline={Boolean(req.sender?.isOnline)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {req.sender?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {req.sender?.username ? `@${req.sender.username}` : req.sender?.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onAccept(req._id)}
                      aria-label={`Accept request from ${req.sender?.name}`}
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-600 px-2.5 text-xs font-semibold text-white transition hover:bg-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {accepting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Accept</span>
                    </button>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onReject(req._id)}
                      aria-label={`Reject request from ${req.sender?.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50/70 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      {rejecting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Outgoing Requests */}
      <section aria-labelledby="outgoing-requests-heading">
        <div className="mb-2 flex items-center justify-between px-1">
          <h3
            id="outgoing-requests-heading"
            className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
          >
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            Sent Requests
          </h3>
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 tabular-nums dark:bg-sky-500/20 dark:text-sky-300">
            {outgoing.length}
          </span>
        </div>

        {outgoing.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-400">
            You haven&apos;t sent any pending invitations.
          </p>
        ) : (
          <div className="space-y-2">
            {outgoing.map((req) => {
              const cancelling = busyKey === `cancel-${req._id}`;

              return (
                <div
                  key={req._id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-sky-100 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      src={req.receiver?.profilePicture}
                      name={req.receiver?.name}
                      size="sm"
                      showStatus
                      isOnline={Boolean(req.receiver?.isOnline)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {req.receiver?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {req.receiver?.username
                          ? `@${req.receiver.username}`
                          : req.receiver?.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => onCancel(req._id)}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-amber-500/40 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
                  >
                    {cancelling && <Loader2 className="h-3 w-3 animate-spin" />}
                    <span>Cancel</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
});

FriendRequestsSection.displayName = 'FriendRequestsSection';

export default FriendRequestsSection;
