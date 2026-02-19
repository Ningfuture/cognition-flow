import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { getTrends } from "@/app/actions/trends";

type TrendRow = {
  niche: string;
  title: string;
  hot?: string | null;
};

function normalizeRow(row: Record<string, unknown>): TrendRow | null {
  const nicheRaw = row.niche ?? row.platform ?? row.source ?? row.channel;
  const titleRaw = row.title ?? row.topic ?? row.keyword ?? row.word ?? row.name;
  const hotRaw = row.hot ?? row.heat ?? row.score ?? row.rank_value ?? row.virality_score ?? null;

  const niche = String(nicheRaw ?? "").trim();
  const title = String(titleRaw ?? "").trim();
  if (!niche || !title) return null;

  return {
    niche,
    title,
    hot: hotRaw === null || hotRaw === undefined ? null : String(hotRaw),
  };
}

// 仅支持 抖音 / 全网
const NICHE_ALIAS: Record<string, string> = {
  douyin: "抖音",
  weibo: "全网",
  wb: "全网",
  networkhot: "全网",
};

function normalizeNiche(raw: string): string {
  const t = raw.trim();
  if (t === "抖音") return "抖音";
  const lower = t.toLowerCase();
  return NICHE_ALIAS[lower] ?? "全网";
}

export async function GET() {
  try {
    // 1. 用 admin 直接拉取全部数据（绕过 RLS），确保能读到库里的内容
    const admin = createAdminClient();
    const { data: rawData, error } = await admin
      .from("ai_trends")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      console.error("ai_trends direct fetch error:", error);
      return NextResponse.json({ success: true, trends: [], error: String(error.message) });
    }

    let trends = (rawData ?? [])
      .map((r) => normalizeRow(r as unknown as Record<string, unknown>))
      .filter(Boolean) as TrendRow[];

    // 2. 统一 niche 命名（英文 -> 中文）
    trends = trends.map((t) => ({ ...t, niche: normalizeNiche(t.niche) }));

    // 3. 若无 抖音/全网 数据，走 lazy refresh (TianAPI + DB)
    const hasRequired = trends.some((t) => t.niche === "抖音" || t.niche === "全网");
    if (!hasRequired) {
      const rows = await getTrends();
      const refreshed = (rows ?? [])
        .map((r) => normalizeRow(r as unknown as Record<string, unknown>))
        .filter(Boolean) as TrendRow[];
      trends = refreshed.length ? refreshed : trends;
    }

    return NextResponse.json({ success: true, trends });
  } catch (e) {
    console.error("ai-trends route error:", e);
    return NextResponse.json({ success: true, trends: [] as TrendRow[] });
  }
}

