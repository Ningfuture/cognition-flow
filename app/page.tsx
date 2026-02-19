"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Github, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Sidebar } from "@/app/components/Sidebar";
import { TrendRadar } from "@/app/components/TrendRadar";
import { UserNav } from "@/app/components/UserNav";
import { TeleprompterScript } from "@/app/components/TeleprompterScript";
import Link from "next/link";
import { type HistoryItem } from "@/lib/history";

const TARGET_OPTIONS = [
  { value: "大学生", label: "大学生" },
  { value: "创业者", label: "创业者" },
  { value: "职场新人", label: "职场新人" },
  { value: "焦虑的中产", label: "焦虑的中产" },
] as const;

const VIBE_OPTIONS = [
  { value: "硅谷暴君 (马斯克/硬核风)", label: "硅谷暴君 (马斯克/硬核风)" },
  { value: "温柔一刀 (罗翔/哲理风)", label: "温柔一刀 (罗翔/哲理风)" },
  { value: "财富收割 (华尔街/搞钱风)", label: "财富收割 (华尔街/搞钱风)" },
  { value: "深夜电台 (情感/共鸣风)", label: "深夜电台 (情感/共鸣风)" },
  { value: "黑客揭秘 (阴谋论/反直觉风)", label: "黑客揭秘 (阴谋论/反直觉风)" },
  { value: "极简主义 (乔布斯/禅意风)", label: "极简主义 (乔布斯/禅意风)" },
] as const;

const DURATION_OPTIONS = [
  { value: "短视频 (30秒 / ~150字)", label: "短视频 (30秒 / ~150字)" },
  { value: "中视频 (60秒 / ~300字)", label: "中视频 (60秒 / ~300字)" },
  { value: "深度长文 (90秒+ / ~500字)", label: "深度长文 (90秒+ / ~500字)" },
] as const;

const INSUFFICIENT_CREDITS_PATTERN = /积分不足|insufficient/i;

export default function CognitionFlowPage() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [target, setTarget] = useState("大学生");
  const [vibe, setVibe] = useState("硅谷暴君 (马斯克/硬核风)");
  const [duration, setDuration] = useState("中视频 (60秒 / ~300字)");
  const [script, setScript] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trendSidebarOpen, setTrendSidebarOpen] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  function handleSelectHistory(item: HistoryItem) {
    setTopic(item.topic);
    setTarget(item.target);
    setVibe(item.vibe);
    setDuration(item.duration);
    setScript(item.script);
  }

  async function handleGenerate() {
    if (!topic.trim()) return;
    setLoading(true);
    setScript("");
    setLastError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          target,
          vibe,
          duration,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || res.statusText);
      }
      const data = await res.json();
      const newScript = data.script || "";
      setScript(newScript);
      setLastError(null);
      // Refresh user status (credits) and 生成历史 sidebar
      window.dispatchEvent(new CustomEvent("user-status-refresh"));
      window.dispatchEvent(new CustomEvent("history-refresh"));
      toast.success("脚本生成完毕 🚀");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "未知错误";
      setScript(`生成失败：${msg}`);
      setLastError(msg);
      const isInsufficient = INSUFFICIENT_CREDITS_PATTERN.test(msg);
      if (isInsufficient) {
        toast.error("积分不足，点击充值", {
          action: {
            label: "去充值",
            onClick: () => router.push("/pricing"),
          },
        });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!script) return;
    await navigator.clipboard.writeText(script);
    toast.success("已复制到剪贴板 ✅");
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Sidebar
              open={sidebarOpen}
              onOpenChange={setSidebarOpen}
              onSelectHistory={handleSelectHistory}
            />
            <span className="text-lg font-semibold tracking-tight">
              CognitionFlow
            </span>
          </div>
          <div className="flex items-center gap-3">
            <UserNav />
            <TrendRadar
              open={trendSidebarOpen}
              onOpenChange={setTrendSidebarOpen}
              onSelectTopic={(title) => setTopic(title)}
            />
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 transition-colors hover:text-zinc-100"
              aria-label="GitHub"
            >
              <Github className="size-5" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        {/* Hero */}
        <section className="mb-12 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-4xl">
            停止平庸。用 AI 生成顶级认知口播文案。
          </h1>
          <p className="text-zinc-400">
            输入主题，3秒生成 1000 点赞的短视频脚本。
          </p>
        </section>

        {/* Input + Output Layout */}
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Input Zone */}
          <Card className="border-zinc-800 bg-zinc-900/50">
            <CardHeader>
              <h2 className="text-sm font-medium text-zinc-400">参数配置</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  主题 (Topic)
                </label>
                <Input
                  placeholder="穷人思维 vs 富人思维"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  受众 (Target)
                </label>
                <Select value={target} onValueChange={setTarget}>
                  <SelectTrigger className="w-full border-zinc-700 bg-zinc-900 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-700 bg-zinc-900">
                    {TARGET_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  风格 (Vibe)
                </label>
                <Select value={vibe} onValueChange={setVibe}>
                  <SelectTrigger className="w-full border-zinc-700 bg-zinc-900 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-700 bg-zinc-900">
                    {VIBE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  预计时长
                </label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger className="w-full border-zinc-700 bg-zinc-900 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-700 bg-zinc-900">
                    {DURATION_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                size="lg"
                className="h-12 w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200"
                onClick={handleGenerate}
                disabled={loading || !topic.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    生成中...
                  </>
                ) : (
                  "生成 (Generate)"
                )}
              </Button>
              {lastError && INSUFFICIENT_CREDITS_PATTERN.test(lastError) && (
                <Link
                  href="/pricing"
                  className="mt-2 block text-center text-sm text-amber-400 hover:text-amber-300 hover:underline"
                >
                  积分不足，点击充值
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Output Zone - Teleprompter */}
          <Card className="border-zinc-800 bg-zinc-900/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-400">生成脚本</h2>
              {script && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-zinc-600 text-zinc-300 hover:bg-zinc-800"
                  onClick={handleCopy}
                >
                  <Copy className="size-4" />
                  一键复制
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <div className="min-h-[360px] rounded-md border border-zinc-800 bg-zinc-950 p-4">
                {script ? (
                  <TeleprompterScript script={script} />
                ) : (
                  <p className="py-12 text-center text-zinc-500">
                    输入主题并点击生成，脚本将在此显示。
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
