import type { Hero } from "./story-combat";

export type BossAttack = { name: string; kind: "volley" | "ground" | "charge"; pattern: number; radius: number; windup: number; emoji: string };
const NAMES = [
  ["Dornenfächer", "Wurzelkäfig", "Wildholz-Ansturm"],
  ["Kristallsplitter", "Frostkreuz", "Gletscherwalze"],
  ["Giftzähne", "Schlangenspirale", "Schuppensturm"],
  ["Klingenwalzer", "Maskenball", "Schattenpirouette"],
  ["Eisensalve", "Zahnradgitter", "Dampfhammer"],
  ["Lavazähne", "Vulkankrater", "Magmawelle"],
  ["Sturmharpunen", "Gezeitenkreuz", "Flutbrecher"],
  ["Seelenlanzen", "Grabessiegel", "Geisterjagd"],
  ["Höllenaugen", "Verfluchter Würfelwurf", "Weltenzermalmer"],
] as const;
const EMOJI = ["🌿", "❄️", "☠️", "🗡️", "⚙️", "🔥", "🔱", "👻", "🎲"] as const;
/** Authored boss repertoires: three distinct attacks per world, available in every phase. */
export function bossAttacks(world: number): readonly BossAttack[] {
  const w = Math.max(0, Math.min(8, Math.floor(world)));
  const names = NAMES[w] ?? NAMES[0];
  return names.map((name, i) => ({ name, kind: i === 0 ? "volley" : i === 1 ? "ground" : "charge", pattern: w, radius: 2 + w % 3, windup: 900 + i * 150, emoji: EMOJI[w] ?? "🎲" }));
}
/** The legacy dice path uses the same repertoire, with a distinct damage profile for each attack kind. */
export function classicBossAttack(world: number, turn: number) {
  const attack = bossAttacks(world)[Math.max(0, Math.floor(turn)) % 3]!;
  return { attack, enemyMult: attack.kind === "volley" ? 0.8 : attack.kind === "ground" ? 1.25 : 1.55 };
}
export type AttackPlan = { cells: [number, number][]; vectors: [number, number][]; dash: [number, number] | null; steps: number };
export function planBossAttack(a: BossAttack, boss: { x: number; y: number }, hero: Hero, fly: (x: number, y: number) => boolean): AttackPlan {
  const ax = hero.x - boss.x, ay = hero.y - boss.y;
  const dx = Math.abs(ax) >= Math.abs(ay) ? Math.sign(ax) || 1 : 0;
  const dy = dx ? 0 : Math.sign(ay) || 1;
  const vectors: [number, number][] = [];
  const cells: [number, number][] = [];
  const steps = 3 + a.pattern;
  if (a.kind === "volley") {
    const dirs: [number, number][] = [[dx, dy], [-dy, dx], [dy, -dx], [-dx, -dy], [dx - dy, dy + dx], [dx + dy, dy - dx], [-dx - dy, -dy + dx], [-dx + dy, -dy - dx]];
    vectors.push(...dirs.slice(0, 2 + a.pattern % 7));
    for (const [vx, vy] of vectors) for (let k = 1; k <= steps; k++) { const x = boss.x + vx * k, y = boss.y + vy * k; if (!fly(x, y)) break; cells.push([x, y]); }
  } else if (a.kind === "ground") {
    for (let y = -a.radius; y <= a.radius; y++) for (let x = -a.radius; x <= a.radius; x++) {
      const d = Math.abs(x) + Math.abs(y), r = a.radius;
      const masks = [d === r, x === 0 || y === 0, x === y || x === -y, Math.max(Math.abs(x), Math.abs(y)) === r, (x + y) % 2 === 0, d <= r && d > 0, y === 0 || Math.abs(x) === r, Math.abs(x) === Math.abs(y) || d === r, (x + 2 * y + 9) % 3 === 0];
      if (masks[a.pattern] && fly(hero.x + x, hero.y + y)) cells.push([hero.x + x, hero.y + y]);
    }
  } else {
    for (let k = 1; k <= steps; k++) { const x = boss.x + dx * k, y = boss.y + dy * k; if (!fly(x, y)) break; cells.push([x, y]); }
  }
  return { cells, vectors, dash: a.kind === "charge" ? [dx, dy] : null, steps };
}
/** Render positions follow timed tile movement, never CSS transitions. */
export function foeGlide(f: { x: number; y: number; fromX: number; fromY: number; movedAt: number; moveMs: number }, now: number) {
  const t = Math.max(0, Math.min(1, (now - f.movedAt) / Math.max(1, f.moveMs)));
  return { x: f.fromX + (f.x - f.fromX) * t, y: f.fromY + (f.y - f.fromY) * t };
}