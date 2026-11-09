import mysql from "mysql2/promise";
import { randomUUID } from "node:crypto";
import {
  CURATED_JUNGLE_ANTI_POKE,
  CURATED_JUNGLE_ANTI_TANK,
  CURATED_JUNGLE_ENGAGE_TEMPO,
  CURATED_JUNGLE_FRONTLINE_SETUP,
  CURATED_JUNGLE_MAGIC_SOURCES,
  CURATED_JUNGLE_METRIC_OVERRIDES,
  CURATED_JUNGLE_OBJECTIVE_SPECIALISTS,
  CURATED_JUNGLE_PICK_DIVE,
  getCuratedJungleGuideOverride,
  getCuratedJungleProfileOverride,
} from "../extensions/league/src/curated-jungle-content.mjs";
import {
  CURATED_MID_ANTI_DIVE,
  CURATED_MID_ANTI_FRONTLINE,
  CURATED_MID_DIVE_BAIT,
  CURATED_MID_PUNISH_SQUISHY,
  CURATED_TOP_ANTI_POKE,
  CURATED_TOP_POKE_BAIT,
  getCuratedRoleProfileAdjustments,
  isDiveThreatChampion,
  isPokePressureChampion,
  isSquishyBacklinerChampion,
} from "../extensions/league/src/curated-role-specialists.mjs";
import { buildSkillOrderGuide } from "../extensions/league/src/curated-skill-orders.mjs";
import {
  buildItemPlan,
  buildLegacyItemLists,
} from "../extensions/league/src/curated-item-builds.mjs";

const ROLES = ["top", "jungle", "mid", "adc", "support"];
const INSERT_CHUNK_SIZE = 250;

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

