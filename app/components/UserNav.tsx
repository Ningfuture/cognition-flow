"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { signOutFormAction } from "@/app/auth/actions";

interface UserStatus {
  email: string | null;
  credits: number;
  isVip: boolean;
}

function truncateEmail(email: string, maxLen = 20): string {
  if (email.length <= maxLen) return email;
  const [local, domain] = email.split("@");
  if (!domain) return email.slice(0, maxLen) + "…";
  const maxLocal = maxLen - domain.length - 3;
  if (maxLocal <= 3) return email.slice(0, maxLen) + "…";
  return local.slice(0, maxLocal) + "…@" + domain;
}

export function UserNav() {
  const [status, setStatus] = useState<UserStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = () => {
    fetch("/api/user/status")
      .then((res) => res.json())
      .then((data) =>
        setStatus({
          email: data.email ?? null,
          credits: data.credits ?? 0,
          isVip: data.isVip ?? false,
        })
      )
      .catch(() => setStatus(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  useEffect(() => {
    const handler = () => fetchStatus();
    window.addEventListener("user-status-refresh", handler);
    return () => window.removeEventListener("user-status-refresh", handler);
  }, []);

  if (loading) {
    return (
      <div className="h-9 w-24 animate-pulse rounded-md bg-zinc-800" />
    );
  }

  if (!status?.email) {
    return (
      <Link
        href="/login"
        className="rounded-md border border-zinc-600 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:border-zinc-500 hover:bg-zinc-800 hover:text-zinc-100"
      >
        登录 / 注册
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="truncate text-zinc-400" title={status.email}>
        {truncateEmail(status.email)}
      </span>
      <span className="text-zinc-500">|</span>
      <span className="text-zinc-300">
        💎 积分: {status.isVip ? "∞" : status.credits}
      </span>
      <Link
        href="/pricing"
        className="rounded border border-zinc-600 px-2 py-1 text-xs text-amber-400 transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-300"
      >
        充值
      </Link>
      <form action={signOutFormAction}>
        <button
          type="submit"
          className="rounded-md border border-zinc-600 px-3 py-1.5 text-zinc-300 transition-colors hover:border-zinc-500 hover:bg-zinc-800 hover:text-zinc-100"
        >
          退出登录
        </button>
      </form>
    </div>
  );
}
