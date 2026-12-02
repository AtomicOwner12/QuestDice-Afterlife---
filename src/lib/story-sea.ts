/**
 * The open sea of every world: a stateless grid of thousands of islands. Nothing is stored except which
 * islands were explored ("world:island" in the save's `islands`), so the sea is endless in content but tiny in saves.
 */
import { hash } from "./story-terrain";

export const SEA_CELL = 192;
export const ISLAND_COLS = 50;
export const ISLAND_ROWS = 40;
export const ISLANDS_PER_WORLD = ISLAND_COLS * ISLAND_ROWS;
export const SEA_W = ISLAND_COLS * SEA_CELL;
export const SEA_H = ISLAND_ROWS * SEA_CELL;
/** The boat starts in the always-open channel at the north-west corner. */
export const SEA_START = { x: 22, y: 12 } as const;

export const S = { WATER: 0, SHALLOW: 1, SAND: 2, GRASS: 3, TREE: 4, TOMB: 5, ROCK: 6, RUIN: 7 } as const;
export const seaOpen = (t: number) => t === S.WATER || t === S.SHALLOW;

export type IslandKind = "tomb" | "treasure" | "palms" | "hermit" | "ruin" | "volcano" | "crystal" | "birds" | "shells" | "lighthouse";
export const ISLAND_KINDS: readonly IslandKind[] = ["tomb", "treasure", "palms", "hermit", "ruin", "volcano", "crystal", "birds", "shells", "lighthouse"];
export const KIND_TEXT: Record<IslandKind, { label: string; emoji: string; text: string }> = {
  tomb: { label: "Grabmal", emoji: "⚰️", text: "Ein uraltes Grabmal ragt aus dem Sand. Hinter der Steintür liegt eine dunkle Gruft." },
  treasure: { label: "Schatzinsel", emoji: "💰", text: "Ein Kreuz im Sand unter einer schiefen Palme – hier hat jemand etwas vergraben." },
  palms: { label: "Palmeninsel", emoji: "🌴", text: "Weißer Strand, Kokosnüsse und das Rauschen der Wellen." },
  hermit: { label: "Einsiedlerinsel", emoji: "🛖", text: "Eine kleine Hütte aus Treibholz. Ein alter Seefahrer winkt dir zu." },
  ruin: { label: "Ruineninsel", emoji: "🏛️", text: "Eingestürzte Säulen erzählen von einem versunkenen Königreich." },
  volcano: { label: "Vulkaninsel", emoji: "🌋", text: "Warmer schwarzer Sand, Rauch steigt aus dem Krater." },
  crystal: { label: "Kristallriff", emoji: "💎", text: "Bunte Kristalle wachsen aus den Felsen und funkeln im Licht." },
  birds: { label: "Vogelfelsen", emoji: "🐦", text: "Tausende Seevögel kreisen um die Klippen und bewachen ihre Nester." },
  shells: { label: "Muschelstrand", emoji: "🐚", text: "Der ganze Strand glitzert vor Muscheln in allen Farben." },
  lighthouse: { label: "Leuchtturminsel", emoji: "🗼", text: "Ein verlassener Leuchtturm. Oben brennt noch immer ein schwaches Licht." },
};

const FINDS = ["Kompass aus Messing", "Flaschenpost", "Goldene Muschel", "Alte Seekarte", "Piratenhut", "Perlenkette", "Korallenkrone", "Fernrohr", "Steuerrad-Splitter", "Meerjungfrauen-Kamm", "Sturmlaterne", "Walzahn", "Silberner Anker", "Glücks-Würfel", "Sandglas", "Leuchtende Qualle im Glas", "Kristallsplitter", "Schildkrötenpanzer", "Kapitänsmedaille", "Bernstein mit Käfer", "Gezeiten-Stein", "Möwenfeder", "Schatzkiste", "Uralte Münze", "Krakenkralle", "Seesternbrosche", "Echo-Muschel", "Drachenschuppe", "Mondperle", "Sonnenamulett"];
const WATER = ["#2f7fc4", "#2a8fa8", "#3b6fb6", "#3a7f6b", "#4a66a8", "#b4552e", "#3a5fa0", "#5a4b8e", "#27243f"];
const SHALLOW = ["#5cb5e6", "#58c4c8", "#69a3dc", "#6bb39a", "#7f99d4", "#e08a4a", "#6e95cf", "#8b7dc0", "#4a4470"];
const SAND = ["#f1dd9a", "#efe2a8", "#f6f1e6", "#d9c98a", "#e6dcc0", "#3a2f2c", "#ead9b0", "#d8c7e6", "#6b6080"];
const GRASS = ["#6cbf4f", "#4f9a46", "#b8d8e8", "#5d8a3c", "#8fb36a", "#5a3a2a", "#7cae5c", "#8f77b8", "#3a3554"];

