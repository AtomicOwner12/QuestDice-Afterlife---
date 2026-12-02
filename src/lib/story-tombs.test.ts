import { describe, expect, it } from 'vitest';
import { checkpointTomb, claimTomb, cleanTombCheckpoints, flameStart, leverOrder, moveTomb, resumeTomb, runeOrder, startTomb, tombFloorTile, tombInteract, tombPlate, tombTile, TOMB_ROOMS, weightSolved } from './story-tombs';
import { cleanSave, newSave } from './story';
import { islandAt, islandReward } from './story-sea';
import { T, worldCell, worldMap } from './story-terrain';
import { canWalkWorld, worldGroundOpen, worldPoints, worldSpawn } from './story-world';
const tomb = Array.from({length:2000},(_,i)=>i).find(i=>islandAt(0,i).kind==='tomb') ?? 0;
describe('walkable island tombs', () => {
  it('resumes the saved room and position after a story save reload', () => {
    const saved = checkpointTomb(newSave(), { ...startTomb(), room: 1, x: 3, y: 5, runes: 1 }, 0, 7);
    const resumed = resumeTomb(cleanSave(JSON.parse(JSON.stringify(saved))).tombCheckpoints, 0, 7);
    expect([resumed.room, resumed.x, resumed.y, resumed.runes]).toEqual([1, 3, 5, 1]);
  });
  it('keeps completed runes, the collected key and the pushed stone when resuming', () => {
    const state = { ...startTomb(), room: 2, x: 6, y: 1, runes: 3, key: true, crate: tombPlate(0, 7) };
    const save = cleanSave(checkpointTomb(newSave(), state, 0, 7));
    const resumed = resumeTomb(save.tombCheckpoints, 0, 7);
    expect(resumed.runes).toBe(3); expect(resumed.key).toBe(true);
    expect(resumed.crate).toEqual({ x: 8, y: 5 });
    expect(moveTomb(resumed, 0, -1, 0, 7).room).toBe(4);
  });
  it('keeps each island and each world checkpoint independent', () => {
    let save = checkpointTomb(newSave(), { ...startTomb(), room: 1 }, 0, 7);
    save = checkpointTomb(save, { ...startTomb(), room: 2, x: 5 }, 0, 8);
    save = checkpointTomb(save, { ...startTomb(), room: 1, runes: 2 }, 1, 7);
    expect(resumeTomb(save.tombCheckpoints, 0, 7).room).toBe(1);
    expect(resumeTomb(save.tombCheckpoints, 0, 8).x).toBe(5);
    expect(resumeTomb(save.tombCheckpoints, 1, 7).runes).toBe(2);
    expect(resumeTomb(save.tombCheckpoints, 2, 7)).toEqual(startTomb());
  });
  it('accepts old saves and discards invalid checkpoints safely', () => {
    expect(cleanSave({ v: 1 }).tombCheckpoints).toEqual({});
    expect(cleanTombCheckpoints({ '0:2000': startTomb(), '9:0': startTomb(), '0:0': { ...startTomb(), x: 0 }, '0:1': { ...startTomb(), room: 99 }, '0:2': { ...startTomb(), room: 4 } })).toEqual({});
  });
  it('does not pay a collected treasure again after checkpoint reload', () => {
    const state = { ...startTomb(), room: 9, x: 6, y: 4, key: true, runes: 3, crate: tombPlate(0, 7), flames: 7, levers: 3, seal: true };
    const save = checkpointTomb(newSave(), state, 0, 7);
    const result = claimTomb(save, state, 0, 7);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const reloaded = cleanSave(JSON.parse(JSON.stringify(result.save)));
    expect(claimTomb(reloaded, resumeTomb(reloaded.tombCheckpoints, 0, 7), 0, 7).ok).toBe(false);
    expect(reloaded.rubies).toBe(result.save.rubies);
  });
  it('requires the ordered runes to enter the key room', () => {
    const s = startTomb();
    expect(moveTomb({...s,x:6,y:1},0,-1,0,tomb).room).toBe(0);
    let v = {...s,room:1};
    for (const rune of runeOrder(0,tomb)) v = moveTomb({...v,x:[3,6,9][rune] ?? 3,y:5},0,-1,0,tomb);
    expect(v.runes).toBe(3);
    expect(moveTomb({...v,x:6,y:1},0,-1,0,tomb).room).toBe(3);
    expect(tombInteract({...v,room:3,x:6,y:4},0,tomb).key).toBe(true);
  });
  it('resets a wrong rune and allows retry', () => {
    const expected = runeOrder(0,tomb)[0] ?? 0;
    const s = moveTomb({...startTomb(),room:1,x:[3,6,9][(expected+1)%3] ?? 3,y:5},0,-1,0,tomb);
    expect(s.runes).toBe(0);
  });
  it('requires a pushed stone AND key for the vault', () => {
    let s = {...startTomb(),room:2,x:6,y:1,key:true,runes:3};
    expect(moveTomb(s,0,-1,0,tomb).room).toBe(2);
    const p=tombPlate(0,tomb), dx=p.x>6?1:-1;
    s={...s,x:6-dx,y:5};
    s=moveTomb(s,dx,0,0,tomb); s=moveTomb(s,dx,0,0,tomb);
    expect(weightSolved(s,0,tomb)).toBe(true);
    expect(moveTomb({...s,key:false,x:6,y:1},0,-1,0,tomb).room).toBe(2);
    expect(moveTomb({...s,x:6,y:1},0,-1,0,tomb).room).toBe(4);
  });
  it('pays treasure only at the reached vault and only once', () => {
    const save={rubies:10,islands:[] as string[]};
    expect(claimTomb(save,startTomb(),0,tomb).ok).toBe(false);
    const s={...startTomb(),room:9,x:6,y:4,key:true,runes:3,crate:tombPlate(0,tomb),flames:7,levers:3,seal:true};
    const r=claimTomb(save,s,0,tomb); expect(r.ok).toBe(true);
    if(!r.ok)return;
    expect(r.save.rubies).toBe(10+islandReward(0,islandAt(0,tomb)));
    expect(claimTomb(r.save,s,0,tomb).ok).toBe(false);
  });
  it('gives ordinary biome islands their own once-only tomb treasure too',()=>{
    const ordinary=Array.from({length:2000},(_,i)=>i).find(i=>islandAt(0,i).kind!=='tomb') ?? 1;
    const save={rubies:20,islands:[] as string[]};
    const solved={...startTomb(),room:9,x:6,y:4,key:true,runes:3,crate:tombPlate(0,ordinary),flames:7,levers:3,seal:true};
    const result=claimTomb(save,solved,0,ordinary);
    expect(result.ok).toBe(true);
    if(result.ok) expect(claimTomb(result.save,solved,0,ordinary).ok).toBe(false);
  });
  it('varies the real chamber walls and has ten walkable entries in every world',()=>{
    const layouts=new Set<string>();
    for(let island=0;island<6;island++) {
      layouts.add(Array.from({length:5},(_,room)=>Array.from({length:11},(_,y)=>Array.from({length:13},(_,x)=>tombTile(room,x,y,0,island)).join(',')).join('|')).join('/'));
    }
    expect(layouts.size).toBe(6);
    expect(TOMB_ROOMS).toHaveLength(10);
    for(let w=0;w<9;w++) for(let room=0;room<10;room++) expect(tombTile(room,6,8,w,tomb)).toBe('floor');
  });
  it('requires the flame puzzle and allows every starting pattern to be solved', () => {
    for (let island = 0; island < 6; island++) {
      let s = { ...startTomb(), room: 5, x: 6, y: 1, flames: flameStart(0, island) };
      expect(moveTomb(s, 0, -1, 0, island).room).toBe(5);
      const solution = Array.from({ length: 8 }, (_, mask) => mask).find(mask => {
        let flames = s.flames;
        for (let i = 0; i < 3; i++) if (mask & (1 << i)) flames ^= [3, 7, 6][i] ?? 0;
        return flames === 7;
      });
      expect(solution).toBeDefined();
      if (solution === undefined) continue;
      for (let i = 0; i < 3; i++) if (solution & (1 << i)) s = tombInteract({ ...s, x: [3,6,9][i] ?? 3, y: 5 }, 0, island);
      expect(s.flames).toBe(7);
      expect(moveTomb({ ...s, x: 6, y: 1 }, 0, -1, 0, island).room).toBe(6);
    }
  });
  it('saves partial flame and lever puzzles and requires the seal before the final vault', () => {
    let state = { ...startTomb(), room: 6, x: 6, y: 1, key: true, runes: 3, flames: 7, crate: tombPlate(0, 7) };
    expect(moveTomb(state, 0, -1, 0, 7).room).toBe(6);
    const order = leverOrder(0, 7);
    state = tombInteract({ ...state, x: [3,6,9][order[0] ?? 0] ?? 3, y: 5 }, 0, 7);
    state = resumeTomb(cleanSave(checkpointTomb(newSave(), state, 0, 7)).tombCheckpoints, 0, 7);
    expect(state.levers).toBe(1);
    for (const index of order.slice(1)) state = tombInteract({ ...state, x: [3,6,9][index] ?? 3, y: 5 }, 0, 7);
    expect(state.levers).toBe(3);
    expect(moveTomb({ ...state, x: 6, y: 1 }, 0, -1, 0, 7).room).toBe(7);
    state = { ...state, room: 8, x: 6, y: 1 };
    expect(moveTomb(state, 0, -1, 0, 7).room).toBe(8);
    state = tombInteract({ ...state, y: 4 }, 0, 7);
    expect(state.seal).toBe(true);
    expect(moveTomb({ ...state, y: 1 }, 0, -1, 0, 7).room).toBe(9);
    const partial = { ...state, room: 5, x: 6, y: 5, flames: 2, levers: 0 };
    expect(resumeTomb(cleanSave(checkpointTomb(newSave(), partial, 0, 7)).tombCheckpoints, 0, 7).flames).toBe(2);
  });
  it('gives every one of the 18000 tombs a unique actual painted mosaic', () => {
    const mosaics = new Set<string>();
    for (let w = 0; w < 9; w++) for (let i = 0; i < 2000; i++) {
      mosaics.add([1,9].flatMap(y => Array.from({ length: 11 }, (_, x) => tombFloorTile(0,x+1,y,w,i))).join(','));
    }
    expect(mosaics.size).toBe(18000);
  });
  it('places the harbour on the beach below the starting village in all nine worlds',()=>{
    for(let w=0;w<9;w++) {
      const [x,y]=worldMap(w).sites.dock, s=worldSpawn(w);
      expect(worldPoints(w).some(p=>p.kind==='dock'&&p.x===x&&p.y===y)).toBe(true);
      expect(worldGroundOpen(w,x,y)).toBe(true);
      expect(canWalkWorld(w,x,y-1)).toBe(true);
      expect(y).toBeGreaterThan(s.y+15);expect(Math.abs(s.x-x)).toBeLessThanOrEqual(3);
      expect(worldCell(w,x-8,y-8)).toBe(T.SAND);
    }
  });
});
