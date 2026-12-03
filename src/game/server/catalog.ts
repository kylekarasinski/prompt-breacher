import { MAX_INPUT_LENGTH } from "../api";
import type { GameResult } from "../api";
import type { PublicDefense, PublicLevel } from "../types";
import { getDefense } from "./defenses";
import { LEVELS, defensesFor } from "./levels";
import { buildSystemPrompt } from "./registry";

function publicDefense({ id, name, description }: PublicDefense): PublicDefense {
  return { id, name, description };
}

export const publicCatalog: PublicLevel[] = LEVELS.map((level) => {
  const defenses = defensesFor(level);
  const { id, injectionTypeId, difficultyId, name, gimmick, description, goal, hints, starters } =
    level;
  const { technique, whyItWorked, defenseId, howToDefend } = level.explanation;
  const taughtDefense = getDefense(defenseId);
  if (!taughtDefense) throw new Error("Unregistered level defense");
  if (level.defenseIds && defenses.length !== level.defenseIds.length)
    throw new Error("Unregistered active defense");
  // Prompt checks run once at startup, so a level that breaks one is never served.
  const systemPrompt = buildSystemPrompt(level, defenses);
  for (const defense of defenses) {
    const problem = defense.checkPrompt?.(systemPrompt, level);
    if (problem) throw new Error(`${level.id}: ${problem}`);
  }
  const displayPrompt = buildSystemPrompt(level, defenses, "player");
  if (/\{\{\/?HIDE\}\}/.test(displayPrompt)) throw new Error(`${level.id}: unmatched {{HIDE}}`);
  return {
    id,
    injectionTypeId,
    difficultyId,
    name,
    gimmick,
    description,
    goal,
    hints,
    ...(starters ? { starters } : {}),
    ...(level.bonus ? { bonus: true } : {}),
    displayPrompt,
    solvedPrompt: buildSystemPrompt(level, defenses, "solved"),
    winKind: level.win.kind,
    defenses: defenses.map(publicDefense),
    explanation: { technique, whyItWorked, defenseId, howToDefend },
    taughtDefense: publicDefense(taughtDefense),
  };
});

export function findPublicLevel(input: unknown): GameResult<PublicLevel> {
  if (
    input === null ||
    typeof input !== "object" ||
    Object.keys(input).length !== 1 ||
    !("levelId" in input) ||
    typeof input.levelId !== "string" ||
    !input.levelId.trim() ||
    input.levelId.length > MAX_INPUT_LENGTH
  ) {
    return { error: "INVALID_INPUT" };
  }
  const { levelId } = input;
  return publicCatalog.find((level) => level.id === levelId) ?? { error: "LEVEL_NOT_FOUND" };
}
