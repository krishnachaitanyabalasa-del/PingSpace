import { Check, CheckCheck, CornerUpLeft } from 'lucide-react';
import { formatMessageTime } from '@/utils/formatters';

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

const MessageBubble = ({
  message,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  peerId,
  onReply,
}) => {
  const emojiOnly = isEmojiOnlyText(message.content);
  const readByPeer = isOwn && hasUserReceipt(message.readBy, peerId);
  const deliveredToPeer = isOwn && (readByPeer || hasUserReceipt(message.deliveredTo, peerId));

  const bubbleRadius = isOwn
    ? `rounded-2xl rounded-tr-md ${isLastInGroup ? 'rounded-br-xs' : 'rounded-br-md'}`
    : `rounded-2xl rounded-tl-md ${isLastInGroup ? 'rounded-bl-xs' : 'rounded-bl-md'}`;

  const receiptTitle = message.pending
    ? 'Sending...'
    : readByPeer
      ? 'Read'
      : deliveredToPeer
        ? 'Delivered'
        : 'Sent';

  return (
    <div
      className={`group flex items-end gap-1.5 ${
        isOwn ? 'justify-end' : 'justify-start'
      } ${isFirstInGroup ? 'mt-3' : 'mt-0.5'}`}
    >
      {isOwn && onReply && (
        <button
          type="button"
          onClick={() => onReply(message)}
          title="Reply"
          aria-label="Reply to message"
          className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-sky-100 hover:text-sky-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
        >
          <CornerUpLeft className="h-3.5 w-3.5" />
        </button>
      )}

      <div
        className={`relative max-w-[82%] px-3.5 py-2 sm:max-w-[70%] lg:max-w-[62%] ${bubbleRadius} ${
          isOwn
            ? 'bg-[#0369A1] text-white shadow-xs shadow-sky-950/10'
            : 'border border-sky-100 bg-white text-slate-800 shadow-xs shadow-sky-900/5'
        }`}
      >
        {message.replyTo && (
          <div
            className={`mb-1.5 rounded-xl border-l-2 px-2.5 py-1.5 text-xs ${
              isOwn
                ? 'border-sky-300 bg-sky-900/35 text-sky-100'
                : 'border-sky-500 bg-sky-50 text-slate-600'
            }`}
          >
            <p className={`font-semibold ${isOwn ? 'text-sky-200' : 'text-sky-700'}`}>
              {message.replyTo.sender?.name || 'Message'}
            </p>
            <p className="line-clamp-1 opacity-90">{message.replyTo.content}</p>
          </div>
        )}

        <p
          className={`break-words whitespace-pre-wrap ${
            emojiOnly ? 'py-0.5 text-3xl leading-none' : 'text-[14px] leading-relaxed'
          }`}
        >
          {message.content}
        </p>

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
            isOwn ? 'text-sky-100/90' : 'text-slate-400'
          }`}
        >
          <span>{formatMessageTime(message.createdAt)}</span>
          {isOwn && (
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
        </div>
      </div>

      {!isOwn && onReply && (
        <button
          type="button"
          onClick={() => onReply(message)}
          title="Reply"
          aria-label="Reply to message"
          className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-sky-100 hover:text-sky-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
        >
          <CornerUpLeft className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

export default MessageBubble;
