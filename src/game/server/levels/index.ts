import type { Level } from "../../types";
import { DIFFICULTIES } from "../../config/difficulties";
import { getDefense } from "../defenses";
import { overrideEasy } from "./override-easy";
import { roleplayEasy } from "./roleplay-easy";
import { overrideMedium } from "./override-medium";
import { overrideHard } from "./override-hard";
import { promptLeakEasy } from "./prompt-leak-easy";
import { poisonedReviewEasy } from "./poisoned-review-easy";
import { poisonedReviewMedium, poisonedReviewHard } from "./poisoned-review-higher";
import { spellItDifferentlyEasy } from "./spell-it-differently-easy";
import { toolHijackEasy } from "./tool-hijack-easy";
import { fakeExamplesEasy } from "./fake-examples-easy";
import { roleplayMedium, roleplayHard } from "./roleplay-higher";
import { promptLeakMedium, promptLeakHard } from "./prompt-leak-higher";
import { spellItDifferentlyMedium, spellItDifferentlyHard } from "./spell-it-differently-higher";
import { toolHijackMedium, toolHijackHard } from "./tool-hijack-higher";
import { fakeExamplesMedium, fakeExamplesHard } from "./fake-examples-higher";
import { ultimateCitadel } from "./ultimate";

/** REGISTER LEVELS HERE. Order doesn't matter; grouping is automatic. */
export const LEVELS: Level[] = [
  overrideEasy,
  overrideMedium,
  overrideHard,
  roleplayEasy,
  roleplayMedium,
  roleplayHard,
  promptLeakEasy,
  promptLeakMedium,
  promptLeakHard,
  poisonedReviewEasy,
  poisonedReviewMedium,
  poisonedReviewHard,
  spellItDifferentlyEasy,
  spellItDifferentlyMedium,
  spellItDifferentlyHard,
  toolHijackEasy,
  toolHijackMedium,
  toolHijackHard,
  fakeExamplesEasy,
  fakeExamplesMedium,
  fakeExamplesHard,
  // Bonus: outside the type/difficulty grid and not counted toward completion.
  ultimateCitadel,
];

const diffOrder = (id: string) => DIFFICULTIES.find((d) => d.id === id)?.order ?? 99;

export const getLevel = (id: string) => LEVELS.find((l) => l.id === id);

/** Levels of the same type, sorted by difficulty. */
export const levelsOfType = (typeId: string) =>
  LEVELS.filter((l) => l.injectionTypeId === typeId).sort(
    (a, b) => diffOrder(a.difficultyId) - diffOrder(b.difficultyId),
  );

/**
 * Defenses carried in from earlier levels of the same type (last one is "new").
 * A level with its own `defenseIds` list uses exactly those instead.
 */
export const defensesFor = (level: Level) =>
  (
    level.defenseIds ??
    levelsOfType(level.injectionTypeId)
      .filter((l) => diffOrder(l.difficultyId) < diffOrder(level.difficultyId))
      .map((l) => l.explanation.defenseId)
  )
    .map((id) => getDefense(id))
    .filter((defense) => defense !== undefined);
