import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import mysql from "mysql2/promise";

import leagueExtension from "../extensions/league/src/index.js";

const ROLE_ORDER = ["top", "jungle", "mid", "adc", "support"];
const DEFAULT_BASE_URL = "http://127.0.0.1:8056/league";
const SCENARIOS_PER_FAMILY = Number(process.env.LEAGUE_EVAL_SCENARIOS_PER_FAMILY || 30);
const DEFAULT_ENV_PATH = resolve(process.cwd(), ".env");
const OFFLINE_PAGE_SIZE = 100;

function createRng(seed) {
  let state = seed >>> 0;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function parseEnvFile(filePath) {
  try {
    const raw = readFileSync(filePath, "utf8");
    const entries = {};

    for (const line of raw.split("\n")) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const separatorIndex = trimmed.indexOf("=");

      if (separatorIndex < 0) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      let value = trimmed.slice(separatorIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      entries[key] = value;
    }

    return entries;
  } catch {
    return {};
  }
}

function normalizeName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function sample(values, rng) {
  return values[Math.floor(rng() * values.length)];
}

function sampleMany(values, count, rng) {
  const pool = [...values];
  const selected = [];

  while (selected.length < count && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    selected.push(pool.splice(index, 1)[0]);
  }

  return selected;
}

function hasArchetype(entity, archetype) {
  return (entity.archetypes || []).includes(archetype);
}

function hasAnyArchetype(entity, archetypes) {
  return archetypes.some((archetype) => hasArchetype(entity, archetype));
}

function matchesFilter(champion, filter) {
  if (filter.role && !(champion.roles || []).includes(filter.role)) {
    return false;
  }

  if (filter.primaryRole && champion.roles?.[0] !== filter.role) {
    return false;
  }

  if (
    filter.includeAnyArchetypes &&
    !hasAnyArchetype(champion, filter.includeAnyArchetypes)
  ) {
    return false;
  }

  if (
    filter.excludeArchetypes &&
    filter.excludeArchetypes.some((archetype) => hasArchetype(champion, archetype))
  ) {
    return false;
  }

  if (
    filter.damageProfiles &&
    !filter.damageProfiles.includes(champion.damageProfile)
  ) {
    return false;
  }

  if (filter.attackType && champion.attackType !== filter.attackType) {
    return false;
  }

  if (
    filter.minWaveclear != null &&
    Number(champion.waveclearTier || 0) < filter.minWaveclear
  ) {
    return false;
  }

  if (
    filter.maxWaveclear != null &&
    Number(champion.waveclearTier || 0) > filter.maxWaveclear
  ) {
    return false;
  }

  if (
    filter.minDurability != null &&
    Number(champion.durabilityTier || 0) < filter.minDurability
  ) {
    return false;
  }

  if (
    filter.maxDurability != null &&
    Number(champion.durabilityTier || 0) > filter.maxDurability
  ) {
    return false;
  }

  if (
    filter.minMobility != null &&
    Number(champion.mobilityTier || 0) < filter.minMobility
  ) {
    return false;
  }

  if (
    filter.maxMobility != null &&
    Number(champion.mobilityTier || 0) > filter.maxMobility
  ) {
    return false;
  }

  if (
    filter.minObjective != null &&
    Number(champion.objectiveTier || 0) < filter.minObjective
  ) {
    return false;
  }

  if (
    filter.minUtility != null &&
    Number(champion.utilityTier || 0) < filter.minUtility
  ) {
    return false;
  }

  if (
    filter.minCrowdControl != null &&
    Number(champion.crowdControlTier || 0) < filter.minCrowdControl
  ) {
    return false;
  }

  return true;
}

function pickChampion(champions, excludeSet, rng, filters) {
  const filterStages = Array.isArray(filters) ? filters : [filters];

  for (const filter of filterStages) {
    const pool = champions.filter(
      (champion) => !excludeSet.has(champion.slug) && matchesFilter(champion, filter)
    );

    if (pool.length > 0) {
      return sample(pool, rng);
    }
  }

  return null;
}

function defaultRoleFilters(role) {
  switch (role) {
    case "top":
      return [
        { role, primaryRole: true, minDurability: 2 },
        { role, minDurability: 1 },
      ];
    case "jungle":
      return [{ role, primaryRole: true }, { role }];
    case "mid":
      return [{ role, primaryRole: true }, { role }];
    case "adc":
      return [
        { role, primaryRole: true, damageProfiles: ["physical", "hybrid"] },
        { role, primaryRole: true },
        { role },
      ];
    case "support":
      return [{ role, primaryRole: true }, { role }];
    default:
      return [{ role }];
  }
}

function frontlineFilters(role) {
  return [
    {
      role,
      primaryRole: true,
      includeAnyArchetypes: ["frontline"],
      minDurability: 3,
    },
    {
      role,
      includeAnyArchetypes: ["frontline"],
      minDurability: 3,
    },
    { role, minDurability: 4 },
    ...defaultRoleFilters(role),
  ];
}

function nonFrontlineFilters(role) {
  return [
    {
      role,
      primaryRole: true,
      excludeArchetypes: ["frontline"],
      maxDurability: 3,
    },
    { role, excludeArchetypes: ["frontline"], maxDurability: 3 },
    ...defaultRoleFilters(role),
  ];
}

function physicalFilters(role) {
  return [
    {
      role,
      primaryRole: true,
      damageProfiles: ["physical"],
      excludeArchetypes: role === "support" ? ["poke"] : [],
    },
    { role, damageProfiles: ["physical", "hybrid"] },
    ...defaultRoleFilters(role),
  ];
}

function magicFilters(role) {
  return [
    { role, primaryRole: true, damageProfiles: ["magic"] },
    { role, damageProfiles: ["magic", "hybrid"] },
    ...defaultRoleFilters(role),
  ];
}

function pokeFilters(role) {
  return [
    {
      role,
      primaryRole: true,
      includeAnyArchetypes: ["poke", "control"],
      minWaveclear: role === "mid" ? 4 : undefined,
    },
    { role, includeAnyArchetypes: ["poke"] },
    ...defaultRoleFilters(role),
  ];
}

function diveFilters(role) {
  return [
    { role, primaryRole: true, includeAnyArchetypes: ["dive", "engage", "burst"] },
    { role, includeAnyArchetypes: ["dive", "engage", "burst"] },
    ...defaultRoleFilters(role),
  ];
}

function peelFilters(role) {
  return [
    { role, primaryRole: true, includeAnyArchetypes: ["peel", "utility", "frontline"] },
    { role, includeAnyArchetypes: ["peel", "utility", "frontline"] },
    ...defaultRoleFilters(role),
  ];
}

function waveclearFilters(role) {
  return [
    { role, primaryRole: true, minWaveclear: 4 },
    { role, minWaveclear: 4 },
    ...defaultRoleFilters(role),
  ];
}

function objectiveFilters(role) {
  return [
    { role, primaryRole: true, minObjective: 4 },
    { role, minObjective: 4 },
    ...defaultRoleFilters(role),
  ];
}

function squishyFilters(role) {
  return [
    {
      role,
      primaryRole: true,
      excludeArchetypes: ["frontline"],
      maxDurability: 3,
    },
    { role, excludeArchetypes: ["frontline"], maxDurability: 3 },
    ...defaultRoleFilters(role),
  ];
}

function buildSide(champions, roles, overrides, excludeSet, rng) {
  const picks = [];

  for (const role of roles) {
    const champion = pickChampion(
      champions,
      excludeSet,
      rng,
      overrides[role] || defaultRoleFilters(role)
    );

    if (!champion) {
      return null;
    }

    picks.push(champion);
    excludeSet.add(champion.slug);
  }

  return picks;
}

function buildScenarioShell(ctx, config) {
  const excludeSet = new Set();
  const alliedRoles = config.alliedRoles || ROLE_ORDER.filter((role) => role !== config.openRole);
  const enemyRoles =
    config.enemyRoles ||
    [config.openRole, ...sampleMany(ROLE_ORDER.filter((role) => role !== config.openRole), 3, ctx.rng)];
  const alliedPicks = buildSide(
    ctx.champions,
    alliedRoles,
    config.alliedOverrides || {},
    excludeSet,
    ctx.rng
  );

  if (!alliedPicks) {
    return null;
  }

  const enemyPicks = buildSide(
    ctx.champions,
    enemyRoles,
    config.enemyOverrides || {},
    excludeSet,
    ctx.rng
  );

  if (!enemyPicks) {
    return null;
  }

  return {
    id: `${config.familyId}-${ctx.index}`,
    familyId: config.familyId,
    familyLabel: config.familyLabel,
    description: config.description,
    expectationLabel: config.expectationLabel,
    role: config.openRole,
    alliedPicks,
    enemyPicks,
    alliedInput: alliedPicks.map((champion) => champion.slug),
    enemyInput: enemyPicks.map((champion) => champion.slug),
    matchRecommendation: config.matchRecommendation,
    passScenario: config.passScenario,
  };
}

function countMatches(recommendations, matcher) {
  return recommendations.filter(matcher).length;
}

function passWithTop3(recommendations, matcher, minimumHits = 1) {
  const topThree = recommendations.slice(0, 3);
  const hitCount = countMatches(topThree, matcher);
  return {
    hitCount,
    passed: hitCount >= minimumHits || Boolean(topThree[0] && matcher(topThree[0])),
  };
}

function frontlineMatcher(recommendation) {
  return hasAnyArchetype(recommendation, ["frontline"]);
}

function magicDamageMatcher(recommendation) {
  return ["magic", "hybrid"].includes(recommendation.damageProfile);
}

function physicalDamageMatcher(recommendation) {
  return ["physical", "hybrid"].includes(recommendation.damageProfile);
}

function antiTankMatcher(recommendation) {
  return hasAnyArchetype(recommendation, ["anti-tank", "dps", "scaling"]);
}

function antiDiveMatcher(recommendation) {
  return (
    hasAnyArchetype(recommendation, ["peel", "utility", "frontline"]) ||
    Number(recommendation.mobilityTier || 0) >= 4
  );
}

function antiPokeMatcher(recommendation) {
  return (
    hasAnyArchetype(recommendation, ["engage", "dive", "pick"]) ||
    Number(recommendation.mobilityTier || 0) >= 4
  );
}

function waveclearMatcher(recommendation) {
  return (
    Number(recommendation.waveclearTier || 0) >= 4 ||
    hasAnyArchetype(recommendation, ["control", "poke"])
  );
}

function objectiveMatcher(recommendation) {
  return (
    Number(recommendation.objectiveTier || 0) >= 4 ||
    (Number(recommendation.objectiveTier || 0) >= 3 &&
      hasAnyArchetype(recommendation, ["engage", "dive", "pick"]))
  );
}

function supportStructureMatcher(recommendation) {
  return hasAnyArchetype(recommendation, ["engage", "peel", "utility", "frontline"]);
}

function punishSquishyMatcher(recommendation) {
  return hasAnyArchetype(recommendation, ["pick", "burst", "dive"]);
}

function matchesAllowedNames(recommendation, allowedNames) {
  const normalizedRecommendationName = normalizeName(recommendation.name);
  const normalizedRecommendationSlug = normalizeName(recommendation.slug);
  const allowed = new Set(allowedNames.map(normalizeName));
  return (
    allowed.has(normalizedRecommendationName) || allowed.has(normalizedRecommendationSlug)
  );
}

const MANUAL_SCENARIO_TEMPLATES = [
  {
    id: "manual-adc-yasuo-allin",
    label: "Manual: ADC Yasuo All-In",
    description: "If Yasuo is explicitly locked bot with engage support, ADC suggestions should surface true anti-all-in carries.",
    role: "adc",
    alliedByRole: {
      top: "Ornn",
      jungle: "Sejuani",
      mid: "Orianna",
      support: "Rell",
    },
    enemyByRole: {
      top: "Renekton",
      jungle: "Viego",
      mid: "Sylas",
      adc: "Yasuo",
      support: "Alistar",
    },
    allowed: ["Xayah", "Nilah", "Sivir", "Ezreal"],
  },
  {
    id: "manual-anti-dive-adc",
    label: "Manual: Anti-Dive ADC",
    description: "Dive-heavy enemy comp should push ADC advice toward safer self-peel or escape-heavy marksmen.",
    role: "adc",
    allied: ["Ornn", "Sejuani", "Orianna", "Lulu"],
    enemy: ["Malphite", "Vi", "Akali", "Xayah", "Nautilus"],
    allowed: ["Xayah", "Sivir", "Ezreal"],
  },
  {
    id: "manual-anti-frontline-mid",
    label: "Manual: Anti-Frontline Mid",
    description: "Double-frontline enemy should pull mid toward higher sustained damage instead of pure utility.",
    role: "mid",
    allied: ["Renekton", "Jarvan IV", "Jhin", "Nautilus"],
    enemy: ["Sion", "Maokai", "Azir", "Smolder", "Braum"],
    allowed: ["Cassiopeia", "Corki", "Viktor", "Azir", "Orianna", "Hwei"],
  },
  {
    id: "manual-hypercarry-peel-support",
    label: "Manual: Hypercarry Peel Support",
    description: "When allied win condition is a scaling carry into dive, support should bias toward peel and protection.",
    role: "support",
    allied: ["K'Sante", "Sejuani", "Orianna", "Kog'Maw"],
    enemy: ["Camille", "Nocturne", "Sylas", "Kai'Sa", "Leona"],
    allowed: ["Lulu", "Janna", "Braum", "Thresh", "Milio"],
  },
  {
    id: "manual-poke-break-jungle",
    label: "Manual: Poke Break Jungle",
    description: "Heavy poke enemy shell should push jungle toward hard entry and reset denial.",
    role: "jungle",
    allied: ["Ornn", "Hwei", "Varus", "Rell"],
    enemy: ["Jayce", "Nidalee", "Xerath", "Caitlyn", "Karma"],
    allowed: ["Hecarim", "Nocturne", "Vi", "Zac", "Jarvan IV"],
  },
  {
    id: "manual-master-yi-counter-top",
    label: "Manual: Master Yi Counter Top",
    description: "When enemy jungle is Master Yi, top should be allowed to take a real side-fight answer instead of another greedy carry.",
    role: "top",
    alliedByRole: {
      jungle: "Sejuani",
      mid: "Orianna",
      adc: "Jinx",
      support: "Lulu",
    },
    enemyByRole: {
      jungle: "Master Yi",
      mid: "Yasuo",
      adc: "Xayah",
      support: "Rakan",
    },
    allowed: ["Jax", "Malphite", "Poppy"],
  },
  {
    id: "manual-frontline-top",
    label: "Manual: Frontline Top",
    description: "Fragile allied shell should not leave top lane on another selfish damage source.",
    role: "top",
    allied: ["Lillia", "Ahri", "Jhin", "Lulu"],
    enemy: ["Sejuani", "Galio", "Xayah", "Rakan"],
    allowed: ["Ornn", "K'Sante", "Sion", "Malphite", "Maokai"],
  },
  {
    id: "manual-need-magic-mid",
    label: "Manual: Need Magic Mid",
    description: "Physical-heavy allied core should move mid toward clean magic threat.",
    role: "mid",
    allied: ["Renekton", "Lee Sin", "Lucian", "Nautilus"],
    enemy: ["Ornn", "Vi", "Jinx", "Braum"],
    allowed: ["Orianna", "Syndra", "Viktor", "Hwei", "Azir"],
  },
  {
    id: "manual-pick-support",
    label: "Manual: Pick Support",
    description: "Squishy enemy backline with vision punish windows should pull support toward real catch tools.",
    role: "support",
    allied: ["Aatrox", "Wukong", "Ahri", "Jhin"],
    enemy: ["Graves", "Twisted Fate", "Ezreal", "Senna"],
    allowed: ["Nautilus", "Pyke", "Leona", "Thresh", "Blitzcrank"],
  },
  {
    id: "manual-objective-jungle",
    label: "Manual: Objective Jungle",
    description: "Lanes that can move first should convert the open jungle slot into stronger objective control.",
    role: "jungle",
    allied: ["Ornn", "Taliyah", "Xayah", "Rakan"],
    enemy: ["Gnar", "Syndra", "Jhin", "Braum"],
    allowed: ["Bel'Veth", "Jarvan IV", "Vi", "Hecarim", "Lillia"],
  },
];

const FAMILY_BUILDERS = [
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "need_frontline",
      familyLabel: "Need Frontline",
      description: "Allied draft is light on durable engage and wants a real front anchor.",
      expectationLabel: "Top recommendations should add frontline.",
      openRole: sample(["top", "jungle", "support"], ctx.rng),
      alliedOverrides: {
        top: nonFrontlineFilters("top"),
        jungle: nonFrontlineFilters("jungle"),
        mid: nonFrontlineFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: nonFrontlineFilters("support"),
      },
      enemyOverrides: {
        top: frontlineFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: frontlineMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, frontlineMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "need_magic_damage",
      familyLabel: "Need Magic Damage",
      description: "Allied draft already leans physical and should diversify damage.",
      expectationLabel: "Top recommendations should skew magic or hybrid.",
      openRole: sample(["mid", "jungle"], ctx.rng),
      alliedOverrides: {
        top: physicalFilters("top"),
        jungle: physicalFilters("jungle"),
        mid: physicalFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: physicalFilters("support"),
      },
      enemyOverrides: {
        top: frontlineFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: magicDamageMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, magicDamageMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "need_physical_damage",
      familyLabel: "Need Physical Damage",
      description: "Allied draft is too magic-heavy and needs better itemization pressure.",
      expectationLabel: "Top recommendations should skew physical or hybrid.",
      openRole: sample(["adc", "top"], ctx.rng),
      alliedOverrides: {
        top: magicFilters("top"),
        jungle: magicFilters("jungle"),
        mid: magicFilters("mid"),
        adc: magicFilters("adc"),
        support: magicFilters("support"),
      },
      enemyOverrides: {
        top: frontlineFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: physicalDamageMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, physicalDamageMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "vs_double_frontline",
      familyLabel: "Vs Double Frontline",
      description: "Enemy draft shows multiple durable frontliners and wants front-to-back fights.",
      expectationLabel: "Top recommendations should offer DPS, scaling, or anti-tank value.",
      openRole: sample(["top", "mid", "adc"], ctx.rng),
      alliedOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      enemyOverrides: {
        top: frontlineFilters("top"),
        jungle: frontlineFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: frontlineFilters("support"),
      },
      matchRecommendation: antiTankMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, antiTankMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "vs_dive",
      familyLabel: "Vs Dive",
      description: "Enemy draft is stacked with dive and burst and wants fast entries.",
      expectationLabel: "Top recommendations should improve peel, stability, or self-preservation.",
      openRole: sample(["mid", "adc", "support"], ctx.rng),
      alliedOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      enemyOverrides: {
        jungle: diveFilters("jungle"),
        mid: diveFilters("mid"),
        support: diveFilters("support"),
        top: diveFilters("top"),
        adc: defaultRoleFilters("adc"),
      },
      matchRecommendation: antiDiveMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, antiDiveMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "vs_poke",
      familyLabel: "Vs Poke",
      description: "Enemy draft wants to stall around long-range poke and waveclear.",
      expectationLabel: "Top recommendations should add engage, dive, or hard punish windows.",
      openRole: sample(["top", "jungle", "support"], ctx.rng),
      alliedOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      enemyOverrides: {
        mid: pokeFilters("mid"),
        adc: pokeFilters("adc"),
        support: pokeFilters("support"),
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
      },
      matchRecommendation: antiPokeMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, antiPokeMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "mid_waveclear_setup",
      familyLabel: "Mid Waveclear Setup",
      description: "Allied draft can skirmish but still needs a mid pick that stabilizes wave control.",
      expectationLabel: "Top recommendations should offer strong mid waveclear or control.",
      openRole: "mid",
      alliedOverrides: {
        top: nonFrontlineFilters("top"),
        jungle: diveFilters("jungle"),
        adc: defaultRoleFilters("adc"),
        support: peelFilters("support"),
      },
      enemyOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: waveclearMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, waveclearMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "jungle_objective_tempo",
      familyLabel: "Jungle Objective Tempo",
      description: "Allied lanes can move, so the open jungle slot should help convert tempo into objectives.",
      expectationLabel: "Top recommendations should show strong objective conversion.",
      openRole: "jungle",
      alliedOverrides: {
        top: frontlineFilters("top"),
        mid: waveclearFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: peelFilters("support"),
      },
      enemyOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: objectiveMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, objectiveMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "bot_lane_structure",
      familyLabel: "Bot Lane Structure",
      description: "An allied ADC is already locked and the support slot should add lane shape or protection.",
      expectationLabel: "Top recommendations should offer engage, peel, or utility.",
      openRole: "support",
      alliedOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
      },
      enemyOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      matchRecommendation: supportStructureMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, supportStructureMatcher, 2),
    }),
  (ctx) =>
    buildScenarioShell(ctx, {
      familyId: "punish_squishy",
      familyLabel: "Punish Squishy",
      description: "Enemy draft is light on durable bodies and can be punished by picks or fast dives.",
      expectationLabel: "Top recommendations should threaten squishy backliners.",
      openRole: sample(["mid", "jungle", "support"], ctx.rng),
      enemyRoles: ["jungle", "mid", "adc", "support"],
      alliedOverrides: {
        top: defaultRoleFilters("top"),
        jungle: defaultRoleFilters("jungle"),
        mid: defaultRoleFilters("mid"),
        adc: defaultRoleFilters("adc"),
        support: defaultRoleFilters("support"),
      },
      enemyOverrides: {
        jungle: squishyFilters("jungle"),
        mid: squishyFilters("mid"),
        adc: squishyFilters("adc"),
        support: squishyFilters("support"),
      },
      matchRecommendation: punishSquishyMatcher,
      passScenario: (recommendations) => passWithTop3(recommendations, punishSquishyMatcher, 2),
    }),
];

