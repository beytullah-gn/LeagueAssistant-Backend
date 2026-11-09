import { CURATED_JUNGLE_METRIC_OVERRIDES } from "../../league/src/curated-jungle-content.mjs";

function normalizeSlug(value) {
  return String(value || "").trim().toLowerCase();
}

function dedupe(values) {
  return [...new Set(values.filter(Boolean))];
}

function clampTier(value) {
  return Math.max(1, Math.min(5, Math.round(value)));
}

function hasTag(tags, target) {
  return tags.includes(target);
}

function hasRole(roles, target) {
  return roles.includes(target);
}

function hasArchetype(archetypes, target) {
  return archetypes.includes(target);
}

function titleCase(value) {
  return String(value || "")
    .split("-")
    .map((entry) => entry.charAt(0).toUpperCase() + entry.slice(1))
    .join(" ");
}

function humanizeRoles(roles) {
  return roles
    .slice(0, 2)
    .map((role) => (role === "adc" ? "ADC" : titleCase(role)))
    .join(" / ");
}

const EARLY_POWER_CHAMPIONS = new Set([
  "aatrox",
  "akshan",
  "ambessa",
  "annie",
  "caitlyn",
  "draven",
  "elise",
  "jayce",
  "kalista",
  "lucian",
  "naafiri",
  "nidalee",
  "olaf",
  "pantheon",
  "pyke",
  "quinn",
  "renekton",
  "rumble",
  "talon",
  "warwick",
  "xinzhao",
]);

const LATE_POWER_CHAMPIONS = new Set([
  "aphelios",
  "aurelionsol",
  "azir",
  "cassiopeia",
  "gangplank",
  "jinx",
  "kassadin",
  "kayle",
  "kogmaw",
  "smolder",
  "senna",
  "sivir",
  "twistedfate",
  "vayne",
  "veigar",
  "viktor",
  "vladimir",
  "zeri",
  "zoe",
]);

const HIGH_MOBILITY_CHAMPIONS = new Set([
  "ahri",
  "akali",
  "ambessa",
  "aurora",
  "camille",
  "diana",
  "ekko",
  "ezreal",
  "fizz",
  "hecarim",
  "irelia",
  "kayn",
  "khazix",
  "leesin",
  "leblanc",
  "lillia",
  "lucian",
  "nidalee",
  "nilah",
  "rakan",
  "rengar",
  "samira",
  "yasuo",
  "yone",
  "zeri",
]);

const HEAVY_CC_CHAMPIONS = new Set([
  "alistar",
  "amumu",
  "anivia",
  "ashe",
  "bard",
  "blitzcrank",
  "braum",
  "galio",
  "leona",
  "lissandra",
  "maokai",
  "nautilus",
  "neeko",
  "ornn",
  "rell",
  "renata",
  "sejuani",
  "skarner",
  "thresh",
  "veigar",
  "zac",
]);

const HIGH_WAVECLEAR_CHAMPIONS = new Set([
  "anivia",
  "aurelionsol",
  "azir",
  "brand",
  "cassiopeia",
  "corki",
  "heimerdinger",
  "hwei",
  "jayce",
  "malzahar",
  "orianna",
  "seraphine",
  "sivir",
  "smolder",
  "tristana",
  "viktor",
  "xerath",
  "ziggs",
]);

const HIGH_UTILITY_CHAMPIONS = new Set([
  "bard",
  "braum",
  "ivern",
  "janna",
  "karma",
  "lulu",
  "milio",
  "nami",
  "ornn",
  "rakan",
  "renata",
  "seraphine",
  "sona",
  "soraka",
  "taric",
  "thresh",
  "zilean",
]);

const HIGH_OBJECTIVE_CHAMPIONS = new Set([
  "aphelios",
  "belveth",
  "fiora",
  "gwen",
  "jax",
  "jinx",
  "kaisa",
  "kogmaw",
  "masteryi",
  "nasus",
  "smolder",
  "trundle",
  "tryndamere",
  "varus",
  "vayne",
  "yorick",
]);

const TEMPO_OBJECTIVE_CHAMPIONS = new Set([
  "amumu",
  "brand",
  "diana",
  "elise",
  "hecarim",
  "jarvaniv",
  "lillia",
  "nocturne",
  "nunu",
  "shyvana",
  "udyr",
  "vi",
  "volibear",
  "warwick",
]);

