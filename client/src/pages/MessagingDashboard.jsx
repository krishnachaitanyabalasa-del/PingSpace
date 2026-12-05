import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchConversationMessages,
  fetchConversations,
  markConversationRead,
  openDirectConversation,
  sendConversationMessage,
  uploadConversationMedia,
} from '@/api/conversationApi';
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
import { searchUsers, updateMyProfile } from '@/api/userApi';
import ChatWindow from '@/components/messaging/ChatWindow';
import ConversationTabBar from '@/components/messaging/ConversationTabBar';
import NewTabModal from '@/components/messaging/NewTabModal';
import ProfileModal from '@/components/messaging/ProfileModal';
import Sidebar from '@/components/messaging/Sidebar';
import {
  createInitialDemoState,
  DEMO_DIRECTORY_USERS,
} from '@/data/demoWorkspaceData';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useTabs } from '@/hooks/useTabs';
import { useToast } from '@/hooks/useToast';

const PAGE_SIZE = 30;
const SIDEBAR_MIN_WIDTH = 260;
const SIDEBAR_MAX_WIDTH = 520;
const SIDEBAR_DEFAULT_WIDTH = 340;
const CHAT_MIN_WIDTH = 360;
const SIDEBAR_WIDTH_STORAGE_KEY = 'pingspace_sidebar_width';

const getSidebarMaxWidth = () => {
  if (typeof window === 'undefined') return SIDEBAR_MAX_WIDTH;
  return Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, window.innerWidth - CHAT_MIN_WIDTH)
  );
};

const clampSidebarWidth = (width) => {
  const numeric = Number(width);
  if (!Number.isFinite(numeric)) return SIDEBAR_DEFAULT_WIDTH;
  return Math.round(Math.min(getSidebarMaxWidth(), Math.max(SIDEBAR_MIN_WIDTH, numeric)));
};

const readSavedSidebarWidth = () => {
  if (typeof window === 'undefined') return SIDEBAR_DEFAULT_WIDTH;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return SIDEBAR_DEFAULT_WIDTH;
    return clampSidebarWidth(raw);
  } catch {
    return SIDEBAR_DEFAULT_WIDTH;
  }
};

const createClientMessageId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const encodeClientCursor = (msg) => {
  if (!msg?.createdAt || !msg?._id) return null;
  return `${new Date(msg.createdAt).toISOString()}_${msg._id}`;
};

const mergeUniqueMessage = (prevMessages, incoming) => {
  if (!incoming) return prevMessages;
  const matchIdx = prevMessages.findIndex(
    (m) =>
      (incoming._id && m._id === incoming._id) ||
      (incoming.clientMessageId && m.clientMessageId === incoming.clientMessageId)
  );
  if (matchIdx !== -1) {
    const next = [...prevMessages];
    next[matchIdx] = incoming;
    return next;
  }
  return [...prevMessages, incoming];
};

const mergeMessageList = (existing, incomingBatch, position = 'append') => {
  if (!Array.isArray(incomingBatch) || incomingBatch.length === 0) return existing;
  const byKey = new Map();
  const ordered = position === 'prepend' ? [...incomingBatch, ...existing] : [...existing, ...incomingBatch];

  for (const msg of ordered) {
    const key = msg._id || msg.clientMessageId;
    if (!key) continue;
    byKey.set(key, msg);
  }

  return Array.from(byKey.values()).sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );
};

const patchUserPresence = (userObj, targetUserId, isOnline, lastSeenAt) => {
  if (!userObj || userObj._id?.toString() !== targetUserId) return userObj;
  return { ...userObj, isOnline, lastSeenAt };
};

