import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MessageSquarePlus, Search, Users, X } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';

const NewTabModal = ({
  open,
  friends,
  conversations,
  openTabIds,
  busyKey,
  onClose,
  onSelectFriend,
  onSelectConversation,
  onOpenDiscover,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const openTabSet = useMemo(() => new Set(openTabIds), [openTabIds]);

  const conversationByPeerId = useMemo(() => {
    const map = new Map();
    for (const conv of conversations) {
      const peerId = conv.otherParticipant?._id?.toString();
      if (peerId) {
        map.set(peerId, conv);
      }
    }
    return map;
  }, [conversations]);

  const entries = useMemo(() => {
    const seenUserIds = new Set();
    const list = [];

    for (const friend of friends) {
      const id = friend._id?.toString();
      if (!id || seenUserIds.has(id)) continue;
      seenUserIds.add(id);
      const conv = conversationByPeerId.get(id) || null;
      list.push({
        key: `friend-${id}`,
        person: friend,
        conversation: conv,
        isOpen: Boolean(conv && openTabSet.has(conv._id)),
      });
    }

    for (const conv of conversations) {
      const peer = conv.otherParticipant;
      const peerId = peer?._id?.toString();
      if (peerId && seenUserIds.has(peerId)) continue;
      if (peerId) seenUserIds.add(peerId);
      list.push({
        key: `conv-${conv._id}`,
        person: peer || { _id: conv._id, name: conv.name || 'Conversation' },
        conversation: conv,
        isOpen: openTabSet.has(conv._id),
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;

    return list.filter(({ person }) => {
      const name = (person.name || '').toLowerCase();
      const email = (person.email || '').toLowerCase();
      const username = (person.username || '').toLowerCase();
      return name.includes(q) || email.includes(q) || username.includes(q);
    });
  }, [friends, conversations, conversationByPeerId, openTabSet, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Open new conversation tab"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-ps-toast flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-sky-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-sky-100 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <MessageSquarePlus className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                Open Conversation Tab
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Choose a friend or chat to open in a tab
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new tab selector"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-sky-50 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-sky-100 px-4 py-3 sm:px-5 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sky-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search friends by name, @username, or email..."
              className="w-full rounded-xl border border-sky-200 bg-sky-50/60 py-2 pr-3 pl-9 text-base text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none sm:text-xs dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-950 dark:focus:ring-sky-500/20"
            />
          </div>
        </div>

        <div className="ps-scroll flex-1 overflow-y-auto p-3">
          {entries.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
                <Users className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {query.trim() ? 'No matching friends found' : 'No friends available yet'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Search PingSpace users to connect and start chatting.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDiscover?.();
                }}
                className="mt-4 h-9 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white transition hover:bg-sky-700"
              >
                Find People
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {entries.map(({ key, person, conversation, isOpen }) => {
                const isBusy = busyKey === `chat-${person._id}`;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      if (conversation) {
                        onSelectConversation(conversation);
                        onClose();
                      } else {
                        await onSelectFriend(person);
                        onClose();
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-sky-50 disabled:opacity-60 dark:hover:bg-slate-800/80"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        src={person.profilePicture}
                        name={person.name}
                        size="sm"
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

                    {isBusy ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600 dark:text-sky-400" />
                    ) : isOpen ? (
                      <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                        Switch
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Open
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewTabModal;