const HIGH_ROAM_CHAMPIONS = new Set([
  "ahri",
  "bard",
  "blitzcrank",
  "elise",
  "evelynn",
  "galio",
  "hecarim",
  "jarvaniv",
  "pantheon",
  "pyke",
  "qiyana",
  "rakan",
  "rell",
  "shen",
  "talon",
  "twistedfate",
  "vi",
]);

const FRAGILE_CHAMPIONS = new Set([
  "aphelios",
  "ashe",
  "caitlyn",
  "draven",
  "ezreal",
  "hwei",
  "jinx",
  "kogmaw",
  "lux",
  "orianna",
  "senna",
  "sona",
  "soraka",
  "syndra",
  "varus",
  "xerath",
  "yuumi",
  "ziggs",
]);

function inferDamageProfile({ tags, infoScores, partype }) {
  const physicalSignal =
    Number(infoScores.attack || 0) +
    (hasTag(tags, "marksman") ? 6 : 0) +
    (hasTag(tags, "fighter") ? 4 : 0) +
    (hasTag(tags, "assassin") ? 3 : 0);
  const magicalSignal =
    Number(infoScores.magic || 0) +
    (hasTag(tags, "mage") ? 7 : 0) +
    (partype && partype !== "None" ? 1 : 0);

  if (Math.abs(physicalSignal - magicalSignal) <= 2) {
    return "hybrid";
  }

  return magicalSignal > physicalSignal ? "magic" : "physical";
}

function inferPowerCurve(slug, { tags, archetypes, roles }) {
  if (LATE_POWER_CHAMPIONS.has(slug) || hasArchetype(archetypes, "scaling")) {
    return "late";
  }

  if (EARLY_POWER_CHAMPIONS.has(slug)) {
    return "early";
  }

  if (
    hasRole(roles, "jungle") ||
    hasArchetype(archetypes, "pick") ||
    hasArchetype(archetypes, "burst")
  ) {
    return "mid";
  }

  if (hasTag(tags, "marksman") || hasTag(tags, "mage")) {
    return "late";
  }

  return "balanced";
}

function inferMobilityTier(slug, profile) {
  const { tags, archetypes, roles, attackType, stats } = profile;
  let score = 1.4;

  if (HIGH_MOBILITY_CHAMPIONS.has(slug)) score += 2;
  if (hasTag(tags, "assassin")) score += 1.3;
  if (hasArchetype(archetypes, "dive")) score += 0.9;
  if (hasArchetype(archetypes, "roam")) score += 0.8;
  if (hasRole(roles, "jungle")) score += 0.4;
  if (Number(stats.movespeed || 0) >= 340) score += 0.35;
  if (attackType === "ranged" && hasArchetype(archetypes, "peel")) score += 0.2;

  return clampTier(score);
}

function inferDurabilityTier(slug, profile) {
  const { tags, archetypes, attackType, stats } = profile;
  let score = 1.2;

  if (hasTag(tags, "tank")) score += 2.2;
  if (hasTag(tags, "fighter")) score += 1.2;
  if (hasArchetype(archetypes, "frontline")) score += 0.9;
  if (attackType === "melee") score += 0.35;
  if (Number(stats.hp || 0) >= 620) score += 0.35;
  if (Number(stats.armor || 0) >= 36) score += 0.2;
  if (FRAGILE_CHAMPIONS.has(slug)) score -= 0.9;

  return clampTier(score);
}

function inferCrowdControlTier(slug, profile) {
  const { tags, archetypes } = profile;
  let score = 1.1;

  if (HEAVY_CC_CHAMPIONS.has(slug)) score += 2;
  if (hasTag(tags, "tank")) score += 0.9;
  if (hasTag(tags, "support")) score += 0.8;
  if (hasTag(tags, "mage")) score += 0.4;
  if (hasArchetype(archetypes, "control")) score += 0.8;
  if (hasArchetype(archetypes, "engage")) score += 0.6;
  if (hasArchetype(archetypes, "pick")) score += 0.7;

  return clampTier(score);
}

function inferWaveclearTier(slug, profile) {
  const { tags, archetypes, roles } = profile;
  let score = 1.3;

  if (HIGH_WAVECLEAR_CHAMPIONS.has(slug)) score += 2;
  if (hasTag(tags, "mage")) score += 1.1;
  if (hasTag(tags, "marksman")) score += 0.6;
  if (hasArchetype(archetypes, "control")) score += 0.6;
  if (hasArchetype(archetypes, "poke")) score += 0.6;
  if (hasRole(roles, "mid")) score += 0.3;
  if (hasRole(roles, "support") && !hasTag(tags, "mage")) score -= 0.6;

  return clampTier(score);
}

