import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ToastContainer from '@/components/ToastContainer';
import { ToastContext } from '@/context/contexts';

const DEFAULT_DURATION_MS = 4200;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    ({
      type = 'info',
      title,
      description = '',
      duration = DEFAULT_DURATION_MS,
      actionLabel = '',
      onAction = null,
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, type, title, description, actionLabel, onAction },
      ]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const toast = useMemo(
    () => ({
      show: addToast,
      dismiss: dismissToast,
      success: (title, description = '') => addToast({ type: 'success', title, description }),
      error: (title, description = '') => addToast({ type: 'error', title, description, duration: 5500 }),
      info: (title, description = '', options = {}) =>
        addToast({ type: 'info', title, description, ...options }),
      warning: (title, description = '', options = {}) =>
        addToast({ type: 'warning', title, description, ...options }),
    }),
    [addToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
};
