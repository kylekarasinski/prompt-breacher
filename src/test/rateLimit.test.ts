import { describe, expect, it } from "vitest";

import { createRateLimiter } from "@/game/server/rateLimit";

function setup(max = 3, windowMs = 1000) {
  let t = 0;
  const limiter = createRateLimiter({ max, windowMs, now: () => t });
  return { limiter, advance: (ms: number) => (t += ms) };
}

describe("rate limiter", () => {
  it("allows up to max hits, then blocks", () => {
    const { limiter } = setup(3);
    expect([1, 2, 3, 4].map(() => limiter.take("a"))).toEqual([true, true, true, false]);
  });

  it("tracks keys separately", () => {
    const { limiter } = setup(1);
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("b")).toBe(true);
    expect(limiter.take("a")).toBe(false);
  });

  it("allows hits again once the window has passed", () => {
    const { limiter, advance } = setup(1, 1000);
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
    advance(1001);
    expect(limiter.take("a")).toBe(true);
  });

  it("does not record blocked hits as new hits", () => {
    const { limiter, advance } = setup(1, 1000);
    limiter.take("a");
    advance(500);
    expect(limiter.take("a")).toBe(false);
    advance(501); // first hit is now outside the window
    expect(limiter.take("a")).toBe(true);
  });

  it("prunes idle keys after a full window", () => {
    const { limiter, advance } = setup(2, 1000);
    limiter.take("a");
    limiter.take("b");
    expect(limiter.size()).toBe(2);
    advance(1500);
    limiter.take("c");
    expect(limiter.size()).toBe(1);
  });
});