function inferEngageTier(profile) {
  const { tags, archetypes, roles } = profile;
  let score = 1;

  if (hasArchetype(archetypes, "engage")) score += 2.1;
  if (hasArchetype(archetypes, "dive")) score += 1.2;
  if (hasArchetype(archetypes, "pick")) score += 0.8;
  if (hasTag(tags, "tank")) score += 0.5;
  if (hasRole(roles, "support")) score += 0.4;

  return clampTier(score);
}

function inferUtilityTier(slug, profile) {
  const { tags, archetypes, roles } = profile;
  let score = 1;

  if (HIGH_UTILITY_CHAMPIONS.has(slug)) score += 2;
  if (hasTag(tags, "support")) score += 1.2;
  if (hasArchetype(archetypes, "utility")) score += 1;
  if (hasArchetype(archetypes, "peel")) score += 0.8;
  if (hasArchetype(archetypes, "control")) score += 0.4;
  if (hasRole(roles, "support")) score += 0.3;

  return clampTier(score);
}

function inferObjectiveTier(slug, profile) {
  const { tags, archetypes, roles } = profile;
  let score = 1.1;

  if (HIGH_OBJECTIVE_CHAMPIONS.has(slug)) score += 2;
  if (TEMPO_OBJECTIVE_CHAMPIONS.has(slug)) score += 1.4;
  if (hasTag(tags, "marksman")) score += 1.1;
  if (hasTag(tags, "fighter")) score += 0.7;
  if (hasArchetype(archetypes, "dps")) score += 0.8;
  if (hasArchetype(archetypes, "anti-tank")) score += 0.5;
  if (hasArchetype(archetypes, "split-push")) score += 0.5;
  if (hasRole(roles, "jungle")) score += 0.3;

  return clampTier(score);
}

function inferRoamTier(slug, profile) {
  const { archetypes, roles } = profile;
  let score = 1;

  if (HIGH_ROAM_CHAMPIONS.has(slug)) score += 2;
  if (hasRole(roles, "jungle")) score += 1.5;
  if (hasRole(roles, "support")) score += 0.7;
  if (hasArchetype(archetypes, "roam")) score += 0.8;
  if (hasArchetype(archetypes, "pick")) score += 0.5;
  if (hasArchetype(archetypes, "engage")) score += 0.5;

  return clampTier(score);
}

function describeTopTraits(metrics) {
  const traitEntries = [
    [metrics.engageTier, "reliable engage"],
    [metrics.durabilityTier, "frontline soak"],
    [metrics.mobilityTier, "flank access"],
    [metrics.crowdControlTier, "crowd control"],
    [metrics.waveclearTier, "lane priority"],
    [metrics.utilityTier, "team utility"],
    [metrics.objectiveTier, "objective burn"],
    [metrics.roamTier, "map tempo"],
  ]
    .sort((left, right) => right[0] - left[0])
    .slice(0, 2)
    .map((entry) => entry[1]);

  return dedupe(traitEntries);
}

function buildIdentitySummary(profile, metrics) {
  const primaryRole = humanizeRoles(profile.roles) || "Flex";
  const primaryArchetypes = profile.archetypes
    .slice(0, 2)
    .map(titleCase)
    .join(" / ");
  const topTraits = describeTopTraits(metrics);
  const powerWindow =
    metrics.powerCurve === "late"
      ? "peaks later into full fights"
      : metrics.powerCurve === "early"
        ? "looks to create tempo before the map slows down"
        : metrics.powerCurve === "mid"
          ? "hits hardest around first rotations and side-map skirmishes"
          : "stays useful across multiple game phases";

  return `${profile.name} is a ${primaryRole} ${metrics.damageProfile} damage ${primaryArchetypes || "macro"} champion that ${powerWindow} and brings ${topTraits.join(" plus ")}.`;
}

