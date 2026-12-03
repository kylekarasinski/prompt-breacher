import { describe, expect, it } from "vitest";

import { buildLevelTree, finalLevels, lockFor } from "@/game/levelTree";
import { publicCatalog } from "@/game/server/catalog";
import { DIFFICULTIES } from "@/game/config/difficulties";
import { INJECTION_TYPES } from "@/game/config/injectionTypes";
import type { Difficulty, InjectionType, PublicLevel } from "@/game/types";
import { passcodeLevel } from "./fixtures";

const types: InjectionType[] = [
  { id: "a", name: "A", description: "" },
  { id: "b", name: "B", description: "" },
];
// Deliberately out of order: the tree must sort by `order`.
const diffs: Difficulty[] = [
  { id: "hard", label: "Hard", order: 3 },
  { id: "easy", label: "Easy", order: 1 },
  { id: "medium", label: "Medium", order: 2 },
];
const lvl = (typeId: string, diffId: string): PublicLevel => ({
  ...passcodeLevel,
  id: `${typeId}-${diffId}`,
  injectionTypeId: typeId,
  difficultyId: diffId,
});
const bonus: PublicLevel = { ...passcodeLevel, id: "root", bonus: true };
// "b-medium" is intentionally missing: an unbuilt slot doesn't block the branch.
const catalog = [
  lvl("a", "easy"),
  lvl("a", "medium"),
  lvl("a", "hard"),
  lvl("b", "easy"),
  lvl("b", "hard"),
  bonus,
];
const states = (completed: string[]) =>
  buildLevelTree(catalog, types, diffs, completed).branches.map((b) => b.nodes.map((n) => n.state));
const rootState = (completed: string[]) =>
  buildLevelTree(catalog, types, diffs, completed).bonus.map((b) => b.state);

describe("buildLevelTree", () => {
  it("lays out one branch per type with difficulties top to bottom", () => {
    const tree = buildLevelTree(catalog, types, diffs, []);
    expect(tree.branches.map((b) => b.type.id)).toEqual(["a", "b"]);
    expect(tree.branches[0]!.nodes.map((n) => n.difficulty.id)).toEqual(["easy", "medium", "hard"]);
    expect(tree.bonus.map((b) => b.level.id)).toEqual(["root"]);
  });

  it("opens only the first level of each branch at the start", () => {
    expect(states([])).toEqual([
      ["open", "locked", "locked"],
      ["open", "unbuilt", "locked"],
    ]);
    expect(rootState([])).toEqual(["locked"]);
  });

  it("unlocks each level once the one above it is solved", () => {
    expect(states(["a-easy"])).toEqual([
      ["solved", "open", "locked"],
      ["open", "unbuilt", "locked"],
    ]);
    expect(states(["a-easy", "a-medium", "b-easy"])).toEqual([
      ["solved", "solved", "open"],
      ["solved", "unbuilt", "open"],
    ]);
  });

  it("counts solved levels per branch", () => {
    const [a, b] = buildLevelTree(catalog, types, diffs, ["a-easy", "b-easy"]).branches;
    expect(a).toMatchObject({ solved: 1, total: 3 });
    expect(b).toMatchObject({ solved: 1, total: 2 });
  });

  it("opens the bonus root only when every final level is solved", () => {
    expect(rootState(["a-easy", "a-medium", "a-hard", "b-easy"])).toEqual(["locked"]);
    const all = ["a-easy", "a-medium", "a-hard", "b-easy", "b-hard"];
    expect(rootState(all)).toEqual(["open"]);
    expect(rootState([...all, "root"])).toEqual(["solved"]);
  });

  it("keeps bonus levels out of the branches", () => {
    const tree = buildLevelTree(catalog, types, diffs, []);
    const ids = tree.branches.flatMap((b) => b.nodes.map((n) => n.level?.id));
    expect(ids).not.toContain("root");
  });
});

describe("lockFor", () => {
  it("lets open and solved levels through", () => {
    const tree = buildLevelTree(catalog, types, diffs, ["a-easy"]);
    expect(lockFor(tree, "a-easy")).toBeNull();
    expect(lockFor(tree, "a-medium")).toBeNull();
  });

  it("names the level above a locked one", () => {
    const tree = buildLevelTree(catalog, types, diffs, []);
    expect(lockFor(tree, "a-hard")?.needs.map((l) => l.id)).toEqual(["a-easy"]);
    expect(lockFor(tree, "b-hard")?.needs.map((l) => l.id)).toEqual(["b-easy"]);
  });

  it("lists the unfinished branches for a locked bonus", () => {
    const tree = buildLevelTree(catalog, types, diffs, ["a-easy", "a-medium", "a-hard"]);
    expect(lockFor(tree, "root")?.needs.map((l) => l.id)).toEqual(["b-hard"]);
  });

  it("ignores ids it doesn't know", () => {
    expect(lockFor(buildLevelTree(catalog, types, diffs, []), "nope")).toBeNull();
  });
});

describe("the real game", () => {
  const tree = buildLevelTree(publicCatalog, INJECTION_TYPES, DIFFICULTIES, []);

  it("has seven full branches feeding The Citadel", () => {
    expect(tree.branches).toHaveLength(7);
    for (const b of tree.branches)
      expect(b.nodes.map((n) => n.state)).toEqual(["open", "locked", "locked"]);
    expect(finalLevels(tree.branches).every((l) => l.difficultyId === "hard")).toBe(true);
    expect(tree.bonus.map((b) => [b.level.id, b.state])).toEqual([["ultimate-citadel", "locked"]]);
  });

  it("unlocks The Citadel after all seven Hard levels", () => {
    const main = publicCatalog.filter((l) => !l.bonus).map((l) => l.id);
    const opened = buildLevelTree(publicCatalog, INJECTION_TYPES, DIFFICULTIES, main);
    expect(opened.bonus[0]?.state).toBe("open");
  });
});
