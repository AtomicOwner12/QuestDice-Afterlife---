import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { StoryTomb } from "./story-tomb";
import { StoryIsland } from "./story-island";
import { StoryHero } from "./story-hero";
import { beep } from "@/lib/music";
import type { StorySave } from "@/lib/story";
import { WORLDS } from "@/lib/story";
import { ISLANDS_PER_WORLD, S, SEA_H, SEA_START, SEA_W, islandKey, islandNear, seaColors, seaOpen, seaTile, type Island } from "@/lib/story-sea";
import { harbourMap } from "@/lib/story-islands";
import { T } from "@/lib/story-terrain";
import { drawChunk } from "@/lib/story-tiles";
import { songFor } from "@/lib/story-songs";
import type { Direction } from "@/lib/story-world";
import { discoverIsland } from "@/lib/story-journal";
import { boatColors, drawStoryBoat } from "@/lib/story-boat-art";

const TILE = 28;
const SPEED = 7;
const HARBOUR = harbourMap();
const harbourPictures = new Map<number, HTMLCanvasElement>();

/** The starting shoreline uses exactly the same painted tiles and buildings as the open world. */
function paintedHarbour(world: number) {
  const hit = harbourPictures.get(world);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = HARBOUR.w * 32; canvas.height = HARBOUR.h * 32;
  const ctx = canvas.getContext("2d");
  const part = document.createElement("canvas"); part.width = 512; part.height = 512;
  const partCtx = part.getContext("2d");
  if (ctx && partCtx) for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
    partCtx.clearRect(0, 0, 512, 512);
    drawChunk(partCtx, HARBOUR, world, false, cx, cy, 16);
    ctx.drawImage(part, cx * 512, cy * 512);
  }
  // Keep only the shore and pier: the sea below supplies the same continuous water everywhere.
  if (ctx) {
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < HARBOUR.h; y++) for (let x = 0; x < HARBOUR.w; x++) {
      if (HARBOUR.cells[y * HARBOUR.w + x] === T.WATER) ctx.fillRect(x * 32, y * 32, 32, 32);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  harbourPictures.set(world, canvas);
  return canvas;
}

function boatCanSail(world: number, x: number, y: number) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx >= 0 && ty >= 0 && tx < HARBOUR.w && ty < HARBOUR.h) {
    const tile = HARBOUR.cells[ty * HARBOUR.w + tx];
    return tile === T.WATER || tile === T.BRIDGE;
  }
  return seaOpen(seaTile(world, tx, ty));
}

