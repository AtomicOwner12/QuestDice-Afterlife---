import { describe, expect, it } from "vitest";
import { bestiaryFoe, BESTIARY_SIZE } from "./story-bestiary";
import { cleanSave, dungeonFound, findDungeon, newSave } from "./story";

describe("bestiary", () => {
  it("every world has 50 enemies with unique names", () => {
    for (let w = 0; w < 9; w++) expect(new Set(Array.from({ length: BESTIARY_SIZE }, (_, n) => bestiaryFoe(w, n, n % 6).name)).size).toBe(50);
  });
});
describe("dungeon unlock", () => {
  it("a new hero cannot travel to a dungeon before walking to it", () => {
    const s = newSave();
    expect(dungeonFound(s, 0)).toBe(false);
    expect(dungeonFound(findDungeon(s, 0), 0)).toBe(true);
  });
  it("a save cannot claim dungeons of locked worlds", () => {
    expect(cleanSave({ ...newSave(), dungeonsFound: [0, 5] }).dungeonsFound).toEqual([0]);
  });
});
