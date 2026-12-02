import { memo } from "react";
import { ITEM_H, ITEM_HD, ITEM_W, itemKindFor, itemRectsHD, type ItemKind } from "@/lib/story-item-art";

type ItemPath = { fill: string; d: string };
/** Sprite paths per picture: one <path> per colour instead of one <rect> per pixel run, computed once. */
const PATHS = new Map<ItemKind, ItemPath[]>();
function itemPaths(kind: ItemKind): ItemPath[] {
  const hit = PATHS.get(kind);
  if (hit) return hit;
  const byFill = new Map<string, string>();
  for (const r of itemRectsHD(kind)) byFill.set(r.fill, `${byFill.get(r.fill) ?? ""}M${r.x} ${r.y}h${r.w}v1h-${r.w}z`);
  const out = [...byFill].map(([fill, d]) => ({ fill, d }));
  PATHS.set(kind, out);
  return out;
}

type Props = { emoji: string; name?: string; kind?: ItemKind; scale?: number; className?: string; label?: string };
/**
 * A hand-drawn pixel picture for an item (sword, boomerang, bomb, bottle, key, …).
 * Falls back to the emoji itself when no sprite exists, so nothing ever renders empty.
 */
export const StoryItem = memo(function StoryItem({ emoji, name = "", kind, scale = 2, className = "", label }: Props) {
  const k = kind ?? itemKindFor(emoji, name);
  if (!k) return <span className={className}>{emoji}</span>;
  return <svg
    className={`item-art ${className}`}
    width={ITEM_W * scale} height={ITEM_H * scale} viewBox={`0 0 ${ITEM_W * ITEM_HD} ${ITEM_H * ITEM_HD}`}
    shapeRendering="crispEdges" role="img" aria-label={label ?? name ?? k}
  >
    {itemPaths(k).map((p) => <path key={p.fill} d={p.d} fill={p.fill} />)}
  </svg>;
});
