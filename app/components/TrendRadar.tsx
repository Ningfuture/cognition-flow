"use client";

import { useEffect, useMemo, useState } from "react";
import { Flame } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const FIXED_TABS = ["抖音", "全网"] as const;

type TrendItem = { title: string; hot?: string | null };
type TrendRow = { niche: string; title: string; hot?: string | null };

interface TrendRadarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTopic: (title: string) => void;
}

function groupByNiche(rows: TrendRow[]) {
  const map: Record<string, TrendItem[]> = {};
  for (const r of rows) {
    const niche = (r.niche || "").trim();
    const title = (r.title || "").trim();
    if (!niche || !title) continue;
    (map[niche] ??= []).push({ title, hot: r.hot ?? null });
  }
  return map;
}

function TrendList({
  items,
  onSelect,
}: {
  items: TrendItem[];
  onSelect: (title: string) => void;
}) {
  return (
    <div className="max-h-[calc(100vh-200px)] overflow-y-auto pr-2 scrollbar-hide">
      <ul className="space-y-1">
        {items.map((item, idx) => (
          <li key={`${item.title}-${idx}`}>
            <button
              type="button"
              onClick={() => onSelect(item.title)}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-zinc-800/80"
            >
              <span
                className={`flex h-6 min-w-[24px] items-center justify-center text-sm font-semibold ${
                  idx < 3 ? "text-red-500" : "text-zinc-500"
                }`}
              >
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm text-zinc-200">
                  {item.title}
                </span>
                {item.hot ? (
                  <span className="text-xs text-zinc-500">{item.hot}</span>
                ) : null}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrendRadar({ open, onOpenChange, onSelectTopic }: TrendRadarProps) {
  const [rows, setRows] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof FIXED_TABS)[number] | string>(
    FIXED_TABS[0]
  );

  useEffect(() => {
    if (!open) return;
    // Always default to 抖音 on open
    setActiveTab(FIXED_TABS[0]);
    setLoading(true);
    fetch("/api/ai-trends", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => setRows(Array.isArray(json.trends) ? json.trends : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [open]);

  const grouped = useMemo(() => groupByNiche(rows), [rows]);

  const finalTabs = FIXED_TABS;

  function handleSelect(title: string) {
    onSelectTopic(title);
    onOpenChange(false);
    toast.success(`已选中: ${title}`);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 border-zinc-600 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
          aria-label="灵感库"
        >
          <Flame className="size-4" />
          灵感库
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="flex h-screen w-full flex-col border-zinc-800 bg-zinc-950 sm:max-w-sm"
      >
        <SheetHeader>
          <SheetTitle className="text-zinc-100">实时热榜 (Trend Radar)</SheetTitle>
        </SheetHeader>

        <div className="mt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="overflow-x-auto">
              <TabsList className="mb-4 w-max min-w-full justify-start border border-zinc-800 bg-zinc-900">
                {finalTabs.map((tab) => (
                  <TabsTrigger
                    key={tab}
                    value={tab}
                    className="px-3 data-[state=active]:bg-zinc-700 data-[state=active]:text-zinc-100"
                  >
                    {tab}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            {finalTabs.map((tab) => {
              const items = grouped[tab] ?? [];
              return (
                <TabsContent key={tab} value={tab}>
                  {loading ? (
                    <p className="py-12 text-center text-sm text-zinc-500">
                      Loading...
                    </p>
                  ) : items.length ? (
                    <TrendList items={items} onSelect={handleSelect} />
                  ) : (
                    <p className="py-12 text-center text-sm text-zinc-500">
                      暂无数据
                    </p>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

