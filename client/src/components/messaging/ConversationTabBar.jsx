import { memo, useEffect, useRef } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';

const ConversationTab = memo(
  ({ tabId, meta, isActive, onSelect, onClose }) => {
    const tabRef = useRef(null);
    const peer = meta?.otherParticipant;
    const displayName = peer?.name || meta?.name || 'Direct Chat';
    const unreadCount = !isActive ? meta?.unreadCount || 0 : 0;

    useEffect(() => {
      if (isActive && tabRef.current) {
        tabRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'nearest',
        });
      }
    }, [isActive]);

    const handleAuxClick = (e) => {
      if (e.button === 1) {
        e.preventDefault();
        onClose(tabId);
      }
    };

    return (
      <div
        ref={tabRef}
        role="tab"
        tabIndex={0}
        aria-selected={isActive}
        title={displayName}
        onClick={() => onSelect(tabId)}
        onAuxClick={handleAuxClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(tabId);
          }
        }}
        className={`group relative flex h-9 max-w-[175px] min-w-[118px] shrink-0 cursor-pointer items-center gap-2 px-2.5 text-xs transition-colors select-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:max-w-[210px] sm:min-w-[136px] ${
          isActive
            ? '-mb-px h-10 rounded-t-xl border-x border-t border-sky-200/90 bg-white font-semibold text-slate-900 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-white'
            : 'mb-1 rounded-xl border border-transparent bg-sky-100/75 font-medium text-slate-600 hover:border-sky-200/70 hover:bg-white/80 hover:text-slate-900 dark:bg-slate-800/70 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100'
        }`}
      >
        <UserAvatar
          src={peer?.profilePicture}
          name={displayName}
          size="xs"
          showStatus={Boolean(peer)}
          isOnline={Boolean(peer?.isOnline)}
        />

        <span className="min-w-0 flex-1 truncate">{displayName}</span>

        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread messages`}
            className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white tabular-nums"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose(tabId);
          }}
          aria-label={`Close ${displayName} tab`}
          title="Close tab"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-sky-100 hover:text-slate-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:hover:bg-slate-700 dark:hover:text-slate-200 ${
            isActive
              ? 'opacity-100'
              : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
          }`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }
);

ConversationTab.displayName = 'ConversationTab';

const ConversationTabBar = memo(
  ({
    openTabIds,
    activeTabId,
    tabMetaById,
    onSelectTab,
    onCloseTab,
    onOpenNewTab,
    onBackToSidebar,
  }) => (
    <div className="flex shrink-0 items-end gap-1.5 border-b border-sky-200/80 bg-[#E4F0FE]/95 px-2 pt-1.5 backdrop-blur-xs sm:px-3 dark:border-slate-800 dark:bg-slate-950/95">
      {onBackToSidebar && (
        <button
          type="button"
          onClick={onBackToSidebar}
          aria-label="Back to sidebar"
          title="Back to chats & friends"
          className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-white/80 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none md:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
      )}

      <div
        role="tablist"
        aria-label="Open conversation tabs"
        className="ps-scroll flex min-w-0 flex-1 items-end gap-1 overflow-x-auto overflow-y-hidden"
      >
        {openTabIds.map((tabId) => (
          <ConversationTab
            key={tabId}
            tabId={tabId}
            meta={tabMetaById[tabId]}
            isActive={tabId === activeTabId}
            onSelect={onSelectTab}
            onClose={onCloseTab}
          />
        ))}

        <button
          type="button"
          onClick={onOpenNewTab}
          aria-label="Open new conversation tab"
          title="New conversation tab"
          className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-slate-600 transition hover:border-sky-200/80 hover:bg-white/85 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
);

ConversationTabBar.displayName = 'ConversationTabBar';

export default ConversationTabBar;
