// Small hand-drawn pixel pictures for every item the game shows (swords, boomerang, bombs, bottles,
// keys, dungeon items, quest trinkets). Pure data + functions, so the browser and the tests draw the
// exact same sprite. Sprites are 16x16 with a shared letter palette; colours, outlines and the
// 3-tone light from the top left are derived, so a new item only needs its rows.
import { mix } from "./pixel-elf";

export const ITEM_W = 16;
export const ITEM_H = 16;
/** Item pictures are upscaled this many times (Scale2x) for smooth, rounded outlines. */
export const ITEM_HD = 2;

export type ItemKind =
  | "sword" | "hammer" | "bow" | "wand" | "axe" | "trident" | "shield" | "chain" | "boomerang" | "scythe"
  | "master" | "floria" | "bomb" | "bottle" | "key" | "smallkey" | "heart" | "ruby" | "chest"
  | "hookshot" | "icerod" | "firerod" | "boots" | "mirror"
  | "compass" | "horn" | "lily" | "pick" | "wrench";

const ROWS: Record<ItemKind, string[]> = {
  sword: [
    "................",
    ".......oo.......",
    "......oWWo......",
    "......oWwo......",
    "......oWWo......",
    "......oWwo......",
    "......oWWo......",
    "......oWwo......",
    "......oWWo......",
    "......oWwo......",
    ".....oGGGGo.....",
    ".....oGyyGo.....",
    "......oGGo......",
    "......oSSo......",
    "......oSSo......",
    "......oooo......",
  ],
  hammer: [
    "................",
    "....oooooo......",
    "...oAAAAAAo.....",
    "..oAaAAAAAAo....",
    "..oAaAAAAaAo....",
    "..oAAAAAAAAo....",
    "...oAAAAAAo.....",
    "....ooAAoo......",
    "......oAo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    ".....oSSso......",
    ".....osssso.....",
    "......oooo......",
  ],
  bow: [
    "................",
    "....ooooo.......",
    "...oWWWo........",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "..oW...Woy......",
    "...oWWWo........",
    "....ooooo.......",
    "................",
    "................",
  ],
  wand: [
    "................",
    ".......Y........",
    "......oYo.......",
    ".....oYYYo......",
    "......oYo.......",
    ".......Y........",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    ".....oGGo.......",
    ".....oooo.......",
    "................",
  ],
  axe: [
    "................",
    "....ooooo.......",
    "...oWWWWoo......",
    "..oWWWWoWo......",
    "..oWWWWoo.......",
    "...oWWWWo.......",
    ".....oSo........",
    ".....oSo........",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    ".....oSo........",
    ".....oSo........",
    ".....oSo........",
    ".....oooo.......",
    "................",
  ],
  trident: [
    "................",
    "..oo..oo..oo....",
    "..oW..oW..oW....",
    "..oW..oW..oW....",
    "..oW..oW..oW....",
    "...oW.oW.oW.....",
    "....oWWWo.......",
    ".....oGo........",
    ".....oGo........",
    ".....oGo........",
    ".....oGo........",
    ".....oGo........",
    ".....oGo........",
    ".....oGo........",
    ".....ooo........",
    "................",
  ],
  shield: [
    "................",
    "..oooooooooo....",
    "..oBBBBBBBBo....",
    "..oBbbbbbbBo....",
    "..oBbGGGbbBo....",
    "..oBbGyGbbBo....",
    "..oBbGGGbbBo....",
    "..oBbbbbbbBo....",
    "..oBbbbbbbBo....",
    "...oBbbbbBo.....",
    "...oBbbbbBo.....",
    "....oBbbBo......",
    ".....oBbBo......",
    "......oBo.......",
    ".......oo.......",
    "................",
  ],
  chain: [
    "................",
    ".....oooo.......",
    "....oKKKKo......",
    "....oK..Ko......",
    "....oK..Ko......",
    "....oKKKKo......",
    ".....oKKo.......",
    "....oKKKKo......",
    "....oK..Ko......",
    "....oK..Ko......",
    "....oKKKKo......",
    ".....oKKo.......",
    "....oKKKKo......",
    "....oK..Ko......",
    "....oooooo......",
    "................",
  ],
  boomerang: [
    "................",
    "..oo........oo..",
    ".oWWo......oWWo.",
    ".oWWo......oWWo.",
    "..oWWo....oWWo..",
    "..oWWo....oWWo..",
    "...oWWo..oWWo...",
    "...oWWWooWWWo...",
    "....oWWWWWWo....",
    ".....oWWWWo.....",
    "......oWWo......",
    ".......oo.......",
    "................",
    "................",
    "................",
    "................",
  ],
  scythe: [
    "................",
    ".......ooooo....",
    "......oWWWWWo...",
    ".....oWWWWWWo...",
    "....oWWWWWWo....",
    "....oWWWWWo.....",
    ".....oWWoo......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......ooo.......",
    "................",
  ],
  master: [
    "................",
    ".......oo.......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "......oWWo......",
    "....ooGGGGoo....",
    "...oGGyyyyGGo...",
    "....ooGGGGoo....",
    "......oBBo......",
    "......oBBo......",
    "......oooo......",
  ],
  floria: [
    "................",
    ".......oo.......",
    "......oPPo......",
    "......oPpo......",
    "......oPPo......",
    "......oPpo......",
    ".....oPPPPo.....",
    "....oPnGGnPo....",
    "....oPnGGnPo....",
    ".....onGGno.....",
    "......oGGo......",
    "......oSSo......",
    "......oSSo......",
    "......oSSo......",
    "......oooo......",
    "................",
  ],
  bomb: [
    "................",
    "........o.......",
    ".......oYo......",
    "......oYo.......",
    ".....oooooo.....",
    "....oKKKKKKo....",
    "...oKKKKKKKKo...",
    "...oKKkKKKKKo...",
    "..oKKkKKKKKKo...",
    "..oKKKKKKKKKo...",
    "..oKKKKKKKKKo...",
    "..oKKKKKKKKKo...",
    "...oKKKKKKKKo...",
    "....oKKKKKKo....",
    ".....oooooo.....",
    "................",
  ],
  bottle: [
    "................",
    "......oooo......",
    "......oSSo......",
    "......oWWo......",
    ".....oWWWWo.....",
    "....oWWWWWWo....",
    "...oWWRRRRWWo...",
    "...oWRRRRRRWo...",
    "..oWRRRRRRRRWo..",
    "..oWRRRRRRRRWo..",
    "..oWRRRRRRRRWo..",
    "..oWRRRRRRRRWo..",
    "...oWRRRRRRWo...",
    "....oWWWWWWo....",
    ".....oooooo.....",
    "................",
  ],
  key: [
    "................",
    ".....oooo.......",
    "....oGGGGo......",
    "....oG..Go......",
    "....oG..Go......",
    "....oGGGGo......",
    ".....oGGo.......",
    "......oGo.......",
    "......oGo.......",
    "......oGo.......",
    "......oGo.......",
    "......oGoo......",
    "......oGGo......",
    "......oGoo......",
    "......oGGo......",
    "......oooo......",
  ],
  smallkey: [
    "................",
    "................",
    ".....oooo.......",
    "....oAAAAo......",
    "....oA..Ao......",
    "....oAAAAo......",
    ".....oAAo.......",
    "......oAo.......",
    "......oAo.......",
    "......oAo.......",
    "......oAoo......",
    "......oAAo......",
    "......oAoo......",
    "......oooo......",
    "................",
    "................",
  ],
  heart: [
    "................",
    "................",
    "..oooo..oooo....",
    ".oRRRRooRRRRo...",
    "oRRRRRRRRRRRRo..",
    "oRRRrRRRRRRRRo..",
    "oRRRRRRRRRRRRo..",
    "oRRRRRRRRRRRRo..",
    ".oRRRRRRRRRRo...",
    "..oRRRRRRRRo....",
    "...oRRRRRRo.....",
    "....oRRRRo......",
    ".....oRRo.......",
    "......oo........",
    "................",
    "................",
  ],
  ruby: [
    "................",
    "....oooooo......",
    "...oWWWWWWo.....",
    "..oWBBBBBBWo....",
    ".oBBBBBBBBBBo...",
    ".oBBbBBBBBBbo...",
    "..oBBBBBBBBbo...",
    "...oBBBBBBbo....",
    "....oBBBBbo.....",
    ".....oBBbo......",
    "......obo.......",
    "......ooo.......",
    "................",
    "................",
    "................",
    "................",
  ],
  chest: [
    "................",
    "................",
    "...ooooooooo....",
    "..oSSSSSSSSSo...",
    "..oSSSSSSSSSo...",
    "..osssssssssso..",
    "..oGGGGGGGGGo...",
    "..oSSSGGGGSSSo..",
    "..oSSSGyyGSSSo..",
    "..oSSSGGGGSSSo..",
    "..osssssssssso..",
    "..oSSSSSSSSSo...",
    "..ooooooooooo...",
    "................",
    "................",
    "................",
  ],
  hookshot: [
    "................",
    "....ooooo.......",
    "...oWWWWWo......",
    "..oWW...WWo.....",
    "..oW.....Wo.....",
    "..oW.....Wo.....",
    "..oWW...WWo.....",
    "...oWWWWWo......",
    ".....oWWo.......",
    ".....oWWo.......",
    ".....oWWo.......",
    "....oGGGGo......",
    "....oGGGGo......",
    "....oGGGGo......",
    "....oooooo......",
    "................",
  ],
  icerod: [
    "................",
    ".......oo.......",
    "......oCCo......",
    ".....oCCCCo.....",
    ".....oCccCo.....",
    "......oCCo......",
    ".......oo.......",
    "......oBBo......",
    "......oBBo......",
    "......oBBo......",
    "......oBBo......",
    "......oBBo......",
    "......oBBo......",
    ".....oGGGo......",
    ".....ooooo......",
    "................",
  ],
  firerod: [
    "................",
    ".......F........",
    "......oFo.......",
    ".....oFFfo......",
    "....oFFFFfo.....",
    "....oFFfFFo.....",
    ".....oFFfo......",
    "......oYo.......",
    "......oRRo......",
    "......oRRo......",
    "......oRRo......",
    "......oRRo......",
    "......oRRo......",
    ".....oGGGo......",
    ".....ooooo......",
    "................",
  ],
  boots: [
    "................",
    "..oooo..........",
    ".oWWWWo.........",
    ".oWWWWWWo.......",
    "..oWWWWWWWo.....",
    "...oWWWWWWWWo...",
    "....oWWWWWWWWo..",
    ".....oWWWWWWWo..",
    "......oWWWWWWo..",
    ".......oooooo...",
    ".......oSSSo....",
    ".......oSSSo....",
    ".......oSSSo....",
    ".......ooooo....",
    "................",
    "................",
  ],
  mirror: [
    "................",
    "....oooooo......",
    "...oCCCCCCo.....",
    "..oCCcCCCCCo....",
    "..oCcCCCCCCo....",
    "..oCCCCCCCCo....",
    "..oCCCCCCCCo....",
    "..oCCCCCCCCo....",
    "...oCCCCCCo.....",
    "....oooooo......",
    "......oGo.......",
    "......oGo.......",
    "......oGo.......",
    ".....oGGGo......",
    ".....ooooo......",
    "................",
  ],
  compass: [
    "................",
    ".....oooooo.....",
    "....oWWWWWWo....",
    "...oWWWWWWWWo...",
    "..oWWWWbbWWWWo..",
    "..oWWWbbbbWWWo..",
    "..oWWbbRRbbWWo..",
    "..oWWRRRRRRWWo..",
    "..oWWbbRRbbWWo..",
    "..oWWWbbbbWWWo..",
    "..oWWWWbbWWWWo..",
    "...oWWWWWWWWo...",
    "....oWWWWWWo....",
    ".....oooooo.....",
    "................",
    "................",
  ],
  horn: [
    "................",
    "................",
    "..........oooo..",
    "........ooGGoo..",
    ".......oGGGGGo..",
    "......oGGGGGoo..",
    ".....oGGGGoo....",
    "....oGGGoo......",
    "...oGGoo........",
    "..oGoo..........",
    "..ooo...........",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  lily: [
    "................",
    "......oooo......",
    ".....oPPPPo.....",
    "....oPPPPPPo....",
    "...oPPyPyPPo....",
    "..oPPyPyPyPPo...",
    ".oPPPPPPPPPPo...",
    ".oPPPPPPPPPPo...",
    "..oPPPPPPPPo....",
    "...oPPPPPPo.....",
    "....oooooo......",
    "......oNo.......",
    "......oNo.......",
    "......oNo.......",
    "......ooo.......",
    "................",
  ],
  pick: [
    "................",
    "...oooo..oooo...",
    "..oKKKKooKKKKo..",
    ".oKKKKKooKKKKKo.",
    ".oKKKKKooKKKKKo.",
    "..oKKKKooKKKKo..",
    ".....oSSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......oSo.......",
    "......ooo.......",
    "................",
  ],
  wrench: [
    "................",
    "....oooo........",
    "...oKKKKo.......",
    "...oKK..KKo.....",
    "...oK....Ko.....",
    "...oK....Ko.....",
    "...oKK..KKo.....",
    "....oKKKKo......",
    ".....oKKo.......",
    "......oKo.......",
    "......oKo.......",
    "......oKo.......",
    "......oKo.......",
    ".....oKKo.......",
    ".....oooo.......",
    "................",
  ],
};

/** Shared letter palette; a kind may override single letters (the small key is silver, not gold). */
const PALETTE: Record<string, string> = {
  o: "#2b1d1f", W: "#dfe8f2", w: "#9fb0c6", G: "#f0c34a", g: "#c79a2a", y: "#ffe27a",
  S: "#8a5a2b", s: "#5b3a1a", A: "#9fb0c6", a: "#cdd8e6", R: "#d43c40", r: "#f08a90",
  B: "#3c70c8", b: "#244484", K: "#4a5568", k: "#7d8aa0", C: "#8fd8f0", c: "#e6fbff",
  F: "#ff8a3c", f: "#d43c1c", P: "#f498cc", p: "#d76098", N: "#58c040", n: "#2c8a2c",
  Y: "#ffe27a",
};
const OVERRIDES: Partial<Record<ItemKind, Record<string, string>>> = {
  smallkey: { A: "#cdd8e6", a: "#8d9bb0" },
  chain: { K: "#8d9bb0", k: "#5b6577" },
};

/** Fills that get the automatic highlight (top/left edge) and shade (bottom/right edge). */
const SHADED = new Set(["W", "G", "S", "A", "R", "B", "K", "C", "F", "P", "N", "Y", "y"]);
const OUTLINE_INK = "#1e1424";

/** Composed sprite rows (palette letters) for one item picture. */
export function itemPixels(kind: ItemKind): string[] {
  const rows = ROWS[kind];
  if (!rows) throw new Error(`no item art for ${kind}`);
  return rows;
}

/** Final colour of every pixel: outlines take a dark tone of the fill they touch, fills get a soft 3-tone light. */
export function itemColors(kind: ItemKind): (string | null)[][] {
  const pal = { ...PALETTE, ...(OVERRIDES[kind] ?? {}) };
  const rows = itemPixels(kind);
  const ch = (x: number, y: number) => rows[y]?.[x] ?? ".";
  return rows.map((row, y) => row.split("").map((c, x) => {
    if (c === ".") return null;
    const base = pal[c] ?? "#ff00ff";
    if (c === "o") {
      const touch = [ch(x, y + 1), ch(x, y - 1), ch(x - 1, y), ch(x + 1, y)].find((n) => n !== "." && n !== "o" && pal[n]);
      return touch ? mix(pal[touch]!, OUTLINE_INK, 0.68) : OUTLINE_INK;
    }
    if (!SHADED.has(c)) return base;
    const up = ch(x, y - 1), down = ch(x, y + 1), side = ch(x - 1, y), away = ch(x + 1, y);
    if (up === "o" || up === ".") return mix(base, "#fff8e8", 0.3);
    if (side === "o") return mix(base, "#fff8e8", 0.14);
    if (away === "o" || down === "o") return mix(base, "#140c1c", 0.22);
    return base;
  }));
}

/** Scale2x/EPX on final colours, then run-length rectangles (keeps the SVG small). */
export function itemRectsHD(kind: ItemKind): { x: number; y: number; w: number; fill: string }[] {
  const source = itemColors(kind);
  const at = (x: number, y: number): string | null => source[y]?.[x] ?? null;
  const grid: (string | null)[][] = Array.from({ length: ITEM_H * ITEM_HD }, () => Array<string | null>(ITEM_W * ITEM_HD).fill(null));
  for (let y = 0; y < ITEM_H; y++) {
    for (let x = 0; x < ITEM_W; x++) {
      const b = at(x, y - 1), d = at(x - 1, y);
      const e = at(x, y), f = at(x + 1, y), h = at(x, y + 1);
      const edge = b !== h && d !== f;
      grid[y * 2]![x * 2] = edge && d === b ? d : e;
      grid[y * 2]![x * 2 + 1] = edge && b === f ? f : e;
      grid[y * 2 + 1]![x * 2] = edge && d === h ? d : e;
      grid[y * 2 + 1]![x * 2 + 1] = edge && h === f ? f : e;
    }
  }
  const out: { x: number; y: number; w: number; fill: string }[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const fill = row[x];
      if (!fill) { x++; continue; }
      let w = 1;
      while (row[x + w] === fill) w++;
      out.push({ x, y, w, fill });
      x += w;
    }
  });
  return out;
}

/** Which picture an emoji stands for; unknown emoji stay as they are (the caller shows the emoji). */
const EMOJI_KIND: Record<string, ItemKind> = {
  "🗡️": "sword", "🔨": "hammer", "🏹": "bow", "🪄": "wand", "🪓": "axe", "🔱": "trident",
  "🛡️": "shield", "⛓️": "chain", "🪃": "boomerang", "⚔️": "scythe",
  "💣": "bomb", "🧪": "bottle", "🔑": "key", "🗝️": "smallkey", "❤️": "heart", "💖": "heart",
  "💎": "ruby", "🧰": "chest", "🪝": "hookshot", "🧊": "icerod", "🪽": "boots", "🔥": "firerod",
  "🔮": "mirror", "🧭": "compass", "📯": "horn", "🪷": "lily", "⛏️": "pick", "🔧": "wrench",
};

/** The item picture for an emoji, or null when there is no hand-drawn sprite for it. */
export function itemKindFor(emoji: string, name = ""): ItemKind | null {
  if (/master/i.test(name)) return "master";
  if (/floria/i.test(name)) return "floria";
  return EMOJI_KIND[emoji] ?? null;
}
