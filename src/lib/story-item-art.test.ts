import { describe, expect, it } from "vitest";
import { ITEM_H, ITEM_W, itemColors, itemKindFor, itemPixels, itemRectsHD, type ItemKind } from "./story-item-art";

const KINDS = ["sword", "hammer", "bow", "wand", "axe", "trident", "shield", "chain", "boomerang", "scythe",
  "master", "floria", "bomb", "bottle", "key", "smallkey", "heart", "ruby", "chest",
  "hookshot", "icerod", "firerod", "boots", "mirror", "compass", "horn", "lily", "pick", "wrench"] as const;

describe("item pixel art", () => {
  it("draws every picture on a full 16x16 grid with only paletted colours", () => {
    for (const kind of KINDS) {
      const rows = itemPixels(kind as ItemKind);
      expect(rows).toHaveLength(ITEM_H);
      expect(rows.every((r) => r.length === ITEM_W)).toBe(true);
      expect(itemColors(kind as ItemKind).flat()).not.toContain("#ff00ff");
    }
  });

  it("keeps HD rectangles inside the 32x32 canvas without fallback colours", () => {
    for (const kind of KINDS) {
      const rects = itemRectsHD(kind as ItemKind);
      expect(rects.length).toBeGreaterThan(0);
      for (const r of rects) {
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.w).toBeGreaterThan(0);
        expect(r.x + r.w).toBeLessThanOrEqual(32);
        expect(r.y + 1).toBeLessThanOrEqual(32);
        expect(r.fill).not.toBe("#ff00ff");
      }
    }
  });

  it("makes every picture visibly different from the sword", () => {
    const sword = itemColors("sword").flat().filter(Boolean).join(",");
    for (const kind of KINDS) {
      if (kind === "sword") continue;
      expect(itemColors(kind as ItemKind).flat().filter(Boolean).join(",")).not.toBe(sword);
    }
  });

  it("recognises the emoji the game already shows and leaves the rest alone", () => {
    expect(itemKindFor("🪃", "Bumerang")).toBe("boomerang");
    expect(itemKindFor("💣", "Bomben")).toBe("bomb");
    expect(itemKindFor("🗡️", "Master Dice Sword")).toBe("master");
    expect(itemKindFor("🔑", "Großer Schlüssel")).toBe("key");
    expect(itemKindFor("🗝️", "Kleiner Schlüssel")).toBe("smallkey");
    expect(itemKindFor("🪽", "Pegasus-Stiefel")).toBe("boots");
    expect(itemKindFor("🌲", "Tanne")).toBeNull();
  });
});