function splitCsv(value) {
  return String(value || "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

function splitFlexibleList(value) {
  return String(value || "")
    .split(/\n|,/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseJson(value, fallback) {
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

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function sumWeights(values, weightMap) {
  return values.reduce((total, value) => total + Number(weightMap[value] || 0), 0);
}

function hasTag(champion, tag) {
  return champion.tags.includes(tag);
}

function hasArchetype(champion, archetype) {
  return champion.archetypes.includes(archetype);
}

function hasAnyArchetype(champion, archetypes) {
  return archetypes.some((archetype) => hasArchetype(champion, archetype));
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
  const archetypeScore = sumWeights(champion.archetypes, ROLE_ARCHETYPE_WEIGHTS[role] || {});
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
    Math.round(
      40 +
        tagScore +
        archetypeScore +
        attackTypeBonus +
        mobilityBonus +
        infoScore -
        difficultyPenalty
    ),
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

function buildGeneratedItems(champion, role) {
  return buildLegacyItemLists(buildItemPlan(champion, role, currentPatch));
}

function buildGeneratedOverview(champion, profile) {
  return (
    profile?.featured_reason ||
    champion.identitySummary ||
    champion.shortBio ||
    `${champion.name} should be played around the first clean window where its kit controls the pace of the fight.`
  );
}

function buildGeneratedLanePlan(champion) {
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

function buildGeneratedThreatNotes(champion, caution) {
  return (
    champion.weaknesses[0] ||
    champion.enemyTips[0] ||
    caution ||
    "Respect the first enemy crowd-control chain and do not enter visionless space without allied follow-up."
  );
}

function dedupeList(values, limit = values.length) {
  return [...new Set(values.filter(Boolean))].slice(0, limit);
}

function buildMatchupStarterItems(baseItems, champion, enemy, role) {
  const additions = [];

  if (enemy.attackType === "ranged" && champion.attackType === "melee" && role !== "jungle") {
    additions.push(
      `Open for sustain and wave stability so ${enemy.name} cannot tax your first two recalls for free.`
    );
  } else if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    additions.push(
      `Respect ${enemy.name}'s first real commit with enough health, summoner discipline, or escape value.`
    );
  } else if (hasAnyArchetype(enemy, ["poke", "control"])) {
    additions.push(
      `Hold early sustain and spacing so ${enemy.name} does not win the lane before your first reset.`
    );
  }

  return dedupeList([...additions, ...baseItems.starterItems], 3);
}

function buildMatchupCoreItems(baseItems, enemy) {
  const additions = [];

  if (hasArchetype(enemy, "frontline")) {
    additions.push(
      `Keep one real sustained-damage or anti-frontline breakpoint in the first core cycle for ${enemy.name}.`
    );
  }

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    additions.push(
      `Do not skip the first survivability breakpoint if ${enemy.name} can reach your backline on first contact.`
    );
  }

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    additions.push(
      `Prioritize move speed, haste, or range access that lets you break ${enemy.name}'s reset pattern.`
    );
  }

  return dedupeList([...additions, ...baseItems.coreItems], 3);
}

function buildMatchupSituationalItems(baseItems, enemy) {
  const additions = [];

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    additions.push(
      `Buy peel, stasis, or anti-burst value before ${enemy.name} turns a single flank into a lost fight.`
    );
  }

  if (hasAnyArchetype(enemy, ["poke"])) {
    additions.push(
      `Extra sustain, flank access, or durable engage tools matter more when ${enemy.name} slows the map.`
    );
  }

  if (isFragile(enemy)) {
    additions.push(
      `Leaner burst or catch-oriented item branches rise in value whenever ${enemy.name} is your cleanest target.`
    );
  }

  return dedupeList([...additions, ...baseItems.situationalItems], 3);
}

function buildMatchupBoots(baseItems, enemy) {
  const additions = [];

  if (hasAnyArchetype(enemy, ["engage", "dive"]) || Number(enemy.crowdControlTier || 0) >= 3) {
    additions.push(`Boots should solve ${enemy.name}'s engage timing or crowd-control chain first.`);
  } else if (hasAnyArchetype(enemy, ["poke", "control"])) {
    additions.push(`Boots should help you shorten space into ${enemy.name} before the lane resets.`);
  }

  return dedupeList([...additions, ...baseItems.boots], 2);
}

function buildMatchupOverview(champion, enemy, role, profile) {
  const notes = [
    `${champion.name} into ${enemy.name} should be played as a ${roleLabel(role)} matchup where ${champion.name} leans on its ${champion.archetypes[0] || "core"} pattern before the lane fully stabilizes.`,
  ];

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    notes.push(
      `${enemy.name} mainly taxes wave state and spacing, so the lane matters more around resets and tempo than raw all-in count.`
    );
  } else if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    notes.push(
      `${enemy.name} is dangerous once it gets first contact, so hold one real answer before spending every cooldown to push.`
    );
  } else if (hasArchetype(enemy, "frontline")) {
    notes.push(
      `${enemy.name} can drag trades and later fights longer, so your best value comes from clean DPS uptime and better first move.`
    );
  } else if (isFragile(enemy)) {
    notes.push(
      `${enemy.name} is punishable if vision or cooldown tracking ever breaks in your favor, so stay ready to convert one mistake fully.`
    );
  } else if (profile?.featured_reason) {
    notes.push(profile.featured_reason);
  }

  return notes.slice(0, 2).join(" ");
}

function buildMatchupLanePlan(champion, enemy, role) {
  const notes = [];

  if (champion.attackType === "ranged" && enemy.attackType === "melee" && role !== "jungle") {
    notes.push(`Use the first waves to tax ${enemy.name}'s health bar before the lane reaches real all-in ranges.`);
  }

  if (enemy.attackType === "ranged" && champion.attackType === "melee" && role !== "jungle") {
    notes.push(
      `Do not walk through free ranged damage into ${enemy.name}; trim the wave first or sync the entry with jungle or support timing.`
    );
  }

  if (Number(champion.waveclearTier || 0) >= Number(enemy.waveclearTier || 0) + 2 && role !== "support") {
    notes.push(`Contest early shove so ${enemy.name} cannot move first for free.`);
  } else if (
    Number(enemy.waveclearTier || 0) >= Number(champion.waveclearTier || 0) + 2 &&
    role !== "support"
  ) {
    notes.push(`Accept short wave losses if needed, then trade back once ${enemy.name} spends the push cycle.`);
  }

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    notes.push(
      `Keep one meaningful answer for ${enemy.name}'s first hard-commit spell instead of using every cooldown to farm or poke.`
    );
  }

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    notes.push(
      `Shorten trades, reset vision, and only extend patterns once ${enemy.name}'s spacing tools or poke cycle are down.`
    );
  }

  return (
    notes.slice(0, 2).join(" ") ||
    buildGeneratedLanePlan(champion)
  );
}

function buildMatchupMidGamePlan(champion, enemy, role) {
  if (role === "jungle") {
    if (hasAnyArchetype(enemy, ["poke", "control"])) {
      return `Path toward first move lanes and hit neutral setups before ${enemy.name}'s side can fully establish range or vision control.`;
    }

    if (hasArchetype(enemy, "frontline")) {
      return `Trade tempo for river setup only when your lanes can arrive first; once fights start, keep neutral control from becoming a slow front-to-back loss into ${enemy.name}.`;
    }
  }

  if (hasArchetype(champion, "split-push")) {
    return `Pull ${enemy.name}'s team across the map with side pressure, then move before the objective timer so your lane advantage converts into setup instead of isolated farm.`;
  }

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    return `Do not donate mid-game tempo by walking into already-set space. Sync waves, enter with vision, and force ${enemy.name}'s draft to respond on compressed timers.`;
  }

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    return `Hold cleaner formation before neutral fights so ${enemy.name} cannot start on your backline before your own pattern is ready.`;
  }

  return buildGeneratedMidGamePlan(champion);
}

