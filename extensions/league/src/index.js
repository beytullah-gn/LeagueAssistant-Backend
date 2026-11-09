import { createHmac, timingSafeEqual } from "node:crypto";

import {
  DEMO_CHAMPIONS,
  DEMO_GAME_GUIDES,
  DEMO_PAIR_SCORES,
  DEMO_PATCH_VERSION,
  DEMO_PICK_PROFILES,
} from "./demo-data.js";
import { CURATED_JUNGLE_ANTI_POKE } from "./curated-jungle-content.mjs";
import {
  CURATED_MID_ANTI_DIVE,
  CURATED_MID_ANTI_FRONTLINE,
  CURATED_MID_ANTI_FRONTLINE_BAIT,
  CURATED_MID_DIVE_BAIT,
  CURATED_MID_PUNISH_SQUISHY,
  CURATED_TOP_SELFISH_FRONTS,
  CURATED_TOP_ANTI_POKE,
  CURATED_TOP_TRUE_ANCHORS,
  CURATED_TOP_POKE_BAIT,
  getCuratedRoleProfileAdjustments,
} from "./curated-role-specialists.mjs";
import { evaluateCuratedCounterFit } from "./curated-counter-matchups.mjs";
import {
  buildSkillPlan,
  buildSkillOrderGuide,
} from "./curated-skill-orders.mjs";
import {
  buildItemPlan,
  buildLegacyItemLists,
} from "./curated-item-builds.mjs";
import {
  fetchChampionCatalog,
  fetchLatestVersionDescriptor,
  resolveSyncConfig,
} from "../../lol-version-sync/src/sync.js";

const JOB_NAME = "league-api";
const PAGE_SIZE = 100;
const CACHE_TTL_MS = 60 * 1000;
const ROLES = ["top", "jungle", "mid", "adc", "support"];
const DRAFT_TREE_BEAM_WIDTH = 8;
const DRAFT_TREE_BRANCH_WIDTH = 3;

let datasetCache = {
  expiresAt: 0,
  value: null,
};

function normalizeSlug(value) {
  if (!value) return "";
  return String(value).trim().toLowerCase();
}

function normalizeRole(value) {
  const normalized = normalizeSlug(value);
  return ROLES.includes(normalized) ? normalized : "mid";
}

function titleCase(value) {
  return String(value || "")
    .split("-")
    .map((entry) => entry.charAt(0).toUpperCase() + entry.slice(1))
    .join(" ");
}

function roleLabel(role) {
  return role === "adc" ? "ADC" : titleCase(role);
}

