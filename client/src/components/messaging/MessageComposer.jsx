import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { Film, Loader2, Mic, Paperclip, SendHorizontal, Smile, X } from 'lucide-react';
import VoiceRecorder from '@/components/messaging/VoiceRecorder';
import {
  ACCEPT_MEDIA_INPUT,
  formatFileSize,
  validateClientMediaFile,
} from '@/utils/mediaValidation';

const EmojiPicker = lazy(() => import('@/components/messaging/EmojiPicker'));

const TYPING_STOP_DELAY_MS = 2200;
const TYPING_THROTTLE_MS = 1400;

const EmojiFallback = () => (
  <div className="flex h-64 w-[min(20rem,calc(100vw-1.5rem))] items-center justify-center rounded-2xl border border-sky-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
    <Loader2 className="h-5 w-5 animate-spin text-sky-600 dark:text-sky-400" />
  </div>
);

const MessageComposer = memo(
  ({
    conversationId,
    peerName,
    sendingMessage,
    initialDraft = '',
    onDraftChange,
    stagedMedia = null,
    onStagedMediaChange,
    replyTo,
    onCancelReply,
    onTypingChange,
    onSendMessage,
    onSendMedia,
    onMediaError,
    focusSignal,
  }) => {
    const [draft, setDraft] = useState(initialDraft);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isRecordingVoice, setIsRecordingVoice] = useState(false);

    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const lastTypingEmitRef = useRef(0);
    const isTypingActiveRef = useRef(false);
    const prevConvIdRef = useRef(conversationId);
    const onTypingChangeRef = useRef(onTypingChange);

    useEffect(() => {
      onTypingChangeRef.current = onTypingChange;
    }, [onTypingChange]);

    const clearStagedMedia = (revoke = true) => {
      onStagedMediaChange?.(conversationId, null, { revokePrevious: revoke });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    const stopTypingNow = (targetConvId = conversationId) => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingActiveRef.current) {
        isTypingActiveRef.current = false;
        onTypingChangeRef.current?.(false, targetConvId);
      }
    };

    useEffect(() => {
      const prevConvId = prevConvIdRef.current;
      if (prevConvId && prevConvId !== conversationId && isTypingActiveRef.current) {
        stopTypingNow(prevConvId);
      }
      prevConvIdRef.current = conversationId;

      setDraft(initialDraft || '');
      setShowEmojiPicker(false);
      setIsRecordingVoice(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      lastTypingEmitRef.current = 0;
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      isTypingActiveRef.current = false;
      // eslint-disable-next-line react-hooks/exhaustive-deps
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
        onTypingChange?.(true, conversationId);
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        stopTypingNow(conversationId);
      }, TYPING_STOP_DELAY_MS);
    };

    const handleDraftChange = (e) => {
      const nextValue = e.target.value;
      setDraft(nextValue);
      onDraftChange?.(conversationId, nextValue);
      notifyTyping(nextValue);
    };

    const handleInsertEmoji = (emoji) => {
      const el = textareaRef.current;
      if (!el) {
        const next = `${draft}${emoji}`;
        setDraft(next);
        onDraftChange?.(conversationId, next);
        notifyTyping(next);
        return;
      }

      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const nextValue = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
      setDraft(nextValue);
      onDraftChange?.(conversationId, nextValue);
      notifyTyping(nextValue);

      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + emoji.length;
        el.setSelectionRange(cursor, cursor);
      });
    };

    const stageMediaFile = (file) => {
      const validation = validateClientMediaFile(file);
      if (!validation.valid) {
        onMediaError?.('Unsupported or invalid file', validation.error);
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      onStagedMediaChange?.(
        conversationId,
        {
          file,
          mediaKind: validation.mediaKind,
          previewUrl,
        },
        { revokePrevious: true }
      );
      setShowEmojiPicker(false);
    };

    const handleFileSelect = (e) => {
      const file = e.target.files?.[0];
      if (e.target) {
        e.target.value = '';
      }
      if (!file) return;
      stageMediaFile(file);
    };

    const submit = async () => {
      const trimmed = draft.trim();
      if ((!trimmed && !stagedMedia) || sendingMessage || !conversationId) return;

      stopTypingNow();
      const replyId = replyTo?._id;
      const previousDraft = draft;

      if (stagedMedia && onSendMedia) {
        const payload = {
          file: stagedMedia.file,
          mediaKind: stagedMedia.mediaKind,
          previewUrl: stagedMedia.previewUrl,
          content: trimmed,
          replyToId: replyId,
        };
        setDraft('');
        onDraftChange?.(conversationId, '');
        onStagedMediaChange?.(conversationId, null, { revokePrevious: false });
        onCancelReply?.();
        setShowEmojiPicker(false);
        await onSendMedia(payload);
        return;
      }

      setDraft('');
      onDraftChange?.(conversationId, '');
      onCancelReply?.();
      setShowEmojiPicker(false);

      const ok = await onSendMessage(trimmed, replyId);
      if (!ok) {
        setDraft(previousDraft);
        onDraftChange?.(conversationId, previousDraft);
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

    const canSubmit = (Boolean(draft.trim()) || Boolean(stagedMedia)) && !sendingMessage;

    return (
      <div className="relative border-t border-sky-200/80 bg-white/95 px-2.5 py-2.5 backdrop-blur-md sm:px-5 sm:py-3 dark:border-slate-800 dark:bg-slate-900/95">
        {showEmojiPicker && (
          <div className="absolute bottom-full left-2.5 z-30 mb-2 sm:left-5">
            <Suspense fallback={<EmojiFallback />}>
              <EmojiPicker
                onSelect={handleInsertEmoji}
                onClose={() => setShowEmojiPicker(false)}
              />
            </Suspense>
          </div>
        )}

        {replyTo && (
          <div className="mx-auto mb-2 flex max-w-3xl items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/90 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/90">
            <div className="min-w-0 border-l-2 border-sky-600 pl-2.5 dark:border-sky-400">
              <p className="font-semibold text-sky-800 dark:text-sky-300">
                Replying to {replyTo.sender?.name || 'Message'}
              </p>
              <p className="truncate text-slate-600 dark:text-slate-300">
                {replyTo.content ||
                  (replyTo.messageType === 'image'
                    ? '📷 Photo'
                    : replyTo.messageType === 'video'
                      ? '🎬 Video'
                      : replyTo.messageType === 'audio'
                        ? '🎤 Voice message'
                        : 'Attachment')}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Cancel reply"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-sky-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {stagedMedia && (
          <div className="mx-auto mb-2.5 flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-2.5 dark:border-slate-700 dark:bg-slate-800/80">
            <div className="flex min-w-0 items-center gap-3">
              {stagedMedia.mediaKind === 'image' && (
                <img
                  src={stagedMedia.previewUrl}
                  alt={stagedMedia.file.name}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-sky-200 dark:ring-slate-700"
                />
              )}
              {stagedMedia.mediaKind === 'video' && (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/30">
                  <Film className="h-5 w-5" />
                </div>
              )}
              {stagedMedia.mediaKind === 'audio' && (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/30">
                  <Mic className="h-5 w-5" />
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {stagedMedia.file.name}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {stagedMedia.mediaKind.toUpperCase()} • {formatFileSize(stagedMedia.file.size)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => clearStagedMedia(true)}
              aria-label="Remove attachment"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-sky-100 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mx-auto flex max-w-3xl items-end gap-1.5 sm:gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT_MEDIA_INPUT}
            onChange={handleFileSelect}
            aria-label="Upload image, video, or audio file"
            className="hidden"
          />

          {!isRecordingVoice && (
            <>
              <button
                type="button"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
                aria-label="Toggle emoji picker"
                aria-expanded={showEmojiPicker}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:h-11 sm:w-11 ${
                  showEmojiPicker
                    ? 'border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-300'
                    : 'border-sky-200 bg-sky-50/70 text-slate-500 hover:bg-sky-100 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-sky-400'
                }`}
              >
                <Smile className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach media file"
                title="Attach photo, video, or audio"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50/70 text-slate-500 transition hover:bg-sky-100 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none sm:h-11 sm:w-11 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-sky-400"
              >
                <Paperclip className="h-5 w-5" />
              </button>

              <div className="relative min-w-0 flex-1">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  maxLength={4000}
                  value={draft}
                  onChange={handleDraftChange}
                  onBlur={() => stopTypingNow(conversationId)}
                  onKeyDown={handleKeyDown}
                  placeholder={stagedMedia ? 'Add a caption (optional)...' : `Message ${peerName}...`}
                  aria-label={`Message ${peerName}`}
                  className="ps-scroll block max-h-[132px] w-full resize-none rounded-2xl border border-sky-200 bg-sky-50/50 px-3.5 py-2 text-base text-slate-900 placeholder-slate-400 transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:outline-none sm:px-4 sm:py-2.5 sm:text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-800 dark:focus:ring-sky-500/25"
                />
                {draft.length > 3500 && (
                  <span className="absolute right-3 bottom-1.5 text-[10px] font-medium text-amber-600 tabular-nums dark:text-amber-400">
                    {draft.length}/4000
                  </span>
                )}
              </div>
            </>
          )}

          {!stagedMedia && !draft.trim() && (
            <VoiceRecorder
              disabled={sendingMessage}
              onRecorded={stageMediaFile}
              onError={(msg) => onMediaError?.('Voice recording error', msg)}
              onRecordingStateChange={setIsRecordingVoice}
            />
          )}

          {!isRecordingVoice && (
            <button
              type="submit"
              disabled={!canSubmit}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-xs transition hover:bg-sky-700 active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-sky-200 disabled:text-sky-400 sm:h-11 sm:w-11 dark:focus-visible:ring-offset-slate-900 dark:disabled:bg-slate-800 dark:disabled:text-slate-600"
            >
              {sendingMessage ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <SendHorizontal className="h-5 w-5" />
              )}
            </button>
          )}
        </form>
      </div>
    );
  }
);

MessageComposer.displayName = 'MessageComposer';

export default MessageComposer;
