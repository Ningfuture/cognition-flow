import "server-only";

import OpenAI from "openai";
import { createAdminClient } from "@/utils/supabase/admin";

export const FIXED_TABS = ["抖音", "全网"] as const;

const STALE_MS = 24 * 60 * 60 * 1000;
const TOP_N = 50;

/** 与 public.ai_trends 表列一致：topic、virality_score */
type AiTrendRow = {
  niche: string;
  topic: string;
  virality_score?: string | null;
  created_at?: string | null;
};

const refreshLocks = new Map<string, Promise<void>>();

/**
 * 将天行接口返回的热度（含 "1210.2w" 等）清洗为数据库可存的纯整数。
 * - 含 "w"/"W"：去尾后转浮点 × 10000
 * - 含 "k"/"K"：去尾后转浮点 × 1000
 * - 其他：Number/parseFloat 后取整
 * - 失败返回 0
 */
function parseViralityScore(score: unknown): number {
  if (score === null || score === undefined) return 0;
  const str = String(score).trim();
  if (!str) return 0;
  const s = str.toLowerCase();
  let num: number;
  if (/w/.test(s)) {
    num = parseFloat(str.replace(/\s*w\s*$/gi, "").trim()) * 10000;
  } else if (/k/.test(s)) {
    num = parseFloat(str.replace(/\s*k\s*$/gi, "").trim()) * 1000;
  } else {
    num = parseFloat(str) || Number(score);
  }
  const result = Math.round(Number(num));
  return Number.isFinite(result) ? result : 0;
}

function buildPromptForNiche(niche: string): string {
  if (niche === "抖音") {
    return "Generate 5 viral short video topics currently trending on Douyin China.";
  }
  if (niche === "全网") {
    return "Generate 5 hot social/news topics trending across Chinese internet (Weibo, Zhihu, etc).";
  }
  return `Generate 5 trending topics for ${niche}.`;
}

function parseTopics(text: string): string[] {
  const trimmed = text.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .map((x) => String(x).trim())
        .filter(Boolean)
        .slice(0, TOP_N);
    }
  } catch {
    /* ignore */
  }
  return trimmed
    .split(/\r?\n+/)
    .map((l) => l.replace(/^\s*[-*•\d.、]+\s*/, "").trim())
    .filter(Boolean)
    .slice(0, TOP_N);
}

async function generateTopicsByAI(niche: string): Promise<{ title: string; hot?: string }[]> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return [];

  const client = new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
  });

  const system =
    "You are a China social media trend analyst. Return ONLY a JSON array of 5 strings. No markdown, no numbering. Each string is a concise topic title in Chinese.";

  const completion = await client.chat.completions.create({
    model: "deepseek-chat",
    messages: [
      { role: "system", content: system },
      { role: "user", content: buildPromptForNiche(niche) },
    ],
    temperature: 0.9,
  });

  const content = completion.choices[0]?.message?.content ?? "[]";
  const topics = parseTopics(content);
  return topics.map((title) => ({ title, hot: undefined }));
}

type TianApiItem = Record<string, unknown>;

/** 静态兜底：3 条假数据，不依赖任何 API，保证前端永不空列表 */
function getStaticFallbackItems(niche: string): { title: string; hot?: string }[] {
  const label = niche === "抖音" ? "抖音" : "全网";
  return [
    { title: "API拉取失败_系统默认热搜1", hot: "99" },
    { title: "API拉取失败_系统默认热搜2", hot: "99" },
    { title: "API拉取失败_系统默认热搜3", hot: "99" },
  ].map((t) => ({ ...t, title: `${t.title}(${label})` }));
}

function getStaticFallbackRows(niche: string): AiTrendRow[] {
  return getStaticFallbackItems(niche).map(({ title, hot }) => ({
    niche,
    topic: title,
    virality_score: hot ?? null,
    created_at: new Date().toISOString(),
  }));
}

/**
 * 请求天行 API：打日志、打印完整返回体、code !== 200 时抛错。
 */
