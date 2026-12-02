import { describe, expect, it } from 'vitest';
import { islandEntryCost, islandMap, canWalkIsland, harbourMap } from './story-islands';
import { islandAt, SEA_START, ISLANDS_PER_WORLD } from './story-sea';
import { T } from './story-terrain';

describe('massive free islands', () => {
  it('makes all 18000 islands free to enter, including revisits', () => {
    for(let world=0;world<9;world++)for(let i=0;i<ISLANDS_PER_WORLD;i++) expect(islandEntryCost(islandAt(world,i))).toBe(0);
  });
  it('builds massive walkable land with a reachable tomb, chest and distinct layouts', () => {
    const signatures = new Set<string>();
    for(let world=0;world<9;world++) for(const index of [0,1,50,999,1999]) {
      const map=islandMap(world,index);expect(map.w).toBe(192);expect(map.h).toBe(192);
      expect([...map.cells].filter(t=>t!==T.WATER).length).toBeGreaterThan(5000);
      expect(map.structures.some(s=>s.kind==='crypt')).toBe(true);expect(map.structures).toHaveLength(9);
      for(let y=map.tomb.y;y<=map.spawn.y;y++)expect(canWalkIsland(map,map.spawn.x,y)).toBe(true);
      expect(canWalkIsland(map,map.chest.x,map.chest.y)).toBe(true);signatures.add(map.signature);
    }
    expect(signatures.size).toBe(45);
  });
  it('starts the boat beside a painted shore with an open exit', () => {
    const map=harbourMap();expect(map.cells[SEA_START.y*map.w+SEA_START.x]).toBe(T.WATER);
    expect(map.cells[12*map.w+21]).toBe(T.BRIDGE);expect(map.cells[20*map.w+17]).toBe(T.SAND);
    for(let x=SEA_START.x;x<32;x++)expect(map.cells[SEA_START.y*map.w+x]).toBe(T.WATER);
  });
  it('places exotic plants and shrines without obstructing the tomb trail', () => {
    for (let world = 0; world < 9; world++) {
      const map = islandMap(world, 7);
      expect(new Set(map.theme.plants).size).toBe(3);
      expect(new Set(map.theme.shrines).size).toBe(2);
      expect(map.decor.length).toBeGreaterThan(20);
      for (const kind of map.theme.shrines) expect(map.decor.some(d => d.kind === kind)).toBe(true);
      for (let y = map.tomb.y; y <= map.spawn.y; y++) expect(canWalkIsland(map, map.spawn.x, y)).toBe(true);
    }
  });
});