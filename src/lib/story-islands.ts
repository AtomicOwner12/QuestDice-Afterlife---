import { hash, T, terrainOpen, type TileMap, type Structure } from './story-terrain';
import { islandAt, SEA_CELL, seaTile, S, type Island } from './story-sea';

export const PLANTS = ['palm', 'banana', 'bamboo', 'bloom', 'mushroom', 'cactus', 'fern', 'crystal', 'paradise', 'baobab', 'orchid', 'pitcher'] as const;
export const SHRINES = ['tiki', 'totem', 'stonehead', 'pagoda', 'obelisk', 'idol', 'arch', 'gong'] as const;
export type Plant = (typeof PLANTS)[number];
export type Shrine = (typeof SHRINES)[number];
export type Decor = { x: number; y: number; kind: Plant | Shrine; size: number; hue: number };
/** Each island's look: its own three exotic plants, two shrine styles and colour tint, all derived from the island index. */
export type IslandTheme = { plants: Plant[]; shrines: Shrine[]; hue: number; tint: string; density: number };
export type IslandMap = TileMap & { spawn: { x: number; y: number }; tomb: { x: number; y: number }; chest: { x: number; y: number }; signature: string; theme: IslandTheme; decor: Decor[]; solid: Uint8Array };
export function islandTheme(world: number, index: number): IslandTheme {
  const n = world * 2000 + index, a = n % PLANTS.length, b = (a + 1 + Math.floor(n / 12) % 11) % PLANTS.length;
  let c = (b + 1 + Math.floor(n / 132) % 10) % PLANTS.length; if (c === a) c = (c + 1) % PLANTS.length;
  const s1 = Math.floor(n / 7) % SHRINES.length, s2 = (s1 + 1 + n % 7) % SHRINES.length;
  const hue = Math.floor(hash(n, 17, 3) * 360);
  return { plants: [PLANTS[a] ?? 'palm', PLANTS[b] ?? 'banana', PLANTS[c] ?? 'fern'], shrines: [SHRINES[s1] ?? 'tiki', SHRINES[s2] ?? 'arch'], hue, tint: `hsla(${hue},70%,55%,0.10)`, density: 0.05 + hash(n, 4, 9) * 0.05 };
}
const cache = new Map<string, IslandMap>();
/** Only visited islands are materialized; terrain and landmarks are indexed, not saved. */
export function islandMap(world: number, index: number): IslandMap {
  const key = `${world}:${index}`, hit = cache.get(key); if (hit) return hit;
  const island = islandAt(world, index), w = SEA_CELL, h = SEA_CELL;
  const ox = Math.floor(index % 50) * w, oy = Math.floor(index / 50) * h;
  const cx = island.cx - ox, cy = island.cy - oy;
  const cells = new Uint8Array(w * h), structures: Structure[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tile = seaTile(world, ox + x, oy + y), n = hash(world * 2000 + index + 901, x, y);
    cells[y * w + x] = tile === S.WATER || tile === S.SHALLOW ? T.WATER : tile === S.SAND ? T.SAND : tile === S.TREE ? T.TREE : n < .035 ? T.MOUNTAIN : n < .075 ? T.FLOWERS : T.GRASS;
  }
  const spawn = { x: cx, y: cy + Math.floor(island.r * .7) };
  const tomb = { x: cx, y: cy };
  const chest = { x: spawn.x + 4, y: spawn.y - 4 };
  const clear = (x: number, y: number, radius: number, tile: number) => {
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) cells[(y + dy) * w + x + dx] = tile;
  };
  // Broad crossed trails connect every landmark to the landing beach and tomb.
  for (let y = cy - 25; y <= spawn.y + 2; y++) clear(cx, y, 2, T.PATH);
  for (let x = cx - 28; x <= cx + 28; x++) clear(x, cy + 12, 2, T.PATH);
  clear(spawn.x, spawn.y, 6, T.SAND); clear(chest.x, chest.y, 2, T.SAND);
  for (let k = 0; k < 8; k++) {
    const side = k % 2 ? 1 : -1, x = cx + side * (10 + Math.floor(hash(index + 131 + world, k, 0) * 17));
    const y = cy - 20 + k * 7;
    for (let px = Math.min(cx, x); px <= Math.max(cx, x); px++) clear(px, y + 3, 1, T.PATH);
    clear(x, y, 4, T.GRASS);
    const kinds = ['cabin', 'ruin', 'camp', 'well', 'shrine', 'tower', 'stones', 'statue'] as const;
    const kind = kinds[(index + world + k) % kinds.length] ?? 'cabin';
    structures.push({ kind, x: x - 2, y: y - 2, w: 4, h: 3, v: world * 2000 + index + k });
    if (kind === 'cabin' || kind === 'tower' || kind === 'shrine') for(let dy=-2;dy<=0;dy++) for(let dx=-2;dx<=1;dx++) cells[(y+dy)*w+x+dx]=T.BUILDING;
  }
  clear(cx, cy, 5, T.PLAZA);
  structures.push({ kind: 'crypt', x: cx - 3, y: cy - 5, w: 6, h: 5, v: index });
  for(let y=cy-5;y<cy;y++) for(let x=cx-3;x<cx+3;x++) cells[y*w+x]=T.BUILDING;
  // Exotic flora and shrines: blocking decor placed on open grass/sand away from trails, unique per island.
  const theme = islandTheme(world, index), decor: Decor[] = [], solid = new Uint8Array(w * h);
  // Two reserved shrine gardens beside the central trail guarantee both local shrine styles are visible.
  for (const [k, kind] of theme.shrines.entries()) {
    const x = cx + (k === 0 ? -8 : 8), y = cy + 7;
    clear(x, y, 2, T.FLOWERS);
    for (let px = Math.min(cx, x); px <= Math.max(cx, x); px++) clear(px, y + 3, 1, T.PATH);
    decor.push({ x, y, kind, size: 1.8 + hash(index, world, k) * 0.5, hue: theme.hue });
    solid[y * w + x] = 1;
  }
  const freeAround = (x: number, y: number, r: number) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const t = cells[(y + dy) * w + x + dx]; if (t !== T.GRASS && t !== T.FLOWERS && t !== T.SAND || solid[(y + dy) * w + x + dx]) return false; } return true; };
  for (let k = 0; k < 14; k++) {
    const ang = hash(index, world, k + 40) * 6.283, rad = island.r * (0.25 + hash(index, world, k + 70) * 0.4);
    const x = Math.round(cx + Math.cos(ang) * rad), y = Math.round(cy + Math.sin(ang) * rad);
    if (x < 3 || y < 3 || x > w - 4 || y > h - 4 || !freeAround(x, y, 2)) continue;
    decor.push({ x, y, kind: theme.shrines[k % 2] ?? 'tiki', size: 1.6 + hash(index, k, 5) * 0.8, hue: theme.hue }); solid[y * w + x] = 1;
  }
  for (let y = 3; y < h - 3; y += 2) for (let x = 3; x < w - 3; x += 2) {
    const jx = x + (hash(index + 7, x, y) < 0.5 ? 0 : 1), jy = y + (hash(index + 9, x, y) < 0.5 ? 0 : 1), t = cells[jy * w + jx];
    if (hash(world * 4001 + index, jx, jy) > theme.density * 3 || !freeAround(jx, jy, 1)) continue;
    if (Math.abs(jx - spawn.x) < 7 && Math.abs(jy - spawn.y) < 7) continue;
    const plant = t === T.SAND ? 'palm' : theme.plants[Math.floor(hash(index, jx, jy + 3) * 3)] ?? 'fern';
    decor.push({ x: jx, y: jy, kind: plant, size: 0.9 + hash(index, jx, jy) * 0.9, hue: (theme.hue + Math.floor(hash(jx, jy, index) * 60)) % 360 }); solid[jy * w + jx] = 1;
  }
  decor.sort((p, q) => p.y - q.y);
  const map = { w, h, cells, structures, spawn, tomb, chest, theme, decor, solid, signature: `${theme.plants.join('/')}|${theme.shrines.join('/')}|${theme.hue}|` + `${island.r}:${island.phase}:${island.lobes}:${structures.map(s=>`${s.kind},${s.x},${s.y}`).join(';')}` };
  if(cache.size>=6) cache.delete(cache.keys().next().value ?? ''); cache.set(key,map); return map;
}
export const canWalkIsland = (map: IslandMap, x: number, y: number) => !map.solid[Math.floor(y) * map.w + Math.floor(x)] && terrainOpen(map.cells[Math.floor(y) * map.w + Math.floor(x)]) && x >= 0 && y >= 0 && x < map.w && y < map.h;
export const islandEntryCost = (_island: Island) => 0;

export function harbourMap(): TileMap {
  const w=32,h=32,cells=new Uint8Array(w*h);cells.fill(T.WATER);
  for(let y=3;y<=25;y++)for(let x=3;x<=18;x++)cells[y*w+x]=x>14||y>22?T.SAND:T.GRASS;
  for(let y=10;y<=14;y++)for(let x=14;x<=21;x++)cells[y*w+x]=T.BRIDGE;
  for(let y=5;y<=22;y++)for(let x=9;x<=11;x++)cells[y*w+x]=T.PATH;
  return {w,h,cells,structures:[{kind:'cabin',x:5,y:5,w:5,h:4,v:0},{kind:'stall',x:12,y:17,w:4,h:3,v:0}]};
}