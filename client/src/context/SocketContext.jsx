import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { getAccessToken, refreshAccessToken } from '@/api/authSession';
import { SocketContext } from '@/context/contexts';
import { useAuth } from '@/hooks/useAuth';
import { useTabs } from '@/hooks/useTabs';
import { useToast } from '@/hooks/useToast';

const formatPreview = (message) => {
  const clean = (message?.content || '').trim();
  if (clean) {
    return clean.length > 85 ? `${clean.slice(0, 82)}...` : clean;
  }
  if (message?.messageType === 'image') return 'Sent a photo';
  if (message?.messageType === 'video') return 'Sent a video';
  if (message?.messageType === 'audio') return 'Sent a voice message';
  return 'Sent a new message';
};

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { requestOpenConversation } = useTabs();
  const navigate = useNavigate();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [rawStatus, setRawStatus] = useState('disconnected');
  const [isBrowserOnline, setIsBrowserOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const activeSocketRef = useRef(null);
  const activeChatRef = useRef({ conversationId: null, isViewingChat: false });
  const notifiedMessageIdsRef = useRef(new Set());
  const userIdRef = useRef(null);
  const toastRef = useRef(toast);
  const openConvRef = useRef(requestOpenConversation);
  const navigateRef = useRef(navigate);

  useEffect(() => {
    userIdRef.current = user?._id ? user._id.toString() : null;
  }, [user?._id]);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  useEffect(() => {
    openConvRef.current = requestOpenConversation;
  }, [requestOpenConversation]);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  const setActiveChatView = useCallback(({ conversationId = null, isViewingChat = false } = {}) => {
    activeChatRef.current = { conversationId, isViewingChat };
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsBrowserOnline(true);
      const current = activeSocketRef.current;
      if (current && !current.connected) {
        setRawStatus('reconnecting');
        current.connect();
      }
    };

    const handleOffline = () => {
      setIsBrowserOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      if (activeSocketRef.current) {
        activeSocketRef.current.removeAllListeners();
        activeSocketRef.current.io.off();
        activeSocketRef.current.disconnect();
        activeSocketRef.current = null;
      }
      notifiedMessageIdsRef.current.clear();
      setSocket(null);
      setRawStatus('disconnected');
      return undefined;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    setRawStatus('connecting');

    const instance = io(socketUrl, {
      withCredentials: true,
      auth: (cb) => cb({ token: getAccessToken() }),
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      timeout: 10000,
      autoConnect: true,
    });

    activeSocketRef.current = instance;
    setSocket(instance);

    let refreshingSocketAuth = false;

    const handleConnect = () => {
      refreshingSocketAuth = false;
      setRawStatus('connected');
    };

    const handleDisconnect = () => {
      setRawStatus('disconnected');
    };

    const handleReconnectAttempt = () => {
      setRawStatus('reconnecting');
    };

    const handleReconnect = () => {
      refreshingSocketAuth = false;
      setRawStatus('connected');
    };

    const handleConnectError = async (err) => {
      const msg = err?.message || '';
      const isAuthError =
        msg === 'TOKEN_EXPIRED' ||
        msg === 'AUTH_REQUIRED' ||
        msg === 'INVALID_TOKEN' ||
        msg === 'SESSION_REVOKED';

      if (isAuthError && !refreshingSocketAuth) {
        refreshingSocketAuth = true;
        setRawStatus('reconnecting');
        try {
          await refreshAccessToken();
          if (activeSocketRef.current === instance && !instance.connected) {
            instance.connect();
          }
        } catch {
          setRawStatus('disconnected');
        } finally {
          refreshingSocketAuth = false;
        }
        return;
      }

      setRawStatus((prev) => (prev === 'connected' ? 'reconnecting' : 'disconnected'));
    };

    const handleFriendNotification = (payload) => {
      if (!payload) return;
      const currentUserId = userIdRef.current;
      if (currentUserId && payload.actorId === currentUserId) return;

      if (payload.action === 'request_received') {
        const senderName = payload.fromUserName || payload.request?.sender?.name || 'Someone';
        toastRef.current.info('New friend request', `${senderName} sent you a friend request.`);
      } else if (payload.action === 'request_accepted') {
        const accepterName = payload.byUserName || payload.friend?.name || 'Your contact';
        toastRef.current.success(
          'Friend request accepted',
          `${accepterName} accepted your friend request.`
        );
      } else if (payload.action === 'request_rejected') {
        const declinerName =
          payload.byUserName || payload.request?.receiver?.name || 'A user';
        toastRef.current.warning(
          'Friend request declined',
          `${declinerName} declined your friend request.`
        );
      }
    };

    const handleMessageNotification = ({ conversationId, message }) => {
      if (!message || !conversationId) return;
      const currentUserId = userIdRef.current;
      const senderId = (message.sender?._id || message.sender || '').toString();

      if (!senderId || (currentUserId && senderId === currentUserId)) {
        return;
      }

      if (message._id) {
        if (notifiedMessageIdsRef.current.has(message._id)) return;
        notifiedMessageIdsRef.current.add(message._id);
        if (notifiedMessageIdsRef.current.size > 200) {
          const oldest = notifiedMessageIdsRef.current.values().next().value;
          notifiedMessageIdsRef.current.delete(oldest);
        }
      }

      const { conversationId: openConvId, isViewingChat } = activeChatRef.current;
      const isActivelyViewing =
        isViewingChat &&
        openConvId === conversationId &&
        document.visibilityState === 'visible';

      if (isActivelyViewing) {
        return;
      }

      const senderName = message.sender?.name || 'New message';
      toastRef.current.info(`Message from ${senderName}`, formatPreview(message), {
        actionLabel: 'Open chat',
        onAction: () => {
          openConvRef.current(conversationId);
          navigateRef.current('/');
        },
      });
    };

    instance.on('connect', handleConnect);
    instance.on('disconnect', handleDisconnect);
    instance.on('connect_error', handleConnectError);
    instance.on('friend:update', handleFriendNotification);
    instance.on('message:new', handleMessageNotification);
    instance.io.on('reconnect_attempt', handleReconnectAttempt);
    instance.io.on('reconnect', handleReconnect);

    return () => {
      instance.off('connect', handleConnect);
      instance.off('disconnect', handleDisconnect);
      instance.off('connect_error', handleConnectError);
      instance.off('friend:update', handleFriendNotification);
      instance.off('message:new', handleMessageNotification);
      instance.io.off('reconnect_attempt', handleReconnectAttempt);
      instance.io.off('reconnect', handleReconnect);
      instance.removeAllListeners();
      instance.disconnect();
      if (activeSocketRef.current === instance) {
        activeSocketRef.current = null;
      }
      setSocket(null);
      setRawStatus('disconnected');
    };
  }, [isAuthenticated, user?._id]);

  const emitWithAck = useCallback(
    (event, payload, timeoutMs = 8000) =>
      new Promise((resolve, reject) => {
        const current = activeSocketRef.current;
        if (!current || !current.connected) {
          reject(new Error('Real-time socket is not connected'));
          return;
        }

        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('Socket acknowledgement timed out'));
          }
        }, timeoutMs);

        current.emit(event, payload, (response) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (response?.ok === false) {
            reject(new Error(response.message || 'Socket request failed'));
            return;
          }
          resolve(response);
        });
      }),
    []
  );

  const connectionStatus = !isBrowserOnline ? 'offline' : rawStatus;

  const value = useMemo(
    () => ({
      socket,
      connectionStatus,
      isBrowserOnline,
      isConnected: connectionStatus === 'connected',
      emitWithAck,
      setActiveChatView,
    }),
    [socket, connectionStatus, isBrowserOnline, emitWithAck, setActiveChatView]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
