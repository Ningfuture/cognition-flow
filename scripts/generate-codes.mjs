#!/usr/bin/env node

/**
 * 批量卡密生成脚本
 * 生成 500 张月卡、200 张年卡、1000 张积分卡，存入 Supabase 并导出 CSV（共 1700 张）
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, "..");

// 读取 .env.local
function loadEnv() {
  try {
    const envContent = readFileSync(join(rootDir, ".env.local"), "utf-8");
    const env = {};
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const [key, ...valueParts] = trimmed.split("=");
      if (key && valueParts.length > 0) {
        env[key.trim()] = valueParts.join("=").trim();
      }
    }
    return env;
  } catch (err) {
    console.error("❌ 无法读取 .env.local:", err.message);
    process.exit(1);
  }
}

// 生成随机码：格式 VIP-M-XXXXX 或 CRED-50-XXXXX
function generateCode(prefix, length = 5) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 排除易混淆字符 I, O, 0, 1
  let code = prefix + "-";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// 批量生成唯一码
function generateUniqueCodes(prefix, count, existingCodes) {
  const codes = new Set(existingCodes);
  const result = [];
  let attempts = 0;
  const maxAttempts = count * 100;

  while (result.length < count && attempts < maxAttempts) {
    attempts++;
    const code = generateCode(prefix);
    if (!codes.has(code)) {
      codes.add(code);
      result.push(code);
    }
  }

  if (result.length < count) {
    throw new Error(`生成唯一码失败：尝试 ${attempts} 次后仅生成 ${result.length}/${count} 个`);
  }

  return result;
}

async function main() {
  console.log("🚀 开始批量生成卡密...\n");

  // 1. 加载环境变量
  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("❌ 缺少 Supabase 配置：NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  // 2. 初始化 Supabase 客户端（使用 Service Role Key）
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  // 3. 查询现有卡密（避免重复）
  console.log("📋 查询现有卡密...");
  const { data: existing, error: queryErr } = await supabase
    .from("redemption_codes")
    .select("code");

  if (queryErr) {
    console.error("❌ 查询现有卡密失败:", queryErr.message);
    process.exit(1);
  }

  const existingCodes = new Set((existing || []).map((r) => r.code));
  console.log(`   已存在 ${existingCodes.size} 个卡密\n`);

  // 4. 生成卡密数据（月卡 500 + 年卡 200 + 积分卡 1000 = 1700）
  console.log("🔐 生成卡密...");
  const monthlyCodes = generateUniqueCodes("VIP-M", 500, existingCodes);
  monthlyCodes.forEach((c) => existingCodes.add(c));
  const yearlyCodes = generateUniqueCodes("VIP-Y", 200, existingCodes);
  yearlyCodes.forEach((c) => existingCodes.add(c));
  const creditCodes = generateUniqueCodes("CRED-50", 1000, existingCodes);

  const codesToInsert = [
    ...monthlyCodes.map((code) => ({
      code,
      type: "subscription",
      value: 30, // 30 天月卡
      is_used: false,
    })),
    ...yearlyCodes.map((code) => ({
      code,
      type: "subscription",
      value: 365, // 365 天年卡
      is_used: false,
    })),
    ...creditCodes.map((code) => ({
      code,
      type: "credits",
      value: 50, // 50 积分
      is_used: false,
    })),
  ];

  console.log(`   ✅ 生成 ${monthlyCodes.length} 张月卡 (VIP-M-XXXXX)`);
  console.log(`   ✅ 生成 ${yearlyCodes.length} 张年卡 (VIP-Y-XXXXX)`);
  console.log(`   ✅ 生成 ${creditCodes.length} 张积分卡 (CRED-50-XXXXX)\n`);

  // 5. 批量插入数据库
  console.log("💾 写入 Supabase...");
  const { data: inserted, error: insertErr } = await supabase
    .from("redemption_codes")
    .insert(codesToInsert)
    .select("code, type, value");

  if (insertErr) {
    console.error("❌ 插入失败:", insertErr.message);
    console.error("   详情:", insertErr);
    process.exit(1);
  }

  console.log(`   ✅ 成功插入 ${inserted.length} 条记录\n`);

  // 6. 导出 CSV
  console.log("📄 导出 CSV 文件...");
  const csvHeader = "卡密,类型,面值,状态\n";
  const csvRows = inserted.map((row) => {
    let typeLabel = "积分卡";
    let valueLabel = `${row.value}积分`;
    if (row.type === "subscription") {
      typeLabel = row.value === 365 ? "年卡VIP" : "月卡VIP";
      valueLabel = `${row.value}天`;
    }
    return `${row.code},${typeLabel},${valueLabel},未使用`;
  });
  const csvContent = csvHeader + csvRows.join("\n");

  const csvPath = join(rootDir, "codes.csv");
  writeFileSync(csvPath, csvContent, "utf-8");
  console.log(`   ✅ CSV 已保存至: ${csvPath}\n`);

  // 7. 统计信息
  console.log("📊 生成统计:");
  console.log(`   月卡 (subscription 30天): ${monthlyCodes.length} 张`);
  console.log(`   年卡 (subscription 365天): ${yearlyCodes.length} 张`);
  console.log(`   积分卡 (credits): ${creditCodes.length} 张`);
  console.log(`   总计: ${inserted.length} 张\n`);

  console.log("✨ 批量生成完成！");
  console.log(`   卡密文件: codes.csv`);
  console.log(`   数据库: ${inserted.length} 条记录已入库`);
}

main().catch((err) => {
  console.error("❌ 脚本执行失败:", err);
  process.exit(1);
});
