// Rebuilds the "known" part of catalog.json from two public, MIT-licensed lists. Run: bun make.ts
// The providers at the top are written by hand; only OpenAI's list of models is filled in here.
import { readFileSync, writeFileSync } from "node:fs";

type Type = "chat" | "voice" | "hear" | "image" | "other";
const file = import.meta.dir + "/catalog.json", catalog = JSON.parse(readFileSync(file, "utf8"));

/** SpecTalk does the same to a model's name before looking it up. Keep them the same. */
const plain = (name: string) => name.toLowerCase().split("/").pop()!.replace(/:.*$/, "").replace(/[-@](20\d{6}|20\d\d-\d\d-\d\d)$/, "").replace(/[._]/g, "-");

const MODES: Record<string, Type> = {
  chat: "chat", responses: "chat", audio_speech: "voice", audio_transcription: "hear", image_generation: "image", image_edit: "image",
  embedding: "other", rerank: "other", moderation: "other", video_generation: "other", realtime: "other", ocr: "other", completion: "other", search: "other", guardrail: "other",
};
const TYPES: Record<string, Type> = { embedding: "other", rerank: "other", reranker: "other", moderation: "other", video: "other", image: "image", speech: "voice", tts: "voice", transcription: "hear", stt: "hear" };

const HAND: Record<string, Type> = { "lyria-002": "other" }; // where a list is plainly wrong. Lyria makes music.
const said = new Map<string, Set<Type>>(), openai: Record<string, Type> = {}, kinds: Record<string, number> = {};
const say = (name: string, type?: Type) => { const n = plain(name); if (type && /\d|-/.test(n) && !HAND[n]) said.set(n, (said.get(n) ?? new Set()).add(type)); };

const lite: Record<string, any> = await (await fetch("https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json")).json();
for (const [name, m] of Object.entries(lite)) {
  if (name === "sample_spec") continue;
  say(name, MODES[m.mode]);
  if (m.litellm_provider === "openai" && MODES[m.mode] && !name.includes("/") && !name.startsWith("ft:")) openai[name] = MODES[m.mode];
}

const dev: Record<string, any> = await (await fetch("https://models.dev/api.json")).json();
for (const p of Object.values(dev)) for (const m of Object.values(p.models ?? {}) as any[]) {
  kinds[m.type ?? "none"] = (kinds[m.type ?? "none"] ?? 0) + 1;
  const out: string[] = m.modalities?.output ?? [];
  if (TYPES[m.type]) say(m.id, TYPES[m.type]);
  else if (m.tool_call && out.includes("text") && !out.includes("audio")) say(m.id, "chat"); // only a chat model calls tools
}

// When the lists disagree about a model, leave it out instead of picking a side.
const known: Record<Type, string[]> = { chat: [], voice: [], hear: [], image: [], other: [] };
let unsure = 0;
for (const [name, type] of Object.entries(HAND)) said.set(name, new Set([type]));
for (const [name, types] of [...said].sort(([a], [b]) => a.localeCompare(b))) if (types.size === 1) known[[...types][0]].push(name); else unsure++;

catalog.known = known;
catalog.providers.find((p: any) => p.id === "openai").models = Object.fromEntries(Object.entries(openai).sort(([a], [b]) => a.localeCompare(b)));
catalog.updated = new Date().toISOString();
writeFileSync(file, JSON.stringify(catalog, null, 1) + "\n");
console.log(Object.fromEntries(Object.entries(known).map(([t, l]) => [t, l.length])), "left out because the lists disagree:", unsure, "OpenAI:", Object.keys(openai).length, "models.dev kinds:", kinds);
