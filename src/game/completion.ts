import type { PublicLevel } from "./types";

/**
 * Solved and total counts for completing the game. Bonus levels are left out
 * of both, so they never block or inflate "all levels solved".
 */
export function mainProgress(catalog: PublicLevel[], completed: string[]) {
  const main = catalog.filter((level) => !level.bonus);
  const done = new Set(completed);
  return { solved: main.filter((level) => done.has(level.id)).length, total: main.length };
}