function buildMatchupTeamfightPlan(champion, enemy) {
  if (hasArchetype(enemy, "frontline")) {
    return `Do not burn the first cooldown cycle only into ${enemy.name}'s front line unless that also opens backline access. Keep the fight long enough for your real damage pattern to matter.`;
  }

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    return `Force ${enemy.name} to show the engage route first, then turn with peel, counter-engage, or a faster second wave instead of entering blindly.`;
  }

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    return `Break ${enemy.name}'s setup from angle or timing, not by walking straight through the first layer of skillshots and zone control.`;
  }

  if (isFragile(enemy) && hasAnyArchetype(champion, ["pick", "burst", "dive"])) {
    return `Track ${enemy.name} as a punishable target whenever vision breaks, but only commit once peel or return burst is already taxed.`;
  }

  return buildGeneratedTeamfightPlan(champion);
}

function buildMatchupThreatNotes(champion, enemy, role, caution) {
  const notes = [];

  if (hasAnyArchetype(enemy, ["poke", "control"])) {
    notes.push(`If lane tempo slips, ${enemy.name} can tax every setup before the real fight even starts.`);
  }

  if (hasAnyArchetype(enemy, ["engage", "dive"])) {
    notes.push(`Missing vision on ${enemy.name} makes river and side entries much riskier than they look.`);
  }

  if (enemy.attackType === "ranged" && champion.attackType === "melee" && role !== "jungle") {
    notes.push(`${enemy.name} wins by forcing bad approach angles, not by giving you repeated full trades for free.`);
  }

  if (hasArchetype(enemy, "frontline")) {
    notes.push(`${enemy.name} can drag fights long enough that sloppy burst rotations lose value quickly.`);
  }

  return notes.slice(0, 2).join(" ") || buildGeneratedThreatNotes(champion, caution);
}

function buildExactGuideRows(champion, role, currentPatch, profile, baseItems, skillOrder, champions, sortRef) {
  const opponents = champions.filter(
    (enemy) => enemy.slug !== champion.slug && enemy.roles.includes(role)
  );

  return opponents.map((enemy) => ({
    id: randomUUID(),
    status: "published",
    sort: sortRef.value++,
    champion_slug: champion.slug,
    role,
    enemy_slug: enemy.slug,
    patch_version: champion.patchVersion || currentPatch,
    overview: buildMatchupOverview(champion, enemy, role, profile),
    starter_items: joinMultiline(buildMatchupStarterItems(baseItems, champion, enemy, role)),
    core_items: joinMultiline(buildMatchupCoreItems(baseItems, enemy)),
    situational_items: joinMultiline(buildMatchupSituationalItems(baseItems, enemy)),
    boots: joinMultiline(buildMatchupBoots(baseItems, enemy)),
    skill_order: joinMultiline(
      skillOrder.length > 0 ? skillOrder : ["Use your highest leverage basic spell on cooldown discipline."]
    ),
    lane_plan: buildMatchupLanePlan(champion, enemy, role),
    mid_game_plan: buildMatchupMidGamePlan(champion, enemy, role),
    teamfight_plan: buildMatchupTeamfightPlan(champion, enemy),
    threat_notes: buildMatchupThreatNotes(champion, enemy, role, profile?.caution || ""),
  }));
}

function joinMultiline(values) {
  return values.filter(Boolean).join("\n");
}

function isCarry(champion) {
  return (
    champion.roles.includes("adc") ||
    hasTag(champion, "marksman") ||
    hasAnyArchetype(champion, ["dps", "scaling", "burst"])
  );
}

function isFragile(champion) {
  return !hasArchetype(champion, "frontline") && Number(champion.durabilityTier || 0) <= 2;
}

function pushReason(reasons, message) {
  if (message && !reasons.includes(message)) {
    reasons.push(message);
  }
}

function evaluateAllyPair(subject, other, role) {
  let score = 0;
  const reasons = [];

  if (hasArchetype(subject, "frontline") && isCarry(other)) {
    score += 8;
    pushReason(reasons, `${subject.name} gives ${other.name} the front space needed to deal damage safely.`);
  }

  if (isCarry(subject) && hasAnyArchetype(other, ["frontline", "peel", "utility", "engage"])) {
    score += 7;
    pushReason(reasons, `${other.name} adds the setup or peel that lets ${subject.name} convert fights consistently.`);
  }

  if (
    hasAnyArchetype(subject, ["engage", "pick", "dive"]) &&
    hasAnyArchetype(other, ["burst", "control", "pick", "dive"])
  ) {
    score += 6;
    pushReason(reasons, `${subject.name} and ${other.name} chain first contact into reliable follow-up.`);
  }

  if (hasAnyArchetype(subject, ["utility", "peel"]) && isCarry(other)) {
    score += 6;
    pushReason(reasons, `${subject.name} stabilizes fights so ${other.name} can stay on its best damage pattern.`);
  }

  if (
    hasAnyArchetype(subject, ["roam", "pick"]) &&
    hasAnyArchetype(other, ["roam", "engage", "pick", "burst"])
  ) {
    score += 4;
    pushReason(reasons, `${subject.name} and ${other.name} convert tempo windows into catches more cleanly.`);
  }

  if (role === "support" && other.roles.includes("adc")) {
    score += 6;
    pushReason(reasons, `${subject.name} gives bot lane a clearer structure for an allied marksman.`);
  }

  if (role === "adc" && other.roles.includes("support")) {
    score += 6;
    pushReason(reasons, `${other.name} gives ${subject.name} better lane shape and first-fight setup.`);
  }

  if (
    role === "jungle" &&
    other.roles.includes("mid") &&
    (hasAnyArchetype(subject, ["engage", "pick", "dive"]) || Number(subject.roamTier || 0) >= 4) &&
    (Number(other.waveclearTier || 0) >= 3 || Number(other.crowdControlTier || 0) >= 3)
  ) {
    score += 5;
    pushReason(reasons, `${subject.name} can sync especially well with ${other.name}'s mid priority and setup.`);
  }

  if (
    subject.damageProfile &&
    other.damageProfile &&
    subject.damageProfile !== other.damageProfile &&
    subject.damageProfile !== "hybrid" &&
    other.damageProfile !== "hybrid"
  ) {
    score += 3;
    pushReason(reasons, `${subject.name} and ${other.name} pressure itemization from different damage angles.`);
  }

  return {
    score: clamp(Math.round(score * 0.45), 0, 6),
    reason: reasons.slice(0, 2).join(" "),
  };
}

