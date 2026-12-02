import { describe, expect, it } from "vitest";
import { ISLANDS_PER_WORLD, SEA_START, SEA_W, SEA_H, S, exploreIsland, islandAt, islandNear, islandReward, seaOpen, seaTile, SEA_CELL, ISLAND_COLS } from "./story-sea";

describe("open sea", () => {
  it("has thousands of islands in every world", () => {
    expect(ISLANDS_PER_WORLD).toBe(2000);
    expect(ISLANDS_PER_WORLD * 9).toBeGreaterThan(10000);
  });
  it("gives every island of a world a unique name", () => {
    for (const w of [0, 4, 8]) {
      const names = new Set(Array.from({ length: ISLANDS_PER_WORLD }, (_, i) => islandAt(w, i).name));
      expect(names.size).toBe(ISLANDS_PER_WORLD);
    }
  });
  it('gives all 18000 islands globally unique exotic names', () => {
    const names = new Set<string>();
    for (let world = 0; world < 9; world++) for (let i = 0; i < 2000; i++) names.add(islandAt(world, i).name);
    expect(names.size).toBe(18000);
  });
  it("gives all 18000 islands distinct terrain identities", () => {
    for (let world = 0; world < 9; world++) {
      const identities = new Set(Array.from({ length: ISLANDS_PER_WORLD }, (_, i) => {
        const island = islandAt(world, i);
        return `${island.name}:${island.r}:${island.phase}:${island.lobes}:${island.kind}:${island.find}`;
      }));
      expect(identities.size).toBe(ISLANDS_PER_WORLD);
    }
  });
  it("has tombs in every world", () => {
    for (let w = 0; w < 9; w++) {
      const tombs = Array.from({ length: ISLANDS_PER_WORLD }, (_, i) => islandAt(w, i)).filter((is) => is.kind === "tomb").length;
      expect(tombs).toBeGreaterThan(300);
    }
  });
  it("starts the boat on water and keeps channels between islands", () => {
    expect(seaOpen(seaTile(0, SEA_START.x, SEA_START.y))).toBe(true);
    for (let x = 0; x < SEA_CELL * ISLAND_COLS; x += 7) expect(seaOpen(seaTile(3, x, 0))).toBe(true);
  });
  it("puts land at island centres", () => {
    const is = islandAt(2, 123);
    expect(seaOpen(seaTile(2, is.cx, is.cy))).toBe(false);
    expect(seaTile(2, is.cx, is.cy) === S.TOMB).toBe(is.kind === "tomb");
  });
  it("never offers a nonexistent island along the sea boundary", () => {
    for (let w = 0; w < 9; w++) {
      for (const [x, y] of [[0, 0], [SEA_W - 1, 0], [0, SEA_H - 1], [SEA_W - 1, SEA_H - 1], [-2, -2]]) {
        expect(islandNear(w, x ?? 0, y ?? 0)).toBeNull();
      }
      const island = islandAt(w, 0);
      expect(islandNear(w, island.cx, island.cy)?.i).toBe(0);
    }
  });
  it("pays an island's rubies only once", () => {
    const s = { rubies: 10, islands: [] as string[] };
    const a = exploreIsland(s, 1, 5);
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.save.rubies).toBe(10 + islandReward(1, islandAt(1, 5)));
    expect(exploreIsland(a.save, 1, 5).ok).toBe(false);
  });
});
