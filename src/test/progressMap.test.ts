import { describe, expect, it } from "vitest";

import { buildProgressMap, pickUnitIndex, wiggle } from "@/game/map";
import type { Difficulty, InjectionType, PublicLevel } from "@/game/types";
import { passcodeLevel } from "./fixtures";

const types: InjectionType[] = [
  { id: "a", name: "A", description: "" },
  { id: "b", name: "B", description: "" },
];
// Deliberately out of order: the map must sort by `order`.
const diffs: Difficulty[] = [
  { id: "hard", label: "Hard", order: 2 },
  { id: "easy", label: "Easy", order: 1 },
];
const lvl = (typeId: string, diffId: string): PublicLevel => ({
  ...passcodeLevel,
  id: `${typeId}-${diffId}`,
  injectionTypeId: typeId,
  difficultyId: diffId,
});
// "b-hard" is intentionally missing.
const catalog = [lvl("a", "easy"), lvl("a", "hard"), lvl("b", "easy")];

describe("buildProgressMap", () => {
  it("lays out one unit per type with stops in difficulty order", () => {
    const units = buildProgressMap(catalog, types, diffs, []);
    expect(units.map((u) => u.type.id)).toEqual(["a", "b"]);
    expect(units[0]!.nodes.map((n) => n.difficulty.id)).toEqual(["easy", "hard"]);
    expect(units.flatMap((u) => u.nodes.map((n) => n.index))).toEqual([0, 1, 2, 3]);
  });

  it("marks the first unsolved level in each unit as next and the rest as open", () => {
    const fresh = buildProgressMap(catalog, types, diffs, []);
    expect(fresh.map((u) => u.nodes.map((n) => n.state))).toEqual([
      ["next", "open"],
      ["next", "unbuilt"],
    ]);

    const units = buildProgressMap(catalog, types, diffs, ["a-easy"]);
    expect(units.map((u) => u.nodes.map((n) => n.state))).toEqual([
      ["solved", "next"],
      ["next", "unbuilt"],
    ]);
    expect(units[0]).toMatchObject({ solved: 1, total: 2 });
    expect(units[1]).toMatchObject({ solved: 0, total: 1 });
  });

  it("has no next stop once everything is solved", () => {
    const units = buildProgressMap(catalog, types, diffs, ["a-easy", "a-hard", "b-easy"]);
    expect(units.flatMap((u) => u.nodes.map((n) => n.state))).not.toContain("next");
  });

  it("winds back and forth", () => {
    expect([0, 1, 2, 3, 4].map(wiggle)).toEqual([0, 1, 0, -1, 0]);
  });
});

describe("pickUnitIndex", () => {
  it("opens on the unit named in the URL", () => {
    expect(pickUnitIndex(buildProgressMap(catalog, types, diffs, []), "b")).toBe(1);
  });

  it("falls back to the unit holding the next stop", () => {
    const units = buildProgressMap(catalog, types, diffs, ["a-easy", "a-hard"]);
    expect(pickUnitIndex(units, "nope")).toBe(1);
    expect(pickUnitIndex(units)).toBe(1);
  });

  it("opens on the first unit once everything is solved", () => {
    const units = buildProgressMap(catalog, types, diffs, ["a-easy", "a-hard", "b-easy"]);
    expect(pickUnitIndex(units)).toBe(0);
  });
});