function evaluateEnemyPair(subject, other) {
  let score = 0;
  const reasons = [];

  if (hasArchetype(other, "frontline")) {
    if (hasAnyArchetype(subject, ["anti-tank", "dps", "scaling"])) {
      score += 8;
      pushReason(reasons, `${subject.name} has the sustained profile needed into ${other.name}'s frontline pattern.`);
    } else if (hasAnyArchetype(subject, ["burst", "pick"]) && !hasAnyArchetype(subject, ["anti-tank", "dps"])) {
      score -= 7;
      pushReason(reasons, `${other.name} can absorb ${subject.name}'s first pattern and drag fights too long.`);
    }
  }

  if (hasAnyArchetype(other, ["engage", "dive"])) {
    if (hasAnyArchetype(subject, ["peel", "utility", "frontline"]) || Number(subject.mobilityTier || 0) >= 4) {
      score += 6;
      pushReason(reasons, `${subject.name} has tools to survive or answer ${other.name}'s engage window.`);
    } else if (isFragile(subject) && Number(subject.mobilityTier || 0) <= 2) {
      score -= 6;
      pushReason(reasons, `${other.name} can punish ${subject.name} hard if it gets the first clean entry.`);
    }
  }

  if (hasArchetype(other, "poke")) {
    if (hasAnyArchetype(subject, ["engage", "pick", "dive"]) || Number(subject.mobilityTier || 0) >= 4) {
      score += 7;
      pushReason(reasons, `${subject.name} can break ${other.name}'s poke setup before it resets fully.`);
    } else if (subject.attackType === "melee" && Number(subject.mobilityTier || 0) <= 2) {
      score -= 7;
      pushReason(reasons, `${subject.name} struggles to cross space cleanly into ${other.name}'s poke pattern.`);
    }
  }

  if (isFragile(other) && hasAnyArchetype(subject, ["pick", "burst", "dive"])) {
    score += 5;
    pushReason(reasons, `${subject.name} can threaten ${other.name} whenever vision control breaks.`);
  }

  if (hasAnyArchetype(other, ["peel", "utility"]) && hasAnyArchetype(subject, ["dive", "burst"])) {
    score -= 5;
    pushReason(reasons, `${other.name} has peel patterns that reduce ${subject.name}'s burst reliability.`);
  }

  if (hasAnyArchetype(other, ["pick"]) && isFragile(subject) && Number(subject.mobilityTier || 0) <= 2) {
    score -= 4;
    pushReason(reasons, `${other.name} can punish the windows where ${subject.name} has to walk into vision.`);
  }

  if (hasTag(other, "marksman") && hasAnyArchetype(subject, ["engage", "pick", "dive"])) {
    score += 4;
    pushReason(reasons, `${subject.name} has a direct route onto ${other.name} if fights start on your timing.`);
  }

  if (hasArchetype(other, "anti-tank") && hasArchetype(subject, "frontline")) {
    score -= 4;
    pushReason(reasons, `${other.name} punishes the slower front-to-back pattern ${subject.name} prefers.`);
  }

  return {
    score: clamp(Math.round(score * 0.45), -6, 6),
    reason: reasons.slice(0, 2).join(" "),
  };
}