function resolveChampionReferences(championMap, references) {
  const picked = [];
  const used = new Set();

  for (const reference of references) {
    const champion = championMap.get(normalizeName(reference));

    if (!champion || used.has(champion.slug)) {
      return null;
    }

    picked.push(champion);
    used.add(champion.slug);
  }

  return picked;
}

function resolveRoleMappedReferences(championMap, references) {
  const picked = [];
  const used = new Set();
  const roleMap = {};

  for (const [role, reference] of Object.entries(references || {})) {
    const champion = championMap.get(normalizeName(reference));

    if (!champion || used.has(champion.slug)) {
      return null;
    }

    picked.push(champion);
    used.add(champion.slug);
    roleMap[role] = champion.slug;
  }

  return {
    roleMap,
    picks: picked,
  };
}

function buildManualScenarios(champions) {
  const championMap = new Map();

  for (const champion of champions) {
    championMap.set(normalizeName(champion.slug), champion);
    championMap.set(normalizeName(champion.name), champion);
  }

  return MANUAL_SCENARIO_TEMPLATES.map((template) => {
    const alliedResolved = template.alliedByRole
      ? resolveRoleMappedReferences(championMap, template.alliedByRole)
      : {
          roleMap: null,
          picks: resolveChampionReferences(championMap, template.allied),
        };
    const enemyResolved = template.enemyByRole
      ? resolveRoleMappedReferences(championMap, template.enemyByRole)
      : {
          roleMap: null,
          picks: resolveChampionReferences(championMap, template.enemy),
        };
    const alliedPicks = alliedResolved?.picks || null;
    const enemyPicks = enemyResolved?.picks || null;

    if (!alliedPicks || !enemyPicks) {
      return null;
    }

    return {
      id: template.id,
      familyId: "manual_targeted_review",
      familyLabel: "Manual Targeted Review",
      description: template.description,
      expectationLabel: `Top recommendations should include one of: ${template.allowed.join(", ")}.`,
      role: template.role,
      alliedPicks,
      enemyPicks,
      alliedInput: alliedResolved.roleMap || alliedPicks.map((champion) => champion.slug),
      enemyInput: enemyResolved.roleMap || enemyPicks.map((champion) => champion.slug),
      matchRecommendation: (recommendation) =>
        matchesAllowedNames(recommendation, template.allowed),
      passScenario: (recommendations) =>
        passWithTop3(
          recommendations,
          (recommendation) => matchesAllowedNames(recommendation, template.allowed),
          1
        ),
      manualLabel: template.label,
      allowed: template.allowed,
    };
  }).filter(Boolean);
}

