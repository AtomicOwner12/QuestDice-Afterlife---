import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./ui/button";
import { StoryHero } from "./story-hero";
import { canWalkIsland, islandMap, type Decor } from "@/lib/story-islands";
import { KIND_TEXT, islandKey, islandReward, type Island } from "@/lib/story-sea";
import type { StorySave } from "@/lib/story";
import { T, type TileMap } from "@/lib/story-terrain";
import { drawChunk, PALETTES } from "@/lib/story-tiles";
import type { Direction } from "@/lib/story-world";
import { beep } from "@/lib/music";
import { boatColors, drawStoryBoat } from "@/lib/story-boat-art";

const TILE = 40;
const CHUNK = 16;
const CHUNK_PIXELS = CHUNK * 32;
const SPEED = 6;
const KEY_DIRS: Record<string, string> = { ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };

/** Painted chunks are shared while walking; only the island being visited is materialized. */
const chunks = new Map<string, HTMLCanvasElement>();
function islandChunk(map: TileMap, world: number, island: number, cx: number, cy: number) {
  const key = `${world}:${island}:${cx}:${cy}`;
  const hit = chunks.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = CHUNK_PIXELS;
  canvas.height = CHUNK_PIXELS;
  const ctx = canvas.getContext("2d");
  if (ctx) drawChunk(ctx, map, world, false, cx, cy, CHUNK);
  chunks.set(key, canvas);
  if (chunks.size > 48) chunks.delete(chunks.keys().next().value ?? "");
  return canvas;
}

function drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, open: boolean) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-15, 10, 30, 5);
  ctx.fillStyle = "#3b2414"; ctx.fillRect(-15, -9, 30, 22);
  ctx.fillStyle = open ? "#76502d" : "#a8692f"; ctx.fillRect(-12, -6, 24, 16);
  ctx.fillStyle = "#f1c75b"; ctx.fillRect(-15, -3, 30, 4); ctx.fillRect(-3, -5, 6, 12);
  if (!open) { ctx.fillStyle = "#fff0a0"; ctx.fillRect(-9, -12, 18, 4); }
  ctx.restore();
}

