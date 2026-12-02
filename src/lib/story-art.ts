import { wonderVariant } from "./story-terrain";

const bosses = import.meta.glob<string>("../assets/bosses/*.webp", { eager: true, query: "?url", import: "default" });
const landmarks = import.meta.glob<string>("../assets/landmarks/*.webp", { eager: true, query: "?url", import: "default" });
/** Keep the final boss disguised until the existing reveal finishes. */
export const bossArt = (world: number, revealed: boolean) => bosses[`../assets/bosses/boss-${world === 8 && revealed ? 9 : world}.webp`];
export const landmarkArt = (world: number, variant: number) => landmarks[`../assets/landmarks/world-${world}-${wonderVariant(world, variant) === 0 ? "a" : "b"}.webp`];