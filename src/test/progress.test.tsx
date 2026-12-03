import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResetProgressDialog } from "@/components/game/ResetProgressDialog";
import { useProgress } from "@/game/progress";

const KEY = "pi-game-progress";

beforeEach(() => {
  localStorage.setItem(KEY, JSON.stringify({ accepted: true, completed: ["a", "b"] }));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("useProgress reset", () => {
  it("clears solved levels but keeps the safety acceptance", () => {
    const { result } = renderHook(() => useProgress());
    expect(result.current.completed).toEqual(["a", "b"]);

    act(() => result.current.resetCompleted());

    expect(result.current.completed).toEqual([]);
    expect(result.current.accepted).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
      accepted: true,
      completed: [],
      hintsEnabled: true,
    });
  });

  it("updates every component using progress, not just the one that reset", () => {
    const topBar = renderHook(() => useProgress());
    const page = renderHook(() => useProgress());

    act(() => topBar.result.current.resetCompleted());

    expect(page.result.current.completed).toEqual([]);
  });
});

describe("useProgress hints setting", () => {
  it("defaults to on and persists when turned off, surviving a reset", () => {
    const { result } = renderHook(() => useProgress());
    expect(result.current.hintsEnabled).toBe(true);

    act(() => result.current.setHintsEnabled(false));
    expect(result.current.hintsEnabled).toBe(false);
    expect(JSON.parse(localStorage.getItem(KEY)!).hintsEnabled).toBe(false);

    act(() => result.current.resetCompleted());
    expect(result.current.hintsEnabled).toBe(false);
  });
});

describe("ResetProgressDialog", () => {
  it("warns how many levels will be wiped and focuses Cancel first", () => {
    render(<ResetProgressDialog solved={2} onConfirm={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole("alertdialog")).toHaveTextContent(/all 2 solved levels/);
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/can't be undone/i);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("only resets when confirmed", () => {
    const onConfirm = vi.fn();
    render(<ResetProgressDialog solved={2} onConfirm={onConfirm} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Reset progress" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