const hsl = (h: number, s: number, l: number) => `hsl(${h % 360},${s}%,${l}%)`;
/** Exotic plants and shrines, drawn bottom-anchored and taller than the hero so islands feel lush and distinct. */
function drawDecor(ctx: CanvasRenderingContext2D, d: Decor, x: number, y: number, t: number) {
  const u = TILE * d.size, h = d.hue, sway = Math.sin(t * 1.3 + d.x * 0.7) * u * 0.04;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y + TILE * 0.45));
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.beginPath(); ctx.ellipse(0, 0, u * 0.4, u * 0.12, 0, 0, 6.3); ctx.fill();
  const leaf = (ang: number, len: number, col: string, wid = 0.16) => { ctx.save(); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, u * wid, 0, 0, 6.3); ctx.fill(); ctx.restore(); };
  const ring = (n: number, r: number, col: string, size: number) => { for (let i = 0; i < n; i++) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(Math.cos(i / n * 6.28) * r, Math.sin(i / n * 6.28) * r, size, 0, 6.3); ctx.fill(); } };
  switch (d.kind) {
    case "palm": ctx.strokeStyle = "#7a5230"; ctx.lineWidth = u * 0.12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(u * 0.25, -u, sway, -u * 1.7); ctx.stroke(); ctx.translate(sway, -u * 1.7); for (let i = 0; i < 7; i++) leaf(-Math.PI + i * 0.52 + sway * 0.02, u * 0.8, hsl(110 + (h % 40), 55, 32 + (i % 2) * 8)); ring(3, u * 0.08, "#5b3a1e", u * 0.07); break;
    case "banana": for (let i = 0; i < 6; i++) leaf(-Math.PI / 2 + (i - 2.5) * 0.45, u * 1.1, hsl(95 + (h % 30), 60, 30 + (i % 2) * 10), 0.22); ctx.fillStyle = "#f5d33a"; ctx.fillRect(-u * 0.12, -u * 0.6, u * 0.24, u * 0.3); break;
    case "bamboo": for (let i = -2; i <= 2; i++) { ctx.fillStyle = hsl(85 + i * 6, 50, 38 + (i & 1) * 8); const hh = u * (1.6 + (i & 1) * 0.5); ctx.fillRect(i * u * 0.16 - u * 0.05 + sway, -hh, u * 0.1, hh); for (let k = 1; k < 5; k++) { ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(i * u * 0.16 - u * 0.06 + sway, -hh * k / 5, u * 0.12, 2); } leaf(-0.4 + i * 0.3, u * 0.4, hsl(100, 50, 40), 0.08); } break;
    case "bloom": ctx.fillStyle = hsl(120, 45, 30); ctx.fillRect(-u * 0.05, -u * 0.9, u * 0.1, u * 0.9); leaf(-2.6, u * 0.5, hsl(120, 50, 35)); leaf(-0.5, u * 0.5, hsl(120, 50, 35)); ctx.translate(sway, -u * 1.05); ring(6, u * 0.25, hsl(h, 80, 62), u * 0.22); ctx.fillStyle = hsl(h + 50, 90, 60); ctx.beginPath(); ctx.arc(0, 0, u * 0.16, 0, 6.3); ctx.fill(); break;
    case "mushroom": ctx.fillStyle = "#efe6cf"; ctx.fillRect(-u * 0.12, -u * 0.8, u * 0.24, u * 0.8); ctx.fillStyle = hsl(h, 70, 48); ctx.beginPath(); ctx.ellipse(0, -u * 0.85, u * 0.55, u * 0.35, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.85)"; ring(5, u * 0.28, "rgba(255,255,255,.8)", u * 0.06); break;
    case "cactus": ctx.fillStyle = hsl(140, 40, 34); ctx.beginPath(); ctx.roundRect(-u * 0.14, -u * 1.4, u * 0.28, u * 1.4, u * 0.14); ctx.roundRect(-u * 0.45, -u * 0.95, u * 0.2, u * 0.5, u * 0.1); ctx.roundRect(u * 0.25, -u * 1.15, u * 0.2, u * 0.55, u * 0.1); ctx.fill(); ctx.fillStyle = hsl(h, 80, 65); ctx.beginPath(); ctx.arc(0, -u * 1.42, u * 0.1, 0, 6.3); ctx.fill(); break;
    case "fern": for (let i = 0; i < 9; i++) leaf(-Math.PI + 0.2 + i * 0.34 + sway * 0.03, u * 0.75, hsl(130 + (h % 30), 45, 26 + (i % 3) * 7), 0.1); break;
    case "crystal": for (let i = -1; i <= 1; i++) { ctx.fillStyle = hsl(h + i * 25, 70, 60 + i * 6); ctx.beginPath(); ctx.moveTo(i * u * 0.25 - u * 0.13, 0); ctx.lineTo(i * u * 0.25, -u * (1.1 - Math.abs(i) * 0.35)); ctx.lineTo(i * u * 0.25 + u * 0.13, 0); ctx.fill(); } ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(-u * 0.03, -u * 0.95, u * 0.05, u * 0.6); break;
    case "paradise": ctx.fillStyle = hsl(120, 40, 30); ctx.fillRect(-u * 0.04, -u * 0.8, u * 0.08, u * 0.8); ctx.translate(sway, -u * 0.85); for (let i = 0; i < 4; i++) leaf(-1.2 + i * 0.25, u * 0.6, hsl(h + i * 12, 90, 55), 0.07); leaf(-2.8, u * 0.45, hsl(h + 200, 70, 45), 0.09); break;
    case "baobab": ctx.fillStyle = "#8a6a4a"; ctx.beginPath(); ctx.moveTo(-u * 0.35, 0); ctx.quadraticCurveTo(-u * 0.25, -u, -u * 0.15, -u * 1.5); ctx.lineTo(u * 0.15, -u * 1.5); ctx.quadraticCurveTo(u * 0.25, -u, u * 0.35, 0); ctx.fill(); ctx.translate(0, -u * 1.6); ring(5, u * 0.35, hsl(90 + (h % 50), 45, 32), u * 0.28); break;
    case "orchid": for (let i = 0; i < 3; i++) { ctx.strokeStyle = hsl(110, 40, 30); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo((i - 1) * u * 0.4, -u * 0.6, (i - 1) * u * 0.35 + sway, -u * (0.9 + i * 0.15)); ctx.stroke(); ctx.save(); ctx.translate((i - 1) * u * 0.35 + sway, -u * (0.9 + i * 0.15)); ring(5, u * 0.1, hsl(h + i * 30, 75, 70), u * 0.09); ctx.restore(); } break;
    case "pitcher": for (let i = -1; i <= 1; i++) { ctx.fillStyle = hsl(h + 80 + i * 10, 55, 42); ctx.beginPath(); ctx.ellipse(i * u * 0.3, -u * 0.35, u * 0.14, u * 0.35, i * 0.2, 0, 6.3); ctx.fill(); ctx.fillStyle = hsl(h, 70, 35); ctx.fillRect(i * u * 0.3 - u * 0.12, -u * 0.72, u * 0.24, u * 0.07); } break;
    case "tiki": ctx.fillStyle = "#7b4a26"; ctx.fillRect(-u * 0.25, -u * 1.5, u * 0.5, u * 1.5); ctx.fillStyle = hsl(h, 70, 50); ctx.fillRect(-u * 0.3, -u * 1.55, u * 0.6, u * 0.12); ctx.fillStyle = "#fff3c4"; ctx.fillRect(-u * 0.17, -u * 1.25, u * 0.12, u * 0.12); ctx.fillRect(u * 0.05, -u * 1.25, u * 0.12, u * 0.12); ctx.fillStyle = "#2b160a"; ctx.fillRect(-u * 0.18, -u * 0.95, u * 0.36, u * 0.12); break;
    case "totem": for (let i = 0; i < 3; i++) { ctx.fillStyle = hsl(h + i * 40, 55, 40 + i * 6); ctx.fillRect(-u * 0.22, -u * (0.6 + i * 0.6), u * 0.44, u * 0.58); ctx.fillStyle = "#111"; ctx.fillRect(-u * 0.12, -u * (0.4 + i * 0.6) - u * 0.1, u * 0.08, u * 0.08); ctx.fillRect(u * 0.04, -u * (0.4 + i * 0.6) - u * 0.1, u * 0.08, u * 0.08); } ctx.fillStyle = hsl(h + 120, 60, 45); ctx.fillRect(-u * 0.55, -u * 1.7, u * 1.1, u * 0.12); break;
    case "stonehead": ctx.fillStyle = "#6f6a64"; ctx.beginPath(); ctx.roundRect(-u * 0.35, -u * 1.6, u * 0.7, u * 1.6, u * 0.12); ctx.fill(); ctx.fillStyle = "#4b4743"; ctx.fillRect(-u * 0.3, -u * 1.15, u * 0.6, u * 0.1); ctx.fillRect(-u * 0.06, -u * 1.05, u * 0.12, u * 0.4); ctx.fillRect(-u * 0.18, -u * 0.5, u * 0.36, u * 0.07); ctx.fillStyle = hsl(h, 40, 40); ctx.fillRect(-u * 0.38, -u * 1.75, u * 0.76, u * 0.18); break;
    case "pagoda": for (let i = 0; i < 3; i++) { const ww = u * (0.9 - i * 0.22), yy = -u * (0.45 + i * 0.5); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(-ww * 0.35, yy, ww * 0.7, u * 0.45); ctx.fillStyle = hsl(h, 65, 38); ctx.beginPath(); ctx.moveTo(-ww * 0.6, yy + u * 0.05); ctx.lineTo(0, yy - u * 0.2); ctx.lineTo(ww * 0.6, yy + u * 0.05); ctx.fill(); } break;
    case "obelisk": ctx.fillStyle = "#d8c9a3"; ctx.beginPath(); ctx.moveTo(-u * 0.22, 0); ctx.lineTo(-u * 0.14, -u * 1.7); ctx.lineTo(0, -u * 1.95); ctx.lineTo(u * 0.14, -u * 1.7); ctx.lineTo(u * 0.22, 0); ctx.fill(); ctx.fillStyle = hsl(h, 70, 45); for (let k = 0; k < 4; k++) ctx.fillRect(-u * 0.05, -u * (0.4 + k * 0.32), u * 0.1, u * 0.1); break;
    case "idol": ctx.fillStyle = "#5a5148"; ctx.fillRect(-u * 0.4, -u * 0.3, u * 0.8, u * 0.3); ctx.fillStyle = "#e0b33c"; ctx.beginPath(); ctx.arc(0, -u * 0.8, u * 0.32, 0, 6.3); ctx.fill(); ctx.fillRect(-u * 0.2, -u * 0.6, u * 0.4, u * 0.32); ctx.fillStyle = hsl(h, 90, 55); ctx.beginPath(); ctx.arc(0, -u * 0.85, u * 0.09 + Math.sin(t * 3) * 1.5, 0, 6.3); ctx.fill(); break;
    case "arch": ctx.fillStyle = "#8d877d"; ctx.fillRect(-u * 0.6, -u * 1.4, u * 0.25, u * 1.4); ctx.fillRect(u * 0.35, -u * 1.4, u * 0.25, u * 1.4); ctx.fillRect(-u * 0.7, -u * 1.6, u * 1.4, u * 0.25); ctx.fillStyle = hsl(h + 100, 50, 35); ctx.fillRect(-u * 0.6, -u * 1.42, u * 1.2, u * 0.06); break;
    case "gong": ctx.fillStyle = "#6b3a1c"; ctx.fillRect(-u * 0.5, -u * 1.3, u * 0.08, u * 1.3); ctx.fillRect(u * 0.42, -u * 1.3, u * 0.08, u * 1.3); ctx.fillRect(-u * 0.55, -u * 1.35, u * 1.1, u * 0.1); ctx.fillStyle = "#d8a23a"; ctx.beginPath(); ctx.arc(0, -u * 0.75, u * 0.32, 0, 6.3); ctx.fill(); ctx.fillStyle = hsl(h, 70, 40); ctx.beginPath(); ctx.arc(0, -u * 0.75, u * 0.12, 0, 6.3); ctx.fill(); break;
  }
  ctx.restore();
}

