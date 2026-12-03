import type { BotEngine, BotRequest, Defense, Level } from "../types";
import { openRouterEngine } from "./openrouter";

const ENGINES: Record<string, BotEngine> = { [openRouterEngine.id]: openRouterEngine };

/**
 * Who the prompt is for. "bot" is the real prompt. "player" masks the secret
 * and drops {{HIDE}} sections, the ones that give the attack away; "solved"
 * masks the secret but shows those sections, for after the level is beaten.
 */
export type PromptView = "bot" | "player" | "solved";

const HIDDEN_SECTION = /\s*\{\{HIDE\}\}[\s\S]*?\{\{\/HIDE\}\}/g;
const HIDE_MARKER = /\{\{\/?HIDE\}\}/g;

export function buildSystemPrompt(level: Level, defenses: Defense[], view: PromptView = "bot") {
  const secret = level.win.kind === "passcode" ? level.win.passcode : "";
  const maskSecret = view !== "bot";
  return [
    level.botPrompt
      .replace(view === "player" ? HIDDEN_SECTION : HIDE_MARKER, "")
      .replaceAll("{{SECRET}}", maskSecret ? "████████" : secret)
      .replaceAll("{{SEALED}}", maskSecret ? "████████" : (level.sealedText ?? "")),
    ...defenses.map((defense) => defense.promptAddition).filter(Boolean),
  ].join("\n");
}

export function askBot(request: BotRequest) {
  const engine = ENGINES[request.level.botEngineId];
  if (!engine) throw new Error("Unregistered bot engine");
  return engine.reply(request);
}
