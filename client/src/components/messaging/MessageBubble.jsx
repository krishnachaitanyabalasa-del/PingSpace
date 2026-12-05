import { memo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  CornerUpLeft,
  Film,
  Mic,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { formatMessageTime } from '@/utils/formatters';
import { formatFileSize } from '@/utils/mediaValidation';

const isEmojiOnlyText = (text = '') => {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 16) return false;
  return (
    /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s){1,12}$/u.test(trimmed) &&
    !/[a-zA-Z0-9]/.test(trimmed)
  );
};

const hasUserReceipt = (receipts, peerId) =>
  Boolean(
    peerId &&
      Array.isArray(receipts) &&
      receipts.some((entry) => {
        const uid = entry?.user?._id || entry?.user;
        return uid && uid.toString() === peerId.toString();
      })
  );

const resolveAttachmentKind = (attachment, messageType) => {
  if (attachment?.mediaKind) return attachment.mediaKind;
  if (attachment?.mimeType?.startsWith('image/')) return 'image';
  if (attachment?.mimeType?.startsWith('video/')) return 'video';
  if (attachment?.mimeType?.startsWith('audio/')) return 'audio';
  if (messageType === 'image' || messageType === 'video' || messageType === 'audio') {
    return messageType;
  }
  return 'file';
};

