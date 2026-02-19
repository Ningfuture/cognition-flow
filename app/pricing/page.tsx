"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, Crown, Zap } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { redeemCodeAction, type RedeemResult } from "@/app/actions/redeem";

function RedeemForm() {
  const [state, formAction, isPending] = useActionState<
    RedeemResult | null,
    FormData
  >(redeemCodeAction, null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.message);
      window.dispatchEvent(new CustomEvent("user-status-refresh"));
    } else if (state && !state.success) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label
          htmlFor="redeem-code"
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          激活码
        </label>
        <Input
          id="redeem-code"
          name="code"
          type="text"
          placeholder="请输入您的激活码"
          disabled={isPending}
          className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
        />
      </div>
      <Button
        type="submit"
        className="bg-zinc-100 text-zinc-900 hover:bg-zinc-200 sm:self-end"
        disabled={isPending}
      >
        {isPending ? "兑换中..." : "立即兑换"}
      </Button>
    </form>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight hover:text-white"
          >
            CognitionFlow
          </Link>
          <Link
            href="/"
            className="text-sm text-zinc-400 hover:text-zinc-100"
          >
            返回首页
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16">
        <section className="mb-16 text-center">
          <h1 className="mb-3 text-3xl font-bold tracking-tight md:text-4xl">
            会员方案
          </h1>
          <p className="text-zinc-400">
            畅享 AI 口播脚本生成，解锁无限创作可能
          </p>
        </section>

        <div className="mb-20 grid gap-6 md:grid-cols-3">
          {/* 月卡 */}
          <Card className="flex flex-col border-zinc-800 bg-zinc-900/50">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-zinc-700">
                <Zap className="size-5 text-amber-400" />
              </div>
              <CardTitle className="text-xl text-zinc-100">月卡 (¥9.9)</CardTitle>
              <p className="text-2xl font-bold text-zinc-100">月卡 VIP</p>
              <p className="text-sm text-zinc-500">Monthly VIP</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <p className="mb-6 text-zinc-400">
                畅享 30 天无限生成
              </p>
              <ul className="mb-6 flex-1 space-y-2 text-sm text-zinc-300">
                <li>✓ 30 天无限次生成</li>
                <li>✓ 全部风格与时长</li>
                <li>✓ 优先体验新功能</li>
              </ul>
              <Button
                asChild
                className="w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200"
              >
                <a href="https://www.banuid.com/item/8tho3h" target="_blank" rel="noopener noreferrer">
                  购买卡密
                </a>
              </Button>
            </CardContent>
          </Card>

          {/* 年卡 - 推荐 */}
          <Card className="relative flex flex-col border-amber-500/50 bg-zinc-900/80">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-500 px-3 py-0.5 text-xs font-medium text-zinc-900">
              超值推荐
            </div>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-amber-500/20">
                <Crown className="size-5 text-amber-400" />
              </div>
              <CardTitle className="text-xl text-zinc-100">年卡 (¥99)</CardTitle>
              <p className="text-2xl font-bold text-zinc-100">年卡 VIP</p>
              <p className="text-sm text-zinc-500">Yearly VIP</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <p className="mb-6 text-zinc-400">
                超值 365 天无限生成
              </p>
              <ul className="mb-6 flex-1 space-y-2 text-sm text-zinc-300">
                <li>✓ 365 天无限次生成</li>
                <li>✓ 全部风格与时长</li>
                <li>✓ 优先体验新功能</li>
                <li>✓ 平均每日更划算</li>
              </ul>
              <Button
                asChild
                className="w-full bg-amber-500 text-zinc-900 hover:bg-amber-400"
              >
                <a href="https://www.banuid.com/item/75e3r4" target="_blank" rel="noopener noreferrer">
                  购买卡密
                </a>
              </Button>
            </CardContent>
          </Card>

          {/* 积分包 */}
          <Card className="flex flex-col border-zinc-800 bg-zinc-900/50">
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-zinc-700">
                <Sparkles className="size-5 text-emerald-400" />
              </div>
              <CardTitle className="text-xl text-zinc-100">积分包 (¥5)</CardTitle>
              <p className="text-2xl font-bold text-zinc-100">包含 50 个生成积分</p>
              <p className="text-sm text-zinc-500">Credit Pack</p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <p className="mb-6 text-zinc-400">
                包含 50 个生成积分
              </p>
              <ul className="mb-6 flex-1 space-y-2 text-sm text-zinc-300">
                <li>✓ 获得 50 次完整生成额度</li>
                <li>✓ 按次扣费</li>
                <li>✓ 灵活使用</li>
                <li>✓ 用多少花多少</li>
              </ul>
              <Button
                asChild
                variant="outline"
                className="w-full border-zinc-600 text-zinc-300 hover:bg-zinc-800"
              >
                <a href="https://www.banuid.com/item/3g6zf8" target="_blank" rel="noopener noreferrer">
                  购买卡密
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* 兑换激活码 */}
        <Card className="mx-auto max-w-xl border-zinc-800 bg-zinc-900/50">
          <CardHeader>
            <CardTitle className="text-lg text-zinc-100">
              兑换激活码
            </CardTitle>
            <p className="text-sm text-zinc-500">
              已有激活码？在此输入兑换
            </p>
          </CardHeader>
          <CardContent>
            <RedeemForm />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