function toChampionModel(row) {
  return {
    slug: String(row.slug || "").trim().toLowerCase(),
    name: row.name,
    title: row.title || "",
    shortBio: row.short_bio || "",
    roles: splitCsv(row.roles_csv),
    archetypes: splitCsv(row.archetypes_csv),
    attackType: row.attack_type || "",
    difficulty: row.difficulty ?? null,
    patchVersion: row.patch_version || null,
    tags: splitCsv(row.tags_csv),
    partype: row.partype || "",
    infoScores: {
      attack: Number(row.info_attack || 0),
      defense: Number(row.info_defense || 0),
      magic: Number(row.info_magic || 0),
    },
    stats: parseJson(row.stats_json, {}),
    passiveName: row.passive_name || "",
    portraitUrl: row.portrait_url || "",
    damageProfile: row.damage_profile || "",
    powerCurve: row.power_curve || "balanced",
    mobilityTier: Number(row.mobility_tier || 0),
    durabilityTier: Number(row.durability_tier || 0),
    crowdControlTier: Number(row.crowd_control_tier || 0),
    waveclearTier: Number(row.waveclear_tier || 0),
    engageTier: Number(row.engage_tier || 0),
    utilityTier: Number(row.utility_tier || 0),
    objectiveTier: Number(row.objective_tier || 0),
    roamTier: Number(row.roam_tier || 0),
    identitySummary: row.identity_summary || "",
    strengths: splitFlexibleList(row.strengths_text),
    weaknesses: splitFlexibleList(row.weaknesses_text),
    allyTips: splitFlexibleList(row.ally_tips),
    enemyTips: splitFlexibleList(row.enemy_tips),
    spells: parseJson(row.spells_json, []),
  };
}

function hasCuratedJungleMetricOverride(champion) {
  return champion.roles.includes("jungle") && Boolean(CURATED_JUNGLE_METRIC_OVERRIDES[champion.slug]);
}

function applyCuratedJungleChampionMetrics(champion) {
  if (!hasCuratedJungleMetricOverride(champion)) {
    return champion;
  }

  const override = CURATED_JUNGLE_METRIC_OVERRIDES[champion.slug];

  return {
    ...champion,
    damageProfile: override.damageProfile || champion.damageProfile,
    objectiveTier: override.objectiveTier ?? champion.objectiveTier,
  };
}

function buildProfileRows(champions, currentPatch) {
  let sort = 1;

  return champions.flatMap((champion) =>
    champion.roles.map((role) => {
      const curatedOverride =
        role === "jungle" ? getCuratedJungleProfileOverride(champion) : null;
      const roleAdjustment = getCuratedRoleProfileAdjustments(champion, role);
      const generatedBaseScore = clamp(
        scoreRoleFit(champion, role) + roleAdjustment.baseDelta,
        45,
        92
      );
      const generatedBlindScore = clamp(
        buildBlindScore(champion, role) + roleAdjustment.blindDelta,
        30,
        70
      );
      const baseScore = curatedOverride?.baseScore ?? generatedBaseScore;
      const blindScore = curatedOverride?.blindScore ?? generatedBlindScore;
      const priorityTier =
        curatedOverride?.priorityTier ||
        (baseScore >= 80 ? "S" : baseScore >= 70 ? "A" : baseScore >= 60 ? "B" : "C");

      return {
        id: randomUUID(),
        status: "published",
        sort: sort++,
        champion_slug: champion.slug,
        role,
        patch_version: champion.patchVersion || currentPatch,
        priority_tier: priorityTier,
        base_score: baseScore,
        blind_score: blindScore,
        strengths: joinMultiline(
          curatedOverride?.strengths || buildProfileStrengths(champion, role)
        ),
        caution: curatedOverride?.caution || buildProfileCaution(champion, role),
        featured_reason:
          curatedOverride?.featuredReason || buildFeaturedReason(champion, role),
      };
    })
  );
}

function buildGuideRows(champions, currentPatch, profileMap) {
  const sortRef = {
    value: 1,
  };

  return champions.flatMap((champion) =>
    champion.roles.flatMap((role) => {
      const profile = profileMap.get(`${champion.slug}:${role}`);
      const curatedGuide =
        role === "jungle" ? getCuratedJungleGuideOverride(champion) : null;
      const items = curatedGuide || buildGeneratedItems(champion, role);
      const skillOrder = buildSkillOrderGuide(champion, role);

      const genericGuide = {
        id: randomUUID(),
        status: "published",
        sort: sortRef.value++,
        champion_slug: champion.slug,
        role,
        enemy_slug: null,
        patch_version: champion.patchVersion || currentPatch,
        overview: curatedGuide?.overview || buildGeneratedOverview(champion, profile),
        starter_items: joinMultiline(items.starterItems),
        core_items: joinMultiline(items.coreItems),
        situational_items: joinMultiline(items.situationalItems),
        boots: joinMultiline(items.boots),
        skill_order: joinMultiline(
          skillOrder.length > 0 ? skillOrder : ["Use your highest leverage basic spell on cooldown discipline."]
        ),
        lane_plan: curatedGuide?.lanePlan || buildGeneratedLanePlan(champion),
        mid_game_plan:
          curatedGuide?.midGamePlan || buildGeneratedMidGamePlan(champion),
        teamfight_plan:
          curatedGuide?.teamfightPlan || buildGeneratedTeamfightPlan(champion),
        threat_notes:
          curatedGuide?.threatNotes ||
          buildGeneratedThreatNotes(champion, profile?.caution || ""),
      };

      const exactGuides = buildExactGuideRows(
        champion,
        role,
        currentPatch,
        profile,
        items,
        skillOrder,
        champions,
        sortRef
      );

      return [genericGuide, ...exactGuides];
    })
  );
}