const MessageBubble = memo(
  ({
    message,
    isOwn,
    isFirstInGroup,
    isLastInGroup: _isLastInGroup,
    peerId,
    onReply,
    onRetryUpload,
    onDismissFailed,
  }) => {
  const [lightboxSrc, setLightboxSrc] = useState(null);

  const attachments = Array.isArray(message.attachments) ? message.attachments : [];
  const hasAttachments = attachments.length > 0;
  const hasText = Boolean(message.content && message.content.trim().length > 0);
  const emojiOnly = !hasAttachments && hasText && isEmojiOnlyText(message.content);

  const readByPeer = isOwn && hasUserReceipt(message.readBy, peerId);
  const deliveredToPeer = isOwn && (readByPeer || hasUserReceipt(message.deliveredTo, peerId));

  const bubbleRadius = isFirstInGroup
    ? isOwn
      ? 'rounded-xl rounded-tr-none'
      : 'rounded-xl rounded-tl-none'
    : 'rounded-xl';

  const inlineMetaInText = hasText && !emojiOnly && !message.uploadError;

  const receiptTitle = message.uploadError
    ? 'Upload failed'
    : message.pending
      ? 'Sending...'
      : readByPeer
        ? 'Read'
        : deliveredToPeer
          ? 'Delivered'
          : 'Sent';

  const metaBadge = (
    <>
      <span>{formatMessageTime(message.createdAt)}</span>
      {isOwn && !message.uploadError && (
        <span className="inline-flex items-center" title={receiptTitle}>
          {message.pending ? (
            <Check className="h-3 w-3 opacity-60" />
          ) : readByPeer ? (
            <CheckCheck className="h-3.5 w-3.5 text-cyan-200" />
          ) : deliveredToPeer ? (
            <CheckCheck className="h-3.5 w-3.5 text-sky-200" />
          ) : (
            <CheckCheck className="h-3.5 w-3.5 opacity-60" />
          )}
        </span>
      )}
    </>
  );

  return (
    <>
      <div
        className={`group flex items-end gap-1.5 ${
          isOwn ? 'justify-end' : 'justify-start'
        } ${isFirstInGroup ? 'mt-2.5' : 'mt-[3px]'}`}
      >
        {isOwn && onReply && !message.pending && !message.uploadError && (
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Reply"
            aria-label="Reply to message"
            className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-sky-100 hover:text-sky-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-sky-400"
          >
            <CornerUpLeft className="h-3.5 w-3.5" />
          </button>
        )}

        <div
          className={`relative min-w-0 max-w-[85%] px-3 py-1.5 sm:max-w-[72%] lg:max-w-[60%] ${bubbleRadius} ${
            message.uploadError
              ? 'border border-rose-300 bg-rose-50 text-slate-900 shadow-xs dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-100'
              : isOwn
                ? 'bg-[#0369A1] text-white shadow-xs shadow-sky-950/10 dark:bg-sky-600'
                : 'border border-sky-100 bg-white text-slate-800 shadow-xs shadow-sky-900/5 dark:border-slate-700/80 dark:bg-slate-800 dark:text-slate-100 dark:shadow-black/30'
          }`}
        >
          {isFirstInGroup && !message.uploadError && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 h-2.5 w-2 ${
                isOwn
                  ? '-right-[7px] text-[#0369A1] dark:text-sky-600'
                  : '-left-[7px] text-white dark:text-slate-800'
              }`}
            >
              <svg viewBox="0 0 8 10" className="h-full w-full fill-current">
                {isOwn ? <path d="M0 0 H8 L0 10 Z" /> : <path d="M8 0 H0 L8 10 Z" />}
              </svg>
            </span>
          )}
          {message.replyTo && (
            <div
              className={`mb-1.5 rounded-xl border-l-2 px-2.5 py-1.5 text-xs ${
                isOwn && !message.uploadError
                  ? 'border-sky-300 bg-sky-900/35 text-sky-100 dark:bg-sky-950/40'
                  : 'border-sky-500 bg-sky-50 text-slate-600 dark:border-sky-400 dark:bg-slate-900/60 dark:text-slate-300'
              }`}
            >
              <p
                className={`font-semibold ${
                  isOwn && !message.uploadError
                    ? 'text-sky-200'
                    : 'text-sky-700 dark:text-sky-300'
                }`}
              >
                {message.replyTo.sender?.name || 'Message'}
              </p>
              <p className="line-clamp-1 [overflow-wrap:anywhere] opacity-90">
                {message.replyTo.content ||
                  (message.replyTo.messageType === 'image'
                    ? '📷 Photo'
                    : message.replyTo.messageType === 'video'
                      ? '🎬 Video'
                      : message.replyTo.messageType === 'audio'
                        ? '🎤 Voice message'
                        : 'Attachment')}
              </p>
            </div>
          )}

          {hasAttachments && (
            <div className="space-y-2">
              {attachments.map((att, idx) => {
                const kind = resolveAttachmentKind(att, message.messageType);

                if (kind === 'image') {
                  return (
                    <div key={att.mediaId || idx} className="overflow-hidden rounded-xl">
                      <button
                        type="button"
                        onClick={() => setLightboxSrc(att.url)}
                        className="block w-full overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
                        aria-label={`Preview ${att.fileName || 'image'}`}
                      >
                        <img
                          src={att.url}
                          alt={att.fileName || 'Image attachment'}
                          loading="lazy"
                          decoding="async"
                          className="max-h-72 w-full rounded-xl object-cover transition hover:opacity-95"
                        />
                      </button>
                    </div>
                  );
                }

                if (kind === 'video') {
                  return (
                    <div
                      key={att.mediaId || idx}
                      className="overflow-hidden rounded-xl bg-slate-950/90"
                    >
                      <video
                        src={att.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="max-h-72 w-full rounded-xl"
                      />
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] text-slate-300">
                        <span className="flex items-center gap-1.5 truncate">
                          <Film className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          <span className="truncate">{att.fileName || 'Video'}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatFileSize(att.sizeBytes)}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (kind === 'audio') {
                  return (
                    <div
                      key={att.mediaId || idx}
                      className={`rounded-xl p-2.5 ${
                        isOwn && !message.uploadError
                          ? 'bg-sky-900/35 dark:bg-sky-950/40'
                          : 'border border-sky-100 bg-sky-50/70 dark:border-slate-700 dark:bg-slate-900/60'
                      }`}
                    >
                      <div
                        className={`mb-1.5 flex items-center justify-between gap-2 text-[11px] font-medium ${
                          isOwn && !message.uploadError
                            ? 'text-sky-100'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Mic className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{att.fileName || 'Voice message'}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatFileSize(att.sizeBytes)}
                        </span>
                      </div>
                      <audio
                        src={att.url}
                        controls
                        preload="metadata"
                        className="h-9 w-full min-w-[180px] max-w-[230px] sm:w-64 sm:max-w-full"
                      />
                    </div>
                  );
                }

                return (
                  <a
                    key={att.mediaId || idx}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl border border-sky-200/50 px-3 py-2 text-xs underline"
                  >
                    {att.fileName || 'Download attachment'}
                  </a>
                );
              })}
            </div>
          )}

          {typeof message.uploadProgress === 'number' &&
            message.pending &&
            !message.uploadError && (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-sky-100">
                  <span>
                    {message.uploadProgress < 100
                      ? `Uploading ${message.uploadProgress}%`
                      : 'Processing media...'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-950/40">
                  <div
                    className="h-full rounded-full bg-cyan-300 transition-all duration-150"
                    style={{ width: `${message.uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

          {message.uploadError && (
            <div className="mt-2 rounded-xl border border-rose-200 bg-white/90 p-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/80 dark:text-rose-200">
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{message.uploadError}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {onRetryUpload && (
                  <button
                    type="button"
                    onClick={() => onRetryUpload(message)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry Upload
                  </button>
                )}
                {onDismissFailed && (
                  <button
                    type="button"
                    onClick={() => onDismissFailed(message._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-900/50 dark:text-rose-200 dark:hover:bg-rose-900"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          )}

          {hasText && (
            <p
              className={`${hasAttachments ? 'mt-1.5' : ''} flow-root break-words [overflow-wrap:anywhere] whitespace-pre-wrap ${
                emojiOnly ? 'py-0.5 text-3xl leading-none' : 'text-[14px] leading-[1.45]'
              }`}
            >
              {message.content}
              {inlineMetaInText && (
                <span
                  className={`float-right mt-[5px] -mb-0.5 ml-2.5 inline-flex items-center gap-1 text-[10px] leading-none tabular-nums select-none ${
                    isOwn ? 'text-sky-100/90' : 'text-slate-400'
                  }`}
                >
                  {metaBadge}
                </span>
              )}
            </p>
          )}

          {!inlineMetaInText && (
            <div
              className={`mt-1 flex items-center justify-end gap-1 text-[10px] leading-none tabular-nums select-none ${
                message.uploadError
                  ? 'text-rose-600 dark:text-rose-300'
                  : isOwn
                    ? 'text-sky-100/90'
                    : 'text-slate-400'
              }`}
            >
              {metaBadge}
            </div>
          )}
        </div>

        {!isOwn && onReply && (
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Reply"
            aria-label="Reply to message"
            className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-sky-100 hover:text-sky-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-sky-400"
          >
            <CornerUpLeft className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Full size preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;
