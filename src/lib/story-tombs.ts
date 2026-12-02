import { exploreIsland, islandKey, type SeaSave } from './story-sea';
import { T } from './story-terrain';
export const TOMB_W = 13, TOMB_H = 11;
export const TOMB_ROOMS = ['Vorhalle', 'Runenhalle', 'Kammer der Gewichte', 'Schlüsselkammer', 'Versunkene Galerie', 'Halle der Flammen', 'Schalterkammer', 'Labyrinth', 'Siegelkammer', 'Schatzgewölbe'] as const;
export type TombState = { room: number; x: number; y: number; runes: number; key: boolean; crate: { x: number; y: number }; flames: number; levers: number; seal: boolean; message: string };
export const startTomb = (): TombState => ({ room: 0, x: 6, y: 8, runes: 0, key: false, crate: { x: 6, y: 5 }, flames: 0, levers: 0, seal: false, message: '' });
export const leverOrder = (world: number, island: number) => [...runeOrder(world + 1, island)].reverse();
export const flameStart = (world: number, island: number) => 1 + (world * 2000 + island) % 6;
/** Indexed mosaic bands give every island and every chamber a distinct painted floor. */
export function tombFloorTile(room: number, x: number, y: number, world: number, island: number) {
  if (tombTile(room, x, y, world, island) === 'wall') return T.WALL;
  const bit = y === 1 ? x - 1 : y === 9 ? x + 10 : -1;
  const identity = world * 2000 + island + room * 18000;
  return bit >= 0 && bit < 22 && (identity & (1 << bit)) !== 0 ? T.CARPET : T.FLOOR;
}
export const tombVariant = (world: number, island: number) => (world * 2000 + island) % 6;
export const runeOrder = (world: number, island: number) => { const shift = (world + island) % 3; return [shift, (shift + 1) % 3, (shift + 2) % 3]; };
export const tombPlate = (world: number, island: number) => ({ x: (world + island) % 2 ? 8 : 4, y: 5 });
export const weightSolved = (s: TombState, world: number, island: number) => { const p = tombPlate(world, island); return s.crate.x === p.x && s.crate.y === p.y; };
export type TombCheckpoint = Omit<TombState, 'message'>;
export type TombCheckpoints = Record<string, TombCheckpoint>;
/** Only visited tombs have checkpoints; messages and transient animation are not saved. */
export function checkpointTomb<T extends { tombCheckpoints: TombCheckpoints }>(save: T, state: TombState, world: number, island: number): T {
  const { message: _message, ...checkpoint } = state;
  const id = islandKey(world, island);
  if (JSON.stringify(save.tombCheckpoints[id]) === JSON.stringify(checkpoint)) return save;
  return { ...save, tombCheckpoints: { ...save.tombCheckpoints, [id]: { ...checkpoint, crate: { ...checkpoint.crate } } } };
}
export function resumeTomb(checkpoints: TombCheckpoints, world: number, island: number): TombState {
  const checkpoint = checkpoints[islandKey(world, island)];
  return checkpoint ? { ...checkpoint, crate: { ...checkpoint.crate }, message: 'Kontrollpunkt geladen.' } : startTomb();
}
/** Invalid or obsolete positions are discarded instead of trapping the player in a wall. */
export function cleanTombCheckpoints(raw: unknown): TombCheckpoints {
  const out: TombCheckpoints = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const integer = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  for (const [id, value] of Object.entries(raw)) {
    if (!/^[0-8]:(0|[1-9]\d{0,3})$/.test(id) || !value || typeof value !== 'object') continue;
    const [world = -1, island = -1] = id.split(':').map(Number);
    if (island >= 2000) continue;
    const s = value as Partial<TombState>;
    if (!integer(s.room, 0, TOMB_ROOMS.length - 1) || !integer(s.x, 1, TOMB_W - 2) || !integer(s.y, 1, TOMB_H - 2) || !integer(s.runes, 0, 3) || typeof s.key !== 'boolean') continue;
    if (!s.crate || !integer(s.crate.x, 1, TOMB_W - 2) || !integer(s.crate.y, 1, TOMB_H - 2)) continue;
    const tile = tombTile(s.room, s.x, s.y, world, island), crateTile = tombTile(2, s.crate.x, s.crate.y, world, island);
    if (!['floor', 'plate', 'rune'].includes(tile) || !['floor', 'plate'].includes(crateTile) || (s.room === 2 && s.x === s.crate.x && s.y === s.crate.y)) continue;
    const checkpoint: TombCheckpoint = { room: s.room, x: s.x, y: s.y, runes: s.runes, key: s.key, crate: { x: s.crate.x, y: s.crate.y }, flames: integer(s.flames, 0, 7) ? s.flames : 0, levers: integer(s.levers, 0, 3) ? s.levers : 0, seal: s.seal === true };
    if ((s.key || s.room === 3 || s.room === 4) && s.runes !== 3) continue;
    if (s.room >= 4 && (!s.key || !weightSolved({ ...checkpoint, message: '' }, world, island))) continue;
    if (s.room >= 6 && checkpoint.flames !== 7 || s.room >= 7 && checkpoint.levers !== 3 || s.room === 9 && !checkpoint.seal) continue;
    out[id] = checkpoint;
  }
  return out;
}
export function tombTile(room: number, x: number, y: number, world: number, island: number): 'wall' | 'floor' | 'door' | 'rune' | 'plate' | 'chest' | 'tablet' | 'torch' | 'lever' | 'seal' {
  if (x < 0 || y < 0 || x >= TOMB_W || y >= TOMB_H) return 'wall';
  if (room === 0 && ((x === 0 || x === 12) && y === 5 || x === 6 && y === 0) || room === 1 && (x === 0 && y === 5 || x === 6 && y === 0) || room === 2 && x === 6 && (y === 0 || y === 10) || room === 3 && x === 6 && y === 10 || room === 4 && x === 6 && y === 10) return 'door';
  if (room >= 4 && x === 6 && (y === 10 || room < 9 && y === 0)) return 'door';
  if (x === 0 || y === 0 || x === 12 || y === 10) return 'wall';
  if (room === 1 && y === 4 && [3, 6, 9].includes(x)) return 'rune';
  const p = tombPlate(world, island);
  if (room === 2 && x === p.x && y === p.y) return 'plate';
  if ((room === 3 || room === 9) && x === 6 && y === 3) return 'chest';
  if (room === 5 && y === 4 && [3, 6, 9].includes(x)) return 'torch';
  if (room === 6 && y === 4 && [3, 6, 9].includes(x)) return 'lever';
  if (room === 8 && x === 6 && y === 3) return 'seal';
  if (room >= 4 && room < 9 && x === 6 && y === 2) return 'tablet';
  if (x === 6 && y === 2 && room < 3) return 'tablet';
  const variant = tombVariant(world, island), left = 2 + variant % 2, right = 10 - variant % 2;
  // Six chamber families move pillars and obstacles without blocking doors, runes or the sliding-stone lane.
  if ((room === 0 || room === 3 || room === 4) && [left, right].includes(x) && [3 + variant % 3, 7 - variant % 2].includes(y)) return 'wall';
  if (room === 1 && y === 7 && [left, right].includes(x)) return 'wall';
  if (room === 2 && y === 2 + (variant % 2) * 6 && [2, 10].includes(x)) return 'wall';
  if (room === 7 && [3, 6].includes(y) && x >= 2 && x <= 10 && x !== (y === 3 ? 3 + variant : 9 - variant)) return 'wall';
  if ([4, 5, 6, 8, 9].includes(room) && [left, right].includes(x) && [6, 8].includes(y)) return 'wall';
  return 'floor';
}
export function moveTomb(s: TombState, dx: number, dy: number, world: number, island: number): TombState {
  if (Math.abs(dx) + Math.abs(dy) !== 1) return s;
  const x = s.x + dx, y = s.y + dy, tile = tombTile(s.room, x, y, world, island);
  if (['wall', 'tablet', 'chest', 'torch', 'lever', 'seal'].includes(tile)) return s;
  if (tile === 'door') {
    let room = s.room, nx = 6, ny = 8;
    if (s.room === 0) { room = x === 12 ? 1 : x === 0 ? 2 : 3; if (room === 3 && s.runes < 3) return { ...s, message: 'Die Runentür ist versiegelt.' }; if (room === 1) { nx = 1; ny = 5; } }
    else if (s.room === 1) { room = y === 0 ? 3 : 0; if (room === 3 && s.runes < 3) return { ...s, message: 'Die Runentür ist versiegelt.' }; if (room === 0) { nx = 11; ny = 5; } }
    else if (s.room === 2) { room = y === 0 ? 4 : 0; if (room === 4 && (!s.key || !weightSolved(s, world, island))) return { ...s, message: 'Schlüssel und belastete Bodenplatte fehlen.' }; if (room === 0) { nx = 1; ny = 5; } }
    else if (s.room === 3) room = 0;
    else if (s.room === 4 && y === 10) { room = 2; nx = 6; ny = 1; }
    else {
      if (y === 0 && s.room === 5 && s.flames !== 7) return { ...s, message: 'Alle drei Flammen müssen brennen.' };
      if (y === 0 && s.room === 6 && s.levers !== 3) return { ...s, message: 'Die Schalter müssen in der richtigen Reihenfolge aktiviert werden.' };
      if (y === 0 && s.room === 8 && !s.seal) return { ...s, message: 'Das alte Siegel fehlt.' };
      room = s.room + (y === 0 ? 1 : -1); ny = y === 0 ? 8 : 1;
    }
    return { ...s, room, x: nx, y: ny, flames: room === 5 && s.room === 4 && s.flames === 0 ? flameStart(world, island) : s.flames, message: TOMB_ROOMS[room] ?? '' };
  }
  let crate = s.crate;
  if (s.room === 2 && x === crate.x && y === crate.y) {
    const cx = x + dx, cy = y + dy, ct = tombTile(2, cx, cy, world, island);
    if (ct !== 'floor' && ct !== 'plate') return s;
    crate = { x: cx, y: cy };
  }
  let runes = s.runes, message = '';
  if (tile === 'rune' && s.runes < 3) {
    const rune = [3, 6, 9].indexOf(x);
    runes = runeOrder(world, island)[s.runes] === rune ? s.runes + 1 : 0;
    message = runes === 3 ? 'Die Runentür öffnet sich!' : runes ? 'Eine Rune leuchtet.' : 'Falsche Reihenfolge. Die Runen erlöschen.';
  }
  return { ...s, x, y, crate, runes, message };
}
export function tombInteract(s: TombState, world: number, island: number): TombState {
  if (s.room === 5 || s.room === 6) {
    const index = [3, 6, 9].findIndex(x => Math.abs(s.x - x) + Math.abs(s.y - 4) <= 1);
    if (index >= 0 && s.room === 5) {
      const mask = index === 0 ? 3 : index === 1 ? 7 : 6;
      const flames = s.flames ^ mask;
      return { ...s, flames, message: flames === 7 ? 'Alle Flammen brennen. Die Tür öffnet sich!' : 'Die Flamme und ihre Nachbarn wechseln.' };
    }
    if (index >= 0) {
      if (s.levers === 3) return { ...s, message: 'Die Schaltertür ist offen.' };
      const levers = leverOrder(world, island)[s.levers] === index ? s.levers + 1 : 0;
      return { ...s, levers, message: levers === 3 ? 'Die Schaltertür öffnet sich!' : levers ? 'Ein Zahnrad rastet ein.' : 'Falscher Schalter. Die Zahnräder setzen sich zurück.' };
    }
  }
  if (s.room === 8 && Math.abs(s.x - 6) + Math.abs(s.y - 3) <= 1) return { ...s, seal: true, message: 'Das alte Siegel gehört dir. Der Schatzweg ist offen!' };
  if (s.room >= 4 && s.room < 9 && Math.abs(s.x - 6) + Math.abs(s.y - 2) <= 1) return { ...s, message: s.room === 5 ? 'Entzünde alle drei Flammen. Jede schaltet auch ihre direkten Nachbarn um.' : s.room === 6 ? `Schalterfolge: ${leverOrder(world, island).map(i => (i + 1).toString()).join(' → ')}` : s.room === 7 ? 'Suche die Öffnungen in den alten Mauern.' : s.room === 8 ? 'Nimm das Siegel vom Altar.' : 'Hinter dieser Galerie warten Flammen, Zahnräder und ein Labyrinth.' };
  if (Math.abs(s.x - 6) + Math.abs(s.y - 3) <= 1 && s.room === 3) return { ...s, key: true, message: 'Grabmalschlüssel gefunden!' };
  if (Math.abs(s.x - 6) + Math.abs(s.y - 2) <= 1 && s.room < 3) return { ...s, message: s.room === 1 ? `Steintafel: ${runeOrder(world, island).map(i => ['☀', '☾', '✶'][i]).join(' → ')}` : s.room === 2 ? 'Steintafel: Schiebe den Stein auf die Bodenplatte. Der Schlüssel öffnet das Gewölbe.' : 'Steintafel: Im Osten singen Runen, im Norden ruht der Schlüssel, im Westen wartet das Gewölbe.' };
  return { ...s, message: 'Hier ist nichts in Reichweite.' };
}
export function claimTomb<T extends SeaSave>(save: T, s: TombState, world: number, island: number) {
  if (s.room !== 9 || !s.key || s.runes !== 3 || s.flames !== 7 || s.levers !== 3 || !s.seal || !weightSolved(s, world, island) || Math.abs(s.x - 6) + Math.abs(s.y - 3) > 1) return { ok: false as const, error: 'Der Schatz liegt noch hinter den Rätseln.' };
  return exploreIsland(save, world, island);
}