function evaluateCuratedJungleAllyPair(subject, other) {
  let score = 0;
  const reasons = [];
  const otherHasLanePriority =
    Number(other.waveclearTier || 0) >= 3 || hasAnyArchetype(other, ["control", "poke"]);
  const otherHasSetup =
    Number(other.crowdControlTier || 0) >= 3 ||
    hasAnyArchetype(other, ["engage", "pick", "control", "utility"]);

  if (
    CURATED_JUNGLE_OBJECTIVE_SPECIALISTS.has(subject.slug) &&
    ((other.roles.includes("mid") && otherHasLanePriority) ||
      (other.roles.includes("support") && otherHasSetup))
  ) {
    score += 8;
    pushReason(
      reasons,
      `${subject.name} cashes out ${other.name}'s move-first windows into faster dragon and herald control.`
    );
  }

  if (
    CURATED_JUNGLE_ENGAGE_TEMPO.has(subject.slug) &&
    (other.roles.includes("mid") || other.roles.includes("support")) &&
    otherHasSetup
  ) {
    score += 7;
    pushReason(
      reasons,
      `${subject.name} and ${other.name} can force first contact before the enemy draft finishes setting up.`
    );
  }

  if (
    other.roles.includes("top") &&
    hasAnyArchetype(other, ["frontline", "engage"]) &&
    (CURATED_JUNGLE_OBJECTIVE_SPECIALISTS.has(subject.slug) ||
      CURATED_JUNGLE_ENGAGE_TEMPO.has(subject.slug))
  ) {
    score += 5;
    pushReason(
      reasons,
      `${other.name} stabilizes top side so ${subject.name} can play earlier for river and first objectives.`
    );
  }

  if (other.roles.includes("adc") && CURATED_JUNGLE_FRONTLINE_SETUP.has(subject.slug)) {
    score += 6;
    pushReason(
      reasons,
      `${subject.name} gives an allied marksman more front-to-back structure around the first big fights.`
    );
  }

  if (
    CURATED_JUNGLE_MAGIC_SOURCES.has(subject.slug) &&
    other.damageProfile === "physical"
  ) {
    score += 4;
    pushReason(
      reasons,
      `${subject.name} breaks up an overly physical damage profile with real magic threat.`
    );
  }

  return {
    score: clamp(Math.round(score / 2), 0, 7),
    reason: reasons.slice(0, 2).join(" "),
  };
}

function evaluateCuratedJungleEnemyPair(subject, other) {
  let score = 0;
  const reasons = [];

  if (hasArchetype(other, "frontline")) {
    if (
      CURATED_JUNGLE_ANTI_TANK.has(subject.slug) ||
      CURATED_JUNGLE_OBJECTIVE_SPECIALISTS.has(subject.slug)
    ) {
      score += 8;
      pushReason(
        reasons,
        `${subject.name} keeps value into ${other.name} by burning longer fights and neutral setups more cleanly.`
      );
    } else if (CURATED_JUNGLE_PICK_DIVE.has(subject.slug)) {
      score -= 7;
      pushReason(
        reasons,
        `${other.name} can slow fights down enough that ${subject.name} loses some of its fast-kill pressure.`
      );
    }
  }

  if (
    hasAnyArchetype(other, ["poke", "control"]) &&
    Number(other.waveclearTier || 0) >= 3
  ) {
    if (
      CURATED_JUNGLE_ANTI_POKE.has(subject.slug) ||
      CURATED_JUNGLE_ENGAGE_TEMPO.has(subject.slug)
    ) {
      score += 7;
      pushReason(
        reasons,
        `${subject.name} can break ${other.name}'s slower poke or reset pattern before it controls the map.`
      );
    } else if (subject.attackType === "melee" && Number(subject.mobilityTier || 0) <= 3) {
      score -= 6;
      pushReason(
        reasons,
        `${subject.name} can get taxed hard crossing space into ${other.name}'s poke and wave control.`
      );
    }
  }

  if (isFragile(other) && CURATED_JUNGLE_PICK_DIVE.has(subject.slug)) {
    score += 6;
    pushReason(
      reasons,
      `${subject.name} has a clean route onto ${other.name} whenever side vision breaks.`
    );
  }

  if (
    hasAnyArchetype(other, ["engage", "dive"]) &&
    CURATED_JUNGLE_FRONTLINE_SETUP.has(subject.slug)
  ) {
    score += 5;
    pushReason(
      reasons,
      `${subject.name} gives your draft a sturdier first answer into ${other.name}'s engage windows.`
    );
  }

  return {
    score: clamp(Math.round(score / 2), -6, 6),
    reason: reasons.slice(0, 2).join(" "),
  };
}

