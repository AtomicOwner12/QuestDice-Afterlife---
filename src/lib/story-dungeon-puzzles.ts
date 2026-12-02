// Per-world dungeon wings: four extra halls east of the four combat rooms, with a floor-rune puzzle that drops a
// small key, a locked treasure room, an item puzzle that gives the big boss key and a locked vault. Pure and
// deterministic; saves hold only "world:secret" strings (see cleanDungeonSecrets), so map tweaks never need stored lists.
export type Cell = { x: number; y: number };
export type Hall = { x: number; y: number; w: number; h: number; entryY: number };
export type PuzzleSave = { dungeonSecrets?: string[]; dungeonItems: number[] };
/** How the world's dungeon item wakes its mechanism. */
export type Mechanic = "ray" | "blast" | "dash" | "wave" | "mirror";
export type DungeonDoor = Cell & { id: "door" | "vault"; key: "key" | "master" };
export type DungeonTablet = Cell & { kind: "runes" | "item" };
export type DungeonDesign = {
  world: number; title: string; mechanism: string; icon: string; mechanic: Mechanic; clue: string; runeClue: string;
  halls: { runes: Hall; treasure: Hall; item: Hall; vault: Hall };
  /** Rune plates (walk onto them) and the order they must be stepped on. */
  plates: (Cell & { sign: string })[]; order: number[];
  /** Item mechanisms and the order they must wake in (wave/mirror wake all at once from `center`). */
  targets: Cell[]; targetOrder: number[]; solidTargets: boolean; center: Cell | null;
  doors: DungeonDoor[]; tablets: DungeonTablet[];
  /** 2×2 pillars of the four combat rooms (top-left cells); each world uses its own pattern. */
  pillars: Cell[];
};

export const WORLD_COUNT = 9;
export const SIGNS = ["◆", "●", "▲", "■"] as const;
const RUNE_ORDER = [[2, 0, 1], [1, 2, 0], [0, 2, 1], [2, 1, 0], [1, 0, 2], [0, 1, 2], [3, 0, 2, 1], [1, 3, 2, 0], [2, 0, 3, 1]];
const TARGET_ORDER = [[0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0], [1, 0, 2], [0, 1, 2], [2, 0, 1, 3], [], []];
const TITLES = ["Dixies Wurzelgewölbe", "Sonnenpyramide", "Schlangen-Wasserwerk", "Frostkristall-Palast", "Uhrwerk-Labyrinth", "Glutkatakomben", "Tempel der vier Winde", "Versunkene Gezeitenhalle", "Diceys Spiegelzitadelle"];
const MECHANISMS = ["Windräder", "Bruchsteine", "Zugringe", "Wasserspeier", "Druckschienen", "Feuerschalen", "Windglocken", "Gezeitenperlen", "Nachtspiegel"];
const ICONS = ["🌀", "🪨", "⚙️", "⛲", "▤", "🔥", "🔔", "🫧", "🪞"];
const MECHANICS: Mechanic[] = ["ray", "blast", "ray", "ray", "dash", "ray", "ray", "wave", "mirror"];
const CLUES = [
  "Drei Windräder warten auf den Bumerang. Wirf ihn aus der geraden Bahn – erst ab zwei Feldern Abstand fängt er Wind.",
  "Nur eine Bombe aus dem Bombenbeutel sprengt die rissigen Steine. Leg sie direkt daneben, immer nur einen auf einmal.",
  "Die Zugringe öffnen die Schleusen. Schieß den Enterhaken gerade auf jeden Ring; zu nah greift er nicht.",
  "Eis bändigt die Wasserspeier. Friere sie mit dem Eisstab nacheinander ein – mit Abstand, genau von vorne.",
  "Die Druckschienen reagieren nur auf einen Sprint mit den Pegasus-Stiefeln. Sprinte über jede Schiene einzeln.",
  "Die kalten Feuerschalen verlangen den Feuerstab. Schieß aus der geraden Linie, Schale für Schale.",
  "Vier Windglocken singen nur, wenn Pfeile des Sturmbogens sie treffen – aus der Ferne, eine nach der anderen.",
  "Vier Gezeitenperlen verlangen dieselbe Welle. Stell dich auf den Mittelstern und wirble den Dreizack.",
  "Lauf gegen einen Nachtspiegel, um ihn zu drehen – er dreht seinen Nachbarn im Uhrzeigersinn mit. Stehen alle vier im Licht, zerbricht eine Spiegel-Nova vom Mittelstern den Fluch.",
];