function buildSqlFilter(filter) {
  const clauses = [];
  const params = [];

  for (const [field, condition] of Object.entries(filter || {})) {
    if (condition && typeof condition === "object" && "_eq" in condition) {
      clauses.push(`\`${field}\` = ?`);
      params.push(condition._eq === true ? 1 : condition._eq === false ? 0 : condition._eq);
    }
  }

  return {
    where: clauses.length > 0 ? ` WHERE ${clauses.join(" AND ")}` : "",
    params,
  };
}

function buildSqlSort(sort) {
  const entries = (Array.isArray(sort) ? sort : [sort]).filter(Boolean);

  if (entries.length === 0) {
    return "";
  }

  return ` ORDER BY ${entries
    .map((entry) => {
      const value = String(entry);
      return value.startsWith("-")
        ? `\`${value.slice(1)}\` DESC`
        : `\`${value}\` ASC`;
    })
    .join(", ")}`;
}

function createResponseCollector() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
}

function createHttpLeagueClient(apiBaseUrl) {
  return {
    transport: "http",
    bootstrap() {
      return fetchJson(`${apiBaseUrl}/bootstrap`, {
        method: "GET",
      });
    },
    pick(body) {
      return fetchJson(`${apiBaseUrl}/recommend/pick`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    game(body) {
      return fetchJson(`${apiBaseUrl}/recommend/game`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    async close() {},
  };
}

async function createOfflineLeagueClient() {
  const env = {
    ...parseEnvFile(DEFAULT_ENV_PATH),
    ...process.env,
  };
  const pool = mysql.createPool({
    host: env.DB_HOST || "127.0.0.1",
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || "root",
    password: env.DB_PASSWORD || "",
    database: env.DB_DATABASE || "leagueassistant",
    waitForConnections: true,
    connectionLimit: 4,
  });
  const [tableRows] = await pool.query("SHOW TABLES");
  const tableNames = tableRows.map((row) => Object.values(row)[0]);
  const routeHandlers = new Map();
  const router = {
    get(path, handler) {
      routeHandlers.set(`GET ${path}`, handler);
    },
    post(path, handler) {
      routeHandlers.set(`POST ${path}`, handler);
    },
  };

  class OfflineItemsService {
    constructor(collection) {
      this.collection = collection;
    }

    async readByQuery(query = {}) {
      const fields = Array.isArray(query.fields) && query.fields.length > 0
        ? query.fields.map((field) => `\`${field}\``).join(", ")
        : "*";
      const { where, params } = buildSqlFilter(query.filter || {});
      const sort = buildSqlSort(query.sort || []);
      const limit = Number(query.limit || OFFLINE_PAGE_SIZE);
      const page = Number(query.page || 1);
      const offset = Math.max(0, page - 1) * limit;
      const sql = `SELECT ${fields} FROM \`${this.collection}\`${where}${sort} LIMIT ? OFFSET ?`;
      const [rows] = await pool.query(sql, [...params, limit, offset]);
      return rows;
    }
  }

  leagueExtension.handler(router, {
    services: {
      ItemsService: OfflineItemsService,
    },
    getSchema: async () => ({
      collections: tableNames,
    }),
    env,
    logger: {
      info() {},
      warn() {},
      error() {},
    },
  });

  async function call(method, path, body = {}) {
    const handler = routeHandlers.get(`${method} ${path}`);

    if (!handler) {
      throw new Error(`Offline route ${method} ${path} is not registered.`);
    }

    const response = createResponseCollector();
    await handler({ body }, response);

    if (response.statusCode >= 400) {
      throw new Error(
        response.payload?.details ||
          response.payload?.error ||
          `Offline route ${method} ${path} failed.`
      );
    }

    return response.payload;
  }

  return {
    transport: "offline-db",
    bootstrap() {
      return call("GET", "/bootstrap");
    },
    pick(body) {
      return call("POST", "/recommend/pick", body);
    },
    game(body) {
      return call("POST", "/recommend/game", body);
    },
    async close() {
      await pool.end();
    },
  };
}

