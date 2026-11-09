import {
  buildLookupTerms,
  resolveAttackType,
  resolveChampionAccentColor,
  resolveChampionArchetypes,
  resolveChampionRoles,
} from "./champion-taxonomy.js";
import { resolveChampionStrategyProfile } from "./champion-strategy.js";

const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_SOURCE = "riot-ddragon";
const DEFAULT_REGION = "global";
const DEFAULT_VERSIONS_URL =
  "https://ddragon.leagueoflegends.com/api/versions.json";
const DEFAULT_CDN_BASE_URL = "https://ddragon.leagueoflegends.com/cdn";
const DEFAULT_SPLASH_BASE_URL =
  "https://ddragon.leagueoflegends.com/cdn/img/champion/splash";
const DEFAULT_LOADING_BASE_URL =
  "https://ddragon.leagueoflegends.com/cdn/img/champion/loading";
const SPELL_SLOTS = ["Q", "W", "E", "R"];

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = String(value).trim().toLowerCase();

  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  return fallback;
}

function parseTimeout(value) {
  const parsed = Number.parseInt(String(value ?? DEFAULT_TIMEOUT_MS), 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TIMEOUT_MS;
  }

  return parsed;
}

function parseVersionParts(version) {
  const [majorPart = "0", minorPart = "0"] = String(version).split(".");

  return {
    major: Number.parseInt(majorPart, 10) || 0,
    minor: Number.parseInt(minorPart, 10) || 0,
  };
}

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "LeagueAssistant-Directus/1.0",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function decodeBasicEntities(value) {
  return String(value || "")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function stripMarkup(value) {
  return decodeBasicEntities(value)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitTextList(values) {
  return Array.isArray(values)
    ? values.map(stripMarkup).filter(Boolean)
    : [];
}

function buildChampionAssetUrl(version, group, filename) {
  if (!filename) {
    return "";
  }

  return `${DEFAULT_CDN_BASE_URL}/${version}/img/${group}/${filename}`;
}

function buildSplashUrl(championId, skinNumber) {
  return `${DEFAULT_SPLASH_BASE_URL}/${championId}_${skinNumber}.jpg`;
}

function buildLoadingUrl(championId, skinNumber) {
  return `${DEFAULT_LOADING_BASE_URL}/${championId}_${skinNumber}.jpg`;
}

function normalizeChampionRecord(champion, version) {
  const attackType = resolveAttackType(champion);
  const normalizedTags = (champion.tags || []).map((tag) =>
    String(tag || "").trim().toLowerCase()
  );
  const roles = resolveChampionRoles(champion.id, normalizedTags);
  const archetypes = resolveChampionArchetypes({
    slug: champion.id,
    tags: normalizedTags,
    roles,
    attackType,
  });
  const passive = champion.passive
    ? {
        name: champion.passive.name || "",
        description: stripMarkup(champion.passive.description),
        imageUrl: buildChampionAssetUrl(
          version,
          "passive",
          champion.passive.image?.full
        ),
      }
    : null;
  const spells = (champion.spells || []).map((spell, index) => ({
    slot: SPELL_SLOTS[index] || `Spell-${index + 1}`,
    id: spell.id,
    name: spell.name,
    description: stripMarkup(spell.description),
    tooltip: stripMarkup(spell.tooltip),
    cooldown: spell.cooldown,
    cost: spell.cost,
    range: spell.range,
    resource: stripMarkup(spell.resource),
    imageUrl: buildChampionAssetUrl(version, "spell", spell.image?.full),
  }));
  const skins = (champion.skins || []).map((skin) => ({
    id: skin.id,
    num: skin.num,
    name: skin.name === "default" ? `${champion.name} Classic` : skin.name,
    splashUrl: buildSplashUrl(champion.id, skin.num),
    loadingUrl: buildLoadingUrl(champion.id, skin.num),
    isBase: skin.num === 0,
  }));
  const strategyProfile = resolveChampionStrategyProfile({
    slug: champion.id,
    name: champion.name,
    title: champion.title,
    roles,
    tags: normalizedTags,
    archetypes,
    attackType,
    difficulty: Number(champion.info?.difficulty ?? 0) || null,
    partype: champion.partype || "None",
    stats: champion.stats || {},
    infoScores: {
      attack: Number(champion.info?.attack ?? 0),
      defense: Number(champion.info?.defense ?? 0),
      magic: Number(champion.info?.magic ?? 0),
    },
  });

  return {
    slug: String(champion.id || "").trim().toLowerCase(),
    status: "published",
    sort: Number.parseInt(champion.key, 10) || null,
    name: champion.name,
    title: champion.title || "",
    roles_csv: roles.join(","),
    archetypes_csv: archetypes.join(","),
    attack_type: attackType,
    difficulty: Number(champion.info?.difficulty ?? 0) || null,
    accent_color: resolveChampionAccentColor(normalizedTags),
    lookup_terms: buildLookupTerms(champion, { roles, archetypes }),
    portrait_url: buildChampionAssetUrl(
      version,
      "champion",
      champion.image?.full
    ),
    splash_url: buildSplashUrl(champion.id, 0),
    short_bio: stripMarkup(champion.blurb),
    is_active: true,
    riot_id: champion.id,
    riot_key: String(champion.key || ""),
    patch_version: version,
    tags_csv: normalizedTags.join(","),
    partype: champion.partype || "None",
    lore: stripMarkup(champion.lore),
    ally_tips: splitTextList(champion.allytips).join("\n"),
    enemy_tips: splitTextList(champion.enemytips).join("\n"),
    info_attack: Number(champion.info?.attack ?? 0) || null,
    info_defense: Number(champion.info?.defense ?? 0) || null,
    info_magic: Number(champion.info?.magic ?? 0) || null,
    stats_json: JSON.stringify(champion.stats || {}),
    passive_name: passive?.name || "",
    passive_description: passive?.description || "",
    passive_image_url: passive?.imageUrl || "",
    spells_json: JSON.stringify(spells),
    skins_json: JSON.stringify(skins),
    damage_profile: strategyProfile.damageProfile,
    power_curve: strategyProfile.powerCurve,
    mobility_tier: strategyProfile.mobilityTier,
    durability_tier: strategyProfile.durabilityTier,
    crowd_control_tier: strategyProfile.crowdControlTier,
    waveclear_tier: strategyProfile.waveclearTier,
    engage_tier: strategyProfile.engageTier,
    utility_tier: strategyProfile.utilityTier,
    objective_tier: strategyProfile.objectiveTier,
    roam_tier: strategyProfile.roamTier,
    identity_summary: strategyProfile.identitySummary,
    strengths_text: strategyProfile.strengths.join("\n"),
    weaknesses_text: strategyProfile.weaknesses.join("\n"),
  };
}

async function fetchFromDataDragon({ region, timeoutMs }) {
  if (region === DEFAULT_REGION) {
    const versions = await fetchJson(DEFAULT_VERSIONS_URL, timeoutMs);

    if (!Array.isArray(versions) || versions.length === 0) {
      throw new Error("Riot Data Dragon versions list is empty.");
    }

    return {
      version: versions[0],
      region,
      source: DEFAULT_SOURCE,
      sourceUrl: DEFAULT_VERSIONS_URL,
    };
  }

  const realmUrl = `https://ddragon.leagueoflegends.com/realms/${region}.json`;
  const realm = await fetchJson(realmUrl, timeoutMs);

  if (!realm?.v) {
    throw new Error(`Realm response for "${region}" does not contain version.`);
  }

  return {
    version: realm.v,
    region,
    source: DEFAULT_SOURCE,
    sourceUrl: realmUrl,
  };
}

export async function fetchChampionCatalog(version, timeoutMs) {
  const url = `${DEFAULT_CDN_BASE_URL}/${version}/data/en_US/championFull.json`;
  const payload = await fetchJson(url, timeoutMs);
  const champions = Object.values(payload?.data || {});

  if (!Array.isArray(champions) || champions.length === 0) {
    throw new Error(`Champion catalog is empty for patch ${version}.`);
  }

  return champions.map((champion) => normalizeChampionRecord(champion, version));
}

export function resolveSyncConfig(env) {
  return {
    enabled: parseBoolean(env.LOL_VERSION_SYNC_ENABLED, true),
    runOnStart: parseBoolean(env.LOL_VERSION_SYNC_RUN_ON_START, false),
    cron: env.LOL_VERSION_SYNC_CRON || "0 5 * * *",
    source: env.LOL_VERSION_SYNC_SOURCE || DEFAULT_SOURCE,
    region: env.LOL_VERSION_SYNC_REGION || DEFAULT_REGION,
    timeoutMs: parseTimeout(env.LOL_VERSION_SYNC_TIMEOUT_MS),
  };
}

export async function fetchLatestVersionDescriptor(config) {
  if (config.source !== DEFAULT_SOURCE) {
    throw new Error(`Unsupported version source "${config.source}".`);
  }

  const descriptor = await fetchFromDataDragon(config);
  const parsed = parseVersionParts(descriptor.version);

  return {
    ...descriptor,
    major: parsed.major,
    minor: parsed.minor,
    syncedAt: new Date(),
  };
}