/** Fixed mechanism cells of each world's item hall (hall y 23–33, x from 51; entry row 27–29 stays free). */
const TARGETS: Cell[][] = [
  [{ x: 56, y: 24 }, { x: 60, y: 24 }, { x: 64, y: 24 }],
  [{ x: 55, y: 25 }, { x: 60, y: 31 }, { x: 64, y: 25 }],
  [{ x: 65, y: 24 }, { x: 65, y: 31 }, { x: 57, y: 24 }],
  [{ x: 55, y: 24 }, { x: 62, y: 24 }, { x: 58, y: 32 }],
  [{ x: 55, y: 25 }, { x: 59, y: 31 }, { x: 63, y: 25 }],
  [{ x: 54, y: 25 }, { x: 59, y: 32 }, { x: 64, y: 25 }],
  [{ x: 53, y: 24 }, { x: 64, y: 24 }, { x: 53, y: 32 }, { x: 64, y: 32 }],
  [{ x: 57, y: 28 }, { x: 61, y: 28 }, { x: 59, y: 26 }, { x: 59, y: 30 }],
  [{ x: 59, y: 25 }, { x: 62, y: 28 }, { x: 59, y: 31 }, { x: 56, y: 28 }],
];
const ITEM_TABLET: Cell[] = [
  { x: 53, y: 32 }, { x: 53, y: 32 }, { x: 53, y: 32 }, { x: 53, y: 25 }, { x: 53, y: 32 }, { x: 53, y: 31 }, { x: 58, y: 24 }, { x: 53, y: 24 }, { x: 53, y: 24 },
];
/** Pillar patterns per combat room (three variants each, chosen by world + room). */
const PILLARS: [number, number][][][] = [
  [[], [[17, 70], [30, 70]], [[19, 61], [28, 61]]],
  [[[11, 44], [11, 49], [35, 44], [35, 49]], [[11, 44], [11, 50], [35, 44], [35, 50], [23, 43]], [[15, 42], [31, 42], [15, 51], [31, 51]]],
  [[[16, 26], [30, 26], [16, 30], [30, 30]], [[13, 29], [34, 29], [23, 24]], [[16, 26], [30, 26], [16, 30], [30, 30], [23, 31]]],
  [[[13, 5], [33, 5], [13, 12], [33, 12]], [[11, 4], [35, 4], [11, 13], [35, 13]], [[16, 6], [30, 6], [16, 11], [30, 11]]],
];

const clampWorld = (world: number) => Math.max(0, Math.min(WORLD_COUNT - 1, Math.floor(world) || 0));
const cache = new Map<number, DungeonDesign>();
export function dungeonDesign(world: number): DungeonDesign {
  const w = clampWorld(world);
  const hit = cache.get(w);
  if (hit) return hit;
  const offset = (w % 3) - 1;
  const hall = (stage: number, mid: number): Hall => ({ x: 51, y: mid - 5, w: 18 - ((w + stage) % 3), h: 11, entryY: mid + offset });
  const halls = { runes: hall(0, 67), treasure: hall(1, 47), item: hall(2, 28), vault: hall(3, 9) };
  const order = RUNE_ORDER[w]!;
  const plates = order.map((_, i) => ({ x: 54 + i * 4, y: 69, sign: SIGNS[(i + w) % order.length]! }));
  const mechanic = MECHANICS[w]!;
  const targetOrder = TARGET_ORDER[w]!;
  const d: DungeonDesign = {
    world: w, title: TITLES[w]!, mechanism: MECHANISMS[w]!, icon: ICONS[w]!, mechanic,
    clue: CLUES[w]! + (targetOrder.length ? ` Die Zeichen verraten die Reihenfolge: ${targetOrder.map((i) => SIGNS[i]).join(" → ")}.` : ""),
    runeClue: `Die Steintafel zeigt: ${order.map((i) => plates[i]!.sign).join(" → ")}. Tritt in dieser Reihenfolge auf die Runenplatten. Ein Fehltritt löscht alle.`,
    halls, plates, order,
    targets: TARGETS[w]!, targetOrder, solidTargets: mechanic !== "dash",
    center: mechanic === "wave" || mechanic === "mirror" ? { x: 59, y: 28 } : null,
    doors: [{ x: 49, y: halls.treasure.entryY, id: "door", key: "key" }, { x: 49, y: halls.vault.entryY, id: "vault", key: "master" }],
    tablets: [{ x: 52, y: 64, kind: "runes" }, { ...ITEM_TABLET[w]!, kind: "item" }],
    pillars: PILLARS.flatMap((variants, room) => variants[(w + room) % 3]!.map(([x, y]) => ({ x, y }))),
  };
  cache.set(w, d);
  return d;
}

