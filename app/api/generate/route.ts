import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/utils/supabase/server";

const BASE_SYSTEM_PROMPT = `你是一个百万粉丝的知识博主幕后操盘手。请根据用户的主题、受众、风格和时长，撰写口播脚本。

必须严格遵守结构（使用【】标注各部分标题）：
1. 【黄金3秒开头】(Hook)：第一句话必须极其抓人，甚至通过冒犯用户来引起注意。
2. 【核心认知反转】(Core Concept)：不要讲道理，要讲反直觉的认知。
3. 【金句结尾 + 引导关注】(CTA)：最后用一句金句结尾，并引导关注。

口语化：去除所有书面语，多用短句。`;

function buildDurationInstruction(duration: string): string {
  if (duration.includes("短视频") || duration.includes("30秒")) {
    return "时长要求：短视频(约150字)。必须极快节奏，直接切入痛点，每句话都要有冲击力，杜绝铺垫。";
  }
  if (duration.includes("深度长文") || duration.includes("90秒") || duration.includes("500字")) {
    return "时长要求：深度长文(约500字)。允许铺垫，但必须包含具体案例或数据支撑，论证要有层次。";
  }
  return "时长要求：中视频(约300字)。节奏适中，有起承转合，核心论点要有充分展开。";
}

function buildVibeInstruction(vibe: string): string {
  const vibeMap: Record<string, string> = {
    "硅谷暴君 (马斯克/硬核风)":
      "风格：极度理性，甚至带点攻击性。像马斯克一样直接、不容置疑，敢于挑战常识。",
    "温柔一刀 (罗翔/哲理风)":
      "风格：逻辑缜密，引经据典，发人深省。像罗翔一样娓娓道来，用案例和法理引发思考。",
    "财富收割 (华尔街/搞钱风)":
      "风格：极度功利，充满煽动性和紧迫感。强调机会、风口、行动力。",
    "深夜电台 (情感/共鸣风)":
      "风格：走心，讲故事，挖掘情绪痛点。营造陪伴感，引发共鸣。",
    "黑客揭秘 (阴谋论/反直觉风)":
      "风格：「你们都被骗了」式的揭露感，反直觉，揭秘所谓的真相，制造认知冲击。",
    "极简主义 (乔布斯/禅意风)":
      "风格：短句，留白，高格调。一句话说透，不啰嗦。",
  };
  return vibeMap[vibe] ?? `风格：${vibe}。请严格按此语气撰写。`;
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "请在 .env.local 中配置 DEEPSEEK_API_KEY" },
        { status: 500 }
      );
    }

    // 1. Check auth
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "请先登录再使用" },
        { status: 401 }
      );
    }

    // 2. Check profile (VIP or credits) - 双轨制扣费逻辑
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("vip_expire_date, credits")
      .eq("id", user.id)
      .single();

    if (profileErr || !profile) {
      console.error("Profile fetch error:", profileErr);
      return NextResponse.json(
        { error: "用户信息获取失败，请重试" },
        { status: 500 }
      );
    }

    const vipExpire = profile.vip_expire_date ?? null;
    let credits = profile.credits ?? 0;

    // VIP 判断：vip_expire_date 存在且大于当前时间
    const isVip = vipExpire !== null && new Date(vipExpire) > new Date();

    // 3. 双轨制扣费逻辑
    if (isVip) {
      // VIP 用户：直接放行，不扣除任何积分
      console.log(`[VIP用户] ${user.id} 免扣费生成`);
    } else {
      // 非 VIP：检查积分是否 >= 1
      if (credits < 1) {
        return NextResponse.json(
          { error: "积分不足，请前往充值" },
          { status: 403 }
        );
      }
      // 扣除 1 积分
      const { error: updateErr } = await supabase
        .from("profiles")
        .update({ credits: credits - 1 })
        .eq("id", user.id);
      if (updateErr) {
        console.error("Credit deduct error:", updateErr);
        return NextResponse.json(
          { error: "积分扣减失败，请重试" },
          { status: 500 }
        );
      }
      credits -= 1;
      console.log(`[积分用户] ${user.id} 扣除1积分，剩余: ${credits}`);
    }

    const { topic, target, vibe, duration } = (await request.json()) as {
      topic?: string;
      target?: string;
      vibe?: string;
      duration?: string;
    };

    if (!topic || typeof topic !== "string") {
      return NextResponse.json(
        { error: "主题 (topic) 不能为空" },
        { status: 400 }
      );
    }

    const durationInstr = buildDurationInstruction(duration || "中视频 (60秒 / ~300字)");
    const vibeInstr = buildVibeInstruction(vibe || "硅谷暴君 (马斯克/硬核风)");
    const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${durationInstr}\n${vibeInstr}`;

    const userPrompt = `主题：${topic}\n受众：${target || "大学生"}\n风格：${vibe || "硅谷暴君"}\n时长：${duration || "中视频"}\n\n请生成符合上述要求的口播脚本，必须包含【黄金3秒开头】、【核心认知反转】、【金句结尾 + 引导关注】三部分，使用 Markdown 格式。`;

    const client = new OpenAI({
      apiKey,
      baseURL: "https://api.deepseek.com",
    });
    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.8,
    });

    const script = completion.choices[0]?.message?.content?.trim() ?? "";

    // 4. Save to generations table (only existing columns: user_id, topic, script_content)
    const { data: generation, error: saveErr } = await supabase
      .from("generations")
      .insert({
        user_id: user.id,
        topic: topic.trim(),
        script_content: script || "(空)",
      })
      .select("id")
      .single();

    if (saveErr) {
      console.error("Save generation error:", saveErr.message, saveErr.details);
      // Still return script so user doesn't lose content; frontend can refresh history later
    }

    return NextResponse.json({
      script,
      credits,
      isVip,
      vipExpireDate: vipExpire,
      generationId: generation?.id ?? null,
    });
  } catch (e) {
    console.error("Generate error:", e);
    const msg = e instanceof Error ? e.message : "生成失败";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