const MessagingDashboard = ({ demoMode = false, initialTab = 'chats' }) => {
  const { user: authUser, setUser: setAuthUser, logout } = useAuth();
  const { socket, isConnected, connectionStatus, emitWithAck, setActiveChatView } = useSocket();
  const {
    openTabIds,
    activeTabId: activeConversationId,
    tabMetaById,
    draftsByTab,
    replyToByTab,
    stagedMediaByTab,
    pendingConversationRequest,
    activateScope,
    openTab,
    switchTab,
    closeTab,
    syncConversations,
    patchTabPresence,
    clearTabUnread,
    setTabDraft,
    setTabReplyTo,
    setTabStagedMedia,
    setTabScrollState,
    getTabScrollState,
    clearPendingConversationRequest,
  } = useTabs();
  const navigate = useNavigate();
  const toast = useToast();

  const [demoState, setDemoState] = useState(() =>
    demoMode ? createInitialDemoState() : null
  );
  const currentUser = demoMode ? demoState.user : authUser;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [mobileView, setMobileView] = useState('sidebar');
  const [sidebarWidth, setSidebarWidth] = useState(readSavedSidebarWidth);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [newTabModalOpen, setNewTabModalOpen] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(!demoMode);
  const [conversationsHydrated, setConversationsHydrated] = useState(demoMode);

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [typingByConversation, setTypingByConversation] = useState({});

  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(!demoMode);
  const [busyKey, setBusyKey] = useState('');

  const [localFilter, setLocalFilter] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [hasSearchedUsers, setHasSearchedUsers] = useState(false);

  // Caching & deduplication refs
  const messageCacheRef = useRef(new Map());
  const demoNoticeShownRef = useRef(false);
  const activeConversationIdRef = useRef(activeConversationId);
  const activeTabRef = useRef(activeTab);
  const mobileViewRef = useRef(mobileView);
  const userSearchQueryRef = useRef(userSearchQuery);
  const executeUserSearchRef = useRef(null);
  const typingExpiryTimersRef = useRef(new Map());
  const failedMediaRef = useRef(new Map());
  const wasDisconnectedRef = useRef(false);
  const inFlightConversationsRef = useRef(false);
  const inFlightFriendsRef = useRef(false);
  const searchSeqRef = useRef(0);
  const sidebarWidthRef = useRef(sidebarWidth);
  const resizeCleanupRef = useRef(null);

  useEffect(() => {
    sidebarWidthRef.current = sidebarWidth;
    try {
      window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [sidebarWidth]);

  useEffect(() => {
    const handleWindowResize = () => {
      setSidebarWidth((prev) => clampSidebarWidth(prev));
    };
    window.addEventListener('resize', handleWindowResize);
    return () => {
      window.removeEventListener('resize', handleWindowResize);
      resizeCleanupRef.current?.();
    };
  }, []);

  const handleSidebarResizeStart = useCallback((event) => {
    if (event.button !== 0) return;
    event.preventDefault();

    resizeCleanupRef.current?.();

    const startX = event.clientX;
    const startWidth = sidebarWidthRef.current;
    let rafId = null;

    setIsResizingSidebar(true);
    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (moveEvent) => {
      const nextWidth = clampSidebarWidth(startWidth + (moveEvent.clientX - startX));
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        setSidebarWidth(nextWidth);
      });
    };

    const stopResizing = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
      setIsResizingSidebar(false);
      resizeCleanupRef.current = null;
    };

    resizeCleanupRef.current = stopResizing;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);
  }, []);

  const handleSidebarResizeReset = useCallback(() => {
    setSidebarWidth(clampSidebarWidth(SIDEBAR_DEFAULT_WIDTH));
  }, []);

  const handleSidebarResizeKeyDown = useCallback((event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSidebarWidth((prev) => clampSidebarWidth(prev - 16));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSidebarWidth((prev) => clampSidebarWidth(prev + 16));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSidebarWidth(SIDEBAR_MIN_WIDTH);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSidebarWidth(getSidebarMaxWidth());
    }
  }, []);

  const demoInitTabsRef = useRef(false);
  const tabScope = demoMode ? 'demo' : authUser?._id?.toString() || null;

  useEffect(() => {
    activateScope(tabScope);
  }, [activateScope, tabScope]);

  // Open an initial conversation tab on first /demo visit if sessionStorage has no saved demo tabs
  useEffect(() => {
    if (!demoMode || demoInitTabsRef.current) return;
    demoInitTabsRef.current = true;
    try {
      const existingRaw = window.sessionStorage.getItem('pingspace_tabs_v1_demo');
      if (!existingRaw && demoState?.conversations?.[0]) {
        openTab(demoState.conversations[0]);
      }
    } catch {
      if (demoState?.conversations?.[0]) {
        openTab(demoState.conversations[0]);
      }
    }
  }, [demoMode, demoState, openTab]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    mobileViewRef.current = mobileView;
  }, [mobileView]);

  useEffect(() => {
    userSearchQueryRef.current = userSearchQuery;
  }, [userSearchQuery]);

  useEffect(() => {
    if (demoMode) return undefined;
    const updateActiveView = () => {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
      setActiveChatView({
        conversationId: activeConversationId,
        isViewingChat: Boolean(activeConversationId) && (isDesktop || mobileView === 'chat'),
      });
    };

    updateActiveView();
    window.addEventListener('resize', updateActiveView);
    return () => {
      window.removeEventListener('resize', updateActiveView);
      setActiveChatView({ conversationId: null, isViewingChat: false });
    };
  }, [demoMode, activeConversationId, mobileView, setActiveChatView]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (demoMode && !demoNoticeShownRef.current) {
      demoNoticeShownRef.current = true;
      toast.info(
        'Interactive Demo Workspace',
        'Try sending messages, emojis, user search, or friend requests.'
      );
    }
  }, [demoMode, toast]);

  const updateCacheForConversation = useCallback((convId, updater) => {
    if (!convId) return;
    const prev = messageCacheRef.current.get(convId) || {
      messages: [],
      hasMore: false,
      nextCursor: null,
      latestCursor: null,
    };
    const next = typeof updater === 'function' ? updater(prev) : updater;
    messageCacheRef.current.set(convId, next);
  }, []);

  const displayedConversations = demoMode ? demoState.conversations : conversations;
  const displayedFriends = demoMode ? demoState.friends : friends;
  const displayedIncoming = demoMode ? demoState.incomingRequests : incomingRequests;
  const displayedOutgoing = demoMode ? demoState.outgoingRequests : outgoingRequests;

  const activeConversation = useMemo(() => {
    if (!activeConversationId) return null;
    return (
      displayedConversations.find((c) => c._id === activeConversationId) ||
      tabMetaById[activeConversationId] ||
      null
    );
  }, [displayedConversations, activeConversationId, tabMetaById]);

  const displayedMessages = useMemo(
    () =>
      demoMode
        ? demoState.messagesByConversation[activeConversationId] || []
        : messages,
    [demoMode, demoState, activeConversationId, messages]
  );

  const loadConversations = useCallback(
    async (silent = false) => {
      if (demoMode || inFlightConversationsRef.current) return;
      inFlightConversationsRef.current = true;
      if (!silent) setLoadingConversations(true);
      try {
        const res = await fetchConversations();
        const list = res.data?.conversations || [];
        setConversations(list);
        setConversationsHydrated(true);
        syncConversations(list, { pruneMissing: true });
      } catch (err) {
        if (!silent) {
          toast.error('Failed to load conversations', err.message);
        }
      } finally {
        inFlightConversationsRef.current = false;
        if (!silent) setLoadingConversations(false);
      }
    },
    [demoMode, syncConversations, toast]
  );

  useEffect(() => {
    if (conversationsHydrated) {
      syncConversations(displayedConversations);
    }
  }, [displayedConversations, conversationsHydrated, syncConversations]);

  const loadFriendsAndRequests = useCallback(
    async (silent = false) => {
      if (demoMode || inFlightFriendsRef.current) return;
      inFlightFriendsRef.current = true;
      if (!silent) setLoadingFriends(true);
      try {
        const [friendsRes, incomingRes, outgoingRes] = await Promise.all([
          fetchFriends(),
          fetchIncomingRequests(),
          fetchOutgoingRequests(),
        ]);
        setFriends(friendsRes.data?.friends || []);
        setIncomingRequests(incomingRes.data?.requests || []);
        setOutgoingRequests(outgoingRes.data?.requests || []);
      } catch (err) {
        if (!silent) {
          toast.error('Failed to load contacts', err.message);
        }
      } finally {
        inFlightFriendsRef.current = false;
        if (!silent) setLoadingFriends(false);
      }
    },
    [demoMode, toast]
  );

  const fetchInitialOrSyncMessages = useCallback(
    async (conversationId, { forceRefresh = false, incrementalOnly = false } = {}) => {
      if (demoMode || !conversationId) return;

      const cached = messageCacheRef.current.get(conversationId);

      // Serve immediately from cache if already loaded and not forcing a refresh
      if (cached && !forceRefresh && !incrementalOnly) {
        setMessages(cached.messages);
        setHasMoreMessages(cached.hasMore);
        setLoadingMessages(false);
        clearTabUnread(conversationId);
        return;
      }

      if (incrementalOnly && cached?.latestCursor) {
        try {
          const res = await fetchConversationMessages(conversationId, {
            after: cached.latestCursor,
            limit: 100,
          });
          const missed = res.data?.messages || [];
          if (missed.length > 0) {
            const merged = mergeMessageList(cached.messages, missed, 'append');
            const latestCursor =
              res.data?.latestCursor || encodeClientCursor(merged[merged.length - 1]);

            updateCacheForConversation(conversationId, {
              ...cached,
              messages: merged,
              latestCursor,
            });
            if (activeConversationIdRef.current === conversationId) {
              setMessages(merged);
            }
          }
        } catch {
          // Silent incremental sync failure; user can manually refresh if needed
        }
        return;
      }

      if (!forceRefresh) setLoadingMessages(true);
      try {
        const res = await fetchConversationMessages(conversationId, { limit: PAGE_SIZE });
        const rows = res.data?.messages || [];
        const hasMore = Boolean(res.data?.hasMore);
        const nextCursor = res.data?.nextCursor || null;
        const latestCursor =
          res.data?.latestCursor ||
          (rows.length > 0 ? encodeClientCursor(rows[rows.length - 1]) : null);

        updateCacheForConversation(conversationId, {
          messages: rows,
          hasMore,
          nextCursor,
          latestCursor,
        });

        if (activeConversationIdRef.current === conversationId) {
          setMessages(rows);
          setHasMoreMessages(hasMore);
        }
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
        clearTabUnread(conversationId);
      } catch (err) {
        toast.error('Unable to load messages', err.message);
      } finally {
        if (!forceRefresh) setLoadingMessages(false);
      }
    },
    [demoMode, toast, updateCacheForConversation, clearTabUnread]
  );

  const loadOlderMessages = useCallback(async () => {
    const convId = activeConversationIdRef.current;
    if (demoMode || !convId || loadingOlderMessages) return;

    const cached = messageCacheRef.current.get(convId);
    if (!cached?.hasMore || !cached.nextCursor) return;

    setLoadingOlderMessages(true);
    try {
      const res = await fetchConversationMessages(convId, {
        before: cached.nextCursor,
        limit: PAGE_SIZE,
      });
      const olderRows = res.data?.messages || [];
      const hasMore = Boolean(res.data?.hasMore);
      const nextCursor = res.data?.nextCursor || null;

      const merged = mergeMessageList(cached.messages, olderRows, 'prepend');
      updateCacheForConversation(convId, {
        ...cached,
        messages: merged,
        hasMore,
        nextCursor,
      });

      if (activeConversationIdRef.current === convId) {
        setMessages(merged);
        setHasMoreMessages(hasMore);
      }
    } catch (err) {
      toast.error('Could not load earlier messages', err.message);
    } finally {
      setLoadingOlderMessages(false);
    }
  }, [demoMode, loadingOlderMessages, toast, updateCacheForConversation]);

  useEffect(() => {
    if (!demoMode) {
      loadConversations();
      loadFriendsAndRequests();
    }
  }, [demoMode, loadConversations, loadFriendsAndRequests]);

  useEffect(() => {
    if (!demoMode && activeConversationId) {
      fetchInitialOrSyncMessages(activeConversationId);
    } else if (!activeConversationId) {
      setMessages([]);
      setHasMoreMessages(false);
    }
  }, [demoMode, activeConversationId, fetchInitialOrSyncMessages]);

  // Restore authorized rooms and run incremental gap-sync after reconnection
  useEffect(() => {
    if (demoMode) return;
    if (
      connectionStatus === 'reconnecting' ||
      connectionStatus === 'disconnected' ||
      connectionStatus === 'offline'
    ) {
      wasDisconnectedRef.current = true;
      return;
    }

    if (connectionStatus === 'connected' && wasDisconnectedRef.current) {
      wasDisconnectedRef.current = false;

      const cachedIds = Array.from(messageCacheRef.current.keys());
      const idsToRestore = activeConversationIdRef.current
        ? [...new Set([activeConversationIdRef.current, ...cachedIds])]
        : cachedIds;

      if (socket && idsToRestore.length > 0) {
        socket.emit('conversations:restore', { conversationIds: idsToRestore });
      }

      loadConversations(true);
      if (activeConversationIdRef.current) {
        fetchInitialOrSyncMessages(activeConversationIdRef.current, {
          incrementalOnly: true,
        });
      }
    }
  }, [demoMode, socket, connectionStatus, loadConversations, fetchInitialOrSyncMessages]);

  // Join and leave active Socket.IO conversation room
  useEffect(() => {
    if (demoMode || !socket || !isConnected || !activeConversationId) {
      return undefined;
    }

    socket.emit('conversation:join', { conversationId: activeConversationId });

    return () => {
      socket.emit('conversation:leave', { conversationId: activeConversationId });
    };
  }, [demoMode, socket, isConnected, activeConversationId]);

  useEffect(() => {
    if (demoMode || !socket || !isConnected || !activeConversationId) return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && activeConversationIdRef.current) {
        socket.emit('message:read', { conversationId: activeConversationIdRef.current });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [demoMode, socket, isConnected, activeConversationId]);

  // Real-time Socket.IO event listeners (preventing duplicate handlers)
  useEffect(() => {
    if (demoMode || !socket || !currentUser?._id) return undefined;

    const clearTypingEntry = (convId, userId) => {
      const timerKey = `${convId}:${userId}`;
      const existingTimer = typingExpiryTimersRef.current.get(timerKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
        typingExpiryTimersRef.current.delete(timerKey);
      }
      setTypingByConversation((prev) => {
        const list = prev[convId];
        if (!list || !list.some((u) => u.userId === userId)) return prev;
        const filtered = list.filter((u) => u.userId !== userId);
        if (filtered.length === 0) {
          const next = { ...prev };
          delete next[convId];
          return next;
        }
        return { ...prev, [convId]: filtered };
      });
    };

    const isChatCurrentlyVisible = (convId) => {
      const isDesktop = typeof window === 'undefined' || window.innerWidth >= 768;
      return (
        convId === activeConversationIdRef.current &&
        document.visibilityState === 'visible' &&
        (isDesktop || mobileViewRef.current === 'chat')
      );
    };

    const handleNewMessage = ({ conversationId, message }) => {
      if (!message || !conversationId) return;
      const senderId = (message.sender?._id || message.sender || '').toString();
      const isFromSelf = senderId === currentUser._id.toString();

      if (senderId) {
        clearTypingEntry(conversationId, senderId);
      }

      // Keep per-conversation cache up to date even for background conversations
      if (messageCacheRef.current.has(conversationId)) {
        updateCacheForConversation(conversationId, (prev) => {
          const nextMsgs = mergeUniqueMessage(prev.messages, message);
          return {
            ...prev,
            messages: nextMsgs,
            latestCursor: encodeClientCursor(nextMsgs[nextMsgs.length - 1]) || prev.latestCursor,
          };
        });
      }

      if (conversationId === activeConversationIdRef.current) {
        setMessages((prev) => mergeUniqueMessage(prev, message));
        if (!isFromSelf) {
          if (isChatCurrentlyVisible(conversationId)) {
            socket.emit('message:read', { conversationId });
          } else {
            socket.emit('message:delivered', {
              conversationId,
              messageIds: [message._id],
            });
          }
        }
      } else if (!isFromSelf) {
        socket.emit('message:delivered', {
          conversationId,
          messageIds: [message._id],
        });
      }
    };

    const handleConversationUpdated = ({ conversation }) => {
      if (!conversation?._id) return;
      const normalized = isChatCurrentlyVisible(conversation._id)
        ? { ...conversation, unreadCount: 0 }
        : conversation;
      setConversations((prev) => {
        const remaining = prev.filter((c) => c._id !== conversation._id);
        return [normalized, ...remaining].sort(
          (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
        );
      });
      syncConversations([normalized]);
    };

    const applyDeliveredReceipt = (msgList, recipientId, messageIds, deliveredAt) => {
      const targetSet = Array.isArray(messageIds) ? new Set(messageIds) : null;
      return msgList.map((msg) => {
        if (targetSet && !targetSet.has(msg._id)) return msg;
        const existing = Array.isArray(msg.deliveredTo) ? msg.deliveredTo : [];
        const already = existing.some(
          (r) => (r.user?._id || r.user)?.toString() === recipientId
        );
        if (already) return msg;
        return {
          ...msg,
          deliveredTo: [...existing, { user: recipientId, deliveredAt }],
        };
      });
    };

    const handleMessageDelivered = ({ conversationId, recipientId, messageIds, deliveredAt }) => {
      if (!conversationId) return;

      if (messageCacheRef.current.has(conversationId)) {
        updateCacheForConversation(conversationId, (prev) => ({
          ...prev,
          messages: applyDeliveredReceipt(prev.messages, recipientId, messageIds, deliveredAt),
        }));
      }

      if (conversationId === activeConversationIdRef.current) {
        setMessages((prev) =>
          applyDeliveredReceipt(prev, recipientId, messageIds, deliveredAt)
        );
      }
    };

    const applyReadReceipt = (msgList, readerId, messageIds, readAt) => {
      const targetSet =
        Array.isArray(messageIds) && messageIds.length > 0 ? new Set(messageIds) : null;

      return msgList.map((msg) => {
        if (targetSet && !targetSet.has(msg._id)) return msg;
        const senderId = (msg.sender?._id || msg.sender || '').toString();
        if (senderId === readerId) return msg;

        const prevRead = Array.isArray(msg.readBy) ? msg.readBy : [];
        const prevDeliv = Array.isArray(msg.deliveredTo) ? msg.deliveredTo : [];
        const hasRead = prevRead.some((r) => (r.user?._id || r.user)?.toString() === readerId);
        const hasDeliv = prevDeliv.some((r) => (r.user?._id || r.user)?.toString() === readerId);

        if (hasRead && hasDeliv) return msg;

        return {
          ...msg,
          readBy: hasRead ? prevRead : [...prevRead, { user: readerId, readAt }],
          deliveredTo: hasDeliv
            ? prevDeliv
            : [...prevDeliv, { user: readerId, deliveredAt: readAt }],
        };
      });
    };

    const handleMessageRead = ({ conversationId, readerId, messageIds, readAt }) => {
      if (readerId === currentUser._id.toString()) {
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      }

      if (!conversationId) return;

      if (messageCacheRef.current.has(conversationId)) {
        updateCacheForConversation(conversationId, (prev) => ({
          ...prev,
          messages: applyReadReceipt(prev.messages, readerId, messageIds, readAt),
        }));
      }

      if (conversationId === activeConversationIdRef.current) {
        setMessages((prev) => applyReadReceipt(prev, readerId, messageIds, readAt));
      }
    };

    const handleTypingUpdate = ({ conversationId, userId, userName, isTyping }) => {
      if (!conversationId || !userId || userId === currentUser._id.toString()) return;

      const timerKey = `${conversationId}:${userId}`;
      const prevTimer = typingExpiryTimersRef.current.get(timerKey);
      if (prevTimer) {
        clearTimeout(prevTimer);
        typingExpiryTimersRef.current.delete(timerKey);
      }

      if (!isTyping) {
        clearTypingEntry(conversationId, userId);
        return;
      }

      setTypingByConversation((prev) => {
        const list = prev[conversationId] || [];
        if (list.some((u) => u.userId === userId)) return prev;
        return {
          ...prev,
          [conversationId]: [...list, { userId, userName }],
        };
      });

      const expiryTimer = setTimeout(() => {
        clearTypingEntry(conversationId, userId);
      }, 5000);
      typingExpiryTimersRef.current.set(timerKey, expiryTimer);
    };

    const handlePresenceUpdate = ({ userId, isOnline, lastSeenAt }) => {
      if (!userId) return;
      setConversations((prev) =>
        prev.map((conv) => ({
          ...conv,
          otherParticipant: patchUserPresence(conv.otherParticipant, userId, isOnline, lastSeenAt),
          participants: Array.isArray(conv.participants)
            ? conv.participants.map((p) => patchUserPresence(p, userId, isOnline, lastSeenAt))
            : conv.participants,
        }))
      );
      setFriends((prev) =>
        prev.map((f) => patchUserPresence(f, userId, isOnline, lastSeenAt))
      );
      setIncomingRequests((prev) =>
        prev.map((r) => ({
          ...r,
          sender: patchUserPresence(r.sender, userId, isOnline, lastSeenAt),
        }))
      );
      setOutgoingRequests((prev) =>
        prev.map((r) => ({
          ...r,
          receiver: patchUserPresence(r.receiver, userId, isOnline, lastSeenAt),
        }))
      );
      setUserSearchResults((prev) =>
        prev.map((u) => patchUserPresence(u, userId, isOnline, lastSeenAt))
      );
      patchTabPresence(userId, isOnline, lastSeenAt);
    };

    const handleFriendUpdate = (payload) => {
      if (payload?.actorId === currentUser._id.toString()) return;
      loadFriendsAndRequests(true);
      if (activeTabRef.current === 'discover' && userSearchQueryRef.current.trim()) {
        executeUserSearchRef.current?.(userSearchQueryRef.current);
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('conversation:updated', handleConversationUpdated);
    socket.on('message:delivered', handleMessageDelivered);
    socket.on('message:read', handleMessageRead);
    socket.on('typing:update', handleTypingUpdate);
    socket.on('presence:update', handlePresenceUpdate);
    socket.on('friend:update', handleFriendUpdate);

    const expiryTimers = typingExpiryTimersRef.current;

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('conversation:updated', handleConversationUpdated);
      socket.off('message:delivered', handleMessageDelivered);
      socket.off('message:read', handleMessageRead);
      socket.off('typing:update', handleTypingUpdate);
      socket.off('presence:update', handlePresenceUpdate);
      socket.off('friend:update', handleFriendUpdate);
      expiryTimers.forEach((timer) => clearTimeout(timer));
      expiryTimers.clear();
    };
  }, [
    demoMode,
    socket,
    currentUser?._id,
    loadFriendsAndRequests,
    updateCacheForConversation,
    syncConversations,
    patchTabPresence,
  ]);

  // Debounced user search with monotonic request guard
  const executeUserSearch = useCallback(
    async (rawQuery) => {
      const q = rawQuery.trim();
      const seq = ++searchSeqRef.current;

      if (!q) {
        setUserSearchResults([]);
        setHasSearchedUsers(false);
        return;
      }

      if (demoMode) {
        setSearchingUsers(true);
        setTimeout(() => {
          if (seq !== searchSeqRef.current) return;
          const lower = q.toLowerCase();
          const matched = DEMO_DIRECTORY_USERS.filter(
            (u) =>
              u.name.toLowerCase().includes(lower) ||
              u.email.toLowerCase().includes(lower) ||
              u.username.toLowerCase().includes(lower)
          ).map((u) => {
            const isFriend = demoState.friends.some((f) => f._id === u._id);
            const outReq = demoState.outgoingRequests.find((r) => r.receiver._id === u._id);
            const inReq = demoState.incomingRequests.find((r) => r.sender._id === u._id);

            let relationship = { status: 'none', requestId: null };
            if (isFriend) relationship = { status: 'friends', requestId: null };
            else if (outReq) relationship = { status: 'outgoing_pending', requestId: outReq._id };
            else if (inReq) relationship = { status: 'incoming_pending', requestId: inReq._id };

            return { ...u, relationship };
          });

          setUserSearchResults(matched);
          setHasSearchedUsers(true);
          setSearchingUsers(false);
        }, 200);
        return;
      }

      setSearchingUsers(true);
      try {
        const res = await searchUsers(q);
        if (seq !== searchSeqRef.current) return;
        setUserSearchResults(res.data?.users || []);
        setHasSearchedUsers(true);
      } catch (err) {
        if (seq === searchSeqRef.current) {
          toast.error('User search failed', err.message);
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setSearchingUsers(false);
        }
      }
    },
    [demoMode, demoState, toast]
  );

  useEffect(() => {
    executeUserSearchRef.current = executeUserSearch;
  }, [executeUserSearch]);

  useEffect(() => {
    if (activeTab !== 'discover') return undefined;
    if (!userSearchQuery.trim()) {
      setUserSearchResults([]);
      setHasSearchedUsers(false);
      return undefined;
    }

    const handle = setTimeout(() => {
      executeUserSearch(userSearchQuery);
    }, 280);

    return () => clearTimeout(handle);
  }, [activeTab, userSearchQuery, executeUserSearch]);

  const handleSelectConversation = useCallback(
    (conv) => {
      if (!conv?._id) return;
      openTab(conv);
      clearTabUnread(conv._id);
      setMobileView('chat');

      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c._id === conv._id ? { ...c, unreadCount: 0 } : c
          ),
        }));
        return;
      }

      setConversations((prev) =>
        prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c))
      );

      if (conv.unreadCount > 0) {
        if (socket && isConnected) {
          socket.emit('message:read', { conversationId: conv._id });
        } else {
          markConversationRead(conv._id).catch(() => {});
        }
      }
    },
    [demoMode, openTab, clearTabUnread, socket, isConnected]
  );

  const handleSelectTab = useCallback(
    (tabId) => {
      if (!tabId) return;
      switchTab(tabId);
      clearTabUnread(tabId);
      setMobileView('chat');

      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c._id === tabId ? { ...c, unreadCount: 0 } : c
          ),
        }));
        return;
      }

      const targetConv = conversations.find((c) => c._id === tabId);
      const hadUnread =
        (targetConv?.unreadCount || 0) > 0 || (tabMetaById[tabId]?.unreadCount || 0) > 0;

      setConversations((prev) =>
        prev.map((c) => (c._id === tabId ? { ...c, unreadCount: 0 } : c))
      );

      if (hadUnread) {
        if (socket && isConnected) {
          socket.emit('message:read', { conversationId: tabId });
        } else {
          markConversationRead(tabId).catch(() => {});
        }
      }
    },
    [demoMode, switchTab, clearTabUnread, conversations, tabMetaById, socket, isConnected]
  );

  const handleCloseTab = useCallback(
    (tabId) => {
      closeTab(tabId);
    },
    [closeTab]
  );

  // Open conversation tab when user clicks a live notification toast
  useEffect(() => {
    if (demoMode || !pendingConversationRequest?.conversationId) return;
    const targetId = pendingConversationRequest.conversationId;
    const existing = conversations.find((c) => c._id === targetId);

    if (existing) {
      handleSelectConversation(existing);
      setActiveTab('chats');
      clearPendingConversationRequest();
      return;
    }

    if (conversationsHydrated) {
      fetchConversations()
        .then((res) => {
          const list = res.data?.conversations || [];
          setConversations(list);
          syncConversations(list);
          const found = list.find((c) => c._id === targetId);
          if (found) {
            handleSelectConversation(found);
            setActiveTab('chats');
          }
        })
        .catch(() => {})
        .finally(() => {
          clearPendingConversationRequest();
        });
    }
  }, [
    demoMode,
    pendingConversationRequest,
    conversations,
    conversationsHydrated,
    handleSelectConversation,
    clearPendingConversationRequest,
    syncConversations,
  ]);

  const handleStartChat = useCallback(
    async (person) => {
      if (demoMode) {
        const existing = demoState.conversations.find(
          (c) => c.otherParticipant?._id === person._id
        );

        if (existing) {
          handleSelectConversation(existing);
          setActiveTab('chats');
          return;
        }

        const newConv = {
          _id: `demo-conv-${person._id}`,
          type: 'direct',
          participants: [demoState.user, person],
          otherParticipant: person,
          lastMessage: null,
          lastMessageAt: new Date().toISOString(),
          unreadCount: 0,
        };

        setDemoState((prev) => ({
          ...prev,
          conversations: [newConv, ...prev.conversations],
          messagesByConversation: {
            ...prev.messagesByConversation,
            [newConv._id]: [],
          },
        }));
        openTab(newConv);
        setActiveTab('chats');
        setMobileView('chat');
        toast.info(`Opened chat with ${person.name}`);
        return;
      }

      setBusyKey(`chat-${person._id}`);
      try {
        const res = await openDirectConversation(person._id);
        const conv = res.data?.conversation;
        if (conv) {
          setConversations((prev) => {
            const exists = prev.some((c) => c._id === conv._id);
            return exists ? prev : [conv, ...prev];
          });
          openTab(conv);
          setActiveTab('chats');
          setMobileView('chat');
        }
      } catch (err) {
        toast.error('Could not open chat', err.message);
      } finally {
        setBusyKey('');
      }
    },
    [demoMode, demoState, handleSelectConversation, openTab, toast]
  );

  const handleTypingChange = useCallback(
    (isTyping, targetConvId) => {
      const convId = targetConvId || activeConversationId;
      if (demoMode || !socket || !isConnected || !convId) return;
      socket.emit(isTyping ? 'typing:start' : 'typing:stop', {
        conversationId: convId,
      });
    },
    [demoMode, socket, isConnected, activeConversationId]
  );

  const handleSendMessage = useCallback(
    async (content, replyToId) => {
      const targetConv = activeConversation;
      if (!targetConv) return false;

      if (demoMode) {
        const targetConvId = targetConv._id;
        const peer = targetConv.otherParticipant;
        const existingList = demoState.messagesByConversation[targetConvId] || [];
        const replyObj = replyToId
          ? existingList.find((m) => m._id === replyToId) || null
          : null;

        const newMsg = {
          _id: `demo-msg-${Date.now()}`,
          conversation: targetConvId,
          sender: demoState.user,
          content,
          replyTo: replyObj,
          createdAt: new Date().toISOString(),
          deliveredTo: peer ? [{ user: peer._id }] : [],
          readBy: peer ? [{ user: peer._id }] : [],
        };

        setDemoState((prev) => {
          const updatedMsgs = [...(prev.messagesByConversation[targetConvId] || []), newMsg];
          const updatedConvs = prev.conversations
            .map((c) =>
              c._id === targetConvId
                ? { ...c, lastMessage: newMsg, lastMessageAt: newMsg.createdAt }
                : c
            )
            .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

          return {
            ...prev,
            conversations: updatedConvs,
            messagesByConversation: {
              ...prev.messagesByConversation,
              [targetConvId]: updatedMsgs,
            },
          };
        });

        if (peer) {
          setTimeout(() => {
            const replyText = content.includes('?')
              ? 'Great question! Let me check and get back to you right away 👍'
              : `Got it — thanks for the ping, ${demoState.user.name.split(' ')[0]}! 🩵`;

            const peerReply = {
              _id: `demo-msg-reply-${Date.now()}`,
              conversation: targetConvId,
              sender: peer,
              content: replyText,
              createdAt: new Date().toISOString(),
              readBy: [{ user: demoState.user._id }],
            };

            setDemoState((prev) => {
              const isCurrentlyViewing = activeConversationIdRef.current === targetConvId;
              const updatedMsgs = [
                ...(prev.messagesByConversation[targetConvId] || []),
                peerReply,
              ];
              const updatedConvs = prev.conversations
                .map((c) =>
                  c._id === targetConvId
                    ? {
                        ...c,
                        lastMessage: peerReply,
                        lastMessageAt: peerReply.createdAt,
                        unreadCount: isCurrentlyViewing ? 0 : (c.unreadCount || 0) + 1,
                      }
                    : c
                )
                .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

              return {
                ...prev,
                conversations: updatedConvs,
                messagesByConversation: {
                  ...prev.messagesByConversation,
                  [targetConvId]: updatedMsgs,
                },
              };
            });
          }, 900);
        }

        return true;
      }

      const clientMessageId = createClientMessageId();
      const tempId = `temp-${clientMessageId}`;
      const replyMessage = replyToId
        ? messages.find((m) => m._id === replyToId) || null
        : null;

      const optimisticMsg = {
        _id: tempId,
        clientMessageId,
        conversation: targetConv._id,
        sender: currentUser,
        content,
        replyTo: replyMessage,
        createdAt: new Date().toISOString(),
        deliveredTo: [],
        readBy: [],
        pending: true,
      };

      setMessages((prev) => mergeUniqueMessage(prev, optimisticMsg));
      setSendingMessage(true);

      try {
        let saved = null;

        if (isConnected) {
          const ackRes = await emitWithAck('message:send', {
            conversationId: targetConv._id,
            content,
            clientMessageId,
            ...(replyToId ? { replyTo: replyToId } : {}),
          });
          saved = ackRes?.message || null;
        } else {
          const res = await sendConversationMessage(targetConv._id, {
            content,
            clientMessageId,
            ...(replyToId ? { replyTo: replyToId } : {}),
          });
          saved = res.data?.message || null;
        }

        if (saved) {
          if (activeConversationIdRef.current === targetConv._id) {
            setMessages((prev) => mergeUniqueMessage(prev, saved));
          }
          updateCacheForConversation(targetConv._id, (prev) => {
            const nextMsgs = mergeUniqueMessage(prev.messages, saved);
            return {
              ...prev,
              messages: nextMsgs,
              latestCursor: encodeClientCursor(saved) || prev.latestCursor,
            };
          });
          setConversations((prev) =>
            prev
              .map((c) =>
                c._id === targetConv._id
                  ? {
                      ...c,
                      lastMessage: saved,
                      lastMessageAt: saved.createdAt,
                      unreadCount: 0,
                    }
                  : c
              )
              .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
          );
        }
        return true;
      } catch (err) {
        if (activeConversationIdRef.current === targetConv._id) {
          setMessages((prev) => prev.filter((m) => m._id !== tempId));
        }
        toast.error('Failed to send message', err.message);
        return false;
      } finally {
        setSendingMessage(false);
      }
    },
    [
      activeConversation,
      demoMode,
      demoState,
      messages,
      currentUser,
      isConnected,
      emitWithAck,
      updateCacheForConversation,
      toast,
    ]
  );

  const handleSendMedia = useCallback(
    async ({
      file,
      mediaKind,
      previewUrl,
      content = '',
      replyToId,
      retryTempId = null,
    }) => {
      const targetConv = activeConversation;
      if (!targetConv || !file) return false;

      if (demoMode) {
        const clientMessageId = createClientMessageId();
        const tempId = `temp-${clientMessageId}`;
        const peer = targetConv.otherParticipant;
        const existingList = demoState.messagesByConversation[targetConv._id] || [];
        const replyObj = replyToId
          ? existingList.find((m) => m._id === replyToId) || null
          : null;

        const newMsg = {
          _id: tempId,
          conversation: targetConv._id,
          sender: demoState.user,
          content,
          messageType: mediaKind,
          attachments: [
            {
              mediaId: tempId,
              url: previewUrl,
              mediaKind,
              mimeType: file.type,
              fileName: file.name,
              sizeBytes: file.size,
            },
          ],
          replyTo: replyObj,
          createdAt: new Date().toISOString(),
          deliveredTo: peer ? [{ user: peer._id }] : [],
          readBy: peer ? [{ user: peer._id }] : [],
        };

        setDemoState((prev) => {
          const updatedMsgs = [...(prev.messagesByConversation[targetConv._id] || []), newMsg];
          const updatedConvs = prev.conversations
            .map((c) =>
              c._id === targetConv._id
                ? { ...c, lastMessage: newMsg, lastMessageAt: newMsg.createdAt }
                : c
            )
            .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

          return {
            ...prev,
            conversations: updatedConvs,
            messagesByConversation: {
              ...prev.messagesByConversation,
              [targetConv._id]: updatedMsgs,
            },
          };
        });

        toast.success('Demo media sent', `${file.name} added to demo thread.`);
        return true;
      }

      const clientMessageId = createClientMessageId();
      const tempId = retryTempId || `temp-${clientMessageId}`;
      const replyMessage = replyToId
        ? messages.find((m) => m._id === replyToId) || null
        : null;

      const optimisticMsg = {
        _id: tempId,
        clientMessageId,
        conversation: targetConv._id,
        sender: currentUser,
        content,
        messageType: mediaKind,
        attachments: [
          {
            mediaId: tempId,
            url: previewUrl,
            mediaKind,
            mimeType: file.type,
            fileName: file.name,
            sizeBytes: file.size,
          },
        ],
        replyTo: replyMessage,
        createdAt: new Date().toISOString(),
        deliveredTo: [],
        readBy: [],
        pending: true,
        uploadProgress: 0,
        uploadError: null,
      };

      if (activeConversationIdRef.current === targetConv._id) {
        setMessages((prev) => mergeUniqueMessage(prev, optimisticMsg));
      }
      updateCacheForConversation(targetConv._id, (prev) => ({
        ...prev,
        messages: mergeUniqueMessage(prev.messages, optimisticMsg),
      }));
      failedMediaRef.current.set(tempId, {
        file,
        mediaKind,
        previewUrl,
        content,
        replyToId,
        conversationId: targetConv._id,
      });

      try {
        const res = await uploadConversationMedia(targetConv._id, {
          file,
          content,
          replyTo: replyToId,
          clientMessageId,
          onUploadProgress: (percent) => {
            if (activeConversationIdRef.current === targetConv._id) {
              setMessages((prev) =>
                prev.map((m) =>
                  m._id === tempId ? { ...m, uploadProgress: percent } : m
                )
              );
            }
          },
        });

        const saved = res.data?.message;
        failedMediaRef.current.delete(tempId);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }

        if (saved) {
          if (activeConversationIdRef.current === targetConv._id) {
            setMessages((prev) => mergeUniqueMessage(prev, saved));
          }
          updateCacheForConversation(targetConv._id, (prev) => {
            const nextMsgs = mergeUniqueMessage(prev.messages, saved);
            return {
              ...prev,
              messages: nextMsgs,
              latestCursor: encodeClientCursor(saved) || prev.latestCursor,
            };
          });
          setConversations((prev) =>
            prev
              .map((c) =>
                c._id === targetConv._id
                  ? {
                      ...c,
                      lastMessage: saved,
                      lastMessageAt: saved.createdAt,
                      unreadCount: 0,
                    }
                  : c
              )
              .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
          );
        }
        return true;
      } catch (err) {
        const errorMessage = err?.message || 'Media upload failed. Please retry.';
        const patchFailed = (list) =>
          list.map((m) =>
            m._id === tempId
              ? { ...m, pending: false, uploadProgress: undefined, uploadError: errorMessage }
              : m
          );
        if (activeConversationIdRef.current === targetConv._id) {
          setMessages(patchFailed);
        }
        updateCacheForConversation(targetConv._id, (prev) => ({
          ...prev,
          messages: patchFailed(prev.messages),
        }));
        toast.error('Upload failed', errorMessage);
        return false;
      }
    },
    [
      activeConversation,
      demoMode,
      demoState,
      messages,
      currentUser,
      updateCacheForConversation,
      toast,
    ]
  );

  const handleRetryMediaUpload = useCallback(
    async (failedMessage) => {
      const entry = failedMediaRef.current.get(failedMessage._id);
      if (!entry) {
        toast.error('Cannot retry upload', 'Original file is no longer available.');
        return;
      }

      await handleSendMedia({
        ...entry,
        retryTempId: failedMessage._id,
      });
    },
    [handleSendMedia, toast]
  );

  const handleDismissFailedMessage = useCallback((messageId) => {
    const entry = failedMediaRef.current.get(messageId);
    if (entry?.previewUrl) {
      URL.revokeObjectURL(entry.previewUrl);
    }
    failedMediaRef.current.delete(messageId);
    setMessages((prev) => prev.filter((m) => m._id !== messageId));
  }, []);

  const handleMediaError = useCallback(
    (title, description) => {
      toast.error(title, description);
    },
    [toast]
  );

  const runFriendMutation = useCallback(
    async (key, fn, successTitle) => {
      setBusyKey(key);
      try {
        await fn();
        await loadFriendsAndRequests(true);
        if (activeTab === 'discover' && userSearchQuery.trim()) {
          await executeUserSearch(userSearchQuery);
        }
        toast.success(successTitle);
      } catch (err) {
        toast.error('Action failed', err.message);
      } finally {
        setBusyKey('');
      }
    },
    [activeTab, userSearchQuery, loadFriendsAndRequests, executeUserSearch, toast]
  );

  const handleSendRequest = useCallback(
    (userId, name) => {
      if (demoMode) {
        const target = DEMO_DIRECTORY_USERS.find((u) => u._id === userId);
        if (!target) return;
        const newReq = {
          _id: `demo-req-out-${Date.now()}`,
          sender: demoState.user,
          receiver: target,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          outgoingRequests: [newReq, ...prev.outgoingRequests],
        }));
        setUserSearchResults((prev) =>
          prev.map((u) =>
            u._id === userId
              ? { ...u, relationship: { status: 'outgoing_pending', requestId: newReq._id } }
              : u
          )
        );
        toast.success('Friend request sent', `Invitation sent to ${name}`);
        return;
      }

      runFriendMutation(
        `send-${userId}`,
        () => sendFriendRequest(userId),
        `Friend request sent to ${name}`
      );
    },
    [demoMode, demoState, runFriendMutation, toast]
  );

  const handleAcceptRequest = useCallback(
    (requestId) => {
      if (demoMode) {
        const req = demoState.incomingRequests.find((r) => r._id === requestId);
        if (!req) return;
        setDemoState((prev) => ({
          ...prev,
          incomingRequests: prev.incomingRequests.filter((r) => r._id !== requestId),
          friends: [req.sender, ...prev.friends],
        }));
        toast.success('Friend request accepted', `${req.sender.name} is now your friend.`);
        return;
      }

      runFriendMutation(
        `accept-${requestId}`,
        () => acceptFriendRequest(requestId),
        'Friend request accepted'
      );
    },
    [demoMode, demoState, runFriendMutation, toast]
  );

  const handleRejectRequest = useCallback(
    (requestId) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          incomingRequests: prev.incomingRequests.filter((r) => r._id !== requestId),
        }));
        toast.info('Friend request declined');
        return;
      }

      runFriendMutation(
        `reject-${requestId}`,
        () => rejectFriendRequest(requestId),
        'Friend request declined'
      );
    },
    [demoMode, runFriendMutation, toast]
  );

  const handleCancelRequest = useCallback(
    (requestId) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          outgoingRequests: prev.outgoingRequests.filter((r) => r._id !== requestId),
        }));
        setUserSearchResults((prev) =>
          prev.map((u) =>
            u.relationship?.requestId === requestId
              ? { ...u, relationship: { status: 'none', requestId: null } }
              : u
          )
        );
        toast.info('Friend request cancelled');
        return;
      }

      runFriendMutation(
        `cancel-${requestId}`,
        () => cancelFriendRequest(requestId),
        'Friend request cancelled'
      );
    },
    [demoMode, runFriendMutation, toast]
  );

  const handleRemoveFriend = useCallback(
    (friend) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          friends: prev.friends.filter((f) => f._id !== friend._id),
        }));
        toast.info(`Removed ${friend.name} from friends`);
        return;
      }

      runFriendMutation(
        `remove-${friend._id}`,
        () => removeFriend(friend._id),
        `Removed ${friend.name} from friends`
      );
    },
    [demoMode, runFriendMutation, toast]
  );

  const handleSaveProfile = useCallback(
    async (payload) => {
      if (demoMode) {
        setDemoState((prev) => ({
          ...prev,
          user: { ...prev.user, ...payload },
        }));
        toast.success('Profile updated', 'Your demo profile changes are live.');
        return;
      }

      const res = await updateMyProfile(payload);
      if (res.data?.user) {
        setAuthUser(res.data.user);
      }
      toast.success('Profile updated successfully');
    },
    [demoMode, setAuthUser, toast]
  );

  const handleLogout = useCallback(async () => {
    if (demoMode) {
      toast.info('Exited demo workspace');
      navigate('/login');
      return;
    }

    await logout();
    toast.info('Signed out of PingSpace');
    navigate('/login', { state: { signedOut: true } });
  }, [demoMode, logout, navigate, toast]);

  const handleOpenProfile = useCallback(() => setProfileModalOpen(true), []);
  const handleCloseProfile = useCallback(() => setProfileModalOpen(false), []);
  const handleBackToSidebar = useCallback(() => setMobileView('sidebar'), []);
  const handleOpenFriends = useCallback(() => {
    setActiveTab('friends');
    setMobileView('sidebar');
  }, []);
  const handleOpenDiscover = useCallback(() => {
    setActiveTab('discover');
    setMobileView('sidebar');
  }, []);
  const handleUserSearchSubmit = useCallback(
    () => executeUserSearch(userSearchQuery),
    [executeUserSearch, userSearchQuery]
  );
  const handleOpenNewTabModal = useCallback(() => setNewTabModalOpen(true), []);
  const handleCloseNewTabModal = useCallback(() => setNewTabModalOpen(false), []);
  const handleRefreshMessages = useCallback(() => {
    if (demoMode) {
      toast.info('Demo messages are up to date');
      return;
    }
    fetchInitialOrSyncMessages(activeConversationId, { forceRefresh: true });
  }, [demoMode, activeConversationId, fetchInitialOrSyncMessages, toast]);

  const activeTypingUsers = useMemo(
    () => (activeConversationId ? typingByConversation[activeConversationId] || [] : []),
    [activeConversationId, typingByConversation]
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#EFF6FF] text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      <div
        className={`${
          mobileView === 'sidebar' ? 'flex' : 'hidden'
        } h-full w-full shrink-0 md:flex md:w-auto`}
      >
        <Sidebar
          user={currentUser}
          isDemo={demoMode}
          connectionStatus={connectionStatus}
          width={sidebarWidth}
          minWidth={SIDEBAR_MIN_WIDTH}
          maxWidth={getSidebarMaxWidth()}
          isResizing={isResizingSidebar}
          onResizeStart={handleSidebarResizeStart}
          onResizeReset={handleSidebarResizeReset}
          onResizeKeyDown={handleSidebarResizeKeyDown}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenProfile={handleOpenProfile}
          onLogout={handleLogout}
          conversations={displayedConversations}
          loadingConversations={loadingConversations}
          activeConversationId={activeConversationId}
          typingByConversation={typingByConversation}
          onSelectConversation={handleSelectConversation}
          friends={displayedFriends}
          incomingRequests={displayedIncoming}
          outgoingRequests={displayedOutgoing}
          loadingFriends={loadingFriends}
          busyKey={busyKey}
          onStartChat={handleStartChat}
          onRemoveFriend={handleRemoveFriend}
          onAcceptRequest={handleAcceptRequest}
          onRejectRequest={handleRejectRequest}
          onCancelRequest={handleCancelRequest}
          onSendRequest={handleSendRequest}
          localFilter={localFilter}
          onLocalFilterChange={setLocalFilter}
          userSearchQuery={userSearchQuery}
          onUserSearchQueryChange={setUserSearchQuery}
          onUserSearchSubmit={handleUserSearchSubmit}
          userSearchResults={userSearchResults}
          searchingUsers={searchingUsers}
          hasSearchedUsers={hasSearchedUsers}
        />
      </div>

      <div
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden'
        } h-full min-w-0 flex-1 flex-col md:flex`}
      >
        <ConversationTabBar
          openTabIds={openTabIds}
          activeTabId={activeConversationId}
          tabMetaById={tabMetaById}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onOpenNewTab={handleOpenNewTabModal}
          onBackToSidebar={handleBackToSidebar}
        />

        <div className="flex min-h-0 flex-1 flex-col">
          <ChatWindow
            currentUser={currentUser}
            conversation={activeConversation}
            messages={displayedMessages}
            loadingMessages={loadingMessages}
            hasMoreMessages={!demoMode && hasMoreMessages}
            loadingOlderMessages={loadingOlderMessages}
            sendingMessage={sendingMessage}
            isDemo={demoMode}
            connectionStatus={connectionStatus}
            typingUsers={activeTypingUsers}
            onTypingChange={handleTypingChange}
            onBack={handleBackToSidebar}
            onRefreshMessages={handleRefreshMessages}
            onLoadOlderMessages={loadOlderMessages}
            onSendMessage={handleSendMessage}
            onSendMedia={handleSendMedia}
            onRetryMediaUpload={handleRetryMediaUpload}
            onDismissFailedMessage={handleDismissFailedMessage}
            onMediaError={handleMediaError}
            tabDraft={activeConversationId ? draftsByTab[activeConversationId] || '' : ''}
            onTabDraftChange={setTabDraft}
            tabReplyTo={activeConversationId ? replyToByTab[activeConversationId] || null : null}
            onTabReplyToChange={setTabReplyTo}
            tabStagedMedia={
              activeConversationId ? stagedMediaByTab[activeConversationId] || null : null
            }
            onTabStagedMediaChange={setTabStagedMedia}
            savedScrollState={
              activeConversationId ? getTabScrollState(activeConversationId) : null
            }
            onSaveScrollState={setTabScrollState}
            onOpenNewTab={handleOpenNewTabModal}
            conversationsCount={displayedConversations.length}
            friendsCount={displayedFriends.length}
            incomingCount={displayedIncoming.length}
            onOpenFriends={handleOpenFriends}
            onOpenDiscover={handleOpenDiscover}
          />
        </div>
      </div>

      <NewTabModal
        open={newTabModalOpen}
        friends={displayedFriends}
        conversations={displayedConversations}
        openTabIds={openTabIds}
        busyKey={busyKey}
        onClose={handleCloseNewTabModal}
        onSelectFriend={handleStartChat}
        onSelectConversation={handleSelectConversation}
        onOpenDiscover={handleOpenDiscover}
      />

      <ProfileModal
        open={profileModalOpen}
        user={currentUser}
        onClose={handleCloseProfile}
        onSave={handleSaveProfile}
      />
    </div>
  );
};

export default MessagingDashboard;
