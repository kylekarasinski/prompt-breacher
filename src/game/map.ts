import type { Difficulty, InjectionType, PublicLevel } from "./types";

/**
 * Builds the progress map: one unit per injection type, one stop per difficulty,
 * in the same order as Level Select. Pure so the UI and tests share it.
 */

export type MapNodeState = "solved" | "next" | "open" | "unbuilt";

export interface MapNode {
  /** Position along the whole path, starting at 0. Drives the winding layout. */
  index: number;
  difficulty: Difficulty;
  level: PublicLevel | undefined;
  state: MapNodeState;
}

export interface MapUnit {
  type: InjectionType;
  nodes: MapNode[];
  solved: number;
  /** Stops that have a level behind them. */
  total: number;
}

export function buildProgressMap(
  catalog: PublicLevel[],
  types: InjectionType[],
  difficulties: Difficulty[],
  completed: string[],
): MapUnit[] {
  const diffs = [...difficulties].sort((a, b) => a.order - b.order);
  const done = new Set(completed);
  let index = 0;

  return types.map((type) => {
    // Each unit marks its own first unsolved level as next.
    let nextAssigned = false;
    const nodes = diffs.map((difficulty): MapNode => {
      const level = catalog.find(
        (l) => l.injectionTypeId === type.id && l.difficultyId === difficulty.id,
      );
      let state: MapNodeState;
      if (!level) state = "unbuilt";
      else if (done.has(level.id)) state = "solved";
      else if (!nextAssigned) {
        state = "next";
        nextAssigned = true;
      } else state = "open";
      return { index: index++, difficulty, level, state };
    });
    const built = nodes.filter((n) => n.level);
    return {
      type,
      nodes,
      solved: built.filter((n) => n.state === "solved").length,
      total: built.length,
    };
  });
}

/** Index of the unit to open on: the one named by `unitId`, else the one holding the next stop. */
export function pickUnitIndex(units: MapUnit[], unitId?: string): number {
  const named = units.findIndex((u) => u.type.id === unitId);
  if (named >= 0) return named;
  const next = units.findIndex((u) => u.nodes.some((n) => n.state === "next"));
  return Math.max(next, 0);
}

/** Horizontal offset, in steps, for the node at `index`: a gentle zig-zag. */
export function wiggle(index: number): number {
  return [0, 1, 0, -1][index % 4] ?? 0;
}
