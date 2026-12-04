import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  fetchFriends,
  fetchIncomingRequests,
  fetchOutgoingRequests,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
} from '@/api/friendApi';
import { searchUsers } from '@/api/userApi';
import UserAvatar from '@/components/UserAvatar';

const FriendsPage = () => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searching, setSearching] = useState(false);

  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState(null);

  const loadFriendData = useCallback(async () => {
    setLoadingLists(true);
    try {
      const [friendsRes, incomingRes, outgoingRes] = await Promise.all([
        fetchFriends(),
        fetchIncomingRequests(),
        fetchOutgoingRequests(),
      ]);
      setFriends(friendsRes.data?.friends || []);
      setIncoming(incomingRes.data?.requests || []);
      setOutgoing(outgoingRes.data?.requests || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingLists(false);
    }
  }, []);

  useEffect(() => {
    loadFriendData();
  }, [loadFriendData]);

  const runSearch = useCallback(async (searchText) => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setSearching(true);
    setError(null);
    try {
      const response = await searchUsers(trimmed);
      setSearchResults(response.data?.users || []);
      setHasSearched(true);
    } catch (err) {
      setError(err);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  const refreshAll = async () => {
    await loadFriendData();
    if (query.trim()) {
      await runSearch(query);
    }
  };

  const withBusy = async (key, action) => {
    setBusyKey(key);
    setError(null);
    try {
      await action();
      await refreshAll();
    } catch (err) {
      setError(err);
    } finally {
      setBusyKey('');
    }
  };

  const renderSearchAction = (person) => {
    const rel = person.relationship || { status: 'none', requestId: null };

    if (rel.status === 'friends') {
      return (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            <UserCheck className="h-3.5 w-3.5" />
            Friends
          </span>
          <button
            type="button"
            disabled={busyKey === `remove-${person._id}`}
            onClick={() => withBusy(`remove-${person._id}`, () => removeFriend(person._id))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
          >
            <UserMinus className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      );
    }

    if (rel.status === 'outgoing_pending') {
      return (
        <button
          type="button"
          disabled={busyKey === `cancel-${rel.requestId}`}
          onClick={() =>
            withBusy(`cancel-${rel.requestId}`, () => cancelFriendRequest(rel.requestId))
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" />
          Cancel Request
        </button>
      );
    }

    if (rel.status === 'incoming_pending') {
      return (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busyKey === `accept-${rel.requestId}`}
            onClick={() =>
              withBusy(`accept-${rel.requestId}`, () => acceptFriendRequest(rel.requestId))
            }
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            Accept
          </button>
          <button
            type="button"
            disabled={busyKey === `reject-${rel.requestId}`}
            onClick={() =>
              withBusy(`reject-${rel.requestId}`, () => rejectFriendRequest(rel.requestId))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:text-rose-300 disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" />
            Reject
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        disabled={busyKey === `send-${person._id}`}
        onClick={() => withBusy(`send-${person._id}`, () => sendFriendRequest(person._id))}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
      >
        <UserPlus className="h-3.5 w-3.5" />
        Add Friend
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-200">
          {error.message}
        </div>
      )}

      {/* Search Users by Name or Email */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-white">Find People</h1>
            <p className="text-sm text-slate-400">
              Search PingSpace users by name or email address.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {hasSearched && (
          <div className="mt-5 space-y-3">
            {searchResults.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400">
                No users matched &ldquo;{query.trim()}&rdquo;.
              </p>
            ) : (
              searchResults.map((person) => (
                <div
                  key={person._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="flex items-center gap-3.5">
                    <UserAvatar src={person.profilePicture} name={person.name} />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {person.name}
                        {person.username && (
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            @{person.username}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400">{person.email}</p>
                    </div>
                  </div>
                  {renderSearchAction(person)}
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Incoming & Outgoing Requests */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <UserPlus className="h-4 w-4 text-indigo-400" />
              Incoming Requests
            </h2>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
              {incoming.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {loadingLists ? (
              <p className="text-sm text-slate-500">Loading requests...</p>
            ) : incoming.length === 0 ? (
              <p className="text-sm text-slate-500">No incoming friend requests.</p>
            ) : (
              incoming.map((req) => (
                <div
                  key={req._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      src={req.sender?.profilePicture}
                      name={req.sender?.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {req.sender?.name}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {req.sender?.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `accept-${req._id}`}
                      onClick={() =>
                        withBusy(`accept-${req._id}`, () => acceptFriendRequest(req._id))
                      }
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `reject-${req._id}`}
                      onClick={() =>
                        withBusy(`reject-${req._id}`, () => rejectFriendRequest(req._id))
                      }
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:text-rose-300 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Clock className="h-4 w-4 text-amber-400" />
              Sent Requests
            </h2>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
              {outgoing.length}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {loadingLists ? (
              <p className="text-sm text-slate-500">Loading requests...</p>
            ) : outgoing.length === 0 ? (
              <p className="text-sm text-slate-500">No outgoing friend requests.</p>
            ) : (
              outgoing.map((req) => (
                <div
                  key={req._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      src={req.receiver?.profilePicture}
                      name={req.receiver?.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {req.receiver?.name}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {req.receiver?.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `cancel-${req._id}`}
                    onClick={() =>
                      withBusy(`cancel-${req._id}`, () => cancelFriendRequest(req._id))
                    }
                    className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Friends List */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Users className="h-4 w-4 text-emerald-400" />
            Friends
          </h2>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
            {friends.length}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {loadingLists ? (
            <p className="text-sm text-slate-500">Loading friends...</p>
          ) : friends.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have not added any friends yet. Search above to connect!
            </p>
          ) : (
            friends.map((friend) => (
              <div
                key={friend._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar src={friend.profilePicture} name={friend.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {friend.name}
                    </p>
                    <p className="truncate text-xs text-slate-400">{friend.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyKey === `remove-${friend._id}`}
                  onClick={() =>
                    withBusy(`remove-${friend._id}`, () => removeFriend(friend._id))
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
                >
                  <UserMinus className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default FriendsPage;
