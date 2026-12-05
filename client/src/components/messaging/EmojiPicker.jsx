import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Hand, Heart, Laptop, Search, Smile, Sparkles, X } from 'lucide-react';

const EMOJI_CATEGORIES = [
  {
    id: 'smileys',
    label: 'Smileys',
    icon: Smile,
    items: [
      { char: '😀', keywords: 'grin happy smile' },
      { char: '😄', keywords: 'happy smile laugh' },
      { char: '😁', keywords: 'grin beam happy' },
      { char: '😅', keywords: 'sweat smile nervous' },
      { char: '😂', keywords: 'laugh cry funny lol' },
      { char: '🤣', keywords: 'rofl laugh funny' },
      { char: '😊', keywords: 'blush warm smile' },
      { char: '😇', keywords: 'angel innocent halo' },
      { char: '🙂', keywords: 'slight smile ok' },
      { char: '😉', keywords: 'wink flirt' },
      { char: '😍', keywords: 'love heart eyes' },
      { char: '🤩', keywords: 'star struck excited' },
      { char: '🥳', keywords: 'party celebrate birthday' },
      { char: '😎', keywords: 'cool sunglasses' },
      { char: '🤔', keywords: 'think hmm question' },
      { char: '🤨', keywords: 'skeptical eyebrow' },
      { char: '😮', keywords: 'wow surprised open' },
      { char: '😴', keywords: 'sleep tired zzz' },
      { char: '😭', keywords: 'cry sad sob' },
      { char: '🤯', keywords: 'mind blown shocked' },
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    icon: Hand,
    items: [
      { char: '👋', keywords: 'wave hello hi bye' },
      { char: '👍', keywords: 'thumbs up yes good ok' },
      { char: '👎', keywords: 'thumbs down no bad' },
      { char: '👏', keywords: 'clap applause bravo' },
      { char: '🙌', keywords: 'hands celebrate yay' },
      { char: '🤝', keywords: 'handshake deal agree' },
      { char: '🙏', keywords: 'pray thanks please highfive' },
      { char: '💪', keywords: 'strong muscle flex' },
      { char: '✌️', keywords: 'peace victory' },
      { char: '🤞', keywords: 'fingers crossed luck' },
      { char: '👌', keywords: 'ok perfect' },
      { char: '🫡', keywords: 'salute respect' },
      { char: '🫶', keywords: 'heart hands love' },
      { char: '✍️', keywords: 'write note' },
    ],
  },
  {
    id: 'hearts',
    label: 'Vibes',
    icon: Heart,
    items: [
      { char: '🩵', keywords: 'light blue heart sky' },
      { char: '💙', keywords: 'blue heart' },
      { char: '❤️', keywords: 'red heart love' },
      { char: '🧡', keywords: 'orange heart' },
      { char: '💚', keywords: 'green heart' },
      { char: '✨', keywords: 'sparkles magic shine' },
      { char: '🔥', keywords: 'fire hot lit' },
      { char: '⚡', keywords: 'lightning fast zap' },
      { char: '🌟', keywords: 'star bright' },
      { char: '💯', keywords: '100 hundred perfect' },
      { char: '🎉', keywords: 'party confetti celebrate' },
      { char: '🎈', keywords: 'balloon party' },
      { char: '☀️', keywords: 'sun morning bright' },
      { char: '🌊', keywords: 'wave ocean blue' },
    ],
  },
  {
    id: 'work',
    label: 'Work',
    icon: Laptop,
    items: [
      { char: '💻', keywords: 'laptop computer code work' },
      { char: '📱', keywords: 'phone mobile call' },
      { char: '📩', keywords: 'message mail inbox' },
      { char: '📅', keywords: 'calendar schedule date' },
      { char: '📌', keywords: 'pin important note' },
      { char: '✅', keywords: 'check done complete' },
      { char: '🚀', keywords: 'rocket launch ship' },
      { char: '💡', keywords: 'idea lightbulb' },
      { char: '📎', keywords: 'paperclip attach' },
      { char: '🔒', keywords: 'lock secure' },
      { char: '☕', keywords: 'coffee break morning' },
      { char: '🍕', keywords: 'pizza food lunch' },
      { char: '🎧', keywords: 'music headphones focus' },
      { char: '🎯', keywords: 'target goal bullseye' },
    ],
  },
];

const QUICK_EMOJIS = ['👋', '😂', '🩵', '👍', '🔥', '✨', '🙏', '🚀'];

const EmojiPicker = ({ onSelect, onClose }) => {
  const [activeCategory, setActiveCategory] = useState('smileys');
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return EMOJI_CATEGORIES.find((cat) => cat.id === activeCategory)?.items || [];
    }
    return EMOJI_CATEGORIES.flatMap((cat) => cat.items).filter((item) =>
      item.keywords.includes(q)
    );
  }, [activeCategory, search]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Emoji picker"
      className="animate-ps-toast w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-xl shadow-sky-950/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50"
    >
      {/* Search Header */}
      <div className="border-b border-sky-100 bg-sky-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-800/70">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-sky-500 dark:text-sky-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emoji..."
            aria-label="Search emoji"
            autoFocus
            className="w-full rounded-xl border border-sky-200 bg-white py-1.5 pr-7 pl-8 text-base text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:outline-none sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear emoji search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Quick Picks */}
        {!search.trim() && (
          <div className="mt-2 flex items-center justify-between gap-1">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSelect(emoji)}
                aria-label={`Insert ${emoji}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-base transition hover:scale-110 hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:hover:bg-slate-700"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Tabs */}
      {!search.trim() && (
        <div className="flex border-b border-sky-100 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900">
          {EMOJI_CATEGORIES.map((category) => {
            const active = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition ${
                  active
                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'
                    : 'text-slate-500 hover:bg-sky-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <category.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{category.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Emoji Grid */}
      <div className="ps-scroll grid max-h-52 grid-cols-7 gap-1 overflow-y-auto p-2.5">
        {filteredItems.length === 0 ? (
          <div className="col-span-7 flex flex-col items-center py-6 text-center text-xs text-slate-400 dark:text-slate-500">
            <Sparkles className="mb-1.5 h-4 w-4 text-sky-400" />
            No emojis matched &ldquo;{search.trim()}&rdquo;
          </div>
        ) : (
          filteredItems.map((item) => (
            <button
              key={item.char}
              type="button"
              onClick={() => onSelect(item.char)}
              aria-label={`Insert ${item.keywords.split(' ')[0]} emoji`}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-xl transition hover:scale-110 hover:bg-sky-50 active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none dark:hover:bg-slate-800"
            >
              {item.char}
            </button>
          ))
        )}
      </div>

      <div className="flex items-center justify-between border-t border-sky-100 bg-sky-50/40 px-3 py-1.5 text-[10px] text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
        <span className="flex items-center gap-1">
          <Flame className="h-3 w-3 text-sky-500 dark:text-sky-400" />
          Click to insert at cursor
        </span>
        <span>Esc to close</span>
      </div>
    </div>
  );
};

export default EmojiPicker;
