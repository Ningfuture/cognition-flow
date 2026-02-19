import { createClient } from "@/utils/supabase/server";

export interface UserStatus {
  isVip: boolean;
  credits: number;
  expireDate: Date | null;
  email: string | null;
}

/**
 * Returns VIP status, credits, and VIP expiry for the current user.
 * Call from Server Components or Server Actions only.
 */
export async function getUserStatus(): Promise<UserStatus> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { isVip: false, credits: 0, expireDate: null, email: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("vip_expire_date, credits")
    .eq("id", user.id)
    .single();

  const vipExpire = profile?.vip_expire_date ?? null;
  const credits = profile?.credits ?? 0;

  const expireDate = vipExpire ? new Date(vipExpire) : null;
  const isVip = expireDate !== null && expireDate > new Date();

  return {
    isVip,
    credits,
    expireDate,
    email: user.email ?? null,
  };
}
