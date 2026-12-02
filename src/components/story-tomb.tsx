import { useEffect, useRef, useState } from 'react';
import { Flame, Gem, Settings2 } from 'lucide-react';
import { Button } from './ui/button';
import { StoryHero } from './story-hero';
import { StoryItem } from './story-item-icon';
import { checkpointTomb, claimTomb, moveTomb, resumeTomb, startTomb, tombFloorTile, tombInteract, tombTile, TOMB_H, TOMB_ROOMS, TOMB_W, weightSolved } from '@/lib/story-tombs';
import { drawChunk } from '@/lib/story-tiles';
import { islandKey, type Island } from '@/lib/story-sea';
import type { StorySave } from '@/lib/story';
import type { Direction } from '@/lib/story-world';
function TombFloor({ room, world, island }: { room: number; world: number; island: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const cells = Uint8Array.from({ length: TOMB_W * TOMB_H }, (_, i) => tombFloorTile(room, i % TOMB_W, Math.floor(i / TOMB_W), world, island));
    drawChunk(ctx, { w: TOMB_W, h: TOMB_H, cells, structures: [] }, world, true, 0, 0, 13);
  }, [room, world, island]);
  return <canvas ref={canvas} className="tomb-paint" width={TOMB_W * 32} height={TOMB_H * 32} aria-label="Bemalte Grabmalkammer" />;
}
export function StoryTomb({ save, island, setSave, onLeave }: { save: StorySave; island: Island; setSave: (s: StorySave) => void; onLeave: () => void }) {
  const [state, setState] = useState(() => resumeTomb(save.tombCheckpoints, save.world, island.i));
  const [dir, setDir] = useState<Direction>(0);
  const [walking, setWalking] = useState(false);
  const refs = useRef({ state, save }); refs.current = { state, save };
  useEffect(() => {
    const current = refs.current.save;
    const next = checkpointTomb(current, state, current.world, island.i);
    if (next !== current) setSave(next);
  }, [state, island.i, setSave]);
  const keys = useRef(new Set<string>());
  const move = (dx: number, dy: number) => { setDir(dx ? dx > 0 ? 2 : 1 : dy > 0 ? 0 : 3); setState(s => moveTomb(s, dx, dy, save.world, island.i)); setWalking(true); };
  const interact = () => {
    const { state: s, save: current } = refs.current;
    if (s.room === 9 && Math.abs(s.x - 6) + Math.abs(s.y - 3) <= 1) {
      const r = claimTomb(current, s, current.world, island.i);
      if (r.ok) { setSave(r.save); setState(v => ({ ...v, message: `${island.find} gefunden! +${r.reward} Rubine.` })); }
      else setState(v => ({ ...v, message: r.error }));
    } else setState(v => tombInteract(v, current.world, island.i));
  };
  const action = useRef(interact); action.current = interact;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault(); keys.current.add(e.key);
        // A quick tap must step too; holding still glides repeatedly on the interval below.
        if (!e.repeat) move(e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
      }
      if (!e.repeat && ['e','E','Enter'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); action.current(); }
      if (e.key === 'Escape') { e.stopImmediatePropagation(); onLeave(); }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    const clear = () => keys.current.clear();
    window.addEventListener('keydown', down, true); window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    const timer = setInterval(() => { const k = keys.current; if (k.has('ArrowUp')) move(0,-1); else if (k.has('ArrowDown')) move(0,1); else if (k.has('ArrowLeft')) move(-1,0); else if (k.has('ArrowRight')) move(1,0); else setWalking(false); }, 160);
    return () => { clearInterval(timer); window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); };
  }, [save.world, island.i, onLeave]);
  const done = save.islands.includes(islandKey(save.world, island.i));
  return <div className="tomb-view" role="dialog" aria-label={`Grabmal ${island.name}`} aria-modal="true">
    <header className="tomb-header"><div><b>{island.name}</b><p>{TOMB_ROOMS[state.room]} · {state.room + 1}/{TOMB_ROOMS.length} · {state.key ? '⚿ Schlüssel' : 'Kein Schlüssel'}</p></div><Button variant="secondary" onClick={onLeave}>ZURÜCK ZUR INSEL</Button></header>
    <div className={`tomb-board tomb-theme-${save.world % 3}`}>
      <TombFloor room={state.room} world={save.world} island={island.i} />
      {Array.from({ length: TOMB_W * TOMB_H }, (_, i) => { const x = i % TOMB_W, y = Math.floor(i / TOMB_W), tile = tombTile(state.room, x, y, save.world, island.i); const crate = state.room === 2 && state.crate.x === x && state.crate.y === y; return <span key={i} className={`tomb-cell tomb-${tile} ${crate ? 'has-crate' : ''}`}>
        {crate ? '▣' : tile === 'rune' ? ['☀','☾','✶'][[3,6,9].indexOf(x)] : tile === 'torch' ? <Flame className={state.flames & (1 << [3,6,9].indexOf(x)) ? 'text-primary' : 'text-muted-foreground'} aria-label={state.flames & (1 << [3,6,9].indexOf(x)) ? 'Flamme an' : 'Flamme aus'} /> : tile === 'lever' ? <span className="tomb-switch"><Settings2 size={18} />{[3,6,9].indexOf(x)+1}</span> : tile === 'seal' ? <Gem className={state.seal ? 'text-muted-foreground' : 'text-primary'} /> : tile === 'door' ? y === 0 && (state.room === 2 && (!state.key || !weightSolved(state, save.world, island.i)) || state.room === 5 && state.flames !== 7 || state.room === 6 && state.levers !== 3 || state.room === 8 && !state.seal) ? '🔒' : '▥' : tile === 'tablet' ? '▤' : tile === 'chest' ? <StoryItem emoji={state.room === 3 ? '🔑' : '💰'} scale={1.5} /> : tile === 'plate' ? '◎' : null}
      </span>; })}
      <div className="tomb-player" style={{ left: `${state.x / TOMB_W * 100}%`, top: `${state.y / TOMB_H * 100}%` }}><StoryHero look={save.heroLook} direction={dir} walking={walking} scale={2} label="Du im Grabmal" /></div>
    </div>
    <div className="tomb-message" role="status">{state.message || (done ? 'Dieses Grabmal wurde bereits geplündert.' : 'Die Fackeln flackern an den alten Wänden.')}</div>
    <footer className="tomb-controls"><div className="tomb-pad">{[[0,-1,'↑'],[-1,0,'←'],[0,1,'↓'],[1,0,'→']].map(([dx,dy,label]) => <Button key={String(label)} variant="secondary" aria-label={`Im Grabmal ${label}`} onClick={() => move(Number(dx),Number(dy))}>{label}</Button>)}</div><Button onClick={interact}>UNTERSUCHEN</Button><Button variant="ghost" onClick={() => setState(s => ({ ...s, crate: startTomb().crate, message: 'Stein zurückgesetzt.' }))}>STEIN ZURÜCKSETZEN</Button></footer>
  </div>;
}
