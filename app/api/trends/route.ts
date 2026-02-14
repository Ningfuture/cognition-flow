import { NextResponse } from "next/server";

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
let cache: { data: TrendsResponse["data"] | null; lastUpdated: number } = {
  data: null,
  lastUpdated: 0,
};

const MOCK_DOUYIN = [
  { title: "普通人如何用AI赚钱", hot: "100w" },
  { title: "DeepSeek保姆级教程", hot: "80w" },
  { title: "大学生副业推荐", hot: "65w" },
  { title: "认知觉醒", hot: "52w" },
  { title: "自媒体IP打造", hot: "48w" },
];

const MOCK_WEIBO = [
  { title: "央视评AI乱象", hot: "1200w" },
  { title: "90后搞钱实录", hot: "980w" },
  { title: "只有必须变强", hot: "756w" },
  { title: "职场潜规则", hot: "620w" },
  { title: "时间管理", hot: "510w" },
];

interface TrendItem {
  title: string;
  hot: string;
}

interface TrendsResponse {
  success: boolean;
  data: {
    douyin: TrendItem[];
    weibo: TrendItem[];
  };
}

function normalizeHotlist(raw: unknown): TrendItem[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw.slice(0, 50).map((item: Record<string, unknown>, idx: number) => {
    const title =
      (item.title as string) ??
      (item.word as string) ??
      (item.name as string) ??
      String(item);
    const hotRaw = item.hot ?? item.hot_value ?? item.heat ?? item.count;
    const hot =
      typeof hotRaw === "number"
        ? hotRaw >= 10000
          ? `${(hotRaw / 10000).toFixed(0)}w`
          : String(hotRaw)
        : String(hotRaw ?? "");
    return { title: String(title).trim() || `热搜${idx + 1}`, hot };
  });
}

async function fetchHotlist(
  type: "douyinHot" | "wbHot"
): Promise<TrendItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `https://api.vvhan.com/api/hotlist?type=${type}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as Record<string, unknown>;
    const data = json.data ?? json.list ?? json.result;
    return normalizeHotlist(data);
  } catch {
    clearTimeout(timeout);
    return type === "douyinHot" ? MOCK_DOUYIN : MOCK_WEIBO;
  }
}

export async function GET() {
  const now = Date.now();
  const cached = cache.data;
  if (cached && now - cache.lastUpdated < CACHE_TTL_MS) {
    return NextResponse.json({
      success: true,
      data: cached,
    } satisfies TrendsResponse);
  }

  try {
    const [douyin, weibo] = await Promise.all([
      fetchHotlist("douyinHot"),
      fetchHotlist("wbHot"),
    ]);

    const data: TrendsResponse["data"] = {
      douyin: douyin.length > 0 ? douyin : MOCK_DOUYIN,
      weibo: weibo.length > 0 ? weibo : MOCK_WEIBO,
    };

    cache = { data, lastUpdated: now };

    return NextResponse.json({
      success: true,
      data,
    } satisfies TrendsResponse);
  } catch {
    const fallback: TrendsResponse["data"] = {
      douyin: MOCK_DOUYIN,
      weibo: MOCK_WEIBO,
    };
    cache = { data: fallback, lastUpdated: now };
    return NextResponse.json({
      success: true,
      data: fallback,
    } satisfies TrendsResponse);
  }
}