function evaluateCuratedLaneEnemyPair(subject, other, role) {
  let score = 0;
  const reasons = [];

  if (role === "top" && isPokePressureChampion(other)) {
    if (CURATED_TOP_ANTI_POKE.has(subject.slug)) {
      score += 8;
      pushReason(
        reasons,
        `${subject.name} gives top lane a cleaner way to break ${other.name}'s poke and spacing pattern.`
      );
    }

    if (CURATED_TOP_POKE_BAIT.has(subject.slug)) {
      score -= 8;
      pushReason(
        reasons,
        `${subject.name} is too easy for ${other.name} to tax before your side ever gets a clean engage window.`
      );
    }
  }

  if (role === "mid" && isDiveThreatChampion(other)) {
    if (CURATED_MID_ANTI_DIVE.has(subject.slug)) {
      score += 8;
      pushReason(
        reasons,
        `${subject.name} gives mid lane a sturdier answer into ${other.name}'s dive or first-contact threat.`
      );
    }

    if (CURATED_MID_DIVE_BAIT.has(subject.slug)) {
      score -= 7;
      pushReason(
        reasons,
        `${subject.name} is easier for ${other.name} to punish if the enemy comp reaches backline access first.`
      );
    }
  }

  if (role === "mid" && isSquishyBacklinerChampion(other) && CURATED_MID_PUNISH_SQUISHY.has(subject.slug)) {
    score += 7;
    pushReason(
      reasons,
      `${subject.name} can punish ${other.name} before fights flatten into a full front-to-back setup.`
    );
  }

  if (role === "mid" && hasArchetype(other, "frontline") && CURATED_MID_ANTI_FRONTLINE.has(subject.slug)) {
    score += 6;
    pushReason(
      reasons,
      `${subject.name} keeps real DPS value into ${other.name} instead of losing impact once frontlines stack up.`
    );
  }

  return {
    score: clamp(Math.round(score / 2), -6, 6),
    reason: reasons.slice(0, 2).join(" "),
  };
}

function mergePairEvaluations(primary, secondary) {
  return {
    score: clamp(primary.score + secondary.score, -6, 6),
    reason: [primary.reason, secondary.reason].filter(Boolean).join(" ").trim(),
  };
}

function buildPairScoreRows(champions, currentPatch) {
  const rows = [];
  let sort = 1;

  for (const subject of champions) {
    for (const role of subject.roles) {
      const allyCandidates = [];
      const enemyCandidates = [];

      for (const other of champions) {
        if (other.slug === subject.slug) {
          continue;
        }

        const ally =
          role === "jungle"
            ? evaluateCuratedJungleAllyPair(subject, other)
            : evaluateAllyPair(subject, other, role);

        if (ally.score >= 4 && ally.reason) {
          allyCandidates.push({
            subject,
            other,
            role,
            relation_type: "ally",
            score: ally.score,
            reason: ally.reason,
          });
        }

        const enemy =
          role === "jungle"
            ? evaluateCuratedJungleEnemyPair(subject, other)
            : role === "top" || role === "mid"
              ? mergePairEvaluations(
                  evaluateEnemyPair(subject, other),
                  evaluateCuratedLaneEnemyPair(subject, other, role)
                )
              : evaluateEnemyPair(subject, other);

        if (Math.abs(enemy.score) >= 4 && enemy.reason) {
          enemyCandidates.push({
            subject,
            other,
            role,
            relation_type: "enemy",
            score: enemy.score,
            reason: enemy.reason,
          });
        }
      }

      allyCandidates
        .sort(
          (left, right) =>
            right.score - left.score || left.other.name.localeCompare(right.other.name)
        )
        .slice(0, 8)
        .forEach((entry) => {
          rows.push({
            id: randomUUID(),
            status: "published",
            sort: sort++,
            subject_slug: entry.subject.slug,
            other_slug: entry.other.slug,
            relation_type: entry.relation_type,
            role: entry.role,
            patch_version: entry.subject.patchVersion || currentPatch,
            score: entry.score,
            reason: entry.reason,
          });
        });

      enemyCandidates
        .sort(
          (left, right) =>
            Math.abs(right.score) - Math.abs(left.score) ||
            right.score - left.score ||
            left.other.name.localeCompare(right.other.name)
        )
        .slice(0, 12)
        .forEach((entry) => {
          rows.push({
            id: randomUUID(),
            status: "published",
            sort: sort++,
            subject_slug: entry.subject.slug,
            other_slug: entry.other.slug,
            relation_type: entry.relation_type,
            role: entry.role,
            patch_version: entry.subject.patchVersion || currentPatch,
            score: entry.score,
            reason: entry.reason,
          });
        });
    }
  }

  return rows;
}

