import { memo, useMemo } from 'react';
import {
  Compass,
  Loader2,
  LogOut,
  MessageCircle,
  Radio,
  Search,
  Settings,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import ConversationList from '@/components/messaging/ConversationList';
import FriendRequestsSection from '@/components/messaging/FriendRequestsSection';
import FriendsSection from '@/components/messaging/FriendsSection';
import UserSearchSection from '@/components/messaging/UserSearchSection';

const NAV_ITEMS = [
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'requests', label: 'Requests', icon: UserPlus },
  { id: 'discover', label: 'Search', icon: Compass },
];

const Sidebar = memo(
  ({
    user,
    isDemo,
    connectionStatus = 'connected',
    activeTab,
    onTabChange,
    onOpenProfile,
    onLogout,
    // Conversations
    conversations,
    loadingConversations,
    activeConversationId,
    typingByConversation,
    onSelectConversation,
    // Friends & Requests
    friends,
    incomingRequests,
    outgoingRequests,
    loadingFriends,
    busyKey,
    onStartChat,
    onRemoveFriend,
    onAcceptRequest,
    onRejectRequest,
    onCancelRequest,
    onSendRequest,
    // Search
    localFilter,
    onLocalFilterChange,
    userSearchQuery,
    onUserSearchQueryChange,
    onUserSearchSubmit,
    userSearchResults,
    searchingUsers,
    hasSearchedUsers,
  }) => {
    const totalUnread = useMemo(
      () => conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0),
      [conversations]
    );
    const incomingCount = incomingRequests.length;

  const isDiscoverTab = activeTab === 'discover';
  const currentSearchValue = isDiscoverTab ? userSearchQuery : localFilter;

  const handleSearchInputChange = (value) => {
    if (isDiscoverTab) {
      onUserSearchQueryChange(value);
    } else {
      onLocalFilterChange(value);
    }
  };

  const handleSearchClear = () => {
    if (isDiscoverTab) {
      onUserSearchQueryChange('');
    } else {
      onLocalFilterChange('');
    }
  };

  const searchPlaceholder = {
    chats: 'Filter recent conversations...',
    friends: 'Filter your friends...',
    requests: 'Switch to Search to find people...',
    discover: 'Search users by name or email...',
  }[activeTab];

  return (
    <aside
      aria-label="Messaging sidebar"
      className="flex h-full w-full shrink-0 flex-col border-r border-sky-200/80 bg-white md:w-[350px] lg:w-[385px]"
    >
      {/* Top User Profile & Brand Header */}
      <div className="border-b border-sky-100 bg-gradient-to-b from-sky-50/90 to-white px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <Radio className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900">
              PingSpace
            </span>
            {isDemo && (
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-sky-700 uppercase ring-1 ring-sky-200">
                Demo
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenProfile}
              title="Profile & Settings"
              aria-label="Open profile settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-sky-100/80 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              title={isDemo ? 'Exit Demo' : 'Sign Out'}
              aria-label={isDemo ? 'Exit demo mode' : 'Sign out'}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* User Profile Card */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-sky-100 bg-white px-3 py-2.5 text-left shadow-2xs transition hover:border-sky-200 hover:bg-sky-50/50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
        >
          <UserAvatar
            src={user?.profilePicture}
            name={user?.name}
            size="sm"
            showStatus
            isOnline={isDemo || connectionStatus === 'connected'}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.name || 'PingSpace User'}
            </p>
            <p className="truncate text-xs text-slate-500">
              {user?.username ? `@${user.username}` : user?.email}
            </p>
          </div>
          {isDemo || connectionStatus === 'connected' ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
              {isDemo ? 'Online' : 'Live'}
            </span>
          ) : connectionStatus === 'reconnecting' || connectionStatus === 'connecting' ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200/80">
              Syncing
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
              Offline
            </span>
          )}
        </button>

        {/* Segmented Navigation */}
        <nav
          aria-label="Sidebar sections"
          className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-sky-100/75 p-1"
        >
          {NAV_ITEMS.map((navItem) => {
            const active = activeTab === navItem.id;
            const badge =
              navItem.id === 'chats'
                ? totalUnread
                : navItem.id === 'requests'
                  ? incomingCount
                  : navItem.id === 'friends'
                    ? friends.length
                    : 0;

            return (
              <button
                key={navItem.id}
                type="button"
                onClick={() => onTabChange(navItem.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
                  active
                    ? 'bg-white text-sky-700 shadow-xs ring-1 ring-sky-200/70'
                    : 'text-slate-600 hover:text-sky-800'
                }`}
              >
                <div className="relative">
                  <navItem.icon className="h-4 w-4" />
                  {badge > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                        navItem.id === 'friends'
                          ? 'bg-sky-100 text-sky-800 ring-1 ring-sky-200'
                          : 'bg-sky-600 text-white'
                      }`}
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </div>
                <span className="truncate">{navItem.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Contextual Search Input */}
        {activeTab !== 'requests' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isDiscoverTab) {
                onUserSearchSubmit();
              }
            }}
            className="mt-2.5"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sky-500" />
              <input
                type="text"
                value={currentSearchValue}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full rounded-xl border border-sky-200/90 bg-sky-50/60 py-2 pr-9 pl-9 text-xs text-slate-900 placeholder-slate-400 transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
              />
              {searchingUsers && isDiscoverTab ? (
                <Loader2 className="absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-sky-600" />
              ) : currentSearchValue ? (
                <button
                  type="button"
                  onClick={handleSearchClear}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-sky-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </form>
        )}
      </div>

      {/* Scrollable Content Region */}
      <div className="ps-scroll flex-1 overflow-y-auto bg-white">
        {activeTab === 'chats' && (
          <ConversationList
            conversations={conversations}
            loading={loadingConversations}
            activeConversationId={activeConversationId}
            currentUserId={user?._id}
            searchQuery={localFilter}
            typingByConversation={typingByConversation}
            onSelectConversation={onSelectConversation}
            onOpenDiscover={() => onTabChange(friends.length > 0 ? 'friends' : 'discover')}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsSection
            friends={friends}
            loading={loadingFriends}
            searchQuery={localFilter}
            busyKey={busyKey}
            onStartChat={onStartChat}
            onRemoveFriend={onRemoveFriend}
            onOpenDiscover={() => onTabChange('discover')}
          />
        )}

        {activeTab === 'requests' && (
          <FriendRequestsSection
            incoming={incomingRequests}
            outgoing={outgoingRequests}
            loading={loadingFriends}
            busyKey={busyKey}
            onAccept={onAcceptRequest}
            onReject={onRejectRequest}
            onCancel={onCancelRequest}
            onOpenDiscover={() => onTabChange('discover')}
          />
        )}

        {activeTab === 'discover' && (
          <UserSearchSection
            query={userSearchQuery}
            results={userSearchResults}
            searching={searchingUsers}
            hasSearched={hasSearchedUsers}
            busyKey={busyKey}
            onSendRequest={onSendRequest}
            onCancelRequest={onCancelRequest}
            onAcceptRequest={onAcceptRequest}
            onRejectRequest={onRejectRequest}
            onStartChat={onStartChat}
          />
        )}
      </div>
    </aside>
  );
});

Sidebar.displayName = 'Sidebar';

export default Sidebar;
