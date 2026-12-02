import { describe, expect, it } from "vitest";
import {
  dungeonDesign, runeStep, runesLit, hasSmallKey, hasBossKey, unlockDungeonDoor, wakeMechanism, rotateDungeonMirror, cleanDungeonSecrets,
  type PuzzleSave, type ToolUse, type PuzzleResult,
} from "./story-dungeon-puzzles";
import { canWalkDungeon, gateOpen, roomLevel, DUNGEON_ENTRY, DUNGEON_W, DUNGEON_H, DUNGEON_CHESTS } from "./story-world";
import { DUNGEON_ITEMS } from "./story-content";

type S = PuzzleSave & { cleared: number[] };
const rooms = (w: number, n: number) => Array.from({ length: n }, (_, r) => roomLevel(w, r));
const base = (w: number, secrets: string[] = [], items: number[] = [w]): S => ({ cleared: rooms(w, 3), dungeonItems: items, dungeonSecrets: secrets.map((k) => `${w}:${k}`) });

function reachable(s: S, w: number) {
  const seen = new Set([`${DUNGEON_ENTRY.x},${DUNGEON_ENTRY.y}`]);
  const queue = [DUNGEON_ENTRY];
  while (queue.length) {
    const p = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = p.x + dx, y = p.y + dy, k = `${x},${y}`;
      if (x < 0 || y < 0 || x >= DUNGEON_W || y >= DUNGEON_H || seen.has(k) || !canWalkDungeon(s, w, x, y)) continue;
      seen.add(k); queue.push({ x, y });
    }
  }
  return seen;
}
const near = (seen: Set<string>, x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${x + dx!},${y + dy!}`));

/** Every real item use the hero could make from a reachable cell (like the game does it). */
function uses(s: S, w: number): ToolUse[] {
  const it = DUNGEON_ITEMS[w]!, d = dungeonDesign(w), open = (x: number, y: number) => canWalkDungeon(s, w, x, y);
  const out: ToolUse[] = [];
  for (const k of reachable(s, w)) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]] as const) {
      const use: ToolUse = { tool: w, x, y, dx, dy, range: it.range };
      if (d.mechanic === "blast") use.blast = open(x + dx, y + dy) ? { x: x + dx, y: y + dy } : { x, y };
      if (d.mechanic === "dash") { use.path = []; for (let i = 1; i <= it.range && open(x + dx * i, y + dy * i); i++) use.path.push({ x: x + dx * i, y: y + dy * i }); }
      out.push(use);
    }
  }
  return out;
}

describe("dungeon puzzles", () => {
  it("every dungeon is different: its own name, mechanism, rune order and room layout", () => {
    const ds = Array.from({ length: 9 }, (_, w) => dungeonDesign(w));
    expect(new Set(ds.map((d) => d.title)).size).toBe(9);
    expect(new Set(ds.map((d) => d.mechanism)).size).toBe(9);
    expect(new Set(ds.map((d) => JSON.stringify([d.order, d.plates.map((p) => p.sign), d.targets, d.pillars]))).size).toBe(9);
  });

  it("the rune plates give the small key only in the order of the stone tablet; a wrong step clears them", () => {
    for (let w = 0; w < 9; w++) {
      const d = dungeonDesign(w);
      let s = base(w);
      const wrong = d.plates.findIndex((_, i) => i !== d.order[0]);
      expect(runeStep(s, w, d.order[0]!).result).toBe("progress");
      s = runeStep(s, w, d.order[0]!).save;
      const miss = runeStep(s, w, d.plates.findIndex((_, i) => i !== d.order[1] && i !== d.order[0]));
      expect(miss.result).toBe("wrong");
      expect(runesLit(miss.save, w)).toBe(0);
      expect(runeStep(base(w), w, wrong).result).toBe("wrong");
      for (let n = 1; n < d.order.length; n++) {
        const r = runeStep(s, w, d.order[n]!);
        s = r.save;
        expect(r.result).toBe(n === d.order.length - 1 ? "solved" : "progress");
      }
      expect(hasSmallKey(s, w)).toBe(true);
    }
  });

  it("locked doors: the treasure room needs the small key, the vault the big boss key", () => {
    for (let w = 0; w < 9; w++) {
      const d = dungeonDesign(w), door = d.doors.find((x) => x.id === "door")!, vault = d.doors.find((x) => x.id === "vault")!;
      expect(unlockDungeonDoor(base(w), w, door.x, door.y).result).toBe("wrong");
      expect(unlockDungeonDoor(base(w, ["key"]), w, door.x, door.y).result).toBe("solved");
      expect(unlockDungeonDoor(base(w, ["key"]), w, vault.x, vault.y).result).toBe("wrong");
      expect(unlockDungeonDoor(base(w, ["master"]), w, vault.x, vault.y).result).toBe("solved");
      // Behind closed doors the dungeon item and the vault chest cannot be reached.
      const locked = reachable({ ...base(w), cleared: rooms(w, 4) }, w);
      for (const c of DUNGEON_CHESTS.filter((c) => c.kind !== "weapon")) expect(near(locked, c.x, c.y), `world ${w} chest ${c.index}`).toBe(false);
    }
  });

  it("the boss gate opens only after the world's own dungeon item solved the item puzzle", () => {
    for (let w = 0; w < 9; w++) {
      expect(gateOpen(base(w), w, 2)).toBe(false);
      expect(gateOpen(base(w, ["master"]), w, 2)).toBe(true);
      // Another world's item never wakes this dungeon's mechanisms.
      const other = (w + 1) % 9;
      for (const u of uses(base(w, ["key", "door"], [w, other]), w).slice(0, 400)) expect(wakeMechanism(base(w, ["key", "door"], [w, other]), w, { ...u, tool: other }, () => true).result).toBe("none");
      // Without owning it, nothing happens either.
      for (const u of uses(base(w, ["key", "door"]), w).slice(0, 400)) expect(wakeMechanism(base(w, ["key", "door"], []), w, u, () => true).result).toBe("none");
    }
  });

  it("every item puzzle can be solved with the world's item from walkable spots and gives the big key", () => {
    for (let w = 0; w < 9; w++) {
      const d = dungeonDesign(w);
      let s = base(w, ["key", "door"]);
      if (d.mechanic === "mirror") {
        // Turn mirrors (each turns its clockwise neighbour too) until all four stand in the light.
        const seen = reachable(s, w);
        d.targets.forEach((t) => expect(near(seen, t.x, t.y), `mirror ${t.x},${t.y}`).toBe(true));
        expect(wakeMechanism(s, w, { tool: w, ...d.center!, dx: 0, dy: 1, range: DUNGEON_ITEMS[w]!.range }, () => true).result).toBe("wrong");
        s = rotateDungeonMirror(rotateDungeonMirror(s, w, 0).save, w, 2).save;
      }
      let result: PuzzleResult = "none";
      for (let step = 0; step < 6 && result !== "solved"; step++) {
        const open = (x: number, y: number) => canWalkDungeon(s, w, x, y);
        const good = uses(s, w).map((u) => wakeMechanism(s, w, u, open)).find((r) => r.result === "progress" || r.result === "solved");
        expect(good, `world ${w} step ${step}`).toBeDefined();
        s = good!.save as S; result = good!.result;
      }
      expect(result).toBe("solved");
      expect(hasBossKey(s, w)).toBe(true);
      expect(gateOpen(s, w, 2)).toBe(true);
    }
  });

  it("a save cannot claim keys it never earned", () => {
    expect(cleanDungeonSecrets(["0:door", "0:master", "1:vault", "9:key", "x", 3], 8, [])).toEqual([]);
    expect(cleanDungeonSecrets(["0:key", "0:door", "0:master", "0:vault"], 8, [0])).toEqual(["0:key", "0:door", "0:master", "0:vault"]);
    expect(cleanDungeonSecrets(["5:key"], 2, [])).toEqual([]);
  });
});