async function writeCuratedChampionMetricOverrides(connection, champions) {
  for (const champion of champions) {
    if (!hasCuratedJungleMetricOverride(champion)) {
      continue;
    }

    await connection.query(
      `
        UPDATE champions
        SET damage_profile = ?, objective_tier = ?
        WHERE slug = ?
      `,
      [champion.damageProfile || null, champion.objectiveTier ?? null, champion.slug]
    );
  }
}

async function readCounts(connection) {
  const [rows] = await connection.query(`
    SELECT 'champion_pick_profiles' AS name, COUNT(*) AS count FROM champion_pick_profiles
    UNION ALL SELECT 'champion_pair_scores', COUNT(*) FROM champion_pair_scores
    UNION ALL SELECT 'champion_game_guides', COUNT(*) FROM champion_game_guides
  `);

  return Object.fromEntries(rows.map((row) => [row.name, Number(row.count || 0)]));
}

async function insertRows(connection, table, columns, rows) {
  for (let start = 0; start < rows.length; start += INSERT_CHUNK_SIZE) {
    const chunk = rows.slice(start, start + INSERT_CHUNK_SIZE);
    const placeholders = chunk
      .map(() => `(${columns.map(() => "?").join(", ")})`)
      .join(", ");
    const values = [];

    for (const row of chunk) {
      for (const column of columns) {
        values.push(row[column] ?? null);
      }
    }

    await connection.query(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${placeholders}`,
      values
    );
  }
}

async function main() {
  const replace = process.argv.includes("--replace");
  const connection = await mysql.createConnection({
    host: "127.0.0.1",
    port: 3306,
    user: "root",
    password: "",
    database: "leagueassistant",
  });

  try {
    const [patchRows] = await connection.query(
      "SELECT version FROM lol_patches WHERE is_current = 1 ORDER BY synced_at DESC LIMIT 1"
    );
    const currentPatch = patchRows[0]?.version || "16.6.1";

    const [championRows] = await connection.query(`
      SELECT
        slug,
        name,
        title,
        short_bio,
        roles_csv,
        archetypes_csv,
        attack_type,
        difficulty,
        patch_version,
        tags_csv,
        partype,
        info_attack,
        info_defense,
        info_magic,
        stats_json,
        passive_name,
        portrait_url,
        damage_profile,
        power_curve,
        mobility_tier,
        durability_tier,
        crowd_control_tier,
        waveclear_tier,
        engage_tier,
        utility_tier,
        objective_tier,
        roam_tier,
        identity_summary,
        strengths_text,
        weaknesses_text,
        ally_tips,
        enemy_tips,
        spells_json
      FROM champions
      WHERE status = 'published'
      ORDER BY slug
    `);

    const champions = championRows
      .map(toChampionModel)
      .filter((champion) => champion.roles.length > 0)
      .map(applyCuratedJungleChampionMetrics);
    const before = await readCounts(connection);
    const championMetricOverrides = champions.filter(hasCuratedJungleMetricOverride).length;

    const profileRows = buildProfileRows(champions, currentPatch);
    const profileMap = new Map(
      profileRows.map((row) => [
        `${row.champion_slug}:${row.role}`,
        {
          featured_reason: row.featured_reason,
          caution: row.caution,
        },
      ])
    );
    const guideRows = buildGuideRows(champions, currentPatch, profileMap);
    const pairScoreRows = buildPairScoreRows(champions, currentPatch);

    await connection.beginTransaction();

    await writeCuratedChampionMetricOverrides(connection, champions);

    if (replace || before.champion_pick_profiles === 0) {
      await connection.query("DELETE FROM champion_pick_profiles");
      await insertRows(
        connection,
        "champion_pick_profiles",
        [
          "id",
          "status",
          "sort",
          "champion_slug",
          "role",
          "patch_version",
          "priority_tier",
          "base_score",
          "blind_score",
          "strengths",
          "caution",
          "featured_reason",
        ],
        profileRows
      );
    }

    if (replace || before.champion_game_guides === 0) {
      await connection.query("DELETE FROM champion_game_guides");
      await insertRows(
        connection,
        "champion_game_guides",
        [
          "id",
          "status",
          "sort",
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
        ],
        guideRows
      );
    }

    if (replace || before.champion_pair_scores === 0) {
      await connection.query("DELETE FROM champion_pair_scores");
      await insertRows(
        connection,
        "champion_pair_scores",
        [
          "id",
          "status",
          "sort",
          "subject_slug",
          "other_slug",
          "relation_type",
          "role",
          "patch_version",
          "score",
          "reason",
        ],
        pairScoreRows
      );
    }

    await connection.commit();

    const after = await readCounts(connection);

    console.log(
      JSON.stringify(
        {
          replace,
          currentPatch,
          champions: champions.length,
          championMetricOverrides,
          generated: {
            profiles: profileRows.length,
            guides: guideRows.length,
            pairScores: pairScoreRows.length,
          },
          before,
          after,
        },
        null,
        2
      )
    );
  } catch (error) {
    await connection.rollback();
    console.error(error.stack || String(error));
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

await main();
