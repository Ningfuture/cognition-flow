export interface HistoryItem {
  id: string;
  topic: string;
  target: string;
  vibe: string;
  duration: string;
  script: string;
  createdAt: string;
}

// Server-side history fetching (replaces localStorage)
export async function fetchHistory(): Promise<HistoryItem[]> {
  try {
    const res = await fetch("/api/generations", {
      cache: "no-store",
      credentials: "include",
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.generations ?? []).map((g: any) => ({
      id: g.id,
      topic: g.topic,
      target: g.target || "",
      vibe: g.vibe || "",
      duration: g.duration || "",
      script: g.script_content || "",
      createdAt: g.created_at,
    }));
  } catch {
    return [];
  }
}

export function formatHistoryTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "刚刚";
  if (diffMins < 60) return `${diffMins} 分钟前`;
  if (diffHours < 24) return `${diffHours} 小时前`;
  if (diffDays < 7) return `${diffDays} 天前`;
  return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}