/** Sail from a painted village shore; every island can be entered and revisited without payment. */
export function StorySea({ save, setSave, onLeave, onSong }: { save: StorySave; setSave: (s: StorySave) => void; onLeave: () => void; onSong: (id: string) => void }) {
  const world = save.world;
  const canvas = useRef<HTMLCanvasElement>(null);
  const pos = useRef({ x: SEA_START.x + 0.5, y: SEA_START.y + 0.5 });
  const keys = useRef(new Set<string>());
  const [dir, setDir] = useState<Direction>(0);
  const [moving, setMoving] = useState(false);
  const [near, setNear] = useState<Island | null>(null);
  const [landed, setLanded] = useState<Island | null>(null);
  const [inTomb, setInTomb] = useState(false);
  const [coords, setCoords] = useState(`${SEA_START.x}, ${SEA_START.y}`);
  const landedRef = useRef(landed); landedRef.current = landed;
  const nearRef = useRef(near); nearRef.current = near;
  const saveRef = useRef(save); saveRef.current = save;
  const land = (island: Island) => {
    beep(); keys.current.clear();
    setSave(discoverIsland(saveRef.current, world, island.i));
    setLanded(island);
  };
  const landRef = useRef(land); landRef.current = land;
  const explored = save.islands.filter((key) => key.startsWith(`${world}:`)).length;
  const songId = songFor({ at: inTomb ? "tomb" : "sea", world }).id;
  useEffect(() => { onSong(songId); }, [onSong, songId]);
  useEffect(() => () => onSong(songFor({ at: "world", world }).id), [onSong, world]);

  useEffect(() => {
    const map: Record<string, string> = { ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
    const down = (event: KeyboardEvent) => {
      const key = map[event.key];
      if (key) { keys.current.add(key); event.preventDefault(); }
      if ((event.key === "e" || event.key === "E" || event.key === "Enter") && nearRef.current && !landedRef.current) landRef.current(nearRef.current);
      if (event.key === "Escape") { if (landedRef.current) { setLanded(null); setInTomb(false); } else onLeave(); }
    };
    const up = (event: KeyboardEvent) => { const key = map[event.key]; if (key) keys.current.delete(key); };
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); };
  }, [onLeave]);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    const col = seaColors(world);
    const boatPalette = boatColors(element);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), lastDir: Direction = 0, wasMoving = false, lastNear = -2, lastCoord = "";
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const held = keys.current;
      let vx = (held.has("r") ? 1 : 0) - (held.has("l") ? 1 : 0), vy = (held.has("d") ? 1 : 0) - (held.has("u") ? 1 : 0);
      if (landedRef.current) { vx = 0; vy = 0; }
      const isMoving = vx !== 0 || vy !== 0;
      if (isMoving) {
        const length = Math.hypot(vx, vy), p = pos.current;
        const nx = Math.max(0.5, Math.min(SEA_W - 0.5, p.x + (vx / length) * SPEED * dt)), ny = Math.max(0.5, Math.min(SEA_H - 0.5, p.y + (vy / length) * SPEED * dt));
        if (boatCanSail(world, nx, p.y)) p.x = nx;
        if (boatCanSail(world, p.x, ny)) p.y = ny;
        const nextDir: Direction = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 1) : vy > 0 ? 0 : 3;
        if (nextDir !== lastDir) { lastDir = nextDir; setDir(nextDir); }
      }
      if (isMoving !== wasMoving) { wasMoving = isMoving; setMoving(isMoving); }
      const p = pos.current;
      const island = islandNear(world, p.x - 0.5, p.y - 0.5);
      if ((island?.i ?? -1) !== lastNear) { lastNear = island?.i ?? -1; setNear(island); }
      const coord = `${Math.floor(p.x)}, ${Math.floor(p.y)}`;
      if (coord !== lastCoord) { lastCoord = coord; setCoords(coord); }

      const width = element.clientWidth, height = element.clientHeight, dpr = window.devicePixelRatio || 1;
      if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) { element.width = Math.round(width * dpr); element.height = Math.round(height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const ox = width / 2 - p.x * TILE, oy = height / 2 - p.y * TILE;
      const x0 = Math.floor(-ox / TILE), y0 = Math.floor(-oy / TILE), x1 = x0 + Math.ceil(width / TILE) + 1, y1 = y0 + Math.ceil(height / TILE) + 1;
      const time = now / 1000;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const tile = seaTile(world, x, y), sx = ox + x * TILE, sy = oy + y * TILE;
        const outside = x < 0 || y < 0 || x >= SEA_W || y >= SEA_H;
        ctx.fillStyle = outside || tile === S.WATER ? col.water : tile === S.SHALLOW ? col.shallow : tile === S.SAND ? col.sand : tile === S.ROCK ? "#6d6a72" : col.grass;
        ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
        if (tile === S.WATER && ((x * 7 + y * 13) % 11) === 0) {
          ctx.fillStyle = "rgba(255,255,255,.35)";
          ctx.fillRect(sx + 6 + Math.sin(time * 2 + x) * 4, sy + 12, 10, 2);
        }
        if (tile === S.TREE) { ctx.fillStyle = "#7a4e2a"; ctx.fillRect(sx + 12, sy + 6, 4, 20); ctx.fillStyle = "#2f7a32"; ctx.beginPath(); ctx.arc(sx + 14, sy + 4, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#4fa548"; ctx.beginPath(); ctx.arc(sx + 10, sy, 6, 0, 7); ctx.fill(); }
        if (tile === S.TOMB || tile === S.RUIN) { ctx.fillStyle = "#4a4458"; ctx.fillRect(sx - 10, sy - 18, TILE + 20, TILE + 18); ctx.fillStyle = "#8d86a0"; ctx.fillRect(sx - 6, sy - 26, TILE + 12, 12); ctx.fillStyle = "#16121e"; ctx.fillRect(sx + 7, sy + 4, 14, TILE - 4); }
        if (tile === S.ROCK && !outside) { ctx.fillStyle = "#4a4650"; ctx.beginPath(); ctx.moveTo(sx - 12, sy + TILE); ctx.lineTo(sx + 14, sy - 22); ctx.lineTo(sx + TILE + 12, sy + TILE); ctx.fill(); ctx.fillStyle = "#e9e2d8"; ctx.beginPath(); ctx.moveTo(sx + 6, sy - 8); ctx.lineTo(sx + 14, sy - 22); ctx.lineTo(sx + 22, sy - 8); ctx.fill(); }
      }
      ctx.drawImage(paintedHarbour(world), Math.floor(ox), Math.floor(oy), HARBOUR.w * TILE, HARBOUR.h * TILE);
      drawStoryBoat(ctx, width / 2, height / 2 + 6, reduced ? 0 : time, isMoving, boatPalette);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [world]);

  const hold = (key: string) => ({
    onPointerDown: (event: React.PointerEvent) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); keys.current.add(key); },
    onPointerUp: () => keys.current.delete(key), onPointerCancel: () => keys.current.delete(key), onLostPointerCapture: () => keys.current.delete(key),
  });

  return <div className="story-sea" role="dialog" aria-modal="true" aria-label="Offenes Meer">
    <div className="sea-stage">
      <canvas ref={canvas} aria-label="Meer mit Bootssteg und Dorfküste" />
      <div className="sea-hero"><StoryHero look={save.heroLook} direction={dir} walking={moving} scale={2} label="Du im Boot" /></div>
      <div className="sea-hud">
        <div className="sea-chip">⛵ <b>Meer von {WORLDS[world]?.name}</b><br />Position {coords} · Inseln erkundet {explored} / {ISLANDS_PER_WORLD.toLocaleString("de-CH")}<br /><small>Dorfküste und Bootssteg · Jede Insel kostenlos</small></div>
        <Button variant="secondary" onClick={() => { beep(); onLeave(); }}>⚓ ZURÜCK AN LAND</Button>
      </div>
      {near && !landed && <Button className="sea-land" onClick={() => land(near)}>🏝️ KOSTENLOS BETRETEN: {near.name} (E)</Button>}
      <div className="sea-pad" aria-label="Steuerung">
        <span /><button type="button" aria-label="Nach oben segeln" {...hold("u")}>▲</button><span />
        <button type="button" aria-label="Nach links segeln" {...hold("l")}>◀</button><span /><button type="button" aria-label="Nach rechts segeln" {...hold("r")}>▶</button>
        <span /><button type="button" aria-label="Nach unten segeln" {...hold("d")}>▼</button><span />
      </div>
      {landed && inTomb && <StoryTomb save={save} island={landed} setSave={setSave} onLeave={() => setInTomb(false)} />}
      {landed && !inTomb && <StoryIsland save={save} island={landed} onLeave={() => { beep(); setLanded(null); }} onTomb={() => { keys.current.clear(); setInTomb(true); }} />}
    </div>
  </div>;
}