export const dungeonSecret = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number, key: string) => s.dungeonSecrets?.includes(`${w}:${key}`) === true;
const add = <T extends PuzzleSave>(s: T, w: number, key: string): T =>
  dungeonSecret(s, w, key) ? s : { ...s, dungeonSecrets: [...(s.dungeonSecrets ?? []), `${w}:${key}`] };
const drop = <T extends PuzzleSave>(s: T, w: number, prefix: string): T => ({ ...s, dungeonSecrets: (s.dungeonSecrets ?? []).filter((k) => !k.startsWith(`${w}:${prefix}`)) });
export const hasSmallKey = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number) => dungeonSecret(s, w, "key");
export const hasBossKey = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number) => dungeonSecret(s, w, "master");

export type PuzzleResult = "none" | "progress" | "wrong" | "solved";
export type PuzzleStep<T> = { save: T; result: PuzzleResult };

/** Rune plates already lit (in the order they were stepped on). */
export const runesLit = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number) => {
  const d = dungeonDesign(w);
  if (hasSmallKey(s, w)) return d.order.length;
  let n = 0;
  while (n < d.order.length && dungeonSecret(s, w, `rune${n}`)) n++;
  return n;
};
export const plateAtCell = (w: number, x: number, y: number) => dungeonDesign(w).plates.findIndex((p) => p.x === x && p.y === y);
/** Stepping on plate `plate`: the right next one lights up, the last one drops the small key, a wrong one clears all. */
export function runeStep<T extends PuzzleSave>(s: T, w: number, plate: number): PuzzleStep<T> {
  const d = dungeonDesign(w);
  if (hasSmallKey(s, w) || plate < 0 || plate >= d.plates.length) return { save: s, result: "none" };
  const lit = runesLit(s, w);
  if (lit > 0 && d.order[lit - 1] === plate) return { save: s, result: "none" };
  if (d.order[lit] !== plate) return lit === 0 ? { save: s, result: "wrong" } : { save: drop(s, w, "rune"), result: "wrong" };
  const next = add(s, w, `rune${lit}`);
  return lit === d.order.length - 1 ? { save: drop(add(next, w, "key"), w, "rune"), result: "solved" } : { save: next, result: "progress" };
}

export const doorAt = (w: number, x: number, y: number) => dungeonDesign(w).doors.find((d) => d.x === x && d.y === y);
export const doorLocked = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number, x: number, y: number) => { const d = doorAt(w, x, y); return !!d && !dungeonSecret(s, w, d.id); };
/** Walking into a locked door with its key opens it for good. */
export function unlockDungeonDoor<T extends PuzzleSave>(s: T, w: number, x: number, y: number): PuzzleStep<T> {
  const d = doorAt(w, x, y);
  if (!d || dungeonSecret(s, w, d.id)) return { save: s, result: "none" };
  return dungeonSecret(s, w, d.key) ? { save: add(s, w, d.id), result: "solved" } : { save: s, result: "wrong" };
}
export const tabletAt = (w: number, x: number, y: number) => dungeonDesign(w).tablets.find((t) => t.x === x && t.y === y);
export const targetAt = (w: number, x: number, y: number) => dungeonDesign(w).targets.findIndex((t) => t.x === x && t.y === y);
/** Cells the hero cannot walk through: locked doors, stone tablets and solid mechanisms. */
export function puzzleBlocks(s: Pick<PuzzleSave, "dungeonSecrets">, w: number, x: number, y: number): boolean {
  const d = dungeonDesign(w);
  if (d.tablets.some((t) => t.x === x && t.y === y)) return true;
  if (d.solidTargets && d.targets.some((t) => t.x === x && t.y === y)) return true;
  return doorLocked(s, w, x, y);
}
/** A mechanism shows as awake: in order already, or all once the boss key is earned. */
export function targetAwake(s: Pick<PuzzleSave, "dungeonSecrets">, w: number, index: number): boolean {
  if (hasBossKey(s, w)) return true;
  const d = dungeonDesign(w);
  if (d.mechanic === "mirror") return dungeonSecret(s, w, `mirror${index}`);
  return d.targetOrder.slice(0, targetsDone(s, w)).includes(index);
}
const targetsDone = (s: Pick<PuzzleSave, "dungeonSecrets">, w: number) => {
  let n = 0;
  while (n < dungeonDesign(w).targetOrder.length && dungeonSecret(s, w, `target${n}`)) n++;
  return n;
};
/** Final dungeon: walking into mirror i turns it and its clockwise neighbour. */
export function rotateDungeonMirror<T extends PuzzleSave>(s: T, w: number, index: number): PuzzleStep<T> {
  const d = dungeonDesign(w);
  if (d.mechanic !== "mirror" || index < 0 || index >= d.targets.length || hasBossKey(s, w)) return { save: s, result: "none" };
  let next = s;
  for (const i of [index, (index + 1) % d.targets.length]) {
    const k = `${w}:mirror${i}`;
    const list = next.dungeonSecrets ?? [];
    next = { ...next, dungeonSecrets: list.includes(k) ? list.filter((x) => x !== k) : [...list, k] };
  }
  return { save: next, result: "progress" };
}