function buildStrengths(profile, metrics) {
  const strengths = [];

  if (metrics.engageTier >= 4) {
    strengths.push("Can give the draft a clean start button instead of waiting for mistakes.");
  }

  if (metrics.durabilityTier >= 4) {
    strengths.push("Absorbs first contact well and stabilizes front-to-back fights.");
  }

  if (metrics.mobilityTier >= 4) {
    strengths.push("Finds better side angles and punishes exposed carries quickly.");
  }

  if (metrics.crowdControlTier >= 4) {
    strengths.push("Offers reliable setup that makes allied follow-up easier.");
  }

  if (metrics.waveclearTier >= 4) {
    strengths.push("Controls waves cleanly and buys first move around objectives.");
  }

  if (metrics.utilityTier >= 4) {
    strengths.push("Adds peel or setup value even in slower, lower-econ game states.");
  }

  if (metrics.objectiveTier >= 4) {
    strengths.push("Converts winning windows into towers, dragons, and heralds fast.");
  }

  if (metrics.powerCurve === "late") {
    strengths.push("Keeps scaling after the first major item cycle and punishes stalled games.");
  }

  if (metrics.powerCurve === "early") {
    strengths.push("Can pressure the map before full teamfight setups are online.");
  }

  if (strengths.length < 3 && hasArchetype(profile.archetypes, "split-push")) {
    strengths.push("Forces side-lane answers and stretches enemy positioning.");
  }

  return dedupe(strengths).slice(0, 3);
}

function buildWeaknesses(profile, metrics) {
  const weaknesses = [];

  if (metrics.durabilityTier <= 2) {
    weaknesses.push("Gets punished hard if caught first without vision or spacing.");
  }

  if (metrics.mobilityTier <= 2) {
    weaknesses.push("Bad pathing is costly because it has fewer ways to reset positioning.");
  }

  if (metrics.waveclearTier <= 2) {
    weaknesses.push("Can lose wave control and arrive second to key map turns.");
  }

  if (metrics.engageTier <= 2) {
    weaknesses.push("Usually prefers allied setup because it cannot force fights alone.");
  }

  if (metrics.crowdControlTier <= 2) {
    weaknesses.push("Has limited lockdown, so clean mechanics matter more than raw setup.");
  }

  if (metrics.powerCurve === "early") {
    weaknesses.push("Needs early tempo conversion or the pick flattens out later.");
  }

  if (metrics.powerCurve === "late") {
    weaknesses.push("Requires patience through first resets before full value shows.");
  }

  if (Number(profile.difficulty || 0) >= 8) {
    weaknesses.push("Execution tax is high and missed windows are expensive.");
  }

  return dedupe(weaknesses).slice(0, 3);
}

function applyCuratedMetricOverrides(slug, profile, metrics) {
  if (!hasRole(profile.roles, "jungle")) {
    return metrics;
  }

  const override = CURATED_JUNGLE_METRIC_OVERRIDES[slug];

  if (!override) {
    return metrics;
  }

  return {
    ...metrics,
    damageProfile: override.damageProfile || metrics.damageProfile,
    objectiveTier: override.objectiveTier ?? metrics.objectiveTier,
  };
}

export function resolveChampionStrategyProfile(profile) {
  const slug = normalizeSlug(profile.slug);
  const damageProfile = inferDamageProfile(profile);
  const powerCurve = inferPowerCurve(slug, profile);
  const mobilityTier = inferMobilityTier(slug, profile);
  const durabilityTier = inferDurabilityTier(slug, profile);
  const crowdControlTier = inferCrowdControlTier(slug, profile);
  const waveclearTier = inferWaveclearTier(slug, profile);
  const engageTier = inferEngageTier(profile);
  const utilityTier = inferUtilityTier(slug, profile);
  const objectiveTier = inferObjectiveTier(slug, profile);
  const roamTier = inferRoamTier(slug, profile);
  const metrics = {
    damageProfile,
    powerCurve,
    mobilityTier,
    durabilityTier,
    crowdControlTier,
    waveclearTier,
    engageTier,
    utilityTier,
    objectiveTier,
    roamTier,
  };
  const resolvedMetrics = applyCuratedMetricOverrides(slug, profile, metrics);

  return {
    damageProfile: resolvedMetrics.damageProfile,
    powerCurve: resolvedMetrics.powerCurve,
    mobilityTier: resolvedMetrics.mobilityTier,
    durabilityTier: resolvedMetrics.durabilityTier,
    crowdControlTier: resolvedMetrics.crowdControlTier,
    waveclearTier: resolvedMetrics.waveclearTier,
    engageTier: resolvedMetrics.engageTier,
    utilityTier: resolvedMetrics.utilityTier,
    objectiveTier: resolvedMetrics.objectiveTier,
    roamTier: resolvedMetrics.roamTier,
    identitySummary: buildIdentitySummary(profile, resolvedMetrics),
    strengths: buildStrengths(profile, resolvedMetrics),
    weaknesses: buildWeaknesses(profile, resolvedMetrics),
  };
}
