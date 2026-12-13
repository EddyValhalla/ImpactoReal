import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="min-h-dvh bg-void p-6 md:p-8" aria-busy="true" aria-label="Carregando painel">
      <div className="mx-auto max-w-[1440px] space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-56" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-5">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-3 w-40" />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
