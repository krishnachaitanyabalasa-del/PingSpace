import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchConversationMessages,
  fetchConversations,
  openDirectConversation,
  sendConversationMessage,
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
import ProfileModal from '@/components/messaging/ProfileModal';
import Sidebar from '@/components/messaging/Sidebar';
import {
  createInitialDemoState,
  DEMO_DIRECTORY_USERS,
} from '@/data/demoWorkspaceData';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useToast } from '@/hooks/useToast';

const createClientMessageId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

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

const patchUserPresence = (userObj, targetUserId, isOnline, lastSeenAt) => {
  if (!userObj || userObj._id?.toString() !== targetUserId) return userObj;
  return { ...userObj, isOnline, lastSeenAt };
};

const MessagingDashboard = ({ demoMode = false, initialTab = 'chats' }) => {
  const { user: authUser, setUser: setAuthUser, logout } = useAuth();
  const { socket, isConnected, connectionStatus, emitWithAck, setActiveChatView } = useSocket();
  const navigate = useNavigate();
  const toast = useToast();

  const [demoState, setDemoState] = useState(() =>
    demoMode ? createInitialDemoState() : null
  );
  const currentUser = demoMode ? demoState.user : authUser;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [mobileView, setMobileView] = useState('sidebar');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(!demoMode);
  const [activeConversationId, setActiveConversationId] = useState(
    demoMode ? 'demo-conv-1' : null
  );

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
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

  const demoNoticeShownRef = useRef(false);
  const activeConversationIdRef = useRef(activeConversationId);
  const activeTabRef = useRef(activeTab);
  const mobileViewRef = useRef(mobileView);
  const userSearchQueryRef = useRef(userSearchQuery);
  const executeUserSearchRef = useRef(null);
  const typingExpiryTimersRef = useRef(new Map());
  const wasDisconnectedRef = useRef(false);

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

  const displayedConversations = demoMode ? demoState.conversations : conversations;
  const displayedFriends = demoMode ? demoState.friends : friends;
  const displayedIncoming = demoMode ? demoState.incomingRequests : incomingRequests;
  const displayedOutgoing = demoMode ? demoState.outgoingRequests : outgoingRequests;

  const activeConversation =
    displayedConversations.find((c) => c._id === activeConversationId) || null;

  const displayedMessages = demoMode
    ? demoState.messagesByConversation[activeConversationId] || []
    : messages;

  const loadConversations = useCallback(
    async (silent = false) => {
      if (demoMode) return;
      if (!silent) setLoadingConversations(true);
      try {
        const res = await fetchConversations();
        setConversations(res.data?.conversations || []);
      } catch (err) {
        if (!silent) {
          toast.error('Failed to load conversations', err.message);
        }
      } finally {
        if (!silent) setLoadingConversations(false);
      }
    },
    [demoMode, toast]
  );

  const loadFriendsAndRequests = useCallback(
    async (silent = false) => {
      if (demoMode) return;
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
        if (!silent) setLoadingFriends(false);
      }
    },
    [demoMode, toast]
  );

  const loadMessages = useCallback(
    async (conversationId, silent = false) => {
      if (demoMode || !conversationId) return;
      if (!silent) setLoadingMessages(true);
      try {
        const res = await fetchConversationMessages(conversationId);
        setMessages(res.data?.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      } catch (err) {
        if (!silent) {
          toast.error('Unable to load messages', err.message);
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [demoMode, toast]
  );

  useEffect(() => {
    if (!demoMode) {
      loadConversations();
      loadFriendsAndRequests();
    }
  }, [demoMode, loadConversations, loadFriendsAndRequests]);

  useEffect(() => {
    if (!demoMode && activeConversationId) {
      loadMessages(activeConversationId);
    } else if (!activeConversationId) {
      setMessages([]);
    }
  }, [demoMode, activeConversationId, loadMessages]);

  // Sync missed updates whenever socket reconnects after dropping
  useEffect(() => {
    if (demoMode) return;
    if (connectionStatus === 'reconnecting' || connectionStatus === 'disconnected') {
      wasDisconnectedRef.current = true;
      return;
    }
    if (connectionStatus === 'connected' && wasDisconnectedRef.current) {
      wasDisconnectedRef.current = false;
      loadConversations(true);
      loadFriendsAndRequests(true);
      if (activeConversationIdRef.current) {
        loadMessages(activeConversationIdRef.current, true);
      }
    }
  }, [demoMode, connectionStatus, loadConversations, loadFriendsAndRequests, loadMessages]);

  // Join and leave active Socket.IO conversation room (automatically re-joins on reconnect)
  useEffect(() => {
    if (demoMode || !socket || !isConnected || !activeConversationId) {
      return undefined;
    }

    socket.emit('conversation:join', { conversationId: activeConversationId });

    return () => {
      socket.emit('conversation:leave', { conversationId: activeConversationId });
    };
  }, [demoMode, socket, isConnected, activeConversationId]);

  // Mark active conversation read when user returns to browser tab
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

  // Real-time Socket.IO event subscriptions with full cleanup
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
      setConversations((prev) => {
        const normalized = isChatCurrentlyVisible(conversation._id)
          ? { ...conversation, unreadCount: 0 }
          : conversation;
        const remaining = prev.filter((c) => c._id !== conversation._id);
        return [normalized, ...remaining].sort(
          (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
        );
      });
    };

    const handleMessageDelivered = ({ conversationId, recipientId, messageIds, deliveredAt }) => {
      if (!conversationId || conversationId !== activeConversationIdRef.current) return;
      const targetSet = Array.isArray(messageIds) ? new Set(messageIds) : null;

      setMessages((prev) =>
        prev.map((msg) => {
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
        })
      );
    };

    const handleMessageRead = ({ conversationId, readerId, messageIds, readAt }) => {
      if (readerId === currentUser._id.toString()) {
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      }

      if (!conversationId || conversationId !== activeConversationIdRef.current) return;
      const targetSet = Array.isArray(messageIds) && messageIds.length > 0 ? new Set(messageIds) : null;

      setMessages((prev) =>
        prev.map((msg) => {
          if (targetSet && !targetSet.has(msg._id)) return msg;
          const senderId = (msg.sender?._id || msg.sender || '').toString();
          if (senderId === readerId) return msg;

          const prevRead = Array.isArray(msg.readBy) ? msg.readBy : [];
          const prevDeliv = Array.isArray(msg.deliveredTo) ? msg.deliveredTo : [];
          const hasRead = prevRead.some(
            (r) => (r.user?._id || r.user)?.toString() === readerId
          );
          const hasDeliv = prevDeliv.some(
            (r) => (r.user?._id || r.user)?.toString() === readerId
          );

          if (hasRead && hasDeliv) return msg;

          return {
            ...msg,
            readBy: hasRead ? prevRead : [...prevRead, { user: readerId, readAt }],
            deliveredTo: hasDeliv
              ? prevDeliv
              : [...prevDeliv, { user: readerId, deliveredAt: readAt }],
          };
        })
      );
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
  }, [demoMode, socket, currentUser?._id, loadFriendsAndRequests]);

  // Debounced user search
  const executeUserSearch = useCallback(
    async (rawQuery) => {
      const q = rawQuery.trim();
      if (!q) {
        setUserSearchResults([]);
        setHasSearchedUsers(false);
        return;
      }

      if (demoMode) {
        setSearchingUsers(true);
        setTimeout(() => {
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
        setUserSearchResults(res.data?.users || []);
        setHasSearchedUsers(true);
      } catch (err) {
        toast.error('User search failed', err.message);
      } finally {
        setSearchingUsers(false);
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

  const handleSelectConversation = (conv) => {
    setActiveConversationId(conv._id);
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
    if (socket && isConnected && conv.unreadCount > 0) {
      socket.emit('message:read', { conversationId: conv._id });
    }
  };

  const handleStartChat = async (person) => {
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
      setActiveConversationId(newConv._id);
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
        setActiveConversationId(conv._id);
        setActiveTab('chats');
        setMobileView('chat');
      }
    } catch (err) {
      toast.error('Could not open chat', err.message);
    } finally {
      setBusyKey('');
    }
  };

  const handleTypingChange = useCallback(
    (isTyping) => {
      if (demoMode || !socket || !isConnected || !activeConversationId) return;
      socket.emit(isTyping ? 'typing:start' : 'typing:stop', {
        conversationId: activeConversationId,
      });
    },
    [demoMode, socket, isConnected, activeConversationId]
  );

  const handleSendMessage = async (content, replyToId) => {
    if (!activeConversation) return false;

    if (demoMode) {
      const targetConvId = activeConversation._id;
      const peer = activeConversation.otherParticipant;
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
            const updatedMsgs = [
              ...(prev.messagesByConversation[targetConvId] || []),
              peerReply,
            ];
            const updatedConvs = prev.conversations
              .map((c) =>
                c._id === targetConvId
                  ? { ...c, lastMessage: peerReply, lastMessageAt: peerReply.createdAt }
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
      conversation: activeConversation._id,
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
          conversationId: activeConversation._id,
          content,
          clientMessageId,
          ...(replyToId ? { replyTo: replyToId } : {}),
        });
        saved = ackRes?.message || null;
      } else {
        const res = await sendConversationMessage(activeConversation._id, {
          content,
          clientMessageId,
          ...(replyToId ? { replyTo: replyToId } : {}),
        });
        saved = res.data?.message || null;
      }

      if (saved) {
        setMessages((prev) => mergeUniqueMessage(prev, saved));
        setConversations((prev) =>
          prev
            .map((c) =>
              c._id === activeConversation._id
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
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      toast.error('Failed to send message', err.message);
      return false;
    } finally {
      setSendingMessage(false);
    }
  };

  const runFriendMutation = async (key, fn, successTitle) => {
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
  };

  const handleSendRequest = (userId, name) => {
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
  };

  const handleAcceptRequest = (requestId) => {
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
  };

  const handleRejectRequest = (requestId) => {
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
  };

  const handleCancelRequest = (requestId) => {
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
  };

  const handleRemoveFriend = (friend) => {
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
  };

  const handleSaveProfile = async (payload) => {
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
  };

  const handleLogout = async () => {
    if (demoMode) {
      toast.info('Exited demo workspace');
      navigate('/login');
      return;
    }

    await logout();
    toast.info('Signed out of PingSpace');
    navigate('/login');
  };

  const activeTypingUsers = activeConversationId
    ? typingByConversation[activeConversationId] || []
    : [];

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#EFF6FF] text-slate-900">
      <div
        className={`${
          mobileView === 'sidebar' ? 'flex' : 'hidden'
        } h-full w-full md:flex md:w-auto`}
      >
        <Sidebar
          user={currentUser}
          isDemo={demoMode}
          connectionStatus={connectionStatus}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenProfile={() => setProfileModalOpen(true)}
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
          onUserSearchSubmit={() => executeUserSearch(userSearchQuery)}
          userSearchResults={userSearchResults}
          searchingUsers={searchingUsers}
          hasSearchedUsers={hasSearchedUsers}
        />
      </div>

      <div
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden'
        } h-full min-w-0 flex-1 md:flex`}
      >
        <ChatWindow
          currentUser={currentUser}
          conversation={activeConversation}
          messages={displayedMessages}
          loadingMessages={loadingMessages}
          sendingMessage={sendingMessage}
          isDemo={demoMode}
          connectionStatus={connectionStatus}
          typingUsers={activeTypingUsers}
          onTypingChange={handleTypingChange}
          onBack={() => setMobileView('sidebar')}
          onRefreshMessages={() =>
            demoMode
              ? toast.info('Demo messages are up to date')
              : loadMessages(activeConversationId)
          }
          onSendMessage={handleSendMessage}
          conversationsCount={displayedConversations.length}
          friendsCount={displayedFriends.length}
          incomingCount={displayedIncoming.length}
          onOpenFriends={() => {
            setActiveTab('friends');
            setMobileView('sidebar');
          }}
          onOpenDiscover={() => {
            setActiveTab('discover');
            setMobileView('sidebar');
          }}
        />
      </div>

      <ProfileModal
        open={profileModalOpen}
        user={currentUser}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />
    </div>
  );
};

export default MessagingDashboard;
