"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createClient as createServerClient } from "@/utils/supabase/server";

export type RedeemResult =
  | { success: true; message: string }
  | { success: false; error: string };

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function redeemCode(code: string): Promise<RedeemResult> {
  const trimmed = code?.trim().toUpperCase();
  if (!trimmed) return { success: false, error: "请输入激活码" };

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "请先登录再兑换" };

  const admin = getAdminClient();
  const { data: row, error: fetchErr } = await admin
    .from("redemption_codes")
    .select("id, type, value, is_used")
    .eq("code", trimmed)
    .single();

  if (fetchErr || !row) return { success: false, error: "无效的激活码" };
  if (row.is_used) return { success: false, error: "激活码已被使用" };

  const type = row.type as "subscription" | "credits";
  const value = Number(row.value) || 0;
  if (!["subscription", "credits"].includes(type) || value <= 0) {
    return { success: false, error: "无效的激活码" };
  }

  const now = new Date();

  // 1. Mark code as used
  const { error: codeErr } = await admin
    .from("redemption_codes")
    .update({
      is_used: true,
      used_by: user.id,
      used_at: now.toISOString(),
    })
    .eq("id", row.id);

  if (codeErr) {
    console.error("Redeem code update error:", codeErr);
    return { success: false, error: "兑换失败，请重试" };
  }

  // 2. Update profiles
  const { data: profile } = await admin
    .from("profiles")
    .select("vip_expire_date, credits")
    .eq("id", user.id)
    .single();

  if (type === "credits") {
    const credits = (profile?.credits ?? 0) + value;
    const { error: profileErr } = await admin
      .from("profiles")
      .update({ credits })
      .eq("id", user.id);
    if (profileErr) {
      console.error("Redeem credits update error:", profileErr);
      return { success: false, error: "兑换失败，请重试" };
    }
  } else {
    const current = profile?.vip_expire_date ? new Date(profile.vip_expire_date) : null;
    const base = current && current > now ? current : now;
    const vipExpire = new Date(base);
    vipExpire.setDate(vipExpire.getDate() + value);
    const { error: profileErr } = await admin
      .from("profiles")
      .update({ vip_expire_date: vipExpire.toISOString() })
      .eq("id", user.id);
    if (profileErr) {
      console.error("Redeem subscription update error:", profileErr);
      return { success: false, error: "兑换失败，请重试" };
    }
  }

  revalidatePath("/pricing");
  return { success: true, message: "兑换成功！" };
}

/** Form action wrapper for redeem code */
export async function redeemCodeAction(
  _prevState: RedeemResult | null,
  formData: FormData
): Promise<RedeemResult | null> {
  const code = (formData.get("code") as string)?.trim();
  if (!code) return { success: false, error: "请输入激活码" };
  return redeemCode(code);
}
