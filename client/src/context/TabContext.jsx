import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TabContext } from '@/context/contexts';

const STORAGE_PREFIX = 'pingspace_tabs_v1_';

const sanitizeTabMeta = (conv) => {
  if (!conv?._id) return null;
  const peer = conv.otherParticipant
    ? {
        _id: conv.otherParticipant._id,
        name: conv.otherParticipant.name || '',
        username: conv.otherParticipant.username || '',
        profilePicture: conv.otherParticipant.profilePicture || '',
        isOnline: Boolean(conv.otherParticipant.isOnline),
        lastSeenAt: conv.otherParticipant.lastSeenAt || null,
      }
    : null;

  return {
    _id: conv._id,
    type: conv.type || 'direct',
    name: conv.name || '',
    otherParticipant: peer,
    unreadCount: typeof conv.unreadCount === 'number' ? conv.unreadCount : 0,
    lastMessageAt: conv.lastMessageAt || null,
  };
};

const readPersistedTabs = (scopeKey) => {
  if (!scopeKey || typeof window === 'undefined') {
    return { openTabIds: [], activeTabId: null, tabMetaById: {} };
  }

  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${scopeKey}`);
    if (!raw) return { openTabIds: [], activeTabId: null, tabMetaById: {} };

    const parsed = JSON.parse(raw);
    const rawIds = Array.isArray(parsed?.openTabIds) ? parsed.openTabIds : [];
    const openTabIds = [...new Set(rawIds.filter((id) => typeof id === 'string' && id.trim()))];
    const tabMetaById = {};

    if (parsed?.tabMetaById && typeof parsed.tabMetaById === 'object') {
      for (const id of openTabIds) {
        const cleaned = sanitizeTabMeta(parsed.tabMetaById[id]);
        if (cleaned) {
          tabMetaById[id] = cleaned;
        }
      }
    }

    const activeTabId =
      typeof parsed?.activeTabId === 'string' && openTabIds.includes(parsed.activeTabId)
        ? parsed.activeTabId
        : openTabIds[0] || null;

    return { openTabIds, activeTabId, tabMetaById };
  } catch {
    return { openTabIds: [], activeTabId: null, tabMetaById: {} };
  }
};

const writePersistedTabs = (scopeKey, { openTabIds, activeTabId, tabMetaById }) => {
  if (!scopeKey || typeof window === 'undefined') return;
  try {
    const compactMeta = {};
    for (const id of openTabIds) {
      if (tabMetaById[id]) {
        compactMeta[id] = sanitizeTabMeta(tabMetaById[id]);
      }
    }
    window.sessionStorage.setItem(
      `${STORAGE_PREFIX}${scopeKey}`,
      JSON.stringify({
        openTabIds,
        activeTabId,
        tabMetaById: compactMeta,
      })
    );
  } catch {
    // Ignore storage quota or private-browsing errors
  }
};

export const TabProvider = ({ children }) => {
  const [scopeKey, setScopeKey] = useState(null);
  const [openTabIds, setOpenTabIds] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [tabMetaById, setTabMetaById] = useState({});

  // Isolated per-tab UI state (kept in memory without polluting sessionStorage)
  const [draftsByTab, setDraftsByTab] = useState({});
  const [replyToByTab, setReplyToByTab] = useState({});
  const [stagedMediaByTab, setStagedMediaByTab] = useState({});
  const scrollStateByTabRef = useRef({});
  const stagedMediaRef = useRef({});
  const [pendingConversationRequest, setPendingConversationRequest] = useState(null);

  useEffect(() => {
    stagedMediaRef.current = stagedMediaByTab;
  }, [stagedMediaByTab]);

  useEffect(
    () => () => {
      Object.values(stagedMediaRef.current).forEach((entry) => {
        if (entry?.previewUrl) {
          URL.revokeObjectURL(entry.previewUrl);
        }
      });
    },
    []
  );

  const activateScope = useCallback((nextScope) => {
    setScopeKey((prevScope) => {
      if (prevScope === nextScope) return prevScope;

      Object.values(stagedMediaRef.current).forEach((entry) => {
        if (entry?.previewUrl) {
          URL.revokeObjectURL(entry.previewUrl);
        }
      });
      scrollStateByTabRef.current = {};
      setDraftsByTab({});
      setReplyToByTab({});
      setStagedMediaByTab({});

      if (!nextScope) {
        setOpenTabIds([]);
        setActiveTabId(null);
        setTabMetaById({});
        return null;
      }

      const restored = readPersistedTabs(nextScope);
      setOpenTabIds(restored.openTabIds);
      setActiveTabId(restored.activeTabId);
      setTabMetaById(restored.tabMetaById);
      return nextScope;
    });
  }, []);

  useEffect(() => {
    if (!scopeKey) return;
    writePersistedTabs(scopeKey, { openTabIds, activeTabId, tabMetaById });
  }, [scopeKey, openTabIds, activeTabId, tabMetaById]);

  const openTab = useCallback((conversation, { activate = true } = {}) => {
    if (!conversation?._id) return;
    const convId = conversation._id;
    const cleanedMeta = sanitizeTabMeta(conversation);

    setOpenTabIds((prev) => (prev.includes(convId) ? prev : [...prev, convId]));
    if (cleanedMeta) {
      setTabMetaById((prev) => ({
        ...prev,
        [convId]: cleanedMeta,
      }));
    }
    if (activate) {
      setActiveTabId(convId);
    }
  }, []);

  const switchTab = useCallback((conversationId) => {
    if (!conversationId) return;
    setOpenTabIds((prev) => {
      if (!prev.includes(conversationId)) return prev;
      setActiveTabId(conversationId);
      return prev;
    });
  }, []);

  const closeTab = useCallback((conversationId) => {
    if (!conversationId) return;

    setOpenTabIds((prev) => {
      const idx = prev.indexOf(conversationId);
      if (idx === -1) return prev;
      const nextIds = prev.filter((id) => id !== conversationId);

      setActiveTabId((currentActive) => {
        if (currentActive !== conversationId) return currentActive;
        if (nextIds.length === 0) return null;
        return nextIds[Math.min(idx, nextIds.length - 1)];
      });

      return nextIds;
    });

    setTabMetaById((prev) => {
      if (!(conversationId in prev)) return prev;
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });

    setDraftsByTab((prev) => {
      if (!(conversationId in prev)) return prev;
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });

    setReplyToByTab((prev) => {
      if (!(conversationId in prev)) return prev;
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });

    setStagedMediaByTab((prev) => {
      const existing = prev[conversationId];
      if (!existing) return prev;
      if (existing.previewUrl) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });

    delete scrollStateByTabRef.current[conversationId];
  }, []);

  const syncConversations = useCallback((conversationsList, { pruneMissing = false } = {}) => {
    if (!Array.isArray(conversationsList)) return;

    const byId = new Map();
    for (const conv of conversationsList) {
      if (conv?._id) {
        byId.set(conv._id, conv);
      }
    }

    if (pruneMissing) {
      setOpenTabIds((prevIds) => {
        const filtered = prevIds.filter((id) => byId.has(id));
        if (filtered.length === prevIds.length) return prevIds;
        setActiveTabId((curr) =>
          curr && filtered.includes(curr) ? curr : filtered[0] || null
        );
        return filtered;
      });
    }

    setTabMetaById((prev) => {
      let changed = false;
      const next = { ...prev };

      for (const id of Object.keys(next)) {
        const latest = byId.get(id);
        if (latest) {
          const cleaned = sanitizeTabMeta(latest);
          const existing = next[id];
          if (
            existing?.unreadCount !== cleaned.unreadCount ||
            existing?.otherParticipant?.isOnline !== cleaned.otherParticipant?.isOnline ||
            existing?.otherParticipant?.profilePicture !==
              cleaned.otherParticipant?.profilePicture ||
            existing?.otherParticipant?.name !== cleaned.otherParticipant?.name ||
            existing?.lastMessageAt !== cleaned.lastMessageAt
          ) {
            next[id] = cleaned;
            changed = true;
          }
        }
      }

      return changed ? next : prev;
    });
  }, []);

  const patchTabPresence = useCallback((userId, isOnline, lastSeenAt) => {
    if (!userId) return;
    setTabMetaById((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [tabId, meta] of Object.entries(next)) {
        if (meta?.otherParticipant?._id?.toString() === userId) {
          next[tabId] = {
            ...meta,
            otherParticipant: {
              ...meta.otherParticipant,
              isOnline,
              lastSeenAt,
            },
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const clearTabUnread = useCallback((conversationId) => {
    if (!conversationId) return;
    setTabMetaById((prev) => {
      const existing = prev[conversationId];
      if (!existing || existing.unreadCount === 0) return prev;
      return {
        ...prev,
        [conversationId]: { ...existing, unreadCount: 0 },
      };
    });
  }, []);

  const setTabDraft = useCallback((conversationId, text) => {
    if (!conversationId) return;
    setDraftsByTab((prev) => {
      if ((prev[conversationId] || '') === text) return prev;
      if (!text) {
        if (!(conversationId in prev)) return prev;
        const next = { ...prev };
        delete next[conversationId];
        return next;
      }
      return { ...prev, [conversationId]: text };
    });
  }, []);

  const setTabReplyTo = useCallback((conversationId, message) => {
    if (!conversationId) return;
    setReplyToByTab((prev) => {
      if (!message) {
        if (!(conversationId in prev)) return prev;
        const next = { ...prev };
        delete next[conversationId];
        return next;
      }
      return { ...prev, [conversationId]: message };
    });
  }, []);

  const setTabStagedMedia = useCallback((conversationId, media, { revokePrevious = true } = {}) => {
    if (!conversationId) return;
    setStagedMediaByTab((prev) => {
      const previous = prev[conversationId];
      if (
        revokePrevious &&
        previous?.previewUrl &&
        previous.previewUrl !== media?.previewUrl
      ) {
        URL.revokeObjectURL(previous.previewUrl);
      }
      if (!media) {
        if (!(conversationId in prev)) return prev;
        const next = { ...prev };
        delete next[conversationId];
        return next;
      }
      return { ...prev, [conversationId]: media };
    });
  }, []);

  const setTabScrollState = useCallback((conversationId, scrollTop, isAtBottom) => {
    if (!conversationId) return;
    scrollStateByTabRef.current[conversationId] = {
      scrollTop,
      isAtBottom: Boolean(isAtBottom),
    };
  }, []);

  const getTabScrollState = useCallback(
    (conversationId) => scrollStateByTabRef.current[conversationId] || null,
    []
  );

  const requestOpenConversation = useCallback((conversationId) => {
    if (!conversationId) return;
    setPendingConversationRequest({ conversationId, requestedAt: Date.now() });
  }, []);

  const clearPendingConversationRequest = useCallback(() => {
    setPendingConversationRequest(null);
  }, []);

  const value = useMemo(
    () => ({
      openTabIds,
      activeTabId,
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
      requestOpenConversation,
      clearPendingConversationRequest,
    }),
    [
      openTabIds,
      activeTabId,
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
      requestOpenConversation,
      clearPendingConversationRequest,
    ]
  );

  return <TabContext.Provider value={value}>{children}</TabContext.Provider>;
};
