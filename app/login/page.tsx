"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  loginAction,
  signupAction,
  type AuthState,
} from "@/app/auth/actions";

function LoginForm() {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    loginAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="login-email"
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          邮箱
        </label>
        <Input
          id="login-email"
          name="email"
          type="email"
          placeholder="you@example.com"
          required
          disabled={isPending}
          className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
        />
      </div>
      <div>
        <label
          htmlFor="login-password"
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          密码
        </label>
        <Input
          id="login-password"
          name="password"
          type="password"
          required
          disabled={isPending}
          className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
        />
      </div>
      {state?.error && (
        <p className="text-sm text-red-400">{state.error}</p>
      )}
      <Button
        type="submit"
        size="lg"
        className="w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200"
        disabled={isPending}
      >
        {isPending ? "登录中..." : "登录"}
      </Button>
    </form>
  );
}

function SignupForm() {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    signupAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="signup-email"
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          邮箱
        </label>
        <Input
          id="signup-email"
          name="email"
          type="email"
          placeholder="you@example.com"
          required
          disabled={isPending}
          className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
        />
      </div>
      <div>
        <label
          htmlFor="signup-password"
          className="mb-1.5 block text-sm font-medium text-zinc-300"
        >
          密码（至少 6 位）
        </label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          minLength={6}
          required
          disabled={isPending}
          className="border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
        />
      </div>
      {state?.error && (
        <p className="text-sm text-red-400">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-emerald-400">{state.success}</p>
      )}
      <Button
        type="submit"
        size="lg"
        className="w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200"
        disabled={isPending}
      >
        {isPending ? "注册中..." : "注册"}
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <div className="w-full max-w-md">
        <Card className="border-zinc-800 bg-zinc-900/80">
          <CardHeader className="text-center">
            <Link
              href="/"
              className="mb-2 inline-block text-lg font-semibold text-zinc-100 hover:text-white"
            >
              CognitionFlow
            </Link>
            <CardTitle className="text-xl text-zinc-100">
              欢迎回来
            </CardTitle>
            <p className="text-sm text-zinc-500">
              使用邮箱和密码登录或注册
            </p>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="mb-6 w-full border border-zinc-700 bg-zinc-900">
                <TabsTrigger
                  value="login"
                  className="flex-1 data-[state=active]:bg-zinc-700 data-[state=active]:text-zinc-100"
                >
                  登录
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="flex-1 data-[state=active]:bg-zinc-700 data-[state=active]:text-zinc-100"
                >
                  注册
                </TabsTrigger>
              </TabsList>
              <TabsContent value="login">
                <LoginForm />
              </TabsContent>
              <TabsContent value="signup">
                <SignupForm />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-sm text-zinc-500">
          <Link href="/" className="hover:text-zinc-300">
            ← 返回首页
          </Link>
        </p>
      </div>
    </div>
  );
}
