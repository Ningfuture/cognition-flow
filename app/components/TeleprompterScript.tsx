"use client";

import ReactMarkdown from "react-markdown";

const SECTION_PATTERNS = [
  { key: "hook", regex: /【黄金3秒开头】[^]*?(?=【|$)/, label: "Hook" },
  { key: "core", regex: /【核心认知反转】[^]*?(?=【|$)/, label: "Core" },
  { key: "cta", regex: /【金句结尾[^】]*】[^]*?(?=【|$)/, label: "CTA" },
];

const SECTION_STYLES: Record<string, string> = {
  hook: "border-l-4 border-amber-500/80 bg-amber-500/5",
  core: "border-l-4 border-zinc-500/60 bg-zinc-500/5",
  cta: "border-l-4 border-emerald-500/60 bg-emerald-500/5",
};

function extractSections(script: string): { key: string; content: string }[] {
  const sections: { key: string; content: string }[] = [];
  let remaining = script;

  for (const { key, regex } of SECTION_PATTERNS) {
    const match = remaining.match(regex);
    if (match) {
      sections.push({ key, content: match[0].trim() });
      remaining = remaining.replace(match[0], "");
    }
  }

  if (remaining.trim() && sections.length === 0) {
    return [{ key: "default", content: script }];
  }
  if (remaining.trim()) {
    sections.push({ key: "default", content: remaining.trim() });
  }
  return sections;
}

interface TeleprompterScriptProps {
  script: string;
}

export function TeleprompterScript({ script }: TeleprompterScriptProps) {
  const sections = extractSections(script);

  return (
    <div className="space-y-4 text-lg leading-relaxed">
      {sections.map(({ key, content }) => (
        <div
          key={key}
          className={`rounded-r-md px-4 py-3 ${SECTION_STYLES[key] ?? "bg-zinc-800/30"}`}
        >
          <div className="prose prose-invert prose-lg max-w-none [&_p]:my-2 [&_p]:text-zinc-200 [&_strong]:text-zinc-100">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
      ))}
    </div>
  );
}
