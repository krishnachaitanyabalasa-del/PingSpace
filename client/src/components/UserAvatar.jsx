import { memo, useEffect, useState } from 'react';
import { User } from 'lucide-react';

const SIZES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const DOT_SIZES = {
  xs: 'h-2 w-2 right-0 bottom-0',
  sm: 'h-2.5 w-2.5 right-0 bottom-0',
  md: 'h-3 w-3 right-0 bottom-0',
  lg: 'h-3.5 w-3.5 right-0.5 bottom-0.5',
  xl: 'h-4 w-4 right-1 bottom-1',
};

const AVATAR_TONES = [
  'bg-sky-100 text-sky-700 ring-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-500/30',
  'bg-cyan-100 text-cyan-800 ring-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-300 dark:ring-cyan-500/30',
  'bg-blue-100 text-blue-700 ring-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-500/30',
  'bg-teal-100 text-teal-800 ring-teal-200 dark:bg-teal-500/20 dark:text-teal-300 dark:ring-teal-500/30',
];

const getToneClass = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
};

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

const UserAvatar = memo(({ src, name, size = 'md', showStatus = false, isOnline = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const sizeClass = SIZES[size] || SIZES.md;
  const dotClass = DOT_SIZES[size] || DOT_SIZES.md;
  const initials = getInitials(name);
  const toneClass = getToneClass(name);
  const showImage = Boolean(src) && !imgFailed;

  return (
    <div className="relative inline-flex shrink-0">
      {showImage ? (
        <img
          src={src}
          alt={name || 'User avatar'}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`${sizeClass} rounded-full object-cover ring-1 ring-sky-200 dark:ring-slate-700`}
        />
      ) : (
        <div
          className={`${sizeClass} ${toneClass} flex items-center justify-center rounded-full font-semibold ring-1`}
        >
          {initials || <User className="h-4 w-4" />}
        </div>
      )}

      {showStatus && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute rounded-full ring-2 ring-white dark:ring-slate-900 ${dotClass} ${
            isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        />
      )}
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

export default UserAvatar;
