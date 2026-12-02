// Each world's bestiary: 10 Minish-Cap-style species that fit its biome × 5 variants = 50 unique enemies per world.
import { enemyFoe, type Foe, type FoeLook } from "./story";

type Kind = FoeLook["kind"];
type Species = readonly [name: string, emoji: string, kind: Kind, behavior: "chase" | "shoot" | "charge"];
const S = (name: string, emoji: string, kind: Kind, behavior: Species[3]): Species => [name, emoji, kind, behavior];

export const SPECIES: readonly (readonly Species[])[] = [
  [S("Chuchu", "🟢", "chuchu", "chase"), S("Oktorok", "🐙", "octorok", "shoot"), S("Keese", "🦇", "keese", "chase"), S("Stachelkäfer", "🪲", "spiny", "charge"), S("Peahat", "🌼", "tektite", "chase"),
    S("Moblin", "🐗", "moblin", "charge"), S("Seilschlange", "🐍", "spiny", "charge"), S("Tektit", "🕷️", "tektite", "chase"), S("Puffpilz", "🍄", "chuchu", "shoot"), S("Pesto", "🪰", "keese", "chase")],
  [S("Leever", "🌀", "tektite", "chase"), S("Sand-Oktorok", "🐙", "octorok", "shoot"), S("Lanmola", "🐛", "spiny", "charge"), S("Gibdo", "🧟", "moblin", "chase"), S("Wüstenchuchu", "🟡", "chuchu", "chase"),
    S("Rollobite", "🐞", "spiny", "charge"), S("Geier-Keese", "🦅", "keese", "chase"), S("Dünen-Tektit", "🦂", "tektite", "chase"), S("Bombarossa", "💣", "chuchu", "shoot"), S("Mulldozer", "🦔", "moblin", "charge")],
  [S("Sumpfchuchu", "🟤", "chuchu", "chase"), S("Sluggula", "🐌", "spiny", "charge"), S("Like Like", "👄", "chuchu", "chase"), S("Helmasaurus", "🦎", "moblin", "charge"), S("Moor-Oktorok", "🐙", "octorok", "shoot"),
    S("Sumpf-Keese", "🦇", "keese", "chase"), S("Puffstool", "🍄", "chuchu", "shoot"), S("Ghini", "👻", "keese", "chase"), S("Nebel-Pesto", "🦟", "keese", "chase"), S("Kröten-Tektit", "🐸", "tektite", "chase")],
  [S("Eischuchu", "🔵", "chuchu", "chase"), S("Eis-Keese", "❄️", "keese", "chase"), S("Pesto", "🪰", "keese", "chase"), S("Frost-Tektit", "🕷️", "tektite", "chase"), S("Eis-Rollobite", "🐞", "spiny", "charge"),
    S("Frost-Wizzrobe", "🧙", "octorok", "shoot"), S("Schnee-Moblin", "🐻‍❄️", "moblin", "charge"), S("Spark", "✨", "chuchu", "chase"), S("Gletscher-Oktorok", "🐙", "octorok", "shoot"), S("Mulldozer", "🦔", "moblin", "charge")],
  [S("Darknut", "🛡️", "moblin", "charge"), S("Stalfos", "💀", "moblin", "chase"), S("Wizzrobe", "🧙", "octorok", "shoot"), S("Bubble", "🔥", "keese", "chase"), S("Spark", "✨", "chuchu", "chase"),
    S("Kettensoldat", "⛓️", "moblin", "charge"), S("Gibdo", "🧟", "moblin", "chase"), S("Turm-Keese", "🦇", "keese", "chase"), S("Like Like", "👄", "chuchu", "chase"), S("Armos", "🗿", "spiny", "charge")],
  [S("Feuerchuchu", "🔴", "chuchu", "chase"), S("Feuer-Keese", "🔥", "keese", "chase"), S("Lava-Helmasaurus", "🦎", "moblin", "charge"), S("Bombarossa", "💣", "chuchu", "shoot"), S("Glut-Tektit", "🕷️", "tektite", "chase"),
    S("Feuer-Wizzrobe", "🧙", "octorok", "shoot"), S("Magma-Rollobite", "🐞", "spiny", "charge"), S("Spark", "✨", "chuchu", "chase"), S("Asche-Stalfos", "💀", "moblin", "chase"), S("Lava-Oktorok", "🐙", "octorok", "shoot")],
  [S("Peahat", "🌼", "tektite", "chase"), S("Lakitu", "☁️", "octorok", "shoot"), S("Wolken-Keese", "🦇", "keese", "chase"), S("Wind-Wizzrobe", "🧙", "octorok", "shoot"), S("Himmelschuchu", "⚪", "chuchu", "chase"),
    S("Akro-Bandit", "🐒", "moblin", "charge"), S("Sturm-Tektit", "🕷️", "tektite", "chase"), S("Spark", "✨", "chuchu", "chase"), S("Pesto", "🪰", "keese", "chase"), S("Gyorg-Brut", "🪽", "spiny", "charge")],
  [S("Oktorok", "🐙", "octorok", "shoot"), S("Strand-Leever", "🌀", "tektite", "chase"), S("Rollobite", "🐞", "spiny", "charge"), S("Meerchuchu", "🔷", "chuchu", "chase"), S("Krabbenkäfer", "🦀", "spiny", "charge"),
    S("Wasser-Tektit", "🕷️", "tektite", "chase"), S("Wasser-Wizzrobe", "🧙", "octorok", "shoot"), S("Möwen-Keese", "🕊️", "keese", "chase"), S("Like Like", "👄", "chuchu", "chase"), S("Piraten-Moblin", "🐗", "moblin", "charge")],
  [S("Ghini", "👻", "keese", "chase"), S("Gibdo", "🧟", "moblin", "chase"), S("Stalfos", "💀", "moblin", "chase"), S("Darknut", "🛡️", "moblin", "charge"), S("Like Like", "👄", "chuchu", "chase"),
    S("Schatten-Wizzrobe", "🧙", "octorok", "shoot"), S("Nacht-Keese", "🦇", "keese", "chase"), S("Bubble", "💀", "keese", "chase"), S("Phantomchuchu", "🟣", "chuchu", "chase"), S("Würfel-Armos", "🎲", "spiny", "charge")],
];
/** Variant prefix, colour shift and size of the 5 forms of each species. */
const VARIANTS = [["", 0, 1], ["Wilder", 70, 1], ["Riesen", 0, 1.3], ["Gold", 160, 1.05], ["Ur", 260, 1.15]] as const;
export const BESTIARY_SIZE = 50;

/** Enemy number n (0–49) of a world: its species, variant look and fitting behaviour on top of the world's stats. */
export function bestiaryFoe(world: number, n: number, slot: number): Foe {
  const w = Math.max(0, Math.min(SPECIES.length - 1, world)), k = ((n % BESTIARY_SIZE) + BESTIARY_SIZE) % BESTIARY_SIZE;
  const [name, emoji, kind, behavior] = SPECIES[w]![k % 10]!, [pre, hue, size] = VARIANTS[Math.floor(k / 10)]!;
  const base = enemyFoe(w, slot);
  const full = pre ? `${pre}-${name}` : name;
  return { ...base, name: full, emoji, behavior, look: { kind, hue, size },
    intro: `${full} versperrt dir den Weg!`, defeat: `${full} löst sich in Glitzer auf.`,
    stages: base.stages.map((st, i) => ({ ...st, hp: Math.round(st.hp * size), line: i ? `${full} wird wütend!` : `${full} greift an!` })) };
}
