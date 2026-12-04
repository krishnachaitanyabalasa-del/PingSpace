import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';

const SocketContext = createContext(null);

const formatPreview = (text = '') => {
  const clean = text.trim();
  if (!clean) return 'Sent a new message';
  return clean.length > 85 ? `${clean.slice(0, 82)}...` : clean;
};

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  const activeSocketRef = useRef(null);
  const activeChatRef = useRef({ conversationId: null, isViewingChat: false });
  const notifiedMessageIdsRef = useRef(new Set());
  const userIdRef = useRef(null);
  const toastRef = useRef(toast);

  useEffect(() => {
    userIdRef.current = user?._id ? user._id.toString() : null;
  }, [user?._id]);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const setActiveChatView = useCallback(({ conversationId = null, isViewingChat = false } = {}) => {
    activeChatRef.current = { conversationId, isViewingChat };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      if (activeSocketRef.current) {
        activeSocketRef.current.removeAllListeners();
        activeSocketRef.current.disconnect();
        activeSocketRef.current = null;
      }
      notifiedMessageIdsRef.current.clear();
      setSocket(null);
      setConnectionStatus('disconnected');
      return undefined;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    setConnectionStatus('connecting');

    const instance = io(socketUrl, {
      withCredentials: true,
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

    const handleConnect = () => {
      setConnectionStatus('connected');
    };

    const handleDisconnect = () => {
      setConnectionStatus('disconnected');
    };

    const handleReconnectAttempt = () => {
      setConnectionStatus('reconnecting');
    };

    const handleReconnect = () => {
      setConnectionStatus('connected');
    };

    const handleConnectError = () => {
      setConnectionStatus((prev) => (prev === 'connected' ? 'reconnecting' : 'disconnected'));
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

      // Never notify users about their own messages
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
      toastRef.current.info(`Message from ${senderName}`, formatPreview(message.content));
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
      setConnectionStatus('disconnected');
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

  const value = useMemo(
    () => ({
      socket,
      connectionStatus,
      isConnected: connectionStatus === 'connected',
      emitWithAck,
      setActiveChatView,
    }),
    [socket, connectionStatus, emitWithAck, setActiveChatView]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export default SocketContext;
