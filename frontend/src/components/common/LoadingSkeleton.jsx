export const NoteCardSkeleton = () => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="h-6 w-28 rounded-full bg-slate-200" />
      <div className="h-6 w-16 rounded-full bg-slate-100" />
    </div>
    <div className="h-5 w-4/5 rounded bg-slate-200 mb-2" />
    <div className="h-4 w-1/2 rounded bg-slate-100 mb-4" />
    <div className="space-y-2 mb-5">
      <div className="h-3.5 w-full rounded bg-slate-100" />
      <div className="h-3.5 w-5/6 rounded bg-slate-100" />
    </div>
    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
      <div className="h-4 w-24 rounded bg-slate-100" />
      <div className="flex gap-2">
        <div className="h-8 w-20 rounded-lg bg-slate-200" />
        <div className="h-8 w-20 rounded-lg bg-slate-200" />
      </div>
    </div>
  </div>
);

export const NotesGridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
    {Array.from({ length: count }).map((_, idx) => (
      <NoteCardSkeleton key={idx} />
    ))}
  </div>
);

export const StatCardSkeleton = () => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse">
    <div className="h-4 w-24 rounded bg-slate-200 mb-3" />
    <div className="h-8 w-16 rounded bg-slate-200 mb-2" />
    <div className="h-3 w-32 rounded bg-slate-100" />
  </div>
);
