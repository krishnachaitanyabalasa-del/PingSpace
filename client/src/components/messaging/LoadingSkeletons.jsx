export const ConversationSkeletonList = ({ count = 5 }) => (
  <div className="space-y-2 p-3" aria-busy="true" aria-label="Loading conversations">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="flex animate-pulse items-center gap-3 rounded-2xl bg-sky-50/70 px-3 py-3 dark:bg-slate-800/50"
      >
        <div className="h-11 w-11 shrink-0 rounded-full bg-sky-100 dark:bg-slate-700" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-28 rounded-full bg-sky-200/70 dark:bg-slate-700" />
            <div className="h-2.5 w-10 rounded-full bg-sky-100 dark:bg-slate-800" />
          </div>
          <div className="h-3 w-44 max-w-full rounded-full bg-sky-100 dark:bg-slate-800" />
        </div>
      </div>
    ))}
  </div>
);

export const DirectorySkeletonList = ({ count = 4 }) => (
  <div className="space-y-2.5 p-3" aria-busy="true" aria-label="Loading contacts">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="flex animate-pulse items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-sky-100 dark:bg-slate-700" />
          <div className="min-w-0 space-y-1.5">
            <div className="h-3.5 w-28 rounded-full bg-sky-200/70 dark:bg-slate-700" />
            <div className="h-2.5 w-36 max-w-full rounded-full bg-sky-100 dark:bg-slate-800" />
          </div>
        </div>
        <div className="h-8 w-20 shrink-0 rounded-xl bg-sky-100 dark:bg-slate-800" />
      </div>
    ))}
  </div>
);

export const MessageThreadSkeleton = () => (
  <div className="space-y-4 p-4 sm:p-5" aria-busy="true" aria-label="Loading messages">
    <div className="flex animate-pulse justify-start">
      <div className="h-12 w-56 max-w-[75%] rounded-2xl rounded-tl-sm bg-white/90 ring-1 ring-sky-100 dark:bg-slate-800 dark:ring-slate-700" />
    </div>
    <div className="flex animate-pulse justify-end">
      <div className="h-10 w-44 max-w-[65%] rounded-2xl rounded-tr-sm bg-sky-200/70 dark:bg-sky-900/60" />
    </div>
    <div className="flex animate-pulse justify-start">
      <div className="h-16 w-68 max-w-[80%] rounded-2xl rounded-tl-sm bg-white/90 ring-1 ring-sky-100 dark:bg-slate-800 dark:ring-slate-700" />
    </div>
    <div className="flex animate-pulse justify-end">
      <div className="h-12 w-60 max-w-[75%] rounded-2xl rounded-tr-sm bg-sky-200/70 dark:bg-sky-900/60" />
    </div>
  </div>
);
