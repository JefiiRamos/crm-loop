import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function Loading() {
  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
      </div>

      {/* Chat Interface */}
      <Card className="h-[calc(100vh-200px)]">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col h-full">
          <div className="flex-1 space-y-4 overflow-y-auto mb-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className={`flex gap-2 ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-xs space-y-1 ${i % 2 === 0 ? "items-end" : "items-start"} flex flex-col`}>
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-16 w-48 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-24" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

