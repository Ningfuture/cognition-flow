"use server";

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function signup(email: string, password: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: undefined },
  });

  if (error) {
    if (error.message.includes("already registered") || error.code === "user_already_exists") {
      return { error: "该邮箱已被注册" };
    }
    if (error.message.includes("Password")) {
      return { error: "密码不符合要求" };
    }
    return { error: error.message };
  }

  // Profile is auto-created via database trigger (handle_new_user)
  if (data?.user) {
    return { success: true };
  }

  return { error: "注册失败，请重试" };
}

export async function login(email: string, password: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes("Invalid login")) {
      return { error: "邮箱或密码错误" };
    }
    return { error: error.message };
  }

  if (data?.user) {
    redirect("/");
  }

  return { error: "登录失败，请重试" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/** Form action wrapper for sign out button */
export async function signOutFormAction(_formData?: FormData) {
  await signOut();
}

// Form-compatible wrappers for useActionState
export type AuthState = { error?: string; success?: string } | null;

export async function loginAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim();
  const password = formData.get("password") as string;

  if (!email) return { error: "请输入邮箱" };
  if (!password) return { error: "请输入密码" };

  const result = await login(email, password);
  if (result?.error) return { error: result.error };
  return null; // redirect() throws, so we never reach here on success
}

export async function signupAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim();
  const password = formData.get("password") as string;

  if (!email) return { error: "请输入邮箱" };
  if (!password) return { error: "请输入密码" };
  if (password.length < 6) return { error: "密码至少 6 位" };

  const result = await signup(email, password);
  if (result?.error) return { error: result.error };
  return { success: "注册成功，请登录" };
}
