import { describe, expect, it } from 'vitest';
import { cleanSave, newSave } from './story';
import { discoverIsland, worldJournal } from './story-journal';
import { islandAt } from './story-sea';

describe('world map journal', () => {
  const tomb = Array.from({ length: 2000 }, (_, i) => i).find(i => islandAt(0, i).kind === 'tomb') ?? 0;
  it('records a discovered tomb without awarding its treasure', () => {
    const save = discoverIsland(newSave(), 0, tomb);
    expect(worldJournal(save, 0).tombs.map(t => t.i)).toEqual([tomb]);
    expect(worldJournal(save, 0).islands).toHaveLength(0);
    expect(worldJournal(save, 0).finds).toHaveLength(0);
    expect(save.rubies).toBe(20);
    expect(discoverIsland(save, 0, tomb)).toBe(save);
  });
  it('lists every discovered surface biome as an island with its own tomb', () => {
    const ordinary=Array.from({length:2000},(_,i)=>i).find(i=>islandAt(0,i).kind!=='tomb') ?? 1;
    const journal=worldJournal(discoverIsland(newSave(),0,ordinary),0);
    expect(journal.tombs.map(t=>t.i)).toEqual([ordinary]);
    expect(journal.islands).toHaveLength(0);
  });
  it('separates each world and lists only collected island treasures', () => {
    const save = { ...newSave(), islands: [`0:${tomb}`, '1:5'], discoveredIslands: ['0:7'], treasures: ['0:3', '1:4'] };
    const journal = worldJournal(save, 0);
    expect(journal.islands.map(i => i.i)).toEqual([tomb]);
    expect(journal.finds.map(i => i.find)).toEqual([islandAt(0, tomb).find]);
    expect(journal.tombs.find(i => i.i === tomb)?.explored).toBe(true);
    expect(journal.chests).toEqual([3]);
    expect(worldJournal(save, 1).islands.map(i => i.i)).toEqual([5]);
  });
  it('restores older explored islands as discoveries and rejects invalid records', () => {
    const save = cleanSave({ islands: [`0:${tomb}`, '0:2000'], discoveredIslands: ['0:7', '0:7', '9:1', '0:9999'] });
    expect(save.discoveredIslands.sort()).toEqual([`0:${tomb}`, '0:7'].sort());
    expect(save.islands).toEqual([`0:${tomb}`]);
    expect(discoverIsland(save, 0, 2000)).toBe(save);
    expect(discoverIsland(save, 9, 0)).toBe(save);
  });
});