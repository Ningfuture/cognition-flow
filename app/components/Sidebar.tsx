"use client";

import { useState, useEffect } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  fetchHistory,
  formatHistoryTime,
  type HistoryItem,
} from "@/lib/history";

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectHistory: (item: HistoryItem) => void;
}

export function Sidebar({
  open,
  onOpenChange,
  onSelectHistory,
}: SidebarProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetchHistory()
        .then(setHistory)
        .catch(() => setHistory([]))
        .finally(() => setLoading(false));
    }
  }, [open]);

  useEffect(() => {
    const onRefresh = () => {
      fetchHistory()
        .then(setHistory)
        .catch(() => setHistory([]));
    };
    window.addEventListener("user-status-refresh", onRefresh);
    window.addEventListener("history-refresh", onRefresh);
    return () => {
      window.removeEventListener("user-status-refresh", onRefresh);
      window.removeEventListener("history-refresh", onRefresh);
    };
  }, []);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-zinc-400 hover:text-zinc-100"
          aria-label="历史记录"
        >
          <History className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-80 border-zinc-800 bg-zinc-950 sm:max-w-xs"
      >
        <SheetHeader>
          <SheetTitle className="text-zinc-100">生成历史</SheetTitle>
        </SheetHeader>
        <ScrollArea className="mt-4 h-[calc(100vh-8rem)]">
          <div className="space-y-1 pr-4">
            {loading ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                加载中...
              </p>
            ) : history.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                暂无历史记录
              </p>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectHistory(item);
                    onOpenChange(false);
                  }}
                  className="flex w-full flex-col gap-0.5 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-left transition-colors hover:border-zinc-600 hover:bg-zinc-800/50"
                >
                  <span className="line-clamp-2 text-sm font-medium text-zinc-200">
                    {item.topic}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {formatHistoryTime(item.createdAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