/** A massive, freely walkable island. Its crypt entrance leads to that island's own five-room tomb. */
export function StoryIsland({ save, island, onLeave, onTomb }: { save: StorySave; island: Island; onLeave: () => void; onTomb: () => void }) {
  const world = save.world;
  const map = useMemo(() => islandMap(world, island.i), [world, island.i]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pos = useRef({ x: map.spawn.x + 0.5, y: map.spawn.y + 0.5 });
  const keys = useRef(new Set<string>());
  const [dir, setDir] = useState<Direction>(3);
  const [walking, setWalking] = useState(false);
  const [nearTomb, setNearTomb] = useState(false);
  const [nearChest, setNearChest] = useState(false);
  const [coords, setCoords] = useState(`${map.spawn.x}, ${map.spawn.y}`);
  const [message, setMessage] = useState("Folge dem Weg vom Strand zum Grabmal. Der Eintritt ist kostenlos.");
  const leaveRef = useRef(onLeave); leaveRef.current = onLeave;
  const tombRef = useRef(onTomb); tombRef.current = onTomb;
  const nearTombRef = useRef(false); nearTombRef.current = nearTomb;
  const nearChestRef = useRef(false); nearChestRef.current = nearChest;
  const done = save.islands.includes(islandKey(world, island.i));
  const kind = KIND_TEXT[island.kind];

  const interact = () => {
    if (nearTombRef.current) { beep(); keys.current.clear(); tombRef.current(); return; }
    if (nearChestRef.current) { beep(); setMessage(done ? "Die Truhe ist leer. Ihr Schatz gehört jetzt dir." : "Die Truhe ist versiegelt. Löse die Rätsel im Grabmal, um ihren Schatz zu öffnen."); return; }
    setMessage("Hier ist nichts zu untersuchen. Das große Grabmal steht im Inselinneren.");
  };
  const actionRef = useRef(interact); actionRef.current = interact;

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = KEY_DIRS[event.key];
      if (key) { keys.current.add(key); event.preventDefault(); }
      if (!event.repeat && ["e", "E", "Enter"].includes(event.key)) { event.preventDefault(); event.stopImmediatePropagation(); actionRef.current(); }
      if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); leaveRef.current(); }
    };
    const up = (event: KeyboardEvent) => { const key = KEY_DIRS[event.key]; if (key) keys.current.delete(key); };
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => { window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up); window.removeEventListener("blur", clear); };
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    const boatPalette = boatColors(element);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), lastDir: Direction = 3, wasWalking = false, lastNear = false, lastChest = false, lastCoord = "";
    const free = (x: number, y: number) => canWalkIsland(map, x - 0.18, y - 0.12) && canWalkIsland(map, x + 0.18, y - 0.12) && canWalkIsland(map, x - 0.18, y + 0.18) && canWalkIsland(map, x + 0.18, y + 0.18);
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      let vx = (keys.current.has("r") ? 1 : 0) - (keys.current.has("l") ? 1 : 0);
      let vy = (keys.current.has("d") ? 1 : 0) - (keys.current.has("u") ? 1 : 0);
      const moving = vx !== 0 || vy !== 0;
      if (moving) {
        const length = Math.hypot(vx, vy); vx /= length; vy /= length;
        const p = pos.current;
        const nx = p.x + vx * SPEED * dt, ny = p.y + vy * SPEED * dt;
        if (free(nx, p.y)) p.x = nx;
        if (free(p.x, ny)) p.y = ny;
        const nextDir: Direction = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 2 : 1) : vy > 0 ? 0 : 3;
        if (nextDir !== lastDir) { lastDir = nextDir; setDir(nextDir); }
      }
      if (moving !== wasWalking) { wasWalking = moving; setWalking(moving); }
      const p = pos.current;
      const atTomb = Math.hypot(p.x - (map.tomb.x + 0.5), p.y - (map.tomb.y + 0.5)) <= 2.4;
      const atChest = Math.hypot(p.x - (map.chest.x + 0.5), p.y - (map.chest.y + 0.5)) <= 1.8;
      if (atTomb !== lastNear) { lastNear = atTomb; setNearTomb(atTomb); }
      if (atChest !== lastChest) { lastChest = atChest; setNearChest(atChest); }
      const coord = `${Math.floor(p.x)}, ${Math.floor(p.y)}`;
      if (coord !== lastCoord) { lastCoord = coord; setCoords(coord); }

      const width = element.clientWidth, height = element.clientHeight, dpr = window.devicePixelRatio || 1;
      if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) { element.width = Math.round(width * dpr); element.height = Math.round(height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const palette = PALETTES[world] ?? PALETTES[0]!;
      ctx.fillStyle = palette.water[0]; ctx.fillRect(0, 0, width, height);
      const ox = width / 2 - p.x * TILE, oy = height / 2 - p.y * TILE;
      const minCx = Math.max(0, Math.floor(-ox / (CHUNK * TILE))), maxCx = Math.min(Math.ceil(map.w / CHUNK) - 1, Math.floor((width - ox) / (CHUNK * TILE)));
      const minCy = Math.max(0, Math.floor(-oy / (CHUNK * TILE))), maxCy = Math.min(Math.ceil(map.h / CHUNK) - 1, Math.floor((height - oy) / (CHUNK * TILE)));
      for (let cy = minCy; cy <= maxCy; cy++) for (let cx = minCx; cx <= maxCx; cx++) {
        ctx.drawImage(islandChunk(map, world, island.i, cx, cy), Math.floor(ox + cx * CHUNK * TILE), Math.floor(oy + cy * CHUNK * TILE), CHUNK * TILE, CHUNK * TILE);
      }
      ctx.fillStyle = map.theme.tint; ctx.fillRect(0, 0, width, height);
      const tx0 = (-ox) / TILE - 3, tx1 = (width - ox) / TILE + 3, ty0 = (-oy) / TILE - 2, ty1 = (height - oy) / TILE + 4;
      for (const d of map.decor) if (d.y >= ty0 && d.y <= ty1 && d.x >= tx0 && d.x <= tx1) drawDecor(ctx, d, ox + (d.x + 0.5) * TILE, oy + (d.y + 0.5) * TILE, now / 1000);
      let boatY = map.spawn.y + 1;
      while (boatY < map.h && map.cells[boatY * map.w + map.spawn.x] !== T.WATER) boatY++;
      drawStoryBoat(ctx, ox + (map.spawn.x + 0.5) * TILE, oy + (boatY + 0.5) * TILE, reduced ? 0 : now / 1000, false, boatPalette);
      drawChest(ctx, ox + (map.chest.x + 0.5) * TILE, oy + (map.chest.y + 0.5) * TILE, done);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [map, world, island.i, done]);

  const hold = (key: string) => ({
    onPointerDown: (event: React.PointerEvent) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); keys.current.add(key); },
    onPointerUp: () => keys.current.delete(key), onPointerCancel: () => keys.current.delete(key), onLostPointerCapture: () => keys.current.delete(key),
  });

  return <div className="story-island" role="dialog" aria-modal="true" aria-label={`Insel ${island.name}`}>
    <canvas ref={canvas} aria-label={`Begehbare Karte von ${island.name}`} />
    <div className="island-hero"><StoryHero look={save.heroLook} direction={dir} walking={walking} scale={2} label="Du auf der Insel" /></div>
    <header className="island-hud">
      <div className="island-chip"><b>{kind.emoji} {island.name}</b><span>Insel #{island.i + 1} · {kind.label} · Position {coords}</span><small>🌺 {map.theme.plants.length} exotische Pflanzen · 🗿 {map.theme.shrines.length} Schreinarten · ⚰️ Eigenes Grabmal · {island.find} · {islandReward(world, island)} Rubine</small></div>
      <Button variant="secondary" onClick={() => { beep(); keys.current.clear(); onLeave(); }}>⛵ ZURÜCK ZUM BOOT</Button>
    </header>
    <div className="island-message" role="status">{nearTomb ? "Der steinerne Grabeingang ist geöffnet." : message}</div>
    {nearTomb && <Button className="island-tomb-button" onClick={interact}>⚰️ GRABMAL BETRETEN (E)</Button>}
    <div className="island-controls">
      <div className="island-pad" aria-label="Auf der Insel gehen">
        <span /><button type="button" aria-label="Auf der Insel nach oben" {...hold("u")}>▲</button><span />
        <button type="button" aria-label="Auf der Insel nach links" {...hold("l")}>◀</button><span /><button type="button" aria-label="Auf der Insel nach rechts" {...hold("r")}>▶</button>
        <span /><button type="button" aria-label="Auf der Insel nach unten" {...hold("d")}>▼</button><span />
      </div>
      <Button className="island-action" onClick={interact}>E<br /><small>UNTERSUCHEN</small></Button>
    </div>
  </div>;
}
