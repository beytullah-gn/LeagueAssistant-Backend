export const CURATED_TOP_ANTI_POKE = new Set([
  "ambessa",
  "camille",
  "gnar",
  "kennen",
  "kled",
  "malphite",
  "monkeyking",
  "yone",
]);

export const CURATED_TOP_POKE_BAIT = new Set([
  "chogath",
  "drmundo",
  "illaoi",
  "mordekaiser",
  "nasus",
  "sett",
  "sion",
  "yorick",
]);

export const CURATED_TOP_TRUE_ANCHORS = new Set([
  "ksante",
  "malphite",
  "ornn",
  "poppy",
  "shen",
  "sion",
  "zac",
]);

export const CURATED_TOP_SELFISH_FRONTS = new Set([
  "camille",
  "fiora",
  "gwen",
  "jax",
  "trundle",
  "volibear",
  "yorick",
]);

export const CURATED_MID_ANTI_DIVE = new Set([
  "ahri",
  "annie",
  "aurora",
  "galio",
  "lissandra",
  "taliyah",
  "vex",
]);

export const CURATED_MID_DIVE_BAIT = new Set([
  "corki",
  "heimerdinger",
  "twistedfate",
  "veigar",
  "xerath",
  "ziggs",
]);

export const CURATED_MID_PUNISH_SQUISHY = new Set([
  "ahri",
  "akali",
  "aurora",
  "leblanc",
  "naafiri",
  "syndra",
  "vex",
  "zoe",
]);

export const CURATED_MID_ANTI_FRONTLINE = new Set([
  "azir",
  "cassiopeia",
  "corki",
  "hwei",
  "orianna",
  "ryze",
  "viktor",
]);

export const CURATED_MID_ANTI_FRONTLINE_BAIT = new Set([
  "brand",
  "galio",
  "kayle",
  "lux",
  "morgana",
  "neeko",
]);

export function hasAnyArchetype(champion, archetypes) {
  return archetypes.some((archetype) => (champion.archetypes || []).includes(archetype));
}

export function isPokePressureChampion(champion) {
  return (
    hasAnyArchetype(champion, ["poke", "control"]) ||
    (champion.attackType === "ranged" && Number(champion.waveclearTier || 0) >= 3) ||
    Number(champion.waveclearTier || 0) >= 4
  );
}

export function isDiveThreatChampion(champion) {
  return (
    hasAnyArchetype(champion, ["engage", "dive", "pick"]) ||
    (Number(champion.mobilityTier || 0) >= 4 &&
      hasAnyArchetype(champion, ["burst", "skirmish", "roam"]))
  );
}

export function isSquishyBacklinerChampion(champion) {
  return (
    Number(champion.durabilityTier || 0) <= 2 &&
    (champion.roles.includes("adc") ||
      champion.attackType === "ranged" ||
      hasAnyArchetype(champion, ["poke", "control", "utility", "peel"]))
  );
}

export function getCuratedRoleProfileAdjustments(champion, role) {
  let baseDelta = 0;
  let blindDelta = 0;

  if (role === "top") {
    if (CURATED_TOP_ANTI_POKE.has(champion.slug)) {
      baseDelta += 5;
      blindDelta += 4;
    }

    if (CURATED_TOP_POKE_BAIT.has(champion.slug)) {
      baseDelta -= 12;
      blindDelta -= 8;
    }
  }

  if (role === "mid") {
    if (CURATED_MID_ANTI_DIVE.has(champion.slug)) {
      baseDelta += 6;
      blindDelta += 4;
    }

    if (CURATED_MID_DIVE_BAIT.has(champion.slug)) {
      baseDelta -= 10;
      blindDelta -= 6;
    }

    if (CURATED_MID_PUNISH_SQUISHY.has(champion.slug)) {
      baseDelta += 3;
    }

    if (CURATED_MID_ANTI_FRONTLINE.has(champion.slug)) {
      baseDelta += 3;
    }
  }

  return {
    baseDelta,
    blindDelta,
  };
}