/** One real use of the equipped item: where the hero stands and faces, the item reach, and what actually happened. */
export type ToolUse = {
  tool: number | "bombs" | null; x: number; y: number; dx: number; dy: number; range: number;
  /** Where a bomb went off (blast items). */
  blast?: Cell;
  /** Cells the hero sprinted over (dash items). */
  path?: Cell[];
};
/** Resolves one item use against the world's mechanisms. Only the world's own dungeon item works. */
export function wakeMechanism<T extends PuzzleSave>(s: T, w: number, use: ToolUse, open: (x: number, y: number) => boolean): PuzzleStep<T> {
  const d = dungeonDesign(w);
  if (use.tool !== w || !s.dungeonItems.includes(w) || hasBossKey(s, w)) return { save: s, result: "none" };
  if (d.mechanic === "wave" || d.mechanic === "mirror") {
    const c = d.center!;
    const inReach = d.targets.every((t) => Math.abs(t.x - use.x) + Math.abs(t.y - use.y) <= use.range);
    if (use.x !== c.x || use.y !== c.y || !inReach) return { save: s, result: "none" };
    if (d.mechanic === "mirror" && !d.targets.every((_, i) => dungeonSecret(s, w, `mirror${i}`))) return { save: s, result: "wrong" };
    return { save: add(drop(s, w, "mirror"), w, "master"), result: "solved" };
  }
  const hits = d.targets.flatMap((t, i) => {
    if (d.mechanic === "dash") return use.path?.some((p) => p.x === t.x && p.y === t.y) ? [i] : [];
    if (d.mechanic === "blast") return use.blast && Math.max(Math.abs(t.x - use.blast.x), Math.abs(t.y - use.blast.y)) <= 1 ? [i] : [];
    const tx = t.x - use.x, ty = t.y - use.y, dist = Math.abs(tx) + Math.abs(ty);
    if (dist < 2 || dist > use.range || tx * use.dy !== ty * use.dx || tx * use.dx + ty * use.dy <= 0) return [];
    for (let k = 1; k < dist; k++) if (!open(use.x + use.dx * k, use.y + use.dy * k)) return [];
    return [i];
  });
  if (!hits.length) return { save: s, result: "none" };
  const done = targetsDone(s, w);
  const expected = d.targetOrder[done];
  // Several at once (a long sprint, a bomb between two) or the wrong one: everything falls back asleep.
  if (hits.length !== 1 || hits[0] !== expected) return { save: drop(s, w, "target"), result: "wrong" };
  const next = add(s, w, `target${done}`);
  return done === d.targetOrder.length - 1 ? { save: add(drop(next, w, "target"), w, "master"), result: "solved" } : { save: next, result: "progress" };
}

const SECRET_RE = /^([0-8]):(key|door|master|vault|rune[0-3]|target[0-3]|mirror[0-3])$/;
/** Keeps only known secrets of worlds the save reached, and only keys it could have earned. */
export function cleanDungeonSecrets(raw: unknown, maxWorld: number, dungeonItems: readonly number[]): string[] {
  if (!Array.isArray(raw)) return [];
  const list = [...new Set(raw.filter((v): v is string => typeof v === "string" && SECRET_RE.test(v)))]
    .filter((k) => Number(k[0]) <= maxWorld).slice(0, 200);
  const has = (w: string, key: string) => list.includes(`${w}:${key}`);
  return list.filter((k) => {
    const [w, key] = k.split(":") as [string, string];
    if (key === "master") return dungeonItems.includes(Number(w));
    if (key === "door") return has(w, "key");
    if (key === "vault") return has(w, "master") && dungeonItems.includes(Number(w));
    return true;
  });
}