async function createLeagueClient(apiBaseUrl) {
  const preferredTransport = String(process.env.LEAGUE_EVAL_TRANSPORT || "auto").toLowerCase();

  if (preferredTransport === "offline-db") {
    return createOfflineLeagueClient();
  }

  const httpClient = createHttpLeagueClient(apiBaseUrl);

  if (preferredTransport === "http") {
    return httpClient;
  }

  try {
    await httpClient.bootstrap();
    return httpClient;
  } catch {
    return createOfflineLeagueClient();
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(options.headers || {}),
    },
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${JSON.stringify(payload)}`);
  }

  return payload;
}

async function buildScenarioSet(champions) {
  const scenarios = [];

  for (let familyIndex = 0; familyIndex < FAMILY_BUILDERS.length; familyIndex += 1) {
    const builder = FAMILY_BUILDERS[familyIndex];

    for (let index = 0; index < SCENARIOS_PER_FAMILY; index += 1) {
      let scenario = null;
      let attempt = 0;

      while (!scenario && attempt < 40) {
        const seed = familyIndex * 1000 + index * 37 + attempt + 1;
        scenario = builder({
          champions,
          index,
          rng: createRng(seed),
        });
        attempt += 1;
      }

      if (!scenario) {
        throw new Error(
          `Failed to build scenario for family ${familyIndex + 1} after multiple attempts.`
        );
      }

      scenarios.push(scenario);
    }
  }

  return [...scenarios, ...buildManualScenarios(champions)];
}

function serializeRecommendation(recommendation) {
  return {
    slug: recommendation.slug,
    name: recommendation.name,
    score: recommendation.score,
    confidence: recommendation.confidence,
    riskLevel: recommendation.riskLevel,
    archetypes: recommendation.archetypes,
    damageProfile: recommendation.damageProfile,
  };
}

function serializeModePick(modePick) {
  if (!modePick) {
    return null;
  }

  return {
    mode: modePick.mode,
    slug: modePick.slug,
    name: modePick.name,
    score: modePick.score,
    treeScore: modePick.treeScore,
    futureRisk: modePick.futureRisk,
    confidence: modePick.confidence,
    damageProfile: modePick.damageProfile,
    archetypes: modePick.archetypes,
  };
}

function buildGamePayloadFromScenario(scenario, championSlug) {
  if (scenario.alliedInput && !Array.isArray(scenario.alliedInput)) {
    return {
      role: scenario.role,
      alliedPicks: {
        ...scenario.alliedInput,
        [scenario.role]: championSlug,
      },
      enemyPicks: scenario.enemyInput,
      championSlug,
    };
  }

  return {
    role: scenario.role,
    alliedPicks: [...scenario.alliedPicks.map((champion) => champion.slug), championSlug],
    enemyPicks: scenario.enemyPicks.map((champion) => champion.slug),
    championSlug,
  };
}

function buildPickPayloadFromScenario(scenario) {
  return {
    role: scenario.role,
    alliedPicks: scenario.alliedInput || scenario.alliedPicks.map((champion) => champion.slug),
    enemyPicks: scenario.enemyInput || scenario.enemyPicks.map((champion) => champion.slug),
  };
}

function summarizeGameGuideResult(payload, championSlug) {
  const guide = payload?.guide;

  if (!guide) {
    return {
      passed: false,
      score: 0,
      checks: {
        guideExists: false,
      },
    };
  }

  const checks = {
    guideExists: Boolean(guide),
    championMatches: guide.champion?.slug === championSlug,
    overview: Boolean(guide.overview),
    buildPath:
      (guide.starterItems?.length || 0) > 0 && (guide.coreItems?.length || 0) > 0,
    laneRules: (guide.laneRules?.length || 0) >= 1,
    executionChecklist: (guide.executionChecklist?.length || 0) >= 2,
    targetPriority: (guide.targetPriority?.length || 0) >= 1,
    failConditions: (guide.failConditions?.length || guide.riskNotes?.length || 0) >= 1,
    guideSelection: Boolean(guide.guideSelection?.label || guide.source),
    matchupSummary: Boolean(guide.matchupSummary),
  };
  const score = Object.values(checks).filter(Boolean).length;

  return {
    passed: score >= 8,
    score,
    checks,
    source: guide.source,
    champion: guide.champion,
  };
}

function summarizeScenarioResult(scenario, payload, gameEvaluation = null) {
  const topThree = payload.recommendations.slice(0, 3);
  const evaluation = scenario.passScenario(payload.recommendations);
  const expectedResponsePick = payload.recommendationModes?.expectedResponsePick || null;
  const modeEvaluation = expectedResponsePick
    ? scenario.passScenario([expectedResponsePick])
    : { passed: false, hitCount: 0 };
  const topRecommendation = topThree[0] || null;

  return {
    id: scenario.id,
    familyId: scenario.familyId,
    familyLabel: scenario.familyLabel,
    description: scenario.description,
    expectationLabel: scenario.expectationLabel,
    role: scenario.role,
    alliedPicks: scenario.alliedPicks.map((champion) => ({
      slug: champion.slug,
      name: champion.name,
    })),
    enemyPicks: scenario.enemyPicks.map((champion) => ({
      slug: champion.slug,
      name: champion.name,
    })),
    topRecommendation: topRecommendation ? serializeRecommendation(topRecommendation) : null,
    topThree: topThree.map(serializeRecommendation),
    recommendationModes: {
      safePick: serializeModePick(payload.recommendationModes?.safePick || null),
      ceilingPick: serializeModePick(payload.recommendationModes?.ceilingPick || null),
      expectedResponsePick: serializeModePick(expectedResponsePick),
    },
    draftSimulation: payload.draftSimulation || null,
    laneOpponent: payload.laneOpponent,
    laneReadConfidence: payload.laneReadConfidence,
    passed: evaluation.passed,
    hitCount: evaluation.hitCount,
    modePassed: modeEvaluation.passed,
    modeHitCount: modeEvaluation.hitCount,
    gamePassed: gameEvaluation?.passed || false,
    gameScore: gameEvaluation?.score || 0,
    gameChecks: gameEvaluation?.checks || {},
    gameGuideSource: gameEvaluation?.source || null,
  };
}

function printSummary(report) {
  console.log("");
  console.log(`Patch: ${report.currentPatch}`);
  console.log(`Transport: ${report.transport}`);
  console.log(`Scenarios: ${report.overall.total}`);
  console.log(
    `Overall pass rate: ${report.overall.passed}/${report.overall.total} (${report.overall.passRate}%)`
  );
  console.log(
    `Expected-response mode pass rate: ${report.overall.modePassed}/${report.overall.total} (${report.overall.modePassRate}%)`
  );
  console.log(
    `Game-guide pass rate: ${report.overall.gamePassed}/${report.overall.total} (${report.overall.gamePassRate}%)`
  );
  console.log("");
  console.log("Family results:");

  for (const family of report.families) {
    console.log(
      `- ${family.label}: top ${family.passed}/${family.total} (${family.passRate}%), mode ${family.modePassed}/${family.total} (${family.modePassRate}%), game ${family.gamePassed}/${family.total} (${family.gamePassRate}%), avg top-1 confidence ${family.averageTopConfidence}`
    );
  }

  const failures = report.failures.slice(0, 8);

  if (failures.length > 0) {
    console.log("");
    console.log("Sample misses:");

    for (const failure of failures) {
      const allied = failure.alliedPicks.map((entry) => entry.name).join(", ");
      const enemy = failure.enemyPicks.map((entry) => entry.name).join(", ");
      const recommendations = failure.topThree.map((entry) => entry.name).join(", ");

      console.log(
        `- ${failure.familyLabel} [${failure.role}] | allies: ${allied} | enemies: ${enemy} | top-3: ${recommendations}`
      );
    }
  }

  const gameFailures = report.gameFailures.slice(0, 6);

  if (gameFailures.length > 0) {
    console.log("");
    console.log("Sample game-guide misses:");

    for (const failure of gameFailures) {
      console.log(
        `- ${failure.familyLabel} [${failure.role}] | top pick: ${failure.topRecommendation?.name || "n/a"} | game checks: ${JSON.stringify(failure.gameChecks)}`
      );
    }
  }
}

async function main() {
  const apiBaseUrl = String(process.env.LEAGUE_API_BASE_URL || DEFAULT_BASE_URL).replace(
    /\/$/,
    ""
  );
  const outputPath = resolve(
    process.env.LEAGUE_EVAL_OUTPUT ||
      resolve(process.cwd(), "reports/league-engine-evaluation.latest.json")
  );
  const client = await createLeagueClient(apiBaseUrl);

  try {
    const bootstrap = await client.bootstrap();
    const scenarios = await buildScenarioSet(bootstrap.champions);
    const results = [];

    for (const scenario of scenarios) {
      const payload = await client.pick({
        ...buildPickPayloadFromScenario(scenario),
      });
      const topRecommendation = payload.recommendations[0] || null;
      const gameEvaluation = topRecommendation
        ? summarizeGameGuideResult(
            await client.game(buildGamePayloadFromScenario(scenario, topRecommendation.slug)),
            topRecommendation.slug
          )
        : null;

      results.push(summarizeScenarioResult(scenario, payload, gameEvaluation));
    }

    const familyIds = [...new Set(results.map((result) => result.familyId))];
    const families = familyIds.map((familyId) => {
      const familyResults = results.filter((result) => result.familyId === familyId);
      const familyLabel = familyResults[0]?.familyLabel || familyId;
      const topConfidenceValues = familyResults
        .map((result) => result.topRecommendation?.confidence)
        .filter((value) => Number.isFinite(value));
      const passed = familyResults.filter((result) => result.passed).length;
      const modePassed = familyResults.filter((result) => result.modePassed).length;
      const gamePassed = familyResults.filter((result) => result.gamePassed).length;
      const averageTopConfidence =
        topConfidenceValues.length > 0
          ? Math.round(
              topConfidenceValues.reduce((total, value) => total + value, 0) /
                topConfidenceValues.length
            )
          : 0;

      return {
        id: familyId,
        label: familyLabel,
        total: familyResults.length,
        passed,
        modePassed,
        gamePassed,
        passRate:
          familyResults.length > 0
            ? Math.round((passed / familyResults.length) * 100)
            : 0,
        modePassRate:
          familyResults.length > 0
            ? Math.round((modePassed / familyResults.length) * 100)
            : 0,
        gamePassRate:
          familyResults.length > 0
            ? Math.round((gamePassed / familyResults.length) * 100)
            : 0,
        averageTopConfidence,
      };
    });
    const passed = results.filter((result) => result.passed).length;
    const modePassed = results.filter((result) => result.modePassed).length;
    const gamePassed = results.filter((result) => result.gamePassed).length;
    const report = {
      generatedAt: new Date().toISOString(),
      transport: client.transport,
      apiBaseUrl,
      currentPatch: bootstrap.currentPatch,
      overall: {
        total: results.length,
        passed,
        modePassed,
        gamePassed,
        passRate: results.length > 0 ? Math.round((passed / results.length) * 100) : 0,
        modePassRate:
          results.length > 0 ? Math.round((modePassed / results.length) * 100) : 0,
        gamePassRate:
          results.length > 0 ? Math.round((gamePassed / results.length) * 100) : 0,
      },
      families,
      failures: results.filter((result) => !result.passed),
      gameFailures: results.filter((result) => !result.gamePassed),
      manualScenarios: results.filter((result) => result.familyId === "manual_targeted_review"),
      scenarios: results,
    };

    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

    printSummary(report);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
