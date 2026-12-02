import { describe, expect, it } from "vitest";
import { bossAttacks, classicBossAttack, planBossAttack, foeGlide } from "./story-boss-attacks";
import { startCombat, tickCombat, strike, type Hero, type Arena } from "./story-combat";
import { battleTurn, bossFoe, newSave, playerStats, startBattle } from "./story";

const hero: Hero = { x: 24, y: 13, dir: 3 };
const arena: Arena = { walk: (x, y) => x > 2 && x < 45 && y > 1 && y < 18, fly: (x, y) => x > 2 && x < 45 && y > 1 && y < 18, zone: () => 3 };
const st = playerStats(newSave());
const rand = () => 0.99;
function battle(world: number) {
  return startCombat([{ index: 0, foe: bossFoe(world), boss: true, bossWorld: world, x: 24, y: 7, room: 3, slot: 0 }], 0);
}

describe("boss repertoires", () => {
  it("each of the nine bosses has exactly three attacks with unique actual plans", () => {
    const repertoires = [];
    const names = [];
    for (let w = 0; w < 9; w++) {
      const attacks = bossAttacks(w);
      expect(attacks).toHaveLength(3);
      const plans = attacks.map((a) => planBossAttack(a, { x: 24, y: 7 }, hero, () => true));
      expect(new Set(plans.map((p) => JSON.stringify(p))).size).toBe(3);
      repertoires.push(JSON.stringify(plans));
      names.push(...attacks.map((a) => a.name));
    }
    expect(new Set(repertoires).size).toBe(9);
    expect(new Set(names).size).toBe(27);
  });
  it("legacy dice battles cycle the same three attacks with concrete damage profiles", () => {
    const st = playerStats(newSave());
    const expected = [3, 5, 6];
    for (let turn = 0; turn < 3; turn++) {
      const special = classicBossAttack(0, turn);
      expect(special.attack).toEqual(bossAttacks(0)[turn]);
      const r = battleTurn(startBattle(bossFoe(0), 40), st, 1, 4, [1, 1], special.enemyMult);
      expect(r.taken).toBe(expected[turn]);
    }
    expect(classicBossAttack(0, 3).attack.name).toBe("Dornenfächer");
  });
  for (let w = 0; w < 9; w++) it(`world ${w + 1} executes all three attacks in the live combat clock`, () => {
    let c = battle(w);
    const attacks = [];
    for (let now = 0; now < 18000; now += 50) {
      const r = tickCombat(c, hero, st, arena, now, rand);
      c = r.combat;
      for (const e of r.events) if (e.type === "bossAttack") attacks.push(e.name);
    }
    expect(attacks.slice(0, 3)).toEqual(bossAttacks(w).map((a) => a.name));
  });
  it("holds position and deals no special damage during the warning, then hits the marked cell", () => {
    let c = battle(8);
    const first = c.foes[0];
    if (!first) throw new Error("Missing boss");
    c = { ...c, foes: [{ ...first, awake: true, attackIndex: 1, nextShot: 0, nextMove: 99999 }] };
    c = tickCombat(c, hero, st, arena, 0, rand).combat;
    const cast = c.foes[0]?.cast;
    const target = cast?.plan.cells[0];
    if (!cast || !target) throw new Error("Missing marked attack");
    const onMark: Hero = { x: target[0], y: target[1], dir: 3 };
    const warning = tickCombat(c, onMark, st, arena, cast.at - 1, rand);
    expect(warning.events.filter((e) => e.type === "hurt")).toHaveLength(0);
    expect(warning.combat.foes[0]?.x).toBe(24);
    expect(warning.combat.foes[0]?.y).toBe(7);
    const impact = tickCombat(warning.combat, onMark, st, arena, cast.at, rand);
    expect(impact.events.some((e) => e.type === "hurt" && e.damage > 0)).toBe(true);
    expect(impact.combat.foes[0]?.cast).toBeNull();
    expect(impact.combat.foes[0]?.y).toBe(7);
  });
  it("ground attack can be dodged by leaving its marked tiles", () => {
    const initial = battle(0), f = initial.foes[0];
    if (!f) throw new Error("Missing boss");
    const c = tickCombat({ ...initial, foes: [{ ...f, awake: true, attackIndex: 1, nextShot: 0, nextMove: 99999 }] }, hero, st, arena, 0, rand).combat;
    const at = c.foes[0]?.cast?.at;
    if (at === undefined) throw new Error("Missing warning");
    expect(tickCombat(c, { x: 40, y: 15, dir: 0 }, st, arena, at, rand).events.some((e) => e.type === "hurt")).toBe(false);
  });
  it("attack plans never mark blocked tiles", () => {
    for (let w = 0; w < 9; w++) for (const a of bossAttacks(w)) {
      const p = planBossAttack(a, { x: 24, y: 7 }, hero, arena.fly);
      expect(p.cells.length).toBeGreaterThan(0);
      expect(p.cells.every(([x, y]) => arena.fly(x, y))).toBe(true);
    }
  });
  it("boss movement draws halfway between tiles and arrives exactly at the destination", () => {
    const f = { x: 25, y: 7, fromX: 24, fromY: 7, movedAt: 100, moveMs: 560 };
    expect(foeGlide(f, 100)).toEqual({ x: 24, y: 7 });
    expect(foeGlide(f, 380)).toEqual({ x: 24.5, y: 7 });
    expect(foeGlide(f, 660)).toEqual({ x: 25, y: 7 });
  });
  it("changing phase cancels an old warning", () => {
    let c = battle(0);
    const f = c.foes[0];
    if (!f) throw new Error("Missing boss");
    c = tickCombat({ ...c, foes: [{ ...f, awake: true, nextShot: 0, nextMove: 99999 }] }, hero, st, arena, 0, rand).combat;
    const r = strike(c, [[24, 7]], st, { mult: 999, stun: 450, knock: "away", from: hero, now: 20, rand, arena });
    expect(r.combat.foes[0]?.stage).toBe(1);
    expect(r.combat.foes[0]?.cast).toBeNull();
  });
});