function splitCsv(value) {
  if (!value) return [];

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitMultiline(value) {
  if (!value) return [];

  return String(value)
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitFlexibleList(value) {
  if (!value) return [];

  return String(value)
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseJsonText(value, fallback) {
  if (!value) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function uniqueList(values) {
  return [...new Set(values.map(normalizeSlug).filter(Boolean))];
}

function normalizePickEntries(value) {
  const entries = [];

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (entry && typeof entry === "object") {
        const slug = normalizeSlug(entry.slug || entry.value || entry.championSlug);
        const role = entry.role ? normalizeRole(entry.role) : null;

        if (slug) {
          entries.push({ slug, role });
        }
      } else {
        const slug = normalizeSlug(entry);

        if (slug) {
          entries.push({ slug, role: null });
        }
      }
    }
  } else if (value && typeof value === "object") {
    for (const [key, rawValue] of Object.entries(value)) {
      const slug = normalizeSlug(rawValue);
      const role = ROLES.includes(normalizeRole(key)) ? normalizeRole(key) : null;

      if (slug) {
        entries.push({ slug, role });
      }
    }
  } else if (value) {
    const slug = normalizeSlug(value);

    if (slug) {
      entries.push({ slug, role: null });
    }
  }

  const deduped = new Map();

  for (const entry of entries) {
    const existing = deduped.get(entry.slug);

    if (!existing || (!existing.role && entry.role)) {
      deduped.set(entry.slug, entry);
    }
  }

  return [...deduped.values()];
}

function buildLockedRoleMap(entries) {
  return new Map(entries.filter((entry) => entry.role).map((entry) => [entry.slug, entry.role]));
}

function normalizePickInput(value) {
  return uniqueList(normalizePickEntries(value).map((entry) => entry.slug));
}

function patchMatches(recordPatch, currentPatch) {
  if (!recordPatch) return true;
  if (!currentPatch) return true;
  return recordPatch === currentPatch;
}

function toChampionModel(item) {
  return {
    slug: normalizeSlug(item.slug),
    name: item.name,
    title: item.title || "",
    roles: splitCsv(item.roles_csv),
    archetypes: splitCsv(item.archetypes_csv),
    attackType: item.attack_type || "",
    difficulty: item.difficulty ?? null,
    accentColor: item.accent_color || "#355f52",
    lookupTerms: splitMultiline(item.lookup_terms),
    portraitUrl: item.portrait_url || "",
    splashUrl: item.splash_url || "",
    shortBio: item.short_bio || "",
    isActive: item.is_active !== false,
    riotId: item.riot_id || "",
    riotKey: item.riot_key || "",
    patchVersion: item.patch_version || null,
    tags: splitCsv(item.tags_csv).map(normalizeSlug),
    partype: item.partype || "",
    lore: item.lore || "",
    allyTips: splitMultiline(item.ally_tips),
    enemyTips: splitMultiline(item.enemy_tips),
    infoScores: {
      attack: Number(item.info_attack ?? 0),
      defense: Number(item.info_defense ?? 0),
      magic: Number(item.info_magic ?? 0),
    },
    stats: parseJsonText(item.stats_json, {}),
    passive: {
      name: item.passive_name || "",
      description: item.passive_description || "",
      imageUrl: item.passive_image_url || "",
    },
    spells: parseJsonText(item.spells_json, []),
    skins: parseJsonText(item.skins_json, []),
    damageProfile: item.damage_profile || "",
    powerCurve: item.power_curve || "balanced",
    mobilityTier: Number(item.mobility_tier ?? 0),
    durabilityTier: Number(item.durability_tier ?? 0),
    crowdControlTier: Number(item.crowd_control_tier ?? 0),
    waveclearTier: Number(item.waveclear_tier ?? 0),
    engageTier: Number(item.engage_tier ?? 0),
    utilityTier: Number(item.utility_tier ?? 0),
    objectiveTier: Number(item.objective_tier ?? 0),
    roamTier: Number(item.roam_tier ?? 0),
    identitySummary: item.identity_summary || "",
    strengths: splitMultiline(item.strengths_text),
    weaknesses: splitMultiline(item.weaknesses_text),
  };
}

function toProfileModel(item) {
  return {
    championSlug: normalizeSlug(item.champion_slug),
    role: normalizeRole(item.role),
    patchVersion: item.patch_version || null,
    priorityTier: item.priority_tier || "B",
    baseScore: Number(item.base_score ?? 50),
    blindScore: Number(item.blind_score ?? 0),
    strengths: splitFlexibleList(item.strengths),
    caution: item.caution || "",
    featuredReason: item.featured_reason || "",
  };
}

function toPairScoreModel(item) {
  return {
    subjectSlug: normalizeSlug(item.subject_slug),
    otherSlug: normalizeSlug(item.other_slug),
    relationType: item.relation_type === "enemy" ? "enemy" : "ally",
    role: item.role ? normalizeRole(item.role) : "any",
    patchVersion: item.patch_version || null,
    score: Number(item.score ?? 0),
    reason: item.reason || "",
  };
}

function toGuideModel(item) {
  return {
    championSlug: normalizeSlug(item.champion_slug),
    role: normalizeRole(item.role),
    enemySlug: normalizeSlug(item.enemy_slug),
    patchVersion: item.patch_version || null,
    overview: item.overview || "",
    starterItems: splitFlexibleList(item.starter_items),
    coreItems: splitFlexibleList(item.core_items),
    situationalItems: splitFlexibleList(item.situational_items),
    boots: splitFlexibleList(item.boots),
    skillOrder: splitFlexibleList(item.skill_order),
    lanePlan: item.lane_plan || "",
    midGamePlan: item.mid_game_plan || "",
    teamfightPlan: item.teamfight_plan || "",
    threatNotes: item.threat_notes || "",
  };
}

const ROLE_TAG_WEIGHTS = {
  top: {
    fighter: 16,
    tank: 18,
    mage: 5,
    assassin: 5,
    marksman: 1,
    support: 2,
  },
  jungle: {
    fighter: 12,
    tank: 8,
    mage: 6,
    assassin: 15,
    marksman: 2,
    support: 3,
  },
  mid: {
    fighter: 4,
    tank: 1,
    mage: 18,
    assassin: 16,
    marksman: 7,
    support: 4,
  },
  adc: {
    fighter: 1,
    tank: -2,
    mage: 5,
    assassin: 5,
    marksman: 20,
    support: 4,
  },
  support: {
    fighter: 1,
    tank: 11,
    mage: 8,
    assassin: 2,
    marksman: 4,
    support: 18,
  },
};

const ROLE_ARCHETYPE_WEIGHTS = {
  top: {
    frontline: 8,
    "split-push": 10,
    skirmish: 6,
    dive: 4,
    scaling: 4,
  },
  jungle: {
    roam: 10,
    skirmish: 6,
    engage: 7,
    pick: 6,
    dive: 8,
    utility: 3,
    frontline: 4,
    dps: 6,
    "anti-tank": 5,
    scaling: 3,
  },
  mid: {
    control: 8,
    burst: 10,
    poke: 8,
    pick: 5,
    scaling: 5,
  },
  adc: {
    dps: 12,
    scaling: 8,
    "anti-tank": 6,
    peel: 5,
    poke: 4,
  },
  support: {
    utility: 10,
    peel: 8,
    engage: 8,
    pick: 5,
    poke: 4,
    frontline: 5,
  },
};

function sumWeights(values, weightMap) {
  return values.reduce((total, value) => total + Number(weightMap[value] || 0), 0);
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function hasTag(champion, tag) {
  return champion.tags.includes(tag);
}

function hasArchetype(champion, archetype) {
  return champion.archetypes.includes(archetype);
}

function inferDamageProfile(champion) {
  const physicalSignal =
    Number(champion.infoScores.attack || 0) +
    (hasTag(champion, "marksman") ? 6 : 0) +
    (hasTag(champion, "fighter") ? 4 : 0) +
    (hasTag(champion, "assassin") ? 3 : 0);
  const magicalSignal =
    Number(champion.infoScores.magic || 0) +
    (hasTag(champion, "mage") ? 7 : 0) +
    (champion.partype && champion.partype !== "None" ? 1 : 0);

  if (Math.abs(physicalSignal - magicalSignal) <= 2) {
    return "hybrid";
  }

  return magicalSignal > physicalSignal ? "magic" : "physical";
}

function archetypeReason(archetype) {
  switch (archetype) {
    case "frontline":
      return "Adds a reliable front line and buys space for the rest of the draft.";
    case "skirmish":
      return "Thrives in extended trades and messy river fights.";
    case "control":
      return "Controls choke points and slows fights onto prepared terrain.";
    case "burst":
      return "Can delete exposed targets before full teamfights start.";
    case "dps":
      return "Provides sustained damage for longer fights and objectives.";
    case "utility":
      return "Brings setup, peel, or tempo tools that stabilize the composition.";
    case "roam":
      return "Moves first and helps convert early map tempo into objectives.";
    case "engage":
      return "Starts fights on demand and gives the comp a clear go button.";
    case "pick":
      return "Punishes face-checks and isolated targets between waves.";
    case "poke":
      return "Softens enemies before commit and pressures neutral setups.";
    case "peel":
      return "Helps carries survive dive windows and resets enemy entries.";
    case "split-push":
      return "Creates side-lane pressure that forces enemy responses.";
    case "anti-tank":
      return "Has the tools to keep frontliners from stonewalling fights.";
    case "scaling":
      return "Keeps gaining value as the game stretches past the first rotations.";
    case "dive":
      return "Follows engage windows cleanly and reaches backline carries.";
    default:
      return "";
  }
}

function buildProfileStrengths(champion, role) {
  const strengths = champion.archetypes
    .map(archetypeReason)
    .filter(Boolean)
    .slice(0, 3);

  if (strengths.length < 3 && role === "jungle") {
    strengths.push("Helps the team play faster around first herald and dragon setups.");
  }

  if (strengths.length < 3 && role === "support") {
    strengths.push("Adds clearer lane structure so your bot side can play on tempo.");
  }

  if (strengths.length < 3 && role === "mid") {
    strengths.push("Keeps the draft flexible between wave control, picks, and first move.");
  }

  return [...new Set(strengths)].slice(0, 3);
}

function buildFeaturedReason(champion, role) {
  const topArchetypes = champion.archetypes.slice(0, 2).join(" + ");

  if (topArchetypes) {
    return `${champion.name} fits ${role} because it adds ${topArchetypes} value without needing handcrafted matchup data.`;
  }

  return champion.shortBio || `${champion.name} brings a stable ${role} profile for this patch.`;
}

function buildProfileCaution(champion, role) {
  if (Number(champion.difficulty || 0) >= 8) {
    return "Execution heavy pick that only pays off with clean mechanics and timing.";
  }

  if (champion.attackType === "melee" && (role === "mid" || role === "adc")) {
    return "Short range makes punish windows harsher if the lane state turns against you.";
  }

  if (champion.attackType === "ranged" && role === "top") {
    return "Needs disciplined spacing or the side lane can become fragile after first base.";
  }

  if (hasArchetype(champion, "split-push")) {
    return "Requires side-lane discipline so you do not arrive late to the first decisive objective.";
  }

  return "Needs clean wave and vision timing to convert its strengths consistently.";
}

function scoreRoleFit(champion, role) {
  const tagScore = sumWeights(champion.tags, ROLE_TAG_WEIGHTS[role] || {});
  const archetypeScore = sumWeights(
    champion.archetypes,
    ROLE_ARCHETYPE_WEIGHTS[role] || {}
  );
  const attackTypeBonus =
    (role === "adc" && champion.attackType === "ranged" ? 10 : 0) +
    (role === "top" && champion.attackType === "melee" ? 6 : 0) +
    (role === "mid" && champion.attackType === "ranged" ? 4 : 0) +
    (role === "support" && champion.attackType === "ranged" ? 2 : 0);
  const mobilityBonus =
    role === "jungle"
      ? clamp(Math.round(Number(champion.stats.movespeed || 0) / 70), 0, 6)
      : 0;
  const infoScore =
    role === "top"
      ? Number(champion.infoScores.attack || 0) +
        Number(champion.infoScores.defense || 0) * 1.2
      : role === "jungle"
        ? Number(champion.infoScores.attack || 0) +
          Number(champion.infoScores.defense || 0) +
          Number(champion.infoScores.magic || 0) * 0.6
        : role === "mid"
          ? Number(champion.infoScores.magic || 0) * 1.4 +
            Number(champion.infoScores.attack || 0) * 0.5
          : role === "adc"
            ? Number(champion.infoScores.attack || 0) * 1.6 +
              Math.min(Number(champion.stats.attackrange || 0) / 100, 7)
            : Number(champion.infoScores.magic || 0) +
              Number(champion.infoScores.defense || 0) * 0.8;
  const difficultyPenalty = Math.max(0, Number(champion.difficulty || 0) - 6);

  return clamp(
    Math.round(40 + tagScore + archetypeScore + attackTypeBonus + mobilityBonus + infoScore - difficultyPenalty),
    45,
    92
  );
}

function buildBlindScore(champion, role) {
  let score = 44;

  if (hasArchetype(champion, "frontline")) score += 6;
  if (hasArchetype(champion, "control")) score += 4;
  if (hasArchetype(champion, "peel")) score += 4;
  if (champion.attackType === "ranged" && role !== "jungle") score += 2;
  if (role === "jungle" && Number(champion.objectiveTier || 0) >= 4) score += 3;
  if (Number(champion.difficulty || 0) >= 8) score -= 4;

  return clamp(score, 30, 70);
}

function buildGeneratedProfileForChampionRole(champion, role, currentPatch) {
  const roleAdjustment = getCuratedRoleProfileAdjustments(champion, role);
  const baseScore = clamp(
    scoreRoleFit(champion, role) + roleAdjustment.baseDelta,
    45,
    92
  );
  const blindScore = clamp(
    buildBlindScore(champion, role) + roleAdjustment.blindDelta,
    30,
    70
  );
  const priorityTier =
    baseScore >= 80
      ? "S"
      : baseScore >= 70
        ? "A"
        : baseScore >= 60
          ? "B"
          : "C";

  return {
    championSlug: champion.slug,
    role,
    patchVersion: champion.patchVersion || currentPatch,
    priorityTier,
    baseScore,
    blindScore,
    strengths: buildProfileStrengths(champion, role),
    caution: buildProfileCaution(champion, role),
    featuredReason: buildFeaturedReason(champion, role),
  };
}

function buildGeneratedProfiles(champions, currentPatch) {
  return champions.flatMap((champion) =>
    champion.roles.map((role) =>
      buildGeneratedProfileForChampionRole(champion, role, currentPatch)
    )
  );
}

function countArchetypes(champions, archetypes) {
  return champions.filter((champion) =>
    archetypes.some((archetype) => hasArchetype(champion, archetype))
  ).length;
}

function hasAnyArchetype(champion, archetypes) {
  return archetypes.some((archetype) => hasArchetype(champion, archetype));
}

const HYPERCARRY_MARKSMAN_SLUGS = new Set([
  "aphelios",
  "jinx",
  "kog-maw",
  "smolder",
  "twitch",
  "vayne",
  "zeri",
]);

const DEDICATED_PROTECT_SUPPORT_SLUGS = new Set([
  "braum",
  "janna",
  "karma",
  "lulu",
  "milio",
  "morgana",
  "nami",
  "rakan",
  "renata-glasc",
  "seraphine",
  "taric",
  "tahm-kench",
  "thresh",
  "yuumi",
  "zilean",
]);

const ELITE_PROTECT_SUPPORT_SLUGS = new Set([
  "braum",
  "janna",
  "lulu",
  "milio",
  "renata-glasc",
  "taric",
  "tahm-kench",
  "thresh",
  "yuumi",
  "zilean",
]);

function isHypercarryMarksman(champion) {
  if (!champion) {
    return false;
  }

  return (
    HYPERCARRY_MARKSMAN_SLUGS.has(champion.slug) ||
    (hasTag(champion, "marksman") &&
      hasAnyArchetype(champion, ["dps", "scaling", "peel"]))
  );
}

function isDedicatedProtectSupport(champion) {
  return champion ? DEDICATED_PROTECT_SUPPORT_SLUGS.has(champion.slug) : false;
}

function isEliteProtectSupport(champion) {
  return champion ? ELITE_PROTECT_SUPPORT_SLUGS.has(champion.slug) : false;
}

function providesReliableFrontline(champion) {
  return (
    hasAnyArchetype(champion, ["frontline"]) &&
    Number(champion.durabilityTier || 0) >= 4 &&
    (Number(champion.engageTier || 0) >= 3 ||
      Number(champion.crowdControlTier || 0) >= 4)
  );
}

function providesHardEngage(champion) {
  return (
    hasAnyArchetype(champion, ["engage", "pick"]) ||
    Number(champion.engageTier || 0) >= 4
  );
}

function providesRealPeel(champion, role) {
  return (
    (hasAnyArchetype(champion, ["frontline"]) &&
      Number(champion.durabilityTier || 0) >= 4 &&
      Number(champion.crowdControlTier || 0) >= 3) ||
    (hasAnyArchetype(champion, ["peel"]) &&
      Number(champion.utilityTier || 0) >= 4 &&
      Number(champion.crowdControlTier || 0) >= 4) ||
    (role === "support" &&
      Number(champion.utilityTier || 0) >= 4 &&
      Number(champion.crowdControlTier || 0) >= 4 &&
      (Number(champion.durabilityTier || 0) >= 2 ||
        Number(champion.engageTier || 0) >= 2) &&
      !hasAnyArchetype(champion, ["burst"]))
  );
}

function buildCompositionSnapshot(champions) {
  const damageProfiles = champions.map(inferDamageProfile);

  return {
    total: champions.length,
    frontline: countArchetypes(champions, ["frontline"]),
    engage: countArchetypes(champions, ["engage"]),
    pick: countArchetypes(champions, ["pick"]),
    dive: countArchetypes(champions, ["dive", "burst"]),
    engageAccess: countArchetypes(champions, ["engage", "pick", "dive"]),
    poke: countArchetypes(champions, ["poke"]),
    peel: countArchetypes(champions, ["peel", "utility", "frontline"]),
    antiTank: countArchetypes(champions, ["anti-tank", "dps", "scaling"]),
    waveclearAverage: averageMetric(champions, "waveclearTier"),
    durabilityAverage: averageMetric(champions, "durabilityTier"),
    engageAverage: averageMetric(champions, "engageTier"),
    utilityAverage: averageMetric(champions, "utilityTier"),
    objectiveAverage: averageMetric(champions, "objectiveTier"),
    mobilityAverage: averageMetric(champions, "mobilityTier"),
    crowdControlAverage: averageMetric(champions, "crowdControlTier"),
    physical: damageProfiles.filter((entry) => entry === "physical").length,
    magic: damageProfiles.filter((entry) => entry === "magic").length,
    hybrid: damageProfiles.filter((entry) => entry === "hybrid").length,
    squishy: champions.filter(
      (champion) =>
        !hasArchetype(champion, "frontline") && Number(champion.durabilityTier || 0) <= 2
    ).length,
  };
}

function inferLikelyLaneOpponent(role, enemyChampions) {
  const candidates = enemyChampions
    .filter((champion) => champion.roles.includes(role))
    .map((champion) => {
      const rolePriority =
        champion.roles[0] === role ? 5 : Math.max(1, 4 - champion.roles.indexOf(role));
      const laneScore =
        rolePriority * 10 +
        Number(champion.waveclearTier || 0) * 3 +
        Number(champion.mobilityTier || 0) * 2 +
        Number(champion.engageTier || 0) * 2 +
        Number(champion.utilityTier || 0);

      return {
        champion,
        laneScore,
      };
    })
    .sort((left, right) => right.laneScore - left.laneScore);

  return candidates[0]?.champion || null;
}

function describeLaneEdge(candidate, laneOpponent, role) {
  const reasons = [];
  let score = 0;

  if (!laneOpponent) {
    return {
      score,
      reasons,
      summary: "",
    };
  }

  if (
    candidate.attackType === "ranged" &&
    laneOpponent.attackType === "melee" &&
    role !== "jungle"
  ) {
    score += 4;
    reasons.push(`Can pressure ${laneOpponent.name}'s shorter range before all-ins are clean.`);
  }

  if (
    candidate.waveclearTier >= laneOpponent.waveclearTier + 2 &&
    role !== "support"
  ) {
    score += 4;
    reasons.push(`Should contest ${laneOpponent.name}'s wave tempo instead of always yielding first move.`);
  }

  if (
    candidate.mobilityTier >= laneOpponent.mobilityTier + 2 &&
    laneOpponent.engageTier >= 3
  ) {
    score += 3;
    reasons.push(`Has enough movement to avoid ${laneOpponent.name}'s heavier commit windows.`);
  }

  if (
    candidate.crowdControlTier >= 3 &&
    laneOpponent.mobilityTier <= 2 &&
    role !== "adc"
  ) {
    score += 3;
    reasons.push(`Can pin ${laneOpponent.name} down when jungle or support follow-up arrives.`);
  }

  if (
    laneOpponent.attackType === "ranged" &&
    candidate.attackType === "melee" &&
    role !== "jungle"
  ) {
    score -= 4;
    reasons.push(`${laneOpponent.name} can tax early spacing if you lose control of the wave.`);
  }

  if (laneOpponent.engageTier >= candidate.mobilityTier + 2 && role !== "top") {
    score -= 3;
    reasons.push(`${laneOpponent.name} has cleaner punish windows if you step too far without cover.`);
  }

  if (
    laneOpponent.waveclearTier >= candidate.waveclearTier + 2 &&
    role !== "support"
  ) {
    score -= 3;
    reasons.push(`${laneOpponent.name} can often move first if you do not answer the wave quickly.`);
  }

  const summary =
    score >= 4
      ? `${candidate.name} looks stable into ${laneOpponent.name} because it can contest the lane on its own terms.`
      : score <= -4
        ? `${candidate.name} has a harder lane into ${laneOpponent.name} and needs cleaner jungle or vision support.`
        : `${candidate.name} versus ${laneOpponent.name} looks playable, but the lane will depend on wave and cooldown discipline.`;

  return {
    score,
    reasons: [...new Set(reasons)].slice(0, 2),
    summary,
  };
}

function evaluateDraftFit(candidate, role, alliedChampions, enemyChampions) {
  const reasons = [];
  let score = 0;
  const allied = buildCompositionSnapshot(alliedChampions);
  const enemy = buildCompositionSnapshot(enemyChampions);
  const candidateDamage = inferDamageProfile(candidate);
  const candidateObjectiveSpecialist =
    Number(candidate.objectiveTier || 0) >= 4 ||
    (Number(candidate.objectiveTier || 0) >= 3 &&
      hasAnyArchetype(candidate, ["dps", "anti-tank", "skirmish"]));
  const candidateReliableFrontline = providesReliableFrontline(candidate);
  const candidateProvidesStart = providesHardEngage(candidate);
  const candidateRealPeel = providesRealPeel(candidate, role);
  const candidateTopTrueAnchor = role === "top" && CURATED_TOP_TRUE_ANCHORS.has(candidate.slug);
  const candidateTopSelfishFront = role === "top" && CURATED_TOP_SELFISH_FRONTS.has(candidate.slug);
  const candidatePreferredAntiFrontlineMid =
    role === "mid" && CURATED_MID_ANTI_FRONTLINE.has(candidate.slug);
  const candidateAntiFrontlineMidBait =
    role === "mid" && CURATED_MID_ANTI_FRONTLINE_BAIT.has(candidate.slug);
  const candidateHasFrontline = candidateReliableFrontline;
  const candidateHasEngage = hasAnyArchetype(candidate, ["engage", "pick", "dive"]);
  const candidateHasPeel = candidateRealPeel;
  const candidateHasAntiTank = hasAnyArchetype(candidate, [
    "anti-tank",
    "dps",
    "scaling",
  ]);
  const candidateBreaksPoke = hasAnyArchetype(candidate, ["engage", "dive", "pick"]);
  const candidateCanPunishSquishy = hasAnyArchetype(candidate, ["pick", "burst", "dive"]);
  const alliedHasAdc = alliedChampions.some(
    (champion) => champion.roles.includes("adc") || hasTag(champion, "marksman")
  );
  const alliedSupport = alliedChampions.find((champion) =>
    champion.roles.includes("support")
  );
  const alliedJungle = alliedChampions.find((champion) => champion.roles.includes("jungle"));
  const alliedMid = alliedChampions.find((champion) => champion.roles.includes("mid"));
  const alliedCarry = alliedChampions.find(
    (champion) => champion.roles.includes("adc") || hasTag(champion, "marksman")
  );
  const alliedCarryNeedsProtection = isHypercarryMarksman(alliedCarry);
  const alliedBacklineNeedsCover =
    (alliedCarry && Number(alliedCarry.mobilityTier || 0) <= 2) ||
    (alliedMid && Number(alliedMid.mobilityTier || 0) <= 2);
  const alliedNeedsTopAnchor =
    role === "top" &&
    allied.total >= 3 &&
    allied.frontline === 0 &&
    (allied.engageAccess === 0 || alliedBacklineNeedsCover);

  if (allied.frontline === 0 && candidateHasFrontline) {
    score += 8;
    reasons.push("Adds the frontline your current side is missing.");
  }

  if (allied.total >= 2 && allied.frontline === 0 && ["top", "jungle", "support"].includes(role) && !candidateHasFrontline) {
    score -= 5;
    reasons.push("Still leaves the comp without a dependable frontline anchor.");
  }

  if (allied.engageAccess === 0 && candidateHasEngage) {
    score += 7;
    reasons.push("Gives the comp a cleaner first action instead of waiting on enemy mistakes.");
  }

  if (allied.total >= 2 && allied.engageAccess === 0 && ["top", "jungle", "mid", "support"].includes(role) && !candidateHasEngage) {
    score -= 4;
    reasons.push("Does not solve the lack of reliable engage or pick access.");
  }

  if (alliedNeedsTopAnchor) {
    if (candidateTopTrueAnchor) {
      score += 12;
      reasons.push("Turns top lane into a true front-to-back anchor instead of another selfish damage slot.");
    } else if (candidateReliableFrontline && candidateProvidesStart) {
      score += 8;
      reasons.push("Turns top lane into the durable engage anchor your draft is still missing.");
    } else if (candidateReliableFrontline) {
      score += 2;
      reasons.push("Adds real durability from top side, but still leaves engage windows lighter than ideal.");
    } else if (candidateTopSelfishFront) {
      score -= 8;
      reasons.push("Still leans top lane toward selfish tempo instead of giving the draft a true front anchor.");
    } else {
      score -= 6;
      reasons.push("Top lane still does not become the true frontline anchor your draft needs.");
    }
  }

  if (allied.physical >= Math.max(2, allied.total - 1) && candidateDamage !== "physical") {
    score += 6;
    reasons.push("Balances the draft with more magic threat.");
  }

  if (allied.magic >= Math.max(2, allied.total - 1) && candidateDamage !== "magic") {
    score += 6;
    reasons.push("Breaks up an overly magic-heavy damage profile.");
  }

  if (allied.total >= 3 && allied.physical >= allied.total - 1 && candidateDamage === "physical") {
    score -= 5;
    reasons.push("Further overloads the draft into physical damage.");
  }

  if (allied.total >= 3 && allied.magic >= allied.total - 1 && candidateDamage === "magic") {
    score -= 5;
    reasons.push("Further overloads the draft into magic damage.");
  }

  if (
    role === "top" &&
    allied.total >= 3 &&
    allied.frontline === 0 &&
    allied.engageAccess === 0 &&
    candidateReliableFrontline &&
    candidateProvidesStart
  ) {
    score += 6;
    reasons.push("Fixes the missing frontline and first-action problem from top side even if damage mix stays imperfect.");
  }

  if (enemy.frontline >= 2 && candidateHasAntiTank) {
    score += 6;
    reasons.push("Has the sustained damage profile needed into heavier frontline.");
  }

  if (enemy.frontline >= 2 && !candidateHasAntiTank && role !== "support") {
    score -= 4;
    reasons.push("Does little to pressure a double-frontline enemy draft.");
  }

  if (enemy.dive >= 2 && candidateRealPeel) {
    score += 5;
    reasons.push("Improves how your draft absorbs dive-heavy enemy entries.");
  }

  if (enemy.dive >= 2 && !candidateRealPeel && ["mid", "adc", "support"].includes(role)) {
    score -= 4;
    reasons.push("Leaves your carries exposed into a dive-heavy enemy setup.");
  }

  if (enemy.dive >= 2 && role === "mid" && CURATED_MID_ANTI_DIVE.has(candidate.slug)) {
    score += 6;
    reasons.push("Gives mid lane a sturdier anti-dive profile so carries are not exposed on first contact.");
  }

  if (enemy.dive >= 2 && role === "mid" && CURATED_MID_DIVE_BAIT.has(candidate.slug)) {
    score -= 5;
    reasons.push("Can become too punishable once the enemy draft reaches your backline from multiple angles.");
  }

  if (enemy.poke >= 2 && candidateBreaksPoke) {
    score += role === "top" ? 5 : 4;
    reasons.push("Can break long-range poke setups before they fully reset.");
  }

  if (enemy.poke >= 2 && role === "top" && CURATED_TOP_ANTI_POKE.has(candidate.slug)) {
    score += 6;
    reasons.push("Has the right lane and fight profile to punish poke-heavy drafts from top side.");
  }

  if (enemy.poke >= 2 && role === "top" && CURATED_TOP_POKE_BAIT.has(candidate.slug)) {
    score -= 6;
    reasons.push("Gets taxed too hard by poke and wave control before top lane can really threaten back.");
  }

  if (enemy.poke >= 2 && role === "jungle" && CURATED_JUNGLE_ANTI_POKE.has(candidate.slug)) {
    score += 4;
    reasons.push("Gives jungle a cleaner route into poke-heavy setups before they reset fully.");
  }

  if (enemy.poke >= 2 && !candidateBreaksPoke && ["top", "jungle", "support"].includes(role)) {
    const pokePenalty =
      role === "top" &&
      candidate.attackType === "melee" &&
      Number(candidate.mobilityTier || 0) <= 2
        ? 5
        : 3;
    score -= pokePenalty;
    reasons.push(
      pokePenalty >= 5
        ? "Will often eat poke setups on the way in without a clean way to start the fight."
        : "Does not give the draft a clean answer into enemy poke and reset patterns."
    );
  }

  if (enemy.squishy >= 3 && candidateCanPunishSquishy) {
    score += 4;
    reasons.push("Punishes squishier enemy backliners when vision breaks.");
  }

  if (enemy.squishy >= 3 && role === "mid" && CURATED_MID_PUNISH_SQUISHY.has(candidate.slug)) {
    score += 5;
    reasons.push("Has the right mid-lane threat profile to collapse on squishier enemy carries.");
  }

  if (enemy.frontline >= 2 && role === "mid" && CURATED_MID_ANTI_FRONTLINE.has(candidate.slug)) {
    score += 7;
    reasons.push("Keeps higher DPS value into double-frontline drafts instead of flattening out after first cooldowns.");
  }

  if (enemy.frontline >= 2 && role === "mid" && candidateAntiFrontlineMidBait) {
    score -= 6;
    reasons.push("Brings control or burst, but not the reliable front-to-back damage this mid slot needs.");
  }

  if (
    enemy.frontline >= 2 &&
    role === "mid" &&
    !candidateHasAntiTank &&
    !candidatePreferredAntiFrontlineMid
  ) {
    score -= 5;
    reasons.push("Leaves the mid slot too cooldown-gated to chew through multiple enemy frontliners.");
  }

  if (
    enemy.frontline >= 2 &&
    role === "mid" &&
    hasAnyArchetype(candidate, ["split-push"])
  ) {
    score -= 5;
    reasons.push("Skews mid lane toward side-lane greed when this draft needs cleaner front-to-back damage.");
  }

  if (
    enemy.frontline >= 2 &&
    role === "mid" &&
    allied.engageAccess >= 2 &&
    allied.frontline >= 1 &&
    candidatePreferredAntiFrontlineMid
  ) {
    score += 4;
    reasons.push("Matches an engage-ready allied shell with a cleaner anti-frontline mid damage profile.");
  }

  if (allied.total >= 2 && allied.waveclearAverage < 2.7 && !["support", "jungle"].includes(role)) {
    if (candidate.waveclearTier >= 4) {
      score += 5;
      reasons.push("Stabilizes wave control so your side can move first more often.");
    } else if (candidate.waveclearTier <= 2) {
      score -= 4;
      reasons.push("Does not patch the current lack of reliable waveclear.");
    }
  }

  if (allied.total >= 2 && allied.objectiveAverage < 2.8 && ["jungle", "adc"].includes(role)) {
    if (candidateObjectiveSpecialist) {
      score += 4;
      reasons.push("Improves how the draft converts windows into dragons, heralds, or towers.");
    } else if (candidate.objectiveTier <= 2) {
      score -= 3;
      reasons.push("Adds limited objective pressure when your draft already struggles to convert leads.");
    }
  }

  if (
    role === "jungle" &&
    allied.total >= 3 &&
    allied.waveclearAverage >= 3.1
  ) {
    if (candidateObjectiveSpecialist) {
      score += Number(candidate.objectiveTier || 0) >= 4 ? 8 : 5;
      reasons.push("Matches your pushing lanes with faster dragon and herald conversion.");
    } else if (
      candidateHasEngage &&
      allied.frontline >= 1 &&
      allied.engageAccess >= 1
    ) {
      score -= 6;
      reasons.push("Adds another fight starter more than the draft's missing objective conversion.");
    } else if (candidate.objectiveTier <= 2 && allied.engageAccess >= 1) {
      score -= 4;
      reasons.push("Adds more engage than objective burn even though your lanes can already unlock the map.");
    }
  }

  if (
    role === "support" &&
    alliedHasAdc &&
    (candidateHasEngage || candidateHasPeel)
  ) {
    score += 4;
    reasons.push("Pairs cleanly with a bot-side carry and gives lane shape.");
  }

  if (
    role === "support" &&
    alliedHasAdc &&
    !candidateHasEngage &&
    !candidateHasPeel
  ) {
    score -= 4;
    reasons.push("Offers limited peel or engage value for a lane that already wants structure.");
  }

  if (role === "support" && alliedCarry && enemy.dive >= 2) {
    if (isEliteProtectSupport(candidate)) {
      score += alliedCarryNeedsProtection ? 14 : 9;
      reasons.push("Is an elite peel support and keeps the allied carry alive through layered dive windows.");
    } else if (isDedicatedProtectSupport(candidate)) {
      score += alliedCarryNeedsProtection ? 12 : 7;
      reasons.push("Is a true carry-protection support and fits a protect-the-carry fight pattern.");
    } else if (candidateRealPeel) {
      score += alliedCarryNeedsProtection ? 6 : 4;
      reasons.push("Protects the allied carry much better into layered dive and hard-entry windows.");
    } else if (hasAnyArchetype(candidate, ["poke", "burst"])) {
      score -= alliedCarryNeedsProtection ? 10 : 6;
      reasons.push("Adds damage, but leaves the allied carry too exposed into layered dive.");
    } else if (!candidateProvidesStart) {
      score -= 4;
      reasons.push("Does not bring enough peel or reset tools for the carry under dive pressure.");
    }
  }

  if (
    role === "support" &&
    alliedCarryNeedsProtection &&
    enemy.dive >= 2 &&
    !isEliteProtectSupport(candidate) &&
    hasAnyArchetype(candidate, ["pick", "poke", "burst"])
  ) {
    score -= 4;
    reasons.push("Wins some lane moments, but gives less reliable anti-dive cover than true peel supports.");
  }

  if (
    role === "support" &&
    alliedCarryNeedsProtection &&
    isDedicatedProtectSupport(candidate) &&
    !hasAnyArchetype(candidate, ["poke", "burst"])
  ) {
    score += 5;
    reasons.push("Fits a protect-the-carry game state better than another damage-oriented support.");
  }

  if (
    role === "adc" &&
    alliedChampions.some((champion) =>
      ["engage", "utility", "peel"].some((archetype) => hasArchetype(champion, archetype))
    )
  ) {
    score += 4;
    reasons.push("Already has the allied setup needed to enter fights on better timings.");
  }

  if (
    role === "mid" &&
    alliedJungle &&
    (alliedJungle.roamTier >= 4 || hasAnyArchetype(alliedJungle, ["engage", "pick", "dive"])) &&
    (candidate.waveclearTier >= 4 || candidate.crowdControlTier >= 3 || candidate.mobilityTier >= 4)
  ) {
    score += 4;
    reasons.push("Pairs well with allied jungle tempo and can convert first-move windows.");
  }

  if (
    role === "jungle" &&
    ((alliedMid && alliedMid.crowdControlTier >= 3) ||
      (alliedSupport && alliedSupport.utilityTier >= 3)) &&
    candidateHasEngage
  ) {
    score += 4;
    reasons.push("Has allied setup to turn ganks and river fights into reliable picks.");
  }

  return {
    score,
    reasons: [...new Set(reasons)].slice(0, 3),
  };
}

const ARCHETYPE_LABELS = {
  frontline: "front-to-back",
  skirmish: "skirmish-heavy",
  control: "zone control",
  burst: "burst pick",
  dps: "sustained DPS",
  utility: "utility",
  roam: "map tempo",
  engage: "hard engage",
  pick: "pick pressure",
  poke: "poke",
  peel: "carry protection",
  "split-push": "side-lane pressure",
  "anti-tank": "tank break",
  scaling: "late scaling",
  dive: "dive commit",
};

function countDamageProfile(champions, target) {
  return champions.filter((champion) => champion.damageProfile === target).length;
}

function averageMetric(champions, field) {
  if (champions.length === 0) {
    return 0;
  }

  return (
    champions.reduce((total, champion) => total + Number(champion[field] || 0), 0) /
    champions.length
  );
}

function pickTopArchetypes(champions) {
  const counts = new Map();

  for (const champion of champions) {
    for (const archetype of champion.archetypes) {
      counts.set(archetype, (counts.get(archetype) || 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([archetype]) => ARCHETYPE_LABELS[archetype] || titleCase(archetype));
}

function summarizeDraftBoard(role, alliedChampions, enemyChampions, laneOpponent) {
  const identity = [];
  const needs = [];
  const enemyPressures = [];
  const alliedDurability = averageMetric(alliedChampions, "durabilityTier");
  const alliedEngage = averageMetric(alliedChampions, "engageTier");
  const alliedUtility = averageMetric(alliedChampions, "utilityTier");
  const alliedWaveclear = averageMetric(alliedChampions, "waveclearTier");
  const enemyEngage = averageMetric(enemyChampions, "engageTier");
  const enemyWaveclear = averageMetric(enemyChampions, "waveclearTier");
  const enemyDurability = averageMetric(enemyChampions, "durabilityTier");
  const alliedPhysical = countDamageProfile(alliedChampions, "physical");
  const alliedMagic = countDamageProfile(alliedChampions, "magic");
  const topArchetypes = pickTopArchetypes(alliedChampions);

  if (topArchetypes.length > 0) {
    identity.push(`Current allied identity leans ${topArchetypes.join(" and ")}.`);
  } else {
    identity.push("Your side still has no clear identity because too few allied picks are locked.");
  }

  if (averageMetric(alliedChampions, "objectiveTier") >= 3.5) {
    identity.push("Your current side should convert won skirmishes into towers or neutral objectives quickly.");
  }

  if (averageMetric(alliedChampions, "roamTier") >= 3.5) {
    identity.push("Map tempo is already decent, so side moves and first arrivals are part of your win condition.");
  }

  if (
    countArchetypes(alliedChampions, ["frontline"]) === 0 ||
    (alliedChampions.length >= 2 && alliedDurability < 2.9)
  ) {
    needs.push("Your side still lacks a dependable frontline anchor.");
  }

  if (
    alliedChampions.length >= 2 &&
    alliedEngage < 2.8 &&
    countArchetypes(alliedChampions, ["engage", "pick"]) < 2
  ) {
    needs.push("You still need cleaner engage or pick access to start fights on your terms.");
  }

  if (alliedChampions.length >= 3 && alliedPhysical >= alliedChampions.length - 1) {
    needs.push("Damage profile is heavily physical; one real magic threat would improve draft balance.");
  }

  if (alliedChampions.length >= 3 && alliedMagic >= alliedChampions.length - 1) {
    needs.push("Damage profile is overly magic-heavy; a physical finisher would punish itemization better.");
  }

  if (role === "adc" && alliedChampions.length >= 2 && alliedUtility < 2.7) {
    needs.push("Carry protection is light, so peel or zone control would make later fights easier.");
  }

  if (role === "mid" && alliedChampions.length >= 2 && alliedWaveclear < 2.7) {
    needs.push("Wave control is still shaky, which can make first move around objectives harder.");
  }

  if (enemyChampions.length === 0) {
    enemyPressures.push("Enemy pressure will resolve once they reveal more of the draft.");
  } else {
    if (laneOpponent) {
      enemyPressures.push(
        `Likely ${roleLabel(role)} opponent is ${laneOpponent.name}, so lane-specific timing now matters more.`
      );
    }

    if (
      countArchetypes(enemyChampions, ["engage", "dive"]) >= 2 ||
      enemyEngage >= 3.4
    ) {
      enemyPressures.push("Enemy draft already threatens heavy dive or hard engage windows.");
    }

    if (
      countArchetypes(enemyChampions, ["frontline"]) >= 2 ||
      enemyDurability >= 3.5
    ) {
      enemyPressures.push("Enemy board can likely front-to-back through sturdy frontline pieces.");
    }

    if (countArchetypes(enemyChampions, ["poke"]) >= 2 || enemyWaveclear >= 3.5) {
      enemyPressures.push("Enemy comp can probably slow the map with poke and waveclear before forcing setups.");
    }
  }

  return {
    identity: identity.slice(0, 3),
    needs: needs.slice(0, 3),
    enemyPressures: enemyPressures.slice(0, 3),
  };
}

function buildGuideKit(champion) {
  return {
    passive: champion.passive?.name
      ? {
          name: champion.passive.name,
          imageUrl: champion.passive.imageUrl || "",
        }
      : null,
    spells: (champion.spells || [])
      .filter((spell) => ["Q", "W", "E", "R"].includes(String(spell.slot || "").toUpperCase()))
      .map((spell) => ({
        slot: String(spell.slot || "").toUpperCase(),
        name: spell.name || String(spell.slot || "").toUpperCase(),
        imageUrl: spell.imageUrl || "",
      })),
  };
}

function buildGeneratedItems(champion, role, currentPatch, draftContext = null) {
  const itemPlan = buildItemPlan(champion, role, currentPatch, null, draftContext);
  return {
    ...buildLegacyItemLists(itemPlan),
    itemPlan,
  };
}

function buildGeneratedOverview(champion, matchingRecommendation) {
  return (
    matchingRecommendation?.featuredReason ||
    champion.identitySummary ||
    champion.shortBio ||
    `${champion.name} should be played around the first clean window where its kit controls the pace of the fight.`
  );
}

function buildGeneratedLanePlan(champion, laneOpponent, matchupSummary) {
  if (matchupSummary) {
    return matchupSummary;
  }

  if (laneOpponent) {
    return `Respect ${laneOpponent.name}'s first real trade window, keep the wave in a playable spot, and only spend cooldowns when you can answer the return pattern.`;
  }

  return (
    champion.allyTips[0] ||
    champion.enemyTips[0] ||
    "Play the lane around your first reliable trade pattern and avoid taking coinflip damage before level spikes."
  );
}

function buildGeneratedMidGamePlan(champion) {
  if (hasArchetype(champion, "split-push")) {
    return "Push side waves with purpose, then move early enough that your side-lane pressure still converts into objective control.";
  }

  if (hasArchetype(champion, "pick")) {
    return "Slow the game around vision denial and look for catches before the map forces a front-to-back fight.";
  }

  return "Sync side waves with objective timers and arrive first so your draft chooses when the fight starts.";
}

function buildGeneratedTeamfightPlan(champion) {
  if (hasArchetype(champion, "frontline")) {
    return "Anchor the first contact, hold space for your damage dealers, and do not overspend cooldowns before follow-up is ready.";
  }

  if (hasArchetype(champion, "dive")) {
    return "Wait until enemy peel tools show, then commit with the first ally engage instead of entering alone.";
  }

  if (hasArchetype(champion, "poke")) {
    return "Chip fights before the real commit and only step into closer range once enemy health bars or cooldowns are already taxed.";
  }

  return "Use your first cooldown cycle to shape the fight, then reset around whichever target your composition can reach safely.";
}

function buildGeneratedThreatNotes(champion, matchingRecommendation) {
  return (
    champion.weaknesses[0] ||
    champion.enemyTips[0] ||
    matchingRecommendation?.caution ||
    "Respect the first enemy crowd-control chain and do not enter visionless space without allied follow-up."
  );
}

function createDemoDataset() {
  return {
    source: "demo",
    currentPatch: DEMO_PATCH_VERSION,
    champions: DEMO_CHAMPIONS.map(toChampionModel),
    profiles: DEMO_PICK_PROFILES.map(toProfileModel),
    pairScores: DEMO_PAIR_SCORES.map(toPairScoreModel),
    guides: DEMO_GAME_GUIDES.map(toGuideModel),
  };
}

function buildErrorPayload(error) {
  if (error instanceof Error) {
    return {
      message: error.message,
      stack: error.stack || error.message,
    };
  }

  return {
    message: String(error),
    stack: String(error),
  };
}

function isProductionEnvironment() {
  return process.env.NODE_ENV === "production";
}

function buildChampionSearchIndex(champion) {
  return [
    champion.name,
    champion.slug,
    champion.title,
    champion.shortBio,
    champion.identitySummary,
    ...champion.roles,
    ...champion.archetypes,
    ...champion.tags,
    ...champion.strengths,
    ...champion.weaknesses,
    ...champion.lookupTerms,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function createDatasetView(dataset) {
  const champions = dataset.champions
    .filter((champion) => champion.isActive)
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((champion) => ({
      ...champion,
      searchIndex: buildChampionSearchIndex(champion),
    }));
  const championMap = new Map(champions.map((champion) => [champion.slug, champion]));
  const profiles = dataset.profiles.filter((profile) =>
    championMap.has(profile.championSlug)
  );
  const profilesByRole = new Map(ROLES.map((role) => [role, []]));
  const pairScores = dataset.pairScores.filter(
    (pairScore) =>
      championMap.has(pairScore.subjectSlug) && championMap.has(pairScore.otherSlug)
  );
  const pairScoresBySubject = new Map();
  const guides = dataset.guides.filter((guide) => championMap.has(guide.championSlug));
  const guidesByChampionRole = new Map();

  for (const profile of profiles) {
    profilesByRole.get(profile.role)?.push(profile);
  }

  for (const pairScore of pairScores) {
    const entries = pairScoresBySubject.get(pairScore.subjectSlug) || [];
    entries.push(pairScore);
    pairScoresBySubject.set(pairScore.subjectSlug, entries);
  }

  for (const guide of guides) {
    const key = `${guide.championSlug}:${guide.role}`;
    const entries = guidesByChampionRole.get(key) || [];
    entries.push(guide);
    guidesByChampionRole.set(key, entries);
  }

  return {
    source: dataset.source,
    currentPatch: dataset.currentPatch,
    champions,
    championMap,
    profiles,
    profilesByRole,
    pairScores,
    pairScoresBySubject,
    guides,
    guidesByChampionRole,
  };
}

export default {
  id: "league",
  handler: (router, { services, getSchema, env, logger }) => {
    const { ItemsService } = services;
    const syncConfig = resolveSyncConfig(env);
    const accountability = {
      admin: true,
    };
    const leagueApiToken =
      String(env.LEAGUE_API_TOKEN || env.LEAGUE_DIRECTUS_TOKEN || "").trim() ||
      null;
    const shareTokenTtlDays = Math.max(
      1,
      Number(env.LEAGUE_SHARE_TOKEN_TTL_DAYS || 30)
    );
    const collectionAvailabilityCache = new Map();

    if (env.ADMIN_USER_ID) {
      accountability.id = env.ADMIN_USER_ID;
    }

    async function getItemsService(collection) {
      return new ItemsService(collection, {
        schema: await getSchema(),
        accountability,
      });
    }

    function buildErrorResponse(res, status, errorMessage, details) {
      const payload = {
        error: errorMessage,
      };

      if (!isProductionEnvironment()) {
        payload.details = details.message;
      }

      return res.status(status).json(payload);
    }

    function readBearerToken(req) {
      const authorizationHeader = req.headers?.authorization || "";

      if (!authorizationHeader.startsWith("Bearer ")) {
        return "";
      }

      return authorizationHeader.slice("Bearer ".length).trim();
    }

    function readLeagueApiToken(req) {
      const directHeader =
        req.get?.("x-league-api-token") ||
        req.headers?.["x-league-api-token"] ||
        req.headers?.["X-League-Api-Token"];

      if (typeof directHeader === "string" && directHeader.trim()) {
        return directHeader.trim();
      }

      if (Array.isArray(directHeader) && directHeader[0]) {
        return String(directHeader[0]).trim();
      }

      return readBearerToken(req);
    }

    function isLocalLoopbackRequest(req) {
      const forwardedFor = req.headers?.["x-forwarded-for"];
      const candidates = [
        req.ip,
        req.socket?.remoteAddress,
        req.connection?.remoteAddress,
        Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor,
      ]
        .filter(Boolean)
        .map((value) => String(value).trim());

      return candidates.some((value) =>
        ["127.0.0.1", "::1", "::ffff:127.0.0.1", "localhost"].includes(value)
      );
    }

    function authorizeLeagueRequest(req, res) {
      if (!isProductionEnvironment()) {
        return true;
      }

      if (!leagueApiToken) {
        return true;
      }

      const token = readLeagueApiToken(req);

      if (token && token === leagueApiToken) {
        return true;
      }

      res.status(401).json({
        error: "Unauthorized league API request.",
      });
      return false;
    }

    function schemaHasCollection(schema, collection) {
      if (!schema) {
        return false;
      }

      if (Array.isArray(schema.collections)) {
        return schema.collections.some(
          (entry) => entry === collection || entry?.collection === collection
        );
      }

      if (schema.collections && typeof schema.collections === "object") {
        return collection in schema.collections;
      }

      return collection in schema;
    }

    async function collectionExists(collection) {
      if (collectionAvailabilityCache.has(collection)) {
        return collectionAvailabilityCache.get(collection);
      }

      const exists = schemaHasCollection(await getSchema(), collection);
      collectionAvailabilityCache.set(collection, exists);
      return exists;
    }

    async function readCollection(collection, fields, filter = {}) {
      if (!(await collectionExists(collection))) {
        return [];
      }

      const service = await getItemsService(collection);
      const items = [];
      let page = 1;

      while (true) {
        const batch = await service.readByQuery({
          fields,
          filter,
          limit: PAGE_SIZE,
          page,
        });

        items.push(...batch);

        if (batch.length < PAGE_SIZE) {
          break;
        }

        page += 1;
      }

      return items;
    }

    async function readCurrentPatch() {
      if (!(await collectionExists("lol_patches"))) {
        return null;
      }

      const service = await getItemsService("lol_patches");
      const items = await service.readByQuery({
        fields: ["version"],
        filter: {
          is_current: {
            _eq: true,
          },
        },
        limit: 1,
        sort: ["-synced_at"],
      });

      return items[0]?.version || null;
    }

    async function buildRuntimeCatalogDataset(currentPatch) {
      try {
        const fallbackPatch =
          currentPatch ||
          (await fetchLatestVersionDescriptor(syncConfig)).version ||
          DEMO_PATCH_VERSION;
        const championModels = (
          await fetchChampionCatalog(fallbackPatch, syncConfig.timeoutMs)
        ).map(toChampionModel);

        return createDatasetView({
          source: "runtime-generated",
          currentPatch: fallbackPatch,
          champions: championModels,
          profiles: buildGeneratedProfiles(championModels, fallbackPatch),
          pairScores: [],
          guides: [],
        });
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.warn(
          `[${JOB_NAME}] runtime catalog fallback failed: ${details.message}. Falling back to bundled demo dataset.`
        );

        return createDatasetView(createDemoDataset());
      }
    }

    async function loadDataset() {
      if (datasetCache.value && datasetCache.expiresAt > Date.now()) {
        return datasetCache.value;
      }

      const currentPatch = (await readCurrentPatch()) || DEMO_PATCH_VERSION;
      const [champions, profiles, pairScores, guides] = await Promise.all([
        readCollection("champions", [
          "slug",
          "name",
          "title",
          "roles_csv",
          "archetypes_csv",
          "attack_type",
          "difficulty",
          "accent_color",
          "lookup_terms",
          "portrait_url",
          "splash_url",
          "short_bio",
          "is_active",
          "riot_id",
          "riot_key",
          "patch_version",
          "tags_csv",
          "partype",
          "lore",
          "ally_tips",
          "enemy_tips",
          "info_attack",
          "info_defense",
          "info_magic",
          "stats_json",
          "passive_name",
           "passive_description",
           "passive_image_url",
           "spells_json",
           "skins_json",
           "damage_profile",
           "power_curve",
           "mobility_tier",
           "durability_tier",
           "crowd_control_tier",
           "waveclear_tier",
           "engage_tier",
           "utility_tier",
           "objective_tier",
           "roam_tier",
           "identity_summary",
           "strengths_text",
           "weaknesses_text",
         ], {
           status: {
             _eq: "published",
          },
        }),
        readCollection("champion_pick_profiles", [
          "champion_slug",
          "role",
          "patch_version",
          "priority_tier",
          "base_score",
          "blind_score",
          "strengths",
          "caution",
          "featured_reason",
        ], {
          status: {
            _eq: "published",
          },
        }),
        readCollection("champion_pair_scores", [
          "subject_slug",
          "other_slug",
          "relation_type",
          "role",
          "patch_version",
          "score",
          "reason",
        ], {
          status: {
            _eq: "published",
          },
        }),
        readCollection("champion_game_guides", [
          "champion_slug",
          "role",
          "enemy_slug",
          "patch_version",
          "overview",
          "starter_items",
          "core_items",
          "situational_items",
          "boots",
          "skill_order",
          "lane_plan",
          "mid_game_plan",
          "teamfight_plan",
          "threat_notes",
        ], {
          status: {
            _eq: "published",
          },
        }),
      ]);

      let dataset;

      if (champions.length === 0) {
        dataset = await buildRuntimeCatalogDataset(
          currentPatch === DEMO_PATCH_VERSION ? null : currentPatch
        );
      } else {
        const championModels = champions.map(toChampionModel);

        dataset = createDatasetView({
          source:
            profiles.length > 0 && guides.length > 0 && pairScores.length > 0
              ? "directus"
              : "directus-generated",
          currentPatch,
          champions: championModels,
          profiles:
            profiles.length > 0
              ? profiles.map(toProfileModel)
              : buildGeneratedProfiles(championModels, currentPatch),
          pairScores: pairScores.map(toPairScoreModel),
          guides: guides.map(toGuideModel),
        });
      }

      datasetCache = {
        value: dataset,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };

      return dataset;
    }

    function buildBootstrap(dataset) {
      return {
        source: dataset.source,
        currentPatch: dataset.currentPatch,
        roles: ROLES,
        champions: dataset.champions.map((champion) => ({
          slug: champion.slug,
          name: champion.name,
          title: champion.title,
          roles: champion.roles,
          archetypes: champion.archetypes,
          attackType: champion.attackType,
          difficulty: champion.difficulty,
          accentColor: champion.accentColor,
          portraitUrl: champion.portraitUrl,
          splashUrl: champion.splashUrl,
           shortBio: champion.shortBio,
           tags: champion.tags,
           partype: champion.partype,
           passiveName: champion.passive.name,
           damageProfile: champion.damageProfile,
           powerCurve: champion.powerCurve,
           mobilityTier: champion.mobilityTier,
           durabilityTier: champion.durabilityTier,
           crowdControlTier: champion.crowdControlTier,
           waveclearTier: champion.waveclearTier,
           engageTier: champion.engageTier,
           utilityTier: champion.utilityTier,
           objectiveTier: champion.objectiveTier,
           roamTier: champion.roamTier,
           identitySummary: champion.identitySummary,
           strengths: champion.strengths,
           weaknesses: champion.weaknesses,
           searchIndex: champion.searchIndex,
         })),
       };
    }

    function serializeLaneOpponent(champion, role) {
      return champion
        ? {
            slug: champion.slug,
            name: champion.name,
            title: champion.title,
            portraitUrl: champion.portraitUrl,
            role,
          }
        : null;
    }

    function serializeAssignments(roleState) {
      return {
        certainty: roleState.certainty,
        picks: roleState.assignments.map((entry) => ({
          slug: entry.champion.slug,
          name: entry.champion.name,
          title: entry.champion.title,
          portraitUrl: entry.champion.portraitUrl,
          role: entry.role,
        })),
      };
    }

    function roleAssignmentScore(champion, role) {
      const declaredIndex = champion.roles.indexOf(role);
      const declaredBonus = declaredIndex === -1 ? -26 : 18 - declaredIndex * 4;
      const roleMetricBonus =
        role === "top"
          ? champion.durabilityTier * 2 + champion.engageTier + champion.waveclearTier
          : role === "jungle"
            ? champion.roamTier * 2 +
              champion.objectiveTier * 2 +
              champion.mobilityTier +
              champion.engageTier
            : role === "mid"
              ? champion.waveclearTier * 2 +
                champion.crowdControlTier +
                champion.mobilityTier +
                champion.utilityTier
              : role === "adc"
                ? champion.waveclearTier +
                  champion.objectiveTier +
                  (champion.attackType === "ranged" ? 8 : -8)
                : champion.utilityTier * 2 +
                  champion.crowdControlTier * 2 +
                  champion.engageTier;

      return Math.round(scoreRoleFit(champion, role) * 0.45) + declaredBonus + roleMetricBonus;
    }

    function assignTeamRoles(champions, lockedRoleMap = new Map()) {
      const orderedChampions = [...champions].sort(
        (left, right) =>
          left.roles.length - right.roles.length || left.name.localeCompare(right.name)
      );

      if (orderedChampions.length === 0) {
        return {
          assignments: [],
          assignmentMap: new Map(),
          certainty: 0,
        };
      }

      let bestResult = null;
      let secondBestScore = Number.NEGATIVE_INFINITY;

      function recurse(index, usedRoles, currentAssignments, currentScore) {
        if (index >= orderedChampions.length) {
          if (!bestResult || currentScore > bestResult.score) {
            if (bestResult) {
              secondBestScore = Math.max(secondBestScore, bestResult.score);
            }

            bestResult = {
              score: currentScore,
              assignments: [...currentAssignments],
            };
          } else {
            secondBestScore = Math.max(secondBestScore, currentScore);
          }

          return;
        }

        const champion = orderedChampions[index];
        const lockedRole = lockedRoleMap.get(champion.slug);
        const roleOptions = lockedRole ? [lockedRole] : ROLES;

        for (const nextRole of roleOptions) {
          if (usedRoles.has(nextRole)) continue;

          usedRoles.add(nextRole);
          currentAssignments.push({
            champion,
            role: nextRole,
          });

          recurse(
            index + 1,
            usedRoles,
            currentAssignments,
            currentScore + roleAssignmentScore(champion, nextRole)
          );

          currentAssignments.pop();
          usedRoles.delete(nextRole);
        }
      }

      recurse(0, new Set(), [], 0);

      const assignments = (bestResult?.assignments || []).sort(
        (left, right) => ROLES.indexOf(left.role) - ROLES.indexOf(right.role)
      );
      const certainty =
        secondBestScore === Number.NEGATIVE_INFINITY
          ? clamp(50 + assignments.length * 6, 50, 92)
          : clamp(48 + (bestResult.score - secondBestScore) * 4, 40, 95);

      return {
        assignments,
        assignmentMap: new Map(assignments.map((entry) => [entry.role, entry.champion])),
        certainty,
      };
    }

    function findOpenRoles(roleState) {
      const usedRoles = new Set(roleState.assignments.map((entry) => entry.role));
      return ROLES.filter((role) => !usedRoles.has(role));
    }

    function collectPairContributions(subjectSlug, role, alliedPicks, enemyPicks, dataset) {
      const relevantPairs = (dataset.pairScoresBySubject.get(subjectSlug) || []).filter(
        (pairScore) =>
          patchMatches(pairScore.patchVersion, dataset.currentPatch) &&
          (pairScore.role === "any" || pairScore.role === role)
      );

      const allyContributions = relevantPairs.filter(
        (pairScore) =>
          pairScore.relationType === "ally" && alliedPicks.includes(pairScore.otherSlug)
      );
      const enemyContributions = relevantPairs.filter(
        (pairScore) =>
          pairScore.relationType === "enemy" && enemyPicks.includes(pairScore.otherSlug)
      );

      return {
        allyContributions,
        enemyContributions,
        pairSum: [...allyContributions, ...enemyContributions].reduce(
          (total, entry) => total + entry.score,
          0
        ),
      };
    }

    function dedupeList(values, limit) {
      return [...new Set(values.filter(Boolean))].slice(0, limit);
    }

    function dedupeByKey(entries, keyBuilder) {
      const seen = new Set();
      const deduped = [];

      for (const entry of entries) {
        const key = keyBuilder(entry);

        if (seen.has(key)) {
          continue;
        }

        seen.add(key);
        deduped.push(entry);
      }

      return deduped;
    }

    function averageNumbers(values) {
      const filtered = values.filter((value) => Number.isFinite(value));

      if (filtered.length === 0) {
        return 0;
      }

      return filtered.reduce((total, value) => total + value, 0) / filtered.length;
    }

    function buildTeamStateQuality(alliedChampions, enemyChampions) {
      const allied = buildCompositionSnapshot(alliedChampions);
      const enemy = buildCompositionSnapshot(enemyChampions);
      const strengths = [];
      const weaknesses = [];
      let score = 50;

      if (allied.frontline > 0) {
        score += 6;
        strengths.push("Draft has at least one stable frontline anchor.");
      } else if (allied.total >= 2) {
        score -= 7;
        weaknesses.push("Draft still lacks a true frontline anchor.");
      }

      if (allied.engageAccess > 0) {
        score += 6;
        strengths.push("Draft can start fights on its own timing.");
      } else if (allied.total >= 2) {
        score -= 6;
        weaknesses.push("Draft still depends on enemy mistakes to start fights.");
      }

      if (
        allied.total >= 3 &&
        allied.physical >= allied.total - 1
      ) {
        score -= 5;
        weaknesses.push("Damage profile leans too physical.");
      } else if (
        allied.total >= 3 &&
        allied.magic >= allied.total - 1
      ) {
        score -= 5;
        weaknesses.push("Damage profile leans too magic-heavy.");
      } else if (allied.total >= 3) {
        score += 5;
        strengths.push("Damage profile is harder to itemize against.");
      }

      if (allied.waveclearAverage >= 3.2) {
        score += 5;
        strengths.push("Wave control is strong enough to contest first move.");
      } else if (allied.total >= 3) {
        score -= 4;
        weaknesses.push("Wave control can still break under pressure.");
      }

      if (allied.objectiveAverage >= 3.1) {
        score += 5;
        strengths.push("Team converts won space into towers or neutrals cleanly.");
      } else if (allied.total >= 3) {
        score -= 3;
        weaknesses.push("Lead conversion into objectives remains shaky.");
      }

      if (enemy.frontline >= 2) {
        if (allied.antiTank > 0) {
          score += 5;
          strengths.push("Draft has tools to chew through heavier frontline.");
        } else {
          score -= 5;
          weaknesses.push("Double-frontline enemy can still stonewall fights.");
        }
      }

      if (enemy.dive >= 2) {
        if (allied.peel > 0) {
          score += 5;
          strengths.push("Backline has some protection into dive.");
        } else {
          score -= 5;
          weaknesses.push("Enemy dive can still collapse on carries too easily.");
        }
      }

      if (enemy.poke >= 2) {
        if (allied.engageAccess > 0 || allied.mobilityAverage >= 3.2) {
          score += 4;
          strengths.push("Draft can punish poke setups before they fully reset.");
        } else {
          score -= 4;
          weaknesses.push("Enemy poke can slow the map without enough punishment.");
        }
      }

      if (enemy.squishy >= 3 && allied.engageAccess > 0) {
        score += 3;
        strengths.push("Draft can punish exposed squishy targets.");
      }

      return {
        score: clamp(Math.round(score), 20, 95),
        strengths: dedupeList(strengths, 4),
        weaknesses: dedupeList(weaknesses, 4),
        alliedSnapshot: allied,
        enemySnapshot: enemy,
      };
    }

    function isCarryTarget(champion) {
      return (
        champion.roles.includes("adc") ||
        hasTag(champion, "marksman") ||
        hasAnyArchetype(champion, ["dps", "scaling", "burst"])
      );
    }

    function isFragileChampion(champion) {
      return !hasArchetype(champion, "frontline") && Number(champion.durabilityTier || 0) <= 2;
    }

    function buildPatternSummary(champions) {
      const snapshot = buildCompositionSnapshot(champions);
      const archetypes = pickTopArchetypes(champions);

      if (snapshot.poke >= 2 && snapshot.waveclearAverage >= 3.2) {
        return {
          key: "poke-reset",
          label: "Poke Reset",
          summary: "This side wants to soften fights first, then control the map through waveclear and reset timing.",
          snapshot,
          archetypes,
        };
      }

      if (snapshot.engageAccess >= 2 && snapshot.dive >= 2) {
        return {
          key: "hard-engage",
          label: "Hard Engage",
          summary: "This side is strongest when it starts the fight first and layers fast follow-up onto the initial contact.",
          snapshot,
          archetypes,
        };
      }

      if (snapshot.frontline >= 2 && snapshot.antiTank > 0) {
        return {
          key: "front-to-back",
          label: "Front To Back",
          summary: "This side is comfortable in longer fights where frontliners buy time for sustained damage to take over.",
          snapshot,
          archetypes,
        };
      }

      if (snapshot.pick >= 2 || (snapshot.engageAccess >= 1 && snapshot.mobilityAverage >= 3.3)) {
        return {
          key: "pick-tempo",
          label: "Pick Tempo",
          summary: "This side gains value by catching targets between waves and turning one mistake into map control.",
          snapshot,
          archetypes,
        };
      }

      if (snapshot.objectiveAverage >= 3.3 && snapshot.waveclearAverage >= 3) {
        return {
          key: "tempo-objective",
          label: "Tempo Objective",
          summary: "This side wants first move around river and converts won space into dragons, heralds, or towers quickly.",
          snapshot,
          archetypes,
        };
      }

      return {
        key: "mixed",
        label: "Mixed Pattern",
        summary:
          archetypes.length > 0
            ? `This side currently mixes ${archetypes.join(" and ")} patterns depending on who gets first move.`
            : "This side still plays like a mixed draft because not enough picks have clearly specialized it yet.",
        snapshot,
        archetypes,
      };
    }

    function buildGuideSelectionMeta(mode, champion, laneOpponent) {
      if (mode === "exact-match" && laneOpponent) {
        return {
          mode,
          label: "Exact Matchup Memory",
          detail: `Loaded stored ${champion.name} into ${laneOpponent.name} guide memory for this lane.`,
        };
      }

      if (mode === "generic-guide") {
        return {
          mode,
          label: "Role Baseline",
          detail: `Using the authored ${champion.name} ${mode === "generic-guide" ? "role" : ""} baseline and layering live draft context on top.`,
        };
      }

      return {
        mode,
        label: "Generated Runtime Plan",
        detail: `No authored exact guide was available, so the plan is composed from live draft state, champion profile, and rule scoring.`,
      };
    }

    function buildFirstWindowPlan(champion, role, laneOpponent, alliedPattern, enemyPattern) {
      if (role === "jungle") {
        if (enemyPattern.key === "poke-reset") {
          return "Path toward lanes that can move first and hit river before the enemy draft fully establishes vision and range. Do not let the first neutral objective become a slow reset war.";
        }

        return "Play for the first lane that can move with you, then cash that tempo into crab, herald, or dragon instead of spending it on low-conversion hover time.";
      }

      if (
        laneOpponent &&
        champion.attackType === "ranged" &&
        laneOpponent.attackType === "melee" &&
        role !== "support"
      ) {
        return `Use the opening waves to tax ${laneOpponent.name} before it reaches clean all-in spacing. Keep the lane long enough that your range advantage keeps mattering.`;
      }

      if (
        laneOpponent &&
        laneOpponent.attackType === "ranged" &&
        champion.attackType === "melee" &&
        role !== "jungle"
      ) {
        return `Do not cross open space into ${laneOpponent.name} just to touch the wave. Thin first, hide approach angles, and only spend your entry once the return trade is actually punishable.`;
      }

      if (enemyPattern.key === "hard-engage") {
        return "Preserve one real answer for the enemy's first hard-commit instead of spending every cooldown to force tempo. Once their engage is shown, turn the second half of the fight quickly.";
      }

      if (alliedPattern.key === "pick-tempo") {
        return "The first real value window is not raw lane damage but the first catch or rotation where your side moves first. Protect that tempo instead of forcing coinflip trades.";
      }

      return "Play the first window around wave shape, cooldown discipline, and whichever side can spend the first decisive trade without losing the reset after it.";
    }

    function buildObjectivePlan(champion, role, alliedPattern, enemyPattern) {
      if (role === "jungle" || Number(champion.objectiveTier || 0) >= 4) {
        return "Treat first herald and dragon as real win-condition checkpoints. Start them only when adjacent lanes can move with you, otherwise spend the setup to steal tempo elsewhere first.";
      }

      if (enemyPattern.key === "front-to-back") {
        return "Do not blind force neutral fights into already-seeded choke points. Make the enemy frontline walk first or drain their setup time with side pressure before you commit.";
      }

      if (enemyPattern.key === "poke-reset") {
        return "Your objective plan is about shortening setup time. Enter with vision already seeded, or force the enemy to answer side waves so their poke shell never gets full control.";
      }

      if (alliedPattern.key === "tempo-objective") {
        return "Whenever your side reaches river first, convert that tempo immediately into wards, wave denial, and an objective threat instead of letting the game reset to neutral.";
      }

      return "Sync wave state with the objective timer, arrive first when possible, and only start the fight once your composition is actually standing in its preferred space.";
    }

    function buildTargetPriority(context, champion) {
      const rankedTargets = context.enemyRoleState.assignments
        .map((entry) => {
          const enemy = entry.champion;
          const reachScore =
            (isCarryTarget(enemy) ? 18 : 0) +
            (isFragileChampion(enemy) ? 10 : 0) +
            Number(enemy.engageTier || 0) +
            Number(enemy.waveclearTier || 0) -
            Number(enemy.durabilityTier || 0) * 3;

          return {
            champion: enemy,
            role: entry.role,
            score: reachScore,
          };
        })
        .sort((left, right) => right.score - left.score)
        .slice(0, 3);

      return dedupeList(
        rankedTargets.map(({ champion: enemy, role }) => {
          if (isFragileChampion(enemy) && hasAnyArchetype(champion, ["pick", "burst", "dive"])) {
            return `${enemy.name} (${roleLabel(role)}) is the cleanest punish target when vision breaks or peel tools are already spent.`;
          }

          if (hasArchetype(enemy, "frontline")) {
            return `${enemy.name} (${roleLabel(role)}) only becomes the main target if front-to-back is unavoidable or it is the champion stopping access to the real carries.`;
          }

          return `${enemy.name} (${roleLabel(role)}) matters most when it steps forward to control wave or setup space for the rest of the enemy draft.`;
        }),
        3
      );
    }

    function buildFailureConditions(champion, context, recommendationForChampion, teamState, enemyPattern) {
      const notes = [];

      if (recommendationForChampion?.riskNotes?.length) {
        notes.push(...recommendationForChampion.riskNotes);
      }

      if (enemyPattern.key === "hard-engage") {
        notes.push("Do not enter unwarded angles first or the enemy engage chain will start on your backline before your own pattern is ready.");
      }

      if (enemyPattern.key === "poke-reset") {
        notes.push("If you arrive late to setups, the enemy draft will take too much HP before the fight even really starts.");
      }

      if (teamState.weaknesses[0]) {
        notes.push(teamState.weaknesses[0]);
      }

      if (hasArchetype(champion, "split-push")) {
        notes.push("Overstaying one more side wave than the objective timer allows will erase the value of your split pressure.");
      }

      return dedupeList(notes, 4);
    }

    function buildExecutionChecklist({
      laneRules,
      firstWindow,
      objectivePlan,
      targetPriority,
      failConditions,
    }) {
      return dedupeList(
        [
          laneRules[0],
          firstWindow,
          objectivePlan,
          targetPriority[0],
          failConditions[0],
        ],
        4
      );
    }

    function buildContextualExecutionPlan({
      champion,
      role,
      context,
      recommendationForChampion,
      guideMode,
      teamState,
    }) {
      const alliedPattern = buildPatternSummary(context.alliedChampions);
      const enemyPattern = buildPatternSummary(context.enemyChampions);
      const laneFit = describeLaneEdge(champion, context.laneOpponent, role);
      const laneRules = dedupeList(
        [
          ...laneFit.reasons,
          context.boardSummary?.needs?.[0]
            ? `Draft lever: ${context.boardSummary.needs[0]}`
            : "",
        ],
        3
      );
      const firstWindow = buildFirstWindowPlan(
        champion,
        role,
        context.laneOpponent,
        alliedPattern,
        enemyPattern
      );
      const objectivePlan = buildObjectivePlan(champion, role, alliedPattern, enemyPattern);
      const targetPriority = buildTargetPriority(context, champion);
      const failConditions = buildFailureConditions(
        champion,
        context,
        recommendationForChampion,
        teamState,
        enemyPattern
      );

      return {
        guideSelection: buildGuideSelectionMeta(
          guideMode,
          champion,
          context.laneOpponent
        ),
        alliedPattern: {
          label: alliedPattern.label,
          summary: alliedPattern.summary,
        },
        enemyPattern: {
          label: enemyPattern.label,
          summary: enemyPattern.summary,
        },
        laneRules,
        firstWindow,
        objectivePlan,
        targetPriority,
        failConditions,
        executionChecklist: buildExecutionChecklist({
          laneRules,
          firstWindow,
          objectivePlan,
          targetPriority,
          failConditions,
        }),
      };
    }

    function buildReasonGroups({
      laneFit,
      draftFit,
      counterFit,
      allyContributions,
      enemyContributions,
      profile,
      champion,
    }) {
      const synergyEntries = [...allyContributions, ...enemyContributions]
        .sort((left, right) => Math.abs(right.score) - Math.abs(left.score))
        .slice(0, 3);

      return {
        lane: dedupeList(laneFit.reasons, 2),
        draft: dedupeList(draftFit.reasons, 3),
        counter: dedupeList(counterFit.reasons, 2),
        synergy: dedupeList(
          synergyEntries.map((entry) => entry.reason),
          3
        ),
        profile: dedupeList(
          [...profile.strengths.slice(0, 2), ...champion.strengths.slice(0, 2)],
          3
        ),
        editorial: dedupeList([profile.featuredReason], 1),
      };
    }

    function flattenReasonGroups(reasonGroups, limit = 4) {
      const orderedKeys = ["lane", "draft", "counter", "synergy", "profile", "editorial"];
      const reasons = [];

      for (const key of orderedKeys) {
        for (const reason of reasonGroups[key] || []) {
          if (reasons.length >= limit) {
            return reasons;
          }

          if (!reasons.includes(reason)) {
            reasons.push(reason);
          }
        }
      }

      return reasons;
    }

    function buildRiskProfile(champion, profile, laneFit, draftFit) {
      const notes = [];
      let score = 0;

      if (Number(champion.difficulty || 0) >= 8) {
        score += 2;
        notes.push("High execution requirement.");
      }

      if (laneFit.score <= -4) {
        score += 2;
        notes.push("Lane can punish early mistakes heavily.");
      }

      if (profile.caution) {
        score += 1;
        notes.push(profile.caution);
      }

      if (draftFit.score <= -6) {
        score += 2;
        notes.push("Leaves a current draft weakness unresolved.");
      } else if (draftFit.score <= -3) {
        score += 1;
        notes.push("Does not fully fix what your comp still needs.");
      }

      return {
        level: score >= 4 ? "high" : score >= 2 ? "medium" : "low",
        notes: dedupeList(notes, 3),
      };
    }

    function computeRecommendationConfidence({
      dataset,
      context,
      recommendation,
      rank,
      nextScore,
    }) {
      const totalKnownPicks = context.alliedPicks.length + context.enemyPicks.length;
      const sourceBonus =
        dataset.source === "directus"
          ? 18
          : dataset.source === "directus-generated"
            ? 12
            : 6;
      const laneBonus = context.laneOpponent ? Math.round(context.enemyRoleState.certainty / 12) : 0;
      const reasonBonus = Math.min(recommendation.reasons.length, 4) * 4;
      const gapBonus = Math.max(0, recommendation.score - nextScore);
      const negativeDraftPenalty =
        recommendation.scoreBreakdown.draft < 0
          ? Math.min(8, Math.abs(recommendation.scoreBreakdown.draft))
          : 0;
      const negativeLanePenalty =
        recommendation.scoreBreakdown.lane < 0
          ? Math.min(6, Math.abs(recommendation.scoreBreakdown.lane))
          : 0;
      const riskPenalty =
        recommendation.riskLevel === "high"
          ? 8
          : recommendation.riskLevel === "medium"
            ? 4
            : 0;
      const rankPenalty = rank * 4;

      return clamp(
        28 +
          totalKnownPicks * 3 +
          sourceBonus +
          laneBonus +
          reasonBonus +
          Math.min(gapBonus, 10) -
          negativeDraftPenalty -
          negativeLanePenalty -
          riskPenalty -
          rankPenalty,
        25,
        96
      );
    }

    function buildResolvedDraftContext(input, dataset) {
      const role = normalizeRole(input.role);
      const alliedPickEntries = normalizePickEntries(input.alliedPicks);
      const enemyPickEntries = normalizePickEntries(input.enemyPicks);
      const alliedPicks = uniqueList(alliedPickEntries.map((entry) => entry.slug));
      const enemyPicks = uniqueList(enemyPickEntries.map((entry) => entry.slug));
      const alliedBans = normalizePickInput(input.alliedBans);
      const enemyBans = normalizePickInput(input.enemyBans);
      const candidateChampionSlug = normalizeSlug(
        input.candidateChampionSlug ||
          input.consideredChampionSlug ||
          input.selectedCandidate
      );
      const alliedChampions = alliedPicks
        .map((slug) => dataset.championMap.get(slug))
        .filter(Boolean);
      const enemyChampions = enemyPicks
        .map((slug) => dataset.championMap.get(slug))
        .filter(Boolean);
      const candidateChampion = dataset.championMap.get(candidateChampionSlug) || null;
      const alliedRoleState = assignTeamRoles(
        alliedChampions,
        buildLockedRoleMap(alliedPickEntries)
      );
      const enemyRoleState = assignTeamRoles(
        enemyChampions,
        buildLockedRoleMap(enemyPickEntries)
      );
      const laneOpponent =
        enemyRoleState.assignmentMap.get(role) || inferLikelyLaneOpponent(role, enemyChampions);

      return {
        role,
        alliedPicks,
        enemyPicks,
        alliedBans,
        enemyBans,
        candidateChampionSlug,
        candidateChampion,
        alliedChampions,
        enemyChampions,
        alliedRoleState,
        enemyRoleState,
        laneOpponent,
        boardSummary: summarizeDraftBoard(
          role,
          alliedChampions,
          enemyChampions,
          laneOpponent
        ),
      };
    }

    function buildExcludedChampionSet(context, extraValues = []) {
      return new Set(
        [
          ...context.alliedPicks,
          ...context.enemyPicks,
          ...context.alliedBans,
          ...context.enemyBans,
          ...extraValues,
        ].filter(Boolean)
      );
    }

    function buildRecommendationFromProfile(profile, context, dataset) {
      const champion = dataset.championMap.get(profile.championSlug);
      const pairContext = collectPairContributions(
        profile.championSlug,
        context.role,
        context.alliedPicks,
        context.enemyPicks,
        dataset
      );
      const draftFit = evaluateDraftFit(
        champion,
        context.role,
        context.alliedChampions,
        context.enemyChampions
      );
      const laneFit = describeLaneEdge(champion, context.laneOpponent, context.role);
      const counterFit = evaluateCuratedCounterFit({
        candidate: champion,
        role: context.role,
        enemyChampions: context.enemyChampions,
        laneOpponent: context.laneOpponent,
      });
      const scoreBreakdown = {
        base: profile.baseScore,
        blind: Math.round(profile.blindScore * 0.35),
        pair: pairContext.pairSum,
        draft: draftFit.score,
        lane: laneFit.score,
        counter: counterFit.score,
      };
      const score =
        scoreBreakdown.base +
        scoreBreakdown.blind +
        scoreBreakdown.pair +
        scoreBreakdown.draft +
        scoreBreakdown.lane +
        scoreBreakdown.counter;
      const reasonGroups = buildReasonGroups({
        laneFit,
        draftFit,
        counterFit,
        allyContributions: pairContext.allyContributions,
        enemyContributions: pairContext.enemyContributions,
        profile,
        champion,
      });
      const reasons = flattenReasonGroups(reasonGroups, 4);
      const riskProfile = buildRiskProfile(champion, profile, laneFit, draftFit);

      return {
        slug: champion.slug,
        name: champion.name,
        title: champion.title,
        roles: champion.roles,
        accentColor: champion.accentColor,
        portraitUrl: champion.portraitUrl,
        archetypes: champion.archetypes,
        tags: champion.tags,
        partype: champion.partype,
        passiveName: champion.passive.name,
        damageProfile: champion.damageProfile,
        powerCurve: champion.powerCurve,
        mobilityTier: champion.mobilityTier,
        durabilityTier: champion.durabilityTier,
        crowdControlTier: champion.crowdControlTier,
        waveclearTier: champion.waveclearTier,
        engageTier: champion.engageTier,
        utilityTier: champion.utilityTier,
        objectiveTier: champion.objectiveTier,
        roamTier: champion.roamTier,
        identitySummary: champion.identitySummary,
        matchupSummary: laneFit.summary,
        strengths: champion.strengths,
        weaknesses: champion.weaknesses,
        difficulty: champion.difficulty,
        priorityTier: profile.priorityTier,
        score,
        scoreBreakdown: {
          ...scoreBreakdown,
          total: score,
        },
        blindScore: profile.blindScore,
        reasons:
          reasons.length > 0
            ? reasons
            : profile.featuredReason
              ? [profile.featuredReason]
              : [],
        reasonGroups,
        caution: profile.caution,
        featuredReason: profile.featuredReason,
        riskLevel: riskProfile.level,
        riskNotes: riskProfile.notes,
      };
    }

    function scoreRoleRecommendations(input, dataset, limit = 5) {
      const context = buildResolvedDraftContext(input, dataset);
      const excluded = buildExcludedChampionSet(context, [
        context.candidateChampionSlug,
      ]);
      const profileCandidates = (dataset.profilesByRole.get(context.role) || []).filter(
        (profile) =>
          patchMatches(profile.patchVersion, dataset.currentPatch) &&
          dataset.championMap.has(profile.championSlug) &&
          !excluded.has(profile.championSlug)
      );
      const scoredRecommendations = profileCandidates
        .map((profile) => buildRecommendationFromProfile(profile, context, dataset))
        .sort((left, right) => right.score - left.score);
      const rankedRecommendations = scoredRecommendations.map((entry, index, list) => ({
        ...entry,
        confidence: computeRecommendationConfidence({
          dataset,
          context,
          recommendation: entry,
          rank: index,
          nextScore: list[index + 1]?.score ?? entry.score - 4,
        }),
      }));

      return {
        context,
        rankedRecommendations,
        recommendations: rankedRecommendations.slice(0, limit),
      };
    }

    function resolveProfileForChampionRole(champion, role, dataset) {
      const authoredProfile = dataset.profiles.find(
        (entry) =>
          entry.championSlug === champion.slug &&
          entry.role === role &&
          patchMatches(entry.patchVersion, dataset.currentPatch)
      );

      if (authoredProfile) {
        return authoredProfile;
      }

      if (!champion.roles.includes(role)) {
        return null;
      }

      return buildGeneratedProfileForChampionRole(
        champion,
        role,
        dataset.currentPatch
      );
    }

    function buildCandidateFitMeta(candidateRecommendation, topRecommendation, roleMatch) {
      if (!roleMatch) {
        return {
          band: "off-role",
          label: "Off-role",
          summary:
            "This champion is not tagged as a normal option for the selected role, so the draft gets much harder to execute.",
        };
      }

      const scoreGap = topRecommendation
        ? topRecommendation.score - candidateRecommendation.score
        : 0;

      if (scoreGap <= 4) {
        return {
          band: "strong",
          label: "Strong fit",
          summary:
            "Your current idea is very close to the engine's best line for this board.",
        };
      }

      if (scoreGap <= 12) {
        return {
          band: "playable",
          label: "Playable",
          summary:
            "This pick is workable, but the board still has slightly cleaner alternatives.",
        };
      }

      if (scoreGap <= 22) {
        return {
          band: "risky",
          label: "Risky",
          summary:
            "The pick can function, but the draft would be easier to play with a higher-ranked option.",
        };
      }

      return {
        band: "poor",
        label: "Poor fit",
        summary:
          "The current board makes this champion hard to justify relative to the stronger alternatives available now.",
      };
    }

    function buildSelectedChampionAnalysis(context, rankedRecommendations, dataset) {
      if (!context.candidateChampion) {
        return null;
      }

      const candidateChampion = context.candidateChampion;
      const roleMatch = candidateChampion.roles.includes(context.role);
      const profile = resolveProfileForChampionRole(
        candidateChampion,
        context.role,
        dataset
      );

      if (!profile) {
        return {
          slug: candidateChampion.slug,
          name: candidateChampion.name,
          title: candidateChampion.title,
          portraitUrl: candidateChampion.portraitUrl,
          roles: candidateChampion.roles,
          fitBand: "off-role",
          fitLabel: "Off-role",
          summary:
            "This champion is not supported as a regular option for the selected role in the current ruleset.",
          reasons: [
            `${candidateChampion.name} is usually played as ${candidateChampion.roles
              .map(roleLabel)
              .join(" / ")}.`,
          ],
          caution:
            "If you still force it here, expect the engine's lane and comp assumptions to break down faster.",
          deltaFromTop: rankedRecommendations[0]?.score || 0,
          topReference: rankedRecommendations[0]
            ? {
                slug: rankedRecommendations[0].slug,
                name: rankedRecommendations[0].name,
                score: rankedRecommendations[0].score,
              }
            : null,
        };
      }

      const recommendation = buildRecommendationFromProfile(profile, context, dataset);
      const insertionIndex = rankedRecommendations.findIndex(
        (entry) => entry.score <= recommendation.score
      );
      const estimatedRank =
        insertionIndex === -1 ? rankedRecommendations.length : insertionIndex;
      const estimatedNextScore =
        rankedRecommendations[Math.min(estimatedRank, rankedRecommendations.length - 1)]
          ?.score ?? recommendation.score - 4;
      const confidence = computeRecommendationConfidence({
        dataset,
        context,
        recommendation,
        rank: estimatedRank,
        nextScore: estimatedNextScore,
      });
      const topRecommendation = rankedRecommendations[0] || null;
      const fitMeta = buildCandidateFitMeta(
        recommendation,
        topRecommendation,
        roleMatch
      );

      return {
        slug: candidateChampion.slug,
        name: candidateChampion.name,
        title: candidateChampion.title,
        portraitUrl: candidateChampion.portraitUrl,
        roles: candidateChampion.roles,
        score: recommendation.score,
        confidence,
        blindScore: recommendation.blindScore,
        fitBand: fitMeta.band,
        fitLabel: fitMeta.label,
        summary: fitMeta.summary,
        matchupSummary: recommendation.matchupSummary,
        reasons: recommendation.reasons.slice(0, 3),
        caution: recommendation.caution,
        riskLevel: recommendation.riskLevel,
        riskNotes: recommendation.riskNotes,
        scoreBreakdown: recommendation.scoreBreakdown,
        deltaFromTop: topRecommendation
          ? Math.max(0, topRecommendation.score - recommendation.score)
          : 0,
        topReference: topRecommendation
          ? {
              slug: topRecommendation.slug,
              name: topRecommendation.name,
              score: topRecommendation.score,
            }
          : null,
      };
    }

    function buildCompactSimulationPick(entry, extra = {}) {
      return {
        slug: entry.slug,
        name: entry.name,
        title: entry.title,
        role: extra.predictedRole || extra.role || null,
        score: entry.score,
        confidence: entry.confidence || null,
        riskLevel: entry.riskLevel || null,
        damageProfile: entry.damageProfile,
        archetypes: [...(entry.archetypes || [])],
        mobilityTier: Number(entry.mobilityTier || 0),
        waveclearTier: Number(entry.waveclearTier || 0),
        objectiveTier: Number(entry.objectiveTier || 0),
        engageTier: Number(entry.engageTier || 0),
        utilityTier: Number(entry.utilityTier || 0),
        durabilityTier: Number(entry.durabilityTier || 0),
        treeScore: entry.treeScore ?? null,
        futureRisk: entry.futureRisk || null,
        pressureScore: extra.pressureScore ?? null,
        recoveryScore: extra.recoveryScore ?? null,
        branchWeight: extra.branchWeight ?? null,
      };
    }

    function normalizeSimulationBranchWeights(entries) {
      const totalWeight = entries.reduce(
        (total, entry) => total + Math.max(1, entry.pressureScore || entry.score || 1),
        0
      );

      if (totalWeight <= 0) {
        return entries.map(() => 1 / Math.max(entries.length, 1));
      }

      return entries.map(
        (entry) => Math.max(1, entry.pressureScore || entry.score || 1) / totalWeight
      );
    }

    function buildEnemyResponseBranches(baseContext, recommendation, dataset) {
      const alliedPicksAfterLock = uniqueList([
        ...baseContext.alliedPicks,
        recommendation.slug,
      ]);
      const postLockContext = buildResolvedDraftContext(
        {
          role: baseContext.role,
          alliedPicks: alliedPicksAfterLock,
          enemyPicks: baseContext.enemyPicks,
          alliedBans: baseContext.alliedBans,
          enemyBans: baseContext.enemyBans,
        },
        dataset
      );
      const postLockState = buildTeamStateQuality(
        postLockContext.alliedChampions,
        postLockContext.enemyChampions
      );
      const openEnemyRoles = findOpenRoles(postLockContext.enemyRoleState);
      const lockedChampion = dataset.championMap.get(recommendation.slug);
      const responsePool = [];

      for (const responseRole of openEnemyRoles) {
        const enemyRoleScores = scoreRoleRecommendations(
          {
            role: responseRole,
            alliedPicks: postLockContext.enemyPicks,
            enemyPicks: postLockContext.alliedPicks,
            alliedBans: postLockContext.enemyBans,
            enemyBans: postLockContext.alliedBans,
          },
          dataset,
          DRAFT_TREE_BRANCH_WIDTH + 1
        ).rankedRecommendations.slice(0, DRAFT_TREE_BRANCH_WIDTH + 1);

        for (const response of enemyRoleScores) {
          const responseChampion = dataset.championMap.get(response.slug);
          const enemyTeamAfterResponse = [
            ...postLockContext.enemyChampions,
            responseChampion,
          ];
          const responseState = buildTeamStateQuality(
            enemyTeamAfterResponse,
            postLockContext.alliedChampions
          );
          const lanePressure =
            responseRole === baseContext.role && lockedChampion
              ? Math.max(
                  0,
                  describeLaneEdge(responseChampion, lockedChampion, responseRole).score
                )
              : 0;
          const pressureScore = Math.round(
            response.score +
              responseState.score * 0.8 +
              lanePressure * 2 +
              Math.max(0, response.scoreBreakdown?.draft || 0) * 0.6
          );

          responsePool.push({
            ...response,
            predictedRole: responseRole,
            pressureScore,
            lanePressure,
            responseStateScore: responseState.score,
            responseState,
          });
        }
      }

      return {
        postLockContext,
        postLockState,
        enemyResponses: dedupeByKey(
          responsePool.sort(
            (left, right) => right.pressureScore - left.pressureScore || right.score - left.score
          ),
          (entry) => entry.slug
        ).slice(0, DRAFT_TREE_BRANCH_WIDTH),
      };
    }

    function buildAlliedFollowUpBranches(postLockContext, enemyResponse, dataset) {
      const enemyPicksAfterResponse = uniqueList([
        ...postLockContext.enemyPicks,
        enemyResponse.slug,
      ]);
      const responseContext = buildResolvedDraftContext(
        {
          role: postLockContext.role,
          alliedPicks: postLockContext.alliedPicks,
          enemyPicks: enemyPicksAfterResponse,
          alliedBans: postLockContext.alliedBans,
          enemyBans: postLockContext.enemyBans,
        },
        dataset
      );
      const baselineAlliedState = buildTeamStateQuality(
        responseContext.alliedChampions,
        responseContext.enemyChampions
      );
      const openAlliedRoles = findOpenRoles(responseContext.alliedRoleState);
      const followUpPool = [];

      for (const followUpRole of openAlliedRoles) {
        const followUpScores = scoreRoleRecommendations(
          {
            role: followUpRole,
            alliedPicks: responseContext.alliedPicks,
            enemyPicks: responseContext.enemyPicks,
            alliedBans: responseContext.alliedBans,
            enemyBans: responseContext.enemyBans,
          },
          dataset,
          DRAFT_TREE_BRANCH_WIDTH + 1
        ).rankedRecommendations.slice(0, DRAFT_TREE_BRANCH_WIDTH + 1);

        for (const followUp of followUpScores) {
          const followUpChampion = dataset.championMap.get(followUp.slug);
          const alliedTeamAfterFollowUp = [
            ...responseContext.alliedChampions,
            followUpChampion,
          ];
          const followUpState = buildTeamStateQuality(
            alliedTeamAfterFollowUp,
            responseContext.enemyChampions
          );
          const recoveryScore = Math.round(
            followUp.score +
              followUpState.score * 0.8 +
              Math.max(0, followUp.scoreBreakdown?.draft || 0) * 0.8 +
              Math.max(0, followUp.scoreBreakdown?.lane || 0) * 0.5
          );

          followUpPool.push({
            ...followUp,
            predictedRole: followUpRole,
            recoveryScore,
            followUpStateScore: followUpState.score,
            followUpState,
          });
        }
      }

      return {
        responseContext,
        baselineAlliedState,
        followUps: dedupeByKey(
          followUpPool.sort(
            (left, right) => right.recoveryScore - left.recoveryScore || right.score - left.score
          ),
          (entry) => entry.slug
        ).slice(0, DRAFT_TREE_BRANCH_WIDTH),
      };
    }

    function buildDraftTreeForRecommendation(baseContext, recommendation, dataset) {
      const enemyModel = buildEnemyResponseBranches(baseContext, recommendation, dataset);

      if (enemyModel.enemyResponses.length === 0) {
        const fallbackTreeScore = Math.round(
          recommendation.score + enemyModel.postLockState.score * 0.9
        );

        return {
          treeScore: fallbackTreeScore,
          safeScore: Math.round(
            recommendation.confidence + enemyModel.postLockState.score * 0.7
          ),
          ceilingScore: Math.round(
            recommendation.score + enemyModel.postLockState.score
          ),
          expectedResponseScore: fallbackTreeScore,
          futureCompQuality: enemyModel.postLockState.score,
          futureRisk: "low",
          futureRiskScore: 1,
          expectedEnemyPressure: {
            average: 0,
            peak: 0,
          },
          postLockState: {
            score: enemyModel.postLockState.score,
            strengths: enemyModel.postLockState.strengths,
            weaknesses: enemyModel.postLockState.weaknesses,
          },
          expectedEnemyAnswers: [],
          bestFollowUp: null,
          branchSummaries: [],
        };
      }

      const branchWeights = normalizeSimulationBranchWeights(enemyModel.enemyResponses);
      const branches = enemyModel.enemyResponses.map((enemyResponse, index) => {
        const followUpModel = buildAlliedFollowUpBranches(
          enemyModel.postLockContext,
          enemyResponse,
          dataset
        );
        const bestFollowUp = followUpModel.followUps[0] || null;
        const branchStateScore = bestFollowUp
          ? bestFollowUp.followUpStateScore
          : enemyModel.postLockState.score;
        const branchRecovery = bestFollowUp?.recoveryScore || 0;
        const branchValue = Math.round(
          enemyModel.postLockState.score * 0.6 +
            branchRecovery * 0.55 -
            enemyResponse.pressureScore * 0.5
        );

        return {
          enemyResponse,
          bestFollowUp,
          branchWeight: branchWeights[index] || 0,
          branchStateScore,
          branchRecovery,
          branchValue,
        };
      });
      const weightedBranchValue = branches.reduce(
        (total, branch) => total + branch.branchValue * branch.branchWeight,
        0
      );
      const futureCompQuality = Math.round(
        branches.reduce(
          (total, branch) => total + branch.branchStateScore * branch.branchWeight,
          0
        )
      );
      const averageEnemyPressure = Math.round(
        branches.reduce(
          (total, branch) =>
            total + branch.enemyResponse.pressureScore * branch.branchWeight,
          0
        )
      );
      const peakEnemyPressure = Math.max(
        0,
        ...branches.map((branch) => branch.enemyResponse.pressureScore)
      );
      const bestRecovery = Math.max(0, ...branches.map((branch) => branch.branchRecovery));
      const averageRecovery = Math.round(
        branches.reduce(
          (total, branch) => total + branch.branchRecovery * branch.branchWeight,
          0
        )
      );
      const futureRiskScore = clamp(
        Math.round(
          (peakEnemyPressure - averageRecovery) / 12 +
            Math.max(0, -recommendation.scoreBreakdown.draft) * 0.3 +
            Math.max(0, -recommendation.scoreBreakdown.lane) * 0.4
        ),
        0,
        10
      );
      const futureRisk =
        futureRiskScore >= 7 ? "high" : futureRiskScore >= 4 ? "medium" : "low";
      const treeScore = Math.round(
        recommendation.score +
          enemyModel.postLockState.score * 0.85 +
          weightedBranchValue -
          futureRiskScore * 4
      );
      const safeScore = Math.round(
        recommendation.confidence +
          enemyModel.postLockState.score * 0.75 -
          peakEnemyPressure * 0.35 -
          futureRiskScore * 5 +
          recommendation.blindScore * 0.25
      );
      const ceilingScore = Math.round(
        recommendation.score +
          futureCompQuality * 1.1 +
          bestRecovery * 0.5 -
          futureRiskScore * 2
      );
      const expectedResponseScore = Math.round(
        recommendation.score +
          weightedBranchValue * 1.15 +
          futureCompQuality * 0.45 -
          averageEnemyPressure * 0.15
      );
      const bestBranch = [...branches].sort(
        (left, right) => right.branchValue - left.branchValue
      )[0];

      return {
        treeScore,
        safeScore,
        ceilingScore,
        expectedResponseScore,
        futureCompQuality,
        futureRisk,
        futureRiskScore,
        expectedEnemyPressure: {
          average: averageEnemyPressure,
          peak: peakEnemyPressure,
        },
        postLockState: {
          score: enemyModel.postLockState.score,
          strengths: enemyModel.postLockState.strengths,
          weaknesses: enemyModel.postLockState.weaknesses,
        },
        expectedEnemyAnswers: enemyModel.enemyResponses.map((entry, index) =>
          buildCompactSimulationPick(entry, {
            predictedRole: entry.predictedRole,
            pressureScore: entry.pressureScore,
            branchWeight: branchWeights[index] || 0,
          })
        ),
        bestFollowUp: bestBranch?.bestFollowUp
          ? buildCompactSimulationPick(bestBranch.bestFollowUp, {
              predictedRole: bestBranch.bestFollowUp.predictedRole,
              recoveryScore: bestBranch.bestFollowUp.recoveryScore,
            })
          : null,
        branchSummaries: branches.map((branch) => ({
          branchValue: branch.branchValue,
          branchWeight: branch.branchWeight,
          enemyResponse: buildCompactSimulationPick(branch.enemyResponse, {
            predictedRole: branch.enemyResponse.predictedRole,
            pressureScore: branch.enemyResponse.pressureScore,
            branchWeight: branch.branchWeight,
          }),
          alliedFollowUp: branch.bestFollowUp
            ? buildCompactSimulationPick(branch.bestFollowUp, {
                predictedRole: branch.bestFollowUp.predictedRole,
                recoveryScore: branch.bestFollowUp.recoveryScore,
              })
            : null,
        })),
      };
    }

    function selectModeRecommendation(entries, metric) {
      return entries
        .sort(
          (left, right) =>
            Number(right[metric] || 0) - Number(left[metric] || 0) ||
            Number(right.treeScore || 0) - Number(left.treeScore || 0) ||
            right.score - left.score
        )[0] || null;
    }

    function computeExpectedResponseModeBias(entry, context) {
      const enemy = buildCompositionSnapshot(context.enemyChampions);
      let bias = 0;

      if (context.role === "mid" && enemy.frontline >= 2) {
        if (
          CURATED_MID_ANTI_FRONTLINE.has(entry.slug) ||
          hasAnyArchetype(entry, ["anti-tank", "dps", "scaling"])
        ) {
          bias += 12;
        } else if (entry.utilityTier >= 4 || hasAnyArchetype(entry, ["utility", "peel"])) {
          bias -= 8;
        }
      }

      if (context.role === "mid" && enemy.dive >= 2) {
        if (
          CURATED_MID_ANTI_DIVE.has(entry.slug) ||
          hasAnyArchetype(entry, ["peel", "utility", "frontline"]) ||
          Number(entry.mobilityTier || 0) >= 4
        ) {
          bias += 10;
        }

        if (CURATED_MID_DIVE_BAIT.has(entry.slug)) {
          bias -= 10;
        }
      }

      if (context.role === "mid" && enemy.squishy >= 3) {
        if (
          CURATED_MID_PUNISH_SQUISHY.has(entry.slug) ||
          hasAnyArchetype(entry, ["pick", "burst", "dive"])
        ) {
          bias += 8;
        } else if (entry.utilityTier >= 4 && !hasAnyArchetype(entry, ["pick", "burst"])) {
          bias -= 5;
        }
      }

      if (context.role === "jungle" && enemy.poke >= 2) {
        if (
          CURATED_JUNGLE_ANTI_POKE.has(entry.slug) ||
          hasAnyArchetype(entry, ["engage", "dive", "pick"]) ||
          Number(entry.mobilityTier || 0) >= 4
        ) {
          bias += 10;
        } else if (
          Number(entry.mobilityTier || 0) <= 3 &&
          !hasAnyArchetype(entry, ["engage", "dive", "pick"])
        ) {
          bias -= 8;
        }
      }

      bias -= Number(entry.futureRiskScore || 0) * 2;

      return bias;
    }

    function selectContextAwareModeRecommendation(entries, metric, context) {
      const scoredEntries = [...entries].map((entry) => {
        const modeBias =
          metric === "expectedResponseScore"
            ? computeExpectedResponseModeBias(entry, context)
            : 0;

        return {
          ...entry,
          __modeSortScore: Number(entry[metric] || 0) + modeBias,
        };
      });

      return scoredEntries.sort(
        (left, right) =>
          right.__modeSortScore - left.__modeSortScore ||
          Number(right.treeScore || 0) - Number(left.treeScore || 0) ||
          right.score - left.score
      )[0] || null;
    }

    function buildModePayload(entry, mode) {
      if (!entry) {
        return null;
      }

      return {
        mode,
        ...buildCompactSimulationPick(entry),
        treeScore: entry.treeScore,
        safeScore: entry.safeScore,
        ceilingScore: entry.ceilingScore,
        expectedResponseScore: entry.expectedResponseScore,
        futureCompQuality: entry.futureCompQuality,
        futureRisk: entry.futureRisk,
        futureRiskScore: entry.futureRiskScore,
        postLockState: entry.postLockState,
        expectedEnemyPressure: entry.expectedEnemyPressure,
        expectedEnemyAnswers: entry.expectedEnemyAnswers.slice(0, 2),
        bestFollowUp: entry.bestFollowUp,
      };
    }

    function buildRecommendationModes(entries, context) {
      const safePick = selectModeRecommendation(entries, "safeScore");
      const ceilingPick = selectModeRecommendation(entries, "ceilingScore");
      const expectedResponsePick = selectContextAwareModeRecommendation(
        entries,
        "expectedResponseScore",
        context
      );

      return {
        safePick: buildModePayload(safePick, "safe"),
        ceilingPick: buildModePayload(ceilingPick || safePick, "ceiling"),
        expectedResponsePick: buildModePayload(
          expectedResponsePick || ceilingPick || safePick,
          "expected-response"
        ),
      };
    }

    function computeRecommendations(input, dataset) {
      const { context, rankedRecommendations } = scoreRoleRecommendations(input, dataset);
      const beamCandidates = rankedRecommendations
        .slice(0, DRAFT_TREE_BEAM_WIDTH)
        .map((entry) => {
          const draftTree = buildDraftTreeForRecommendation(context, entry, dataset);

          return {
            ...entry,
            ...draftTree,
          };
        })
        .sort(
          (left, right) =>
            right.treeScore - left.treeScore ||
            right.expectedResponseScore - left.expectedResponseScore ||
            right.score - left.score
        );
      const recommendations = beamCandidates.slice(0, 5);

      return {
        role: context.role,
        alliedPicks: context.alliedPicks,
        enemyPicks: context.enemyPicks,
        alliedBans: context.alliedBans,
        enemyBans: context.enemyBans,
        candidateChampionSlug: context.candidateChampionSlug,
        source: dataset.source,
        currentPatch: dataset.currentPatch,
        laneOpponent: serializeLaneOpponent(context.laneOpponent, context.role),
        laneReadConfidence: context.enemyRoleState.certainty,
        boardSummary: context.boardSummary,
        roleAssignments: {
          ally: serializeAssignments(context.alliedRoleState),
          enemy: serializeAssignments(context.enemyRoleState),
        },
        stateEvaluator: buildTeamStateQuality(
          context.alliedChampions,
          context.enemyChampions
        ),
        draftSimulation: {
          depth: 2,
          beamWidth: DRAFT_TREE_BEAM_WIDTH,
          branchWidth: DRAFT_TREE_BRANCH_WIDTH,
          simulatedCandidates: beamCandidates.length,
        },
        recommendationModes: buildRecommendationModes(beamCandidates, context),
        selectedChampionAnalysis: buildSelectedChampionAnalysis(
          context,
          rankedRecommendations,
          dataset
        ),
        recommendations,
      };
    }

    function buildFallbackGuide(
      champion,
      role,
      recommendations,
      laneOpponent,
      context,
      teamState,
      overrideRecommendation = null,
      currentPatch = null
    ) {
      const matchingRecommendation = overrideRecommendation || recommendations.find(
        (entry) => entry.slug === champion.slug
      );
      const generatedItems = buildGeneratedItems(champion, role, currentPatch, {
        alliedChampions: context.alliedChampions,
        enemyChampions: context.enemyChampions,
        laneOpponent,
        teamState,
      });
      const skillPlan = buildSkillPlan(champion, role);
      const kit = buildGuideKit(champion);
      const matchupSummary =
        matchingRecommendation?.matchupSummary ||
        describeLaneEdge(champion, laneOpponent, role).summary;
      const executionPlan = buildContextualExecutionPlan({
        champion,
        role,
        context,
        recommendationForChampion: matchingRecommendation,
        guideMode: "generated",
        teamState,
      });

      return {
        champion: {
          slug: champion.slug,
          name: champion.name,
          title: champion.title,
          accentColor: champion.accentColor,
          portraitUrl: champion.portraitUrl,
        },
        role,
        source: "generated",
        overview: buildGeneratedOverview(champion, matchingRecommendation),
        starterItems: generatedItems.starterItems,
        coreItems: generatedItems.coreItems,
        situationalItems: generatedItems.situationalItems,
        boots: generatedItems.boots,
        itemPlan: generatedItems.itemPlan,
        skillOrder: buildSkillOrderGuide(champion, role),
        skillPlan,
        lanePlan: buildGeneratedLanePlan(champion, laneOpponent, matchupSummary),
        midGamePlan: buildGeneratedMidGamePlan(champion),
        teamfightPlan: buildGeneratedTeamfightPlan(champion),
        threatNotes: buildGeneratedThreatNotes(champion, matchingRecommendation),
        laneOpponent: serializeLaneOpponent(laneOpponent, role),
        matchupSummary,
        confidence: matchingRecommendation?.confidence || 42,
        riskLevel: matchingRecommendation?.riskLevel || "medium",
        riskNotes: matchingRecommendation?.riskNotes || [],
        scoreBreakdown: matchingRecommendation?.scoreBreakdown || null,
        tags: champion.tags,
        partype: champion.partype,
        damageProfile: champion.damageProfile,
        powerCurve: champion.powerCurve,
        mobilityTier: champion.mobilityTier,
        durabilityTier: champion.durabilityTier,
        crowdControlTier: champion.crowdControlTier,
        waveclearTier: champion.waveclearTier,
        engageTier: champion.engageTier,
        utilityTier: champion.utilityTier,
        objectiveTier: champion.objectiveTier,
        roamTier: champion.roamTier,
        identitySummary: champion.identitySummary,
        strengths: champion.strengths,
        weaknesses: champion.weaknesses,
        allyTips: champion.allyTips,
        enemyTips: champion.enemyTips,
        passive: champion.passive,
        spells: champion.spells,
        kit,
        ...executionPlan,
      };
    }

    function createGuidePayload({
      champion,
      role,
      source,
      guide,
      context,
      laneOpponent,
      matchupSummary,
      recommendationForChampion,
      teamState,
      currentPatch,
    }) {
      const executionPlan = buildContextualExecutionPlan({
        champion,
        role,
        context,
        recommendationForChampion,
        guideMode: source,
        teamState,
      });
      const skillPlan = buildSkillPlan(champion, role);
      const itemPlan = buildItemPlan(champion, role, currentPatch, guide, {
        alliedChampions: context.alliedChampions,
        enemyChampions: context.enemyChampions,
        laneOpponent,
        teamState,
      });
      const legacyItems = buildLegacyItemLists(itemPlan);
      const kit = buildGuideKit(champion);

      return {
        champion: {
          slug: champion.slug,
          name: champion.name,
          title: champion.title,
          accentColor: champion.accentColor,
          portraitUrl: champion.portraitUrl,
        },
        role,
        source,
        overview: guide.overview,
        starterItems: legacyItems.starterItems,
        coreItems: legacyItems.coreItems,
        situationalItems: legacyItems.situationalItems,
        boots: legacyItems.boots,
        itemPlan,
        skillOrder: buildSkillOrderGuide(champion, role),
        skillPlan,
        lanePlan:
          guide.lanePlan || buildGeneratedLanePlan(champion, laneOpponent, matchupSummary),
        midGamePlan: guide.midGamePlan,
        teamfightPlan: guide.teamfightPlan,
        threatNotes:
          guide.threatNotes ||
          buildGeneratedThreatNotes(champion, recommendationForChampion),
        laneOpponent: serializeLaneOpponent(laneOpponent, role),
        matchupSummary,
        confidence: recommendationForChampion?.confidence || 48,
        riskLevel: recommendationForChampion?.riskLevel || "medium",
        riskNotes: recommendationForChampion?.riskNotes || [],
        scoreBreakdown: recommendationForChampion?.scoreBreakdown || null,
        tags: champion.tags,
        partype: champion.partype,
        damageProfile: champion.damageProfile,
        powerCurve: champion.powerCurve,
        mobilityTier: champion.mobilityTier,
        durabilityTier: champion.durabilityTier,
        crowdControlTier: champion.crowdControlTier,
        waveclearTier: champion.waveclearTier,
        engageTier: champion.engageTier,
        utilityTier: champion.utilityTier,
        objectiveTier: champion.objectiveTier,
        roamTier: champion.roamTier,
        identitySummary: champion.identitySummary,
        strengths: champion.strengths,
        weaknesses: champion.weaknesses,
        allyTips: champion.allyTips,
        enemyTips: champion.enemyTips,
        passive: champion.passive,
        spells: champion.spells,
        kit,
        ...executionPlan,
      };
    }

    function buildGamePlan(input, dataset) {
      const context = buildResolvedDraftContext(input, dataset);
      const role = context.role;
      const championSlug = normalizeSlug(
        input.championSlug || input.lockedChampion || input.selectedChampion
      );
      const champion = dataset.championMap.get(championSlug);

      if (!champion) {
        return {
          role,
          source: dataset.source,
          currentPatch: dataset.currentPatch,
          guide: null,
        };
      }

      const pickContext = computeRecommendations(
        {
          role,
          alliedPicks: context.alliedPicks,
          enemyPicks: context.enemyPicks,
          alliedBans: context.alliedBans,
          enemyBans: context.enemyBans,
        },
        dataset
      );
      const laneOpponent = context.laneOpponent;
      const laneGuide = laneOpponent
        ? (dataset.guidesByChampionRole.get(`${championSlug}:${role}`) || []).find(
            (guide) =>
              guide.championSlug === championSlug &&
              guide.role === role &&
              guide.enemySlug === laneOpponent.slug &&
              patchMatches(guide.patchVersion, dataset.currentPatch)
          )
        : null;
      const guidesForChampionRole = dataset.guidesByChampionRole.get(`${championSlug}:${role}`) || [];
      const exactGuide = laneGuide || guidesForChampionRole.find(
        (guide) =>
          guide.championSlug === championSlug &&
          guide.role === role &&
          guide.enemySlug &&
          context.enemyPicks.includes(guide.enemySlug) &&
          patchMatches(guide.patchVersion, dataset.currentPatch)
      );

      const genericGuide = guidesForChampionRole.find(
        (guide) =>
          guide.championSlug === championSlug &&
          guide.role === role &&
          !guide.enemySlug &&
          patchMatches(guide.patchVersion, dataset.currentPatch)
      );

      const guide = exactGuide || genericGuide;
      const recommendationForChampion =
        pickContext.recommendations.find((entry) => entry.slug === championSlug) ||
        (() => {
          const profile = dataset.profiles.find(
            (entry) =>
              entry.championSlug === championSlug &&
              entry.role === role &&
              patchMatches(entry.patchVersion, dataset.currentPatch)
          );

          if (!profile) {
            return null;
          }

          const generatedRecommendation = buildRecommendationFromProfile(
            profile,
            context,
            dataset
          );

          return {
            ...generatedRecommendation,
            confidence: computeRecommendationConfidence({
              dataset,
              context,
              recommendation: generatedRecommendation,
              rank: 4,
              nextScore: generatedRecommendation.score - 4,
            }),
          };
        })();
      const matchupSummary =
        recommendationForChampion?.matchupSummary ||
        describeLaneEdge(champion, laneOpponent, role).summary;
      const teamState = buildTeamStateQuality(
        context.alliedChampions,
        context.enemyChampions
      );

      const finalGuide = guide
        ? createGuidePayload({
            champion,
            role,
            source: exactGuide ? "exact-match" : "generic-guide",
            guide,
            context,
            laneOpponent,
            matchupSummary,
            recommendationForChampion,
            teamState,
            currentPatch: dataset.currentPatch,
          })
        : buildFallbackGuide(
            champion,
            role,
            pickContext.recommendations,
            laneOpponent,
            context,
            teamState,
            recommendationForChampion,
            dataset.currentPatch
          );

      return {
        role,
        source: dataset.source,
        currentPatch: dataset.currentPatch,
        laneOpponent: serializeLaneOpponent(laneOpponent, role),
        roleAssignments: pickContext.roleAssignments,
        guide: finalGuide,
      };
    }

    function buildSessionState(input) {
      return {
        role: normalizeRole(input.role),
        alliedPicks: normalizePickInput(input.alliedPicks).slice(0, 5),
        enemyPicks: normalizePickInput(input.enemyPicks).slice(0, 5),
        alliedBans: normalizePickInput(input.alliedBans).slice(0, 5),
        enemyBans: normalizePickInput(input.enemyBans).slice(0, 5),
        candidateChampionSlug: normalizeSlug(input.candidateChampionSlug),
        championSlug: normalizeSlug(input.championSlug || input.lockedChampionSlug),
      };
    }

    function signSessionPayload(payload) {
      const secret = env.SECRET || env.KEY || JOB_NAME;
      return createHmac("sha256", String(secret))
        .update(payload)
        .digest("base64url");
    }

    function encodeSessionToken(state) {
      const payload = Buffer.from(
        JSON.stringify({
          version: 1,
          exp: Date.now() + shareTokenTtlDays * 24 * 60 * 60 * 1000,
          state,
        })
      ).toString("base64url");

      return `${payload}.${signSessionPayload(payload)}`;
    }

    function decodeSessionToken(token) {
      const [payload, signature] = String(token || "").split(".");

      if (!payload || !signature) {
        throw new Error("Session token format is invalid.");
      }

      const expectedSignature = signSessionPayload(payload);
      const validSignature =
        Buffer.byteLength(signature) === Buffer.byteLength(expectedSignature) &&
        timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));

      if (!validSignature) {
        throw new Error("Session token signature is invalid.");
      }

      const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));

      if (parsed.exp && Number(parsed.exp) < Date.now()) {
        throw new Error("Session token has expired.");
      }

      return buildSessionState(parsed.state || {});
    }

    function logLeagueEvent(event, payload) {
      logger.info(`[${JOB_NAME}] ${JSON.stringify({ event, ...payload })}`);
    }

    router.get("/bootstrap", async (_req, res) => {
      if (!authorizeLeagueRequest(_req, res)) {
        return;
      }

      try {
        const dataset = await loadDataset();
        return res.status(200).json(buildBootstrap(dataset));
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.error(`[${JOB_NAME}] bootstrap failed: ${details.stack}`);
        return buildErrorResponse(
          res,
          500,
          "Failed to build bootstrap payload.",
          details
        );
      }
    });

    router.post("/recommend/pick", async (req, res) => {
      if (!authorizeLeagueRequest(req, res)) {
        return;
      }

      try {
        const dataset = await loadDataset();
        const payload = computeRecommendations(req.body || {}, dataset);
        logLeagueEvent("recommend_pick", {
          role: payload.role,
          source: payload.source,
          knownPicks: payload.alliedPicks.length + payload.enemyPicks.length,
          laneOpponent: payload.laneOpponent?.slug || null,
          laneReadConfidence: payload.laneReadConfidence,
          topRecommendations: payload.recommendations.slice(0, 3).map((entry) => ({
            slug: entry.slug,
            score: entry.score,
            confidence: entry.confidence,
            riskLevel: entry.riskLevel,
          })),
        });
        return res.status(200).json(payload);
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.error(`[${JOB_NAME}] pick recommendation failed: ${details.stack}`);
        return buildErrorResponse(
          res,
          500,
          "Failed to compute pick recommendations.",
          details
        );
      }
    });

    router.post("/recommend/game", async (req, res) => {
      if (!authorizeLeagueRequest(req, res)) {
        return;
      }

      try {
        const dataset = await loadDataset();
        const payload = buildGamePlan(req.body || {}, dataset);
        logLeagueEvent("recommend_game", {
          role: payload.role,
          source: payload.source,
          championSlug: payload.guide?.champion?.slug || null,
          laneOpponent: payload.laneOpponent?.slug || null,
          confidence: payload.guide?.confidence || null,
          riskLevel: payload.guide?.riskLevel || null,
        });
        return res.status(200).json(payload);
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.error(`[${JOB_NAME}] game recommendation failed: ${details.stack}`);
        return buildErrorResponse(
          res,
          500,
          "Failed to compute in-game guidance.",
          details
        );
      }
    });

    router.post("/session/share", async (req, res) => {
      if (!authorizeLeagueRequest(req, res)) {
        return;
      }

      try {
        const state = buildSessionState(req.body || {});
        const sessionToken = encodeSessionToken(state);

        logLeagueEvent("session_share", {
          role: state.role,
          championSlug: state.championSlug || null,
          knownPicks: state.alliedPicks.length + state.enemyPicks.length,
        });

        return res.status(200).json({
          sessionToken,
          state,
          shareUrl: env.FRONTEND_URL
            ? `${String(env.FRONTEND_URL).replace(/\/$/, "")}/?session=${encodeURIComponent(sessionToken)}`
            : null,
        });
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.error(`[${JOB_NAME}] session share failed: ${details.stack}`);
        return buildErrorResponse(
          res,
          500,
          "Failed to build share session.",
          details
        );
      }
    });

    router.post("/session/resolve", async (req, res) => {
      if (!authorizeLeagueRequest(req, res)) {
        return;
      }

      try {
        const state = decodeSessionToken(req.body?.sessionToken);

        logLeagueEvent("session_resolve", {
          role: state.role,
          championSlug: state.championSlug || null,
          knownPicks: state.alliedPicks.length + state.enemyPicks.length,
        });

        return res.status(200).json({
          state,
        });
      } catch (error) {
        const details = buildErrorPayload(error);
        logger.error(`[${JOB_NAME}] session resolve failed: ${details.stack}`);
        return buildErrorResponse(
          res,
          400,
          "Failed to resolve share session.",
          details
        );
      }
    });
  },
};
