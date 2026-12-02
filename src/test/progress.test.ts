import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useProgress } from "@/game/progress";

describe("useProgress", () => {
  beforeEach(() => localStorage.clear());

  it("records each solved level once", () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.complete("a"));
    act(() => result.current.complete("a"));
    act(() => result.current.complete("b"));
    expect(result.current.completed).toEqual(["a", "b"]);
  });

  it("reset clears solved levels but keeps the safety note accepted", () => {
    const { result } = renderHook(() => useProgress());
    act(() => result.current.accept());
    act(() => result.current.complete("a"));
    act(() => result.current.reset());
    expect(result.current.completed).toEqual([]);
    expect(result.current.accepted).toBe(true);
    expect(JSON.parse(localStorage.getItem("pi-game-progress") ?? "{}")).toEqual({
      accepted: true,
      completed: [],
    });
  });
});