async function fetchTrendData(niche: string): Promise<{ title: string; hot?: string }[]> {
  const apiKey = process.env.TIANAPI_KEY;
  const normalized = niche === "抖音" ? "抖音" : "全网";

  if (!apiKey) {
    throw new Error("TIANAPI_KEY 未配置");
  }

  let url: string;
  if (normalized === "抖音") {
    url = `https://apis.tianapi.com/douyinhot/index?key=${apiKey}`;
  } else {
    url = `https://apis.tianapi.com/networkhot/index?key=${apiKey}`;
  }

  console.log(`[热榜更新] 准备调用天行 API 获取: ${normalized}`);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    const json = (await res.json()) as Record<string, unknown>;
    clearTimeout(timeout);

    console.log("[天行API原始返回]:", json);

    const code = json.code as number | undefined;
    if (code !== 200) {
      throw new Error("天行API业务报错");
    }

    const result = json.result as Record<string, unknown> | undefined;
    const list = (result?.list ?? result?.newslist ?? []) as TianApiItem[];
    if (!Array.isArray(list) || list.length === 0) return [];

    const items = list.slice(0, TOP_N).map((item) => {
      const topic =
        (item.word as string) ??
        (item.title as string) ??
        (item.keyword as string) ??
        (item.name as string) ??
        "";
      const hotRaw = item.hotindex ?? item.hot ?? item.heat ?? item.count;
      const hot =
        hotRaw !== null && hotRaw !== undefined
          ? typeof hotRaw === "number"
            ? hotRaw >= 10000
              ? `${(hotRaw / 10000).toFixed(1)}w`
              : String(hotRaw)
            : String(hotRaw)
          : undefined;
      return { title: String(topic).trim(), hot };
    });
    return items.filter((i) => i.title);
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Strict 24h cache: query DB first. Only call TianAPI when data is missing or older than 24h.
 * Returns rows for this niche. On API failure, falls back to LLM and saves to DB.
 */
async function getTrendsForNiche(
  admin: ReturnType<typeof createAdminClient>,
  niche: string
): Promise<AiTrendRow[]> {
  const normalized = resolveNiche(niche);

  // ——— Step 1: Query the database first (zero API cost) ———
  const { data: existing, error: queryError } = await admin
    .from("ai_trends")
    .select("niche, topic, virality_score, created_at")
    .eq("niche", normalized)
    .order("created_at", { ascending: false })
    .limit(TOP_N);

  if (queryError) {
    console.error("ai_trends query error:", normalized, queryError);
    return getStaticFallbackRows(normalized);
  }

  const rows = (existing ?? []) as AiTrendRow[];

  // ——— Step 2: Check expiration (24-hour rule) ———
  const latestAt = rows[0]?.created_at ? new Date(rows[0].created_at).getTime() : 0;
  const isFresh = latestAt > 0 && Date.now() - latestAt < STALE_MS;
  if (rows.length > 0 && isFresh) {
    return rows;
  }

  // ——— Step 3: Fetch & cache (only if missing or expired) ———
  const existingLock = refreshLocks.get(normalized);
  if (existingLock) {
    await existingLock;
    const { data: afterLock } = await admin
      .from("ai_trends")
      .select("niche, topic, virality_score, created_at")
      .eq("niche", normalized)
      .order("created_at", { ascending: false })
      .limit(TOP_N);
    const out = (afterLock ?? []) as AiTrendRow[];
    return out.length > 0 ? out : getStaticFallbackRows(normalized);
  }

  const lock = (async (): Promise<void> => {
    let items: { title: string; hot?: string }[] = [];
    try {
      items = await fetchTrendData(normalized);
      if (items.length === 0) {
        items = getStaticFallbackItems(normalized);
      }
    } catch (e) {
      console.error(`[致命错误] ${normalized} 更新失败:`, e);
      items = getStaticFallbackItems(normalized);
    }

    if (items.length === 0) {
      items = getStaticFallbackItems(normalized);
    }

    const { error: delErr } = await admin.from("ai_trends").delete().eq("niche", normalized);
    if (delErr) {
      console.error("[热榜更新] 删除旧数据失败:", normalized, delErr);
      return;
    }

    const payload = items.map(({ title, hot }) => ({
      niche: normalized,
      topic: title,
      virality_score: parseViralityScore(hot),
    }));
    const { error: insErr } = await admin.from("ai_trends").insert(payload);
    if (insErr) {
      console.error("[热榜更新] 数据写入 Supabase 失败:", normalized, insErr);
      return;
    }
    console.log("[热榜更新] 数据写入 Supabase 成功");
  })();

  refreshLocks.set(normalized, lock);
  try {
    await lock;
  } finally {
    refreshLocks.delete(normalized);
  }

  const { data: refreshed } = await admin
    .from("ai_trends")
    .select("niche, topic, virality_score, created_at")
    .eq("niche", normalized)
    .order("created_at", { ascending: false })
    .limit(TOP_N);

  const out = (refreshed ?? []) as AiTrendRow[];
  return out.length > 0 ? out : getStaticFallbackRows(normalized);
}

function resolveNiche(niche: string): string {
  const t = niche.trim();
  if (t === "抖音") return "抖音";
  return "全网";
}

/**
 * Returns trends for 抖音 and 全网.
 * Strict 24h cache: DB is read first; TianAPI is called at most once per 24h per niche.
 * On TianAPI failure, falls back to LLM and saves to DB.
 */
export async function getTrends(): Promise<AiTrendRow[]> {
  const admin = createAdminClient();
  const required: readonly string[] = ["抖音", "全网"];

  const results = await Promise.all(
    required.map((niche) => getTrendsForNiche(admin, niche))
  );

  return results.flat();
}