const SYL_A = ["Ka", "Mo", "Ta", "Zan", "Lu", "Ori", "Va", "Pe", "Na", "Sha", "Ku", "Ma", "Ti", "Ra", "Ilo", "Bo", "Ha", "Ze", "Ny", "Ae", "Qui", "Xo", "Ama", "Elu", "Fa", "Go", "Ika", "Jun", "Wai", "Yo"];
const SYL_B = ["la", "ru", "pa", "hi", "no", "ki", "mu", "ze", "lo", "wa", "ra", "ti", "sa", "ve", "ko", "nu", "ya", "ri", "ba", "me", "to", "li", "ka", "ho", "ma"];
const SYL_C = ["nui", "kai", "rah", "lia", "tuu", "pango", "moa", "zar", "ani", "oa", "huna", "rei", "lua", "mbo", "ita", "kahn", "sari", "wen", "ora", "ndu", "vali", "tepe", "umi", "quai"];
/** Exotic names are a mixed-radix spelling of world × 2000 + island: 30·25·24 = 18 000 distinct names, one per island. */
export function exoticIslandName(world: number, i: number) {
  const n = (((world * ISLANDS_PER_WORLD + i) * 7919) % 18000 + 18000) % 18000;
  return (SYL_A[n % 30] ?? 'Ka') + (SYL_B[Math.floor(n / 30) % 25] ?? 'la') + (SYL_C[Math.floor(n / 750) % 24] ?? 'nui');
}

export type Island = { i: number; cx: number; cy: number; r: number; kind: IslandKind; name: string; find: string; phase: number; lobes: number };
const cache = new Map<string, Island>();
export function islandAt(world: number, i: number): Island {
  const key = `${world}:${i}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const col = i % ISLAND_COLS, row = Math.floor(i / ISLAND_COLS);
  const r = 52 + Math.floor(hash(world * 31 + 7, col, row) * 12);
  const j = 4;
  const jx = Math.round((hash(world * 31 + 8, col, row) * 2 - 1) * j), jy = Math.round((hash(world * 31 + 9, col, row) * 2 - 1) * j);
  const kind = ISLAND_KINDS[hash(world * 31 + 10, col, row) < 0.28 ? 0 : 1 + Math.floor(hash(world * 31 + 11, col, row) * 9)]!;
  const name = exoticIslandName(world, i);
  const find = FINDS[Math.floor(hash(world * 31 + 12, col, row) * FINDS.length)]!;
  const out: Island = { i, cx: col * SEA_CELL + SEA_CELL / 2 + jx, cy: row * SEA_CELL + SEA_CELL / 2 + jy, r, kind, name, find, phase: hash(world * 31 + 13, col, row) * 6.28, lobes: 2 + Math.floor(hash(world * 31 + 14, col, row) * 3) };
  if (cache.size > 20000) cache.clear();
  cache.set(key, out);
  return out;
}

/** Index of the island whose cell holds this tile, or -1 outside the sea. */
export const cellIsland = (x: number, y: number) => x < 0 || y < 0 || x >= SEA_W || y >= SEA_H ? -1 : Math.floor(y / SEA_CELL) * ISLAND_COLS + Math.floor(x / SEA_CELL);

/** Tile at a sea position (stateless). */
export function seaTile(world: number, x: number, y: number): number {
  const i = cellIsland(x, y);
  if (i < 0) return S.ROCK;
  const is = islandAt(world, i);
  const dx = x - is.cx, dy = y - is.cy;
  const wob = 1 + 0.2 * Math.sin(Math.atan2(dy, dx) * is.lobes + is.phase);
  const d = Math.hypot(dx, dy) / (is.r * wob);
  if (d >= 1.45) return S.WATER;
  if (d >= 1) return S.SHALLOW;
  if (dx === 0 && dy === 0) return is.kind === "tomb" ? S.TOMB : is.kind === "ruin" || is.kind === "lighthouse" ? S.RUIN : is.kind === "volcano" || is.kind === "birds" ? S.ROCK : S.GRASS;
  if (d >= 0.68) return S.SAND;
  const h = hash(world * 97 + i, x, y);
  return h < 0.22 ? S.TREE : S.GRASS;
}

/** The island the boat can land on from (x, y), or null. */
export function islandNear(world: number, x: number, y: number): Island | null {
  for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const tx = Math.round(x) + ox, ty = Math.round(y) + oy;
    const island = cellIsland(tx, ty);
    if (island < 0) continue;
    if (!seaOpen(seaTile(world, tx, ty))) return islandAt(world, island);
  }
  return null;
}

export const islandKey = (world: number, i: number) => `${world}:${i}`;
/** Rubies an island gives once; tombs are the richest. */
export const islandReward = (world: number, is: Island) => Math.round((8 + is.r * 4 + (is.i % 13)) * (1 + world * 0.6) * (is.kind === "tomb" ? 3 : is.kind === "treasure" ? 2 : 1));

export type SeaSave = { rubies: number; islands: string[] };
export function exploreIsland<T extends SeaSave>(s: T, world: number, i: number): { ok: true; save: T; reward: number } | { ok: false; error: string } {
  if (!Number.isInteger(i) || i < 0 || i >= ISLANDS_PER_WORLD) return { ok: false, error: "Diese Insel gibt es nicht." };
  const key = islandKey(world, i);
  if (s.islands.includes(key)) return { ok: false, error: "Diese Insel hast du schon erkundet." };
  const reward = islandReward(world, islandAt(world, i));
  return { ok: true, reward, save: { ...s, rubies: s.rubies + reward, islands: [...s.islands, key] } };
}

export const seaColors = (world: number) => {
  const w = Math.max(0, Math.min(8, world));
  return { water: WATER[w]!, shallow: SHALLOW[w]!, sand: SAND[w]!, grass: GRASS[w]! };
};
