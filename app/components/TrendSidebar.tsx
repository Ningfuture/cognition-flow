"use client";

import { useState, useEffect } from "react";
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
import { ScrollArea } from "@/components/ui/scroll-area";

interface TrendItem {
  title: string;
  hot: string;
}

interface TrendData {
  douyin: TrendItem[];
  weibo: TrendItem[];
}

interface TrendSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTopic: (title: string) => void;
}

function TrendList({
  items,
  onSelect,
}: {
  items: TrendItem[];
  onSelect: (title: string) => void;
}) {
  return (
    <ScrollArea className="h-[400px] pr-4">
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
                {item.hot && (
                  <span className="text-xs text-zinc-500">{item.hot}</span>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}

export function TrendSidebar({
  open,
  onOpenChange,
  onSelectTopic,
}: TrendSidebarProps) {
  const [data, setData] = useState<TrendData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/trends")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setData(json.data);
        } else {
          setData({
            douyin: [
              { title: "普通人如何用AI赚钱", hot: "100w" },
              { title: "DeepSeek保姆级教程", hot: "80w" },
              { title: "大学生副业推荐", hot: "65w" },
            ],
            weibo: [
              { title: "央视评AI乱象", hot: "1200w" },
              { title: "90后搞钱实录", hot: "980w" },
              { title: "只有必须变强", hot: "756w" },
            ],
          });
        }
      })
      .catch(() => {
        setData({
          douyin: [
            { title: "普通人如何用AI赚钱", hot: "100w" },
            { title: "DeepSeek保姆级教程", hot: "80w" },
          ],
          weibo: [
            { title: "央视评AI乱象", hot: "1200w" },
            { title: "90后搞钱实录", hot: "980w" },
          ],
        });
      })
      .finally(() => setLoading(false));
  }, [open]);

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
        className="w-full border-zinc-800 bg-zinc-950 sm:max-w-sm"
      >
        <SheetHeader>
          <SheetTitle className="text-zinc-100">实时热榜 (Trend Radar)</SheetTitle>
        </SheetHeader>
        <div className="mt-6">
          <Tabs defaultValue="douyin" className="w-full">
            <TabsList className="mb-4 w-full border border-zinc-800 bg-zinc-900">
              <TabsTrigger
                value="douyin"
                className="flex-1 data-[state=active]:bg-zinc-700 data-[state=active]:text-zinc-100"
              >
                抖音
              </TabsTrigger>
              <TabsTrigger
                value="weibo"
                className="flex-1 data-[state=active]:bg-zinc-700 data-[state=active]:text-zinc-100"
              >
                微博
              </TabsTrigger>
            </TabsList>
            {loading ? (
              <p className="py-12 text-center text-sm text-zinc-500">
                加载中...
              </p>
            ) : (
              <>
                <TabsContent value="douyin">
                  {data?.douyin?.length ? (
                    <TrendList items={data.douyin} onSelect={handleSelect} />
                  ) : (
                    <p className="py-12 text-center text-sm text-zinc-500">
                      暂无数据
                    </p>
                  )}
                </TabsContent>
                <TabsContent value="weibo">
                  {data?.weibo?.length ? (
                    <TrendList items={data.weibo} onSelect={handleSelect} />
                  ) : (
                    <p className="py-12 text-center text-sm text-zinc-500">
                      暂无数据
                    </p>
                  )}
                </TabsContent>
              </>
            )}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
