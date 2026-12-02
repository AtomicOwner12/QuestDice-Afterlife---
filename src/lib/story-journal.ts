import type { StorySave } from './story';
import { ISLANDS_PER_WORLD, islandAt, islandKey } from './story-sea';

export function islandIndices(keys: readonly string[], world: number): number[] {
  return [...new Set(keys.flatMap(key => {
    const match = /^(\d+):(\d+)$/.exec(key);
    const index = Number(match?.[2]);
    return match && Number(match[1]) === world && index >= 0 && index < ISLANDS_PER_WORLD ? [index] : [];
  }))].sort((a, b) => a - b);
}

/** Landing records discovery without granting the exploration reward. */
export function discoverIsland<T extends Pick<StorySave, 'islands' | 'discoveredIslands'>>(save: T, world: number, index: number): T {
  if (!Number.isInteger(world) || world < 0 || world > 8 || !Number.isInteger(index) || index < 0 || index >= ISLANDS_PER_WORLD) return save;
  const key = islandKey(world, index);
  if (save.discoveredIslands.includes(key)) return save;
  return { ...save, discoveredIslands: [...save.discoveredIslands, key] };
}

export function worldJournal(save: Pick<StorySave, 'islands' | 'discoveredIslands' | 'treasures'>, world: number) {
  const explored = new Set(islandIndices(save.islands, world));
  const islands = islandIndices([...save.discoveredIslands, ...save.islands], world).map(index => ({
    ...islandAt(world, index), explored: explored.has(index),
  }));
  return {
    islands: islands.filter(island => island.explored),
    // Every island now has its own enterable tomb, whatever its surface biome is.
    tombs: islands,
    finds: islands.filter(island => island.explored),
    chests: islandIndices(save.treasures, world),
  };
}