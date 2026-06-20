import { Skeleton } from "@/components/ui/skeleton";

export default function WorkoutSessionLoading() {
  return (
    <div className="pb-24 md:pb-12">
      <header className="sticky top-14 z-20 bg-background/95 backdrop-blur-xl border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-14" />
          <div className="flex flex-col items-center gap-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-8 w-20 rounded-md" />
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-3 md:p-4 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
