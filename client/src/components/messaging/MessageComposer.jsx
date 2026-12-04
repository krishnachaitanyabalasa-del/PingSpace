import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { Loader2, SendHorizontal, Smile, X } from 'lucide-react';

const EmojiPicker = lazy(() => import('@/components/messaging/EmojiPicker'));

const TYPING_STOP_DELAY_MS = 2200;
const TYPING_THROTTLE_MS = 1400;

const EmojiFallback = () => (
  <div className="flex h-64 w-72 items-center justify-center rounded-2xl border border-sky-200 bg-white shadow-xl sm:w-80">
    <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
  </div>
);

const MessageComposer = memo(
  ({
    conversationId,
    peerName,
    sendingMessage,
    replyTo,
    onCancelReply,
    onTypingChange,
    onSendMessage,
    focusSignal,
  }) => {
    const [draft, setDraft] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const textareaRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const lastTypingEmitRef = useRef(0);
    const isTypingActiveRef = useRef(false);

    const stopTypingNow = () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingActiveRef.current) {
        isTypingActiveRef.current = false;
        onTypingChange?.(false);
      }
    };

    useEffect(() => {
      setDraft('');
      setShowEmojiPicker(false);
      lastTypingEmitRef.current = 0;
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      isTypingActiveRef.current = false;
    }, [conversationId]);

    useEffect(() => {
      if (focusSignal > 0) {
        textareaRef.current?.focus();
      }
    }, [focusSignal]);

    useEffect(
      () => () => {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
      },
      []
    );

    useEffect(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
    }, [draft]);

    const notifyTyping = (nextText) => {
      if (!onTypingChange || !conversationId) return;
      if (!nextText.trim()) {
        stopTypingNow();
        return;
      }

      const now = Date.now();
      if (!isTypingActiveRef.current || now - lastTypingEmitRef.current > TYPING_THROTTLE_MS) {
        isTypingActiveRef.current = true;
        lastTypingEmitRef.current = now;
        onTypingChange(true);
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        stopTypingNow();
      }, TYPING_STOP_DELAY_MS);
    };

    const handleDraftChange = (e) => {
      const nextValue = e.target.value;
      setDraft(nextValue);
      notifyTyping(nextValue);
    };

    const handleInsertEmoji = (emoji) => {
      const el = textareaRef.current;
      if (!el) {
        const next = `${draft}${emoji}`;
        setDraft(next);
        notifyTyping(next);
        return;
      }

      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const nextValue = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
      setDraft(nextValue);
      notifyTyping(nextValue);

      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + emoji.length;
        el.setSelectionRange(cursor, cursor);
      });
    };

    const submit = async () => {
      const trimmed = draft.trim();
      if (!trimmed || sendingMessage || !conversationId) return;

      stopTypingNow();
      const replyId = replyTo?._id;
      const previousDraft = draft;
      setDraft('');
      onCancelReply?.();
      setShowEmojiPicker(false);

      const ok = await onSendMessage(trimmed, replyId);
      if (!ok) {
        setDraft(previousDraft);
      }
    };

    const handleFormSubmit = (e) => {
      e.preventDefault();
      submit();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    };

    return (
      <div className="relative border-t border-sky-200/80 bg-white/95 px-3 py-3 backdrop-blur-md sm:px-5">
        {showEmojiPicker && (
          <div className="absolute bottom-full left-3 z-30 mb-2 sm:left-5">
            <Suspense fallback={<EmojiFallback />}>
              <EmojiPicker
                onSelect={handleInsertEmoji}
                onClose={() => setShowEmojiPicker(false)}
              />
            </Suspense>
          </div>
        )}

        {replyTo && (
          <div className="mx-auto mb-2 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/90 px-3 py-2 text-xs">
            <div className="min-w-0 border-l-2 border-sky-600 pl-2.5">
              <p className="font-semibold text-sky-800">
                Replying to {replyTo.sender?.name || 'Message'}
              </p>
              <p className="truncate text-slate-600">{replyTo.content}</p>
            </div>
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Cancel reply"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-sky-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mx-auto flex max-w-3xl items-end gap-2">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            aria-label="Toggle emoji picker"
            aria-expanded={showEmojiPicker}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none ${
              showEmojiPicker
                ? 'border-sky-300 bg-sky-100 text-sky-700'
                : 'border-sky-200 bg-sky-50/70 text-slate-500 hover:bg-sky-100 hover:text-sky-700'
            }`}
          >
            <Smile className="h-5 w-5" />
          </button>

          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={4000}
              value={draft}
              onChange={handleDraftChange}
              onBlur={stopTypingNow}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${peerName}...`}
              aria-label={`Message ${peerName}`}
              className="ps-scroll block max-h-[132px] w-full resize-none rounded-2xl border border-sky-200 bg-sky-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none"
            />
            {draft.length > 3500 && (
              <span className="absolute right-3 bottom-1.5 text-[10px] font-medium text-amber-600 tabular-nums">
                {draft.length}/4000
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!draft.trim() || sendingMessage}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-xs transition hover:bg-sky-700 active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-sky-200 disabled:text-sky-400"
          >
            {sendingMessage ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <SendHorizontal className="h-5 w-5" />
            )}
          </button>
        </form>
      </div>
    );
  }
);

MessageComposer.displayName = 'MessageComposer';

export default MessageComposer;
