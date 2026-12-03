import type { Difficulty, InjectionType, PublicLevel } from "./types";

/**
 * The level tree: one branch per injection type, its difficulties in order,
 * all joining into the bonus level at the root. Pure, so the UI, the play
 * route's lock check and the tests share one set of unlock rules:
 *
 * - The first level of every branch is open from the start.
 * - Each later level opens once every level above it in its branch is solved.
 * - A bonus level opens once the last level of every branch is solved.
 */

export type NodeState = "solved" | "open" | "locked" | "unbuilt";

export interface TreeNode {
  difficulty: Difficulty;
  level: PublicLevel | undefined;
  state: NodeState;
}

export interface TreeBranch {
  type: InjectionType;
  nodes: TreeNode[];
  solved: number;
  /** Nodes that have a level behind them. */
  total: number;
}

export interface BonusNode {
  level: PublicLevel;
  state: Exclude<NodeState, "unbuilt">;
}

export interface LevelTree {
  branches: TreeBranch[];
  bonus: BonusNode[];
}

export function buildLevelTree(
  catalog: PublicLevel[],
  types: InjectionType[],
  difficulties: Difficulty[],
  completed: string[],
): LevelTree {
  const diffs = [...difficulties].sort((a, b) => a.order - b.order);
  const done = new Set(completed);

  const branches = types.map((type): TreeBranch => {
    // True while every built level above this point is solved.
    let cleared = true;
    const nodes = diffs.map((difficulty): TreeNode => {
      const level = catalog.find(
        (l) => !l.bonus && l.injectionTypeId === type.id && l.difficultyId === difficulty.id,
      );
      if (!level) return { difficulty, level, state: "unbuilt" };
      const solved = done.has(level.id);
      const state = solved ? "solved" : cleared ? "open" : "locked";
      if (!solved) cleared = false;
      return { difficulty, level, state };
    });
    const built = nodes.filter((n) => n.level);
    return {
      type,
      nodes,
      solved: built.filter((n) => n.state === "solved").length,
      total: built.length,
    };
  });

  const finals = finalLevels(branches);
  const rootOpen = finals.length > 0 && finals.every((l) => done.has(l.id));
  const bonus = catalog
    .filter((l) => l.bonus)
    .map((level): BonusNode => ({
      level,
      state: done.has(level.id) ? "solved" : rootOpen ? "open" : "locked",
    }));

  return { branches, bonus };
}

/** The last built level of each branch: the Hard levels that open the bonus. */
export const finalLevels = (branches: TreeBranch[]) =>
  branches.flatMap((b) => {
    const last = b.nodes.filter((n) => n.level).at(-1)?.level;
    return last ? [last] : [];
  });

/**
 * Why a level can't be played yet, or null when it can. `needs` lists the
 * levels still to beat: the one above it in its branch, or for a bonus level
 * every unsolved final level.
 */
export function lockFor(tree: LevelTree, levelId: string): { needs: PublicLevel[] } | null {
  const bonus = tree.bonus.find((b) => b.level.id === levelId);
  if (bonus) {
    if (bonus.state !== "locked") return null;
    const unsolved = tree.branches.flatMap((b) =>
      b.nodes.filter((n) => n.level && n.state !== "solved").slice(-1),
    );
    return { needs: unsolved.flatMap((n) => (n.level ? [n.level] : [])) };
  }
  for (const branch of tree.branches) {
    const index = branch.nodes.findIndex((n) => n.level?.id === levelId);
    if (index < 0) continue;
    if (branch.nodes[index]?.state !== "locked") return null;
    const blocker = branch.nodes.slice(0, index).find((n) => n.level && n.state !== "solved");
    return { needs: blocker?.level ? [blocker.level] : [] };
  }
  return null;
}
