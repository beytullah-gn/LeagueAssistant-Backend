const ULTIMATE_LEVELS = new Set([6, 11, 16]);

const EXACT_SKILL_PATHS = {
  "ashe:adc": createLevelPath({
    opening: ["W", "Q", "E"],
    maxOrder: ["W", "Q", "E"],
    notes: "Open W for lane control, then lean into Q once fights start lasting long enough to fully cash the DPS window.",
  }),
  "azir:mid": createLevelPath({
    opening: ["W", "Q", "E"],
    maxOrder: ["W", "Q", "E"],
    notes: "Open W for soldier uptime, then keep Q second so reposition windows stay clean around trades and setup.",
  }),
  "braum:support": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q is the lane-start spell, E scales front-to-back protection, and W stays tertiary utility.",
  }),
  "cassiopeia:mid": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["E", "Q", "W"],
    notes: "Get poison access early, then max E because that is the real sustained damage tool once poison uptime is stable.",
  }),
  "corki:mid": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q keeps trades and shove clean, while E is the second max once extended fights start mattering more.",
  }),
  "darius:top": {
    levels: ["W", "Q", "E", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Open W for first-contact threat, then fully lean into Q damage and E control before finishing W.",
  },
  "ezreal:adc": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q is the full damage engine, while E second makes the mid-game spacing pattern much harder to punish.",
  }),
  "hwei:mid": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q carries shove and damage, while E second improves zone control and self-peel around real fights.",
  }),
  "jhin:adc": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "W", "E"],
    notes: "Q gives the cleanest lane damage, W keeps pick threat online, and E stays last as trap utility.",
  }),
  "kaisa:adc": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q is the first burst breakpoint, then E improves repositioning and all-in timing before W becomes worth ranks.",
  }),
  "kogmaw:adc": createLevelPath({
    opening: ["W", "Q", "E"],
    maxOrder: ["W", "Q", "E"],
    notes: "W defines the champion, Q becomes second for shred, and E stays late utility.",
  }),
  "lulu:support": createLevelPath({
    opening: ["E", "Q", "W"],
    maxOrder: ["E", "W", "Q"],
    notes: "E keeps lane trades stable, W scales the peel pattern, and Q stays tertiary poke.",
  }),
  "malphite:top": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Start Q to control lane contact, then max E second to punish auto-attack lanes and longer trades.",
  }),
  "morgana:support": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "E", "W"],
    notes: "Q is still the lane-defining threat, but E second is what keeps anti-engage value scaling into the fights that matter.",
  }),
  "nilah:adc": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Nilah needs Q early for lane access and wave contact, then E second for repeated melee entries and follow-through.",
  }),
  "orianna:mid": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "W", "E"],
    notes: "Q keeps the ball moving, W is the second max for real burst and zone control, and E stays late defensive value.",
  }),
  "sivir:adc": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "W", "E"],
    notes: "Q handles lane shove and poke early, then W becomes the stronger grouped-fight damage pattern.",
  }),
  "smolder:adc": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "W", "E"],
    notes: "Q is the full stacking engine, while W second supports poke and setup before E becomes worth more ranks.",
  }),
  "thresh:support": createLevelPath({
    opening: ["E", "Q", "W"],
    maxOrder: ["Q", "E", "W"],
    notes: "Open E for lane control, then max Q for hook uptime while E keeps scaling peel and close-range control.",
  }),
  "varus:adc": createLevelPath({
    opening: ["Q", "W", "E"],
    maxOrder: ["Q", "W", "E"],
    notes: "Q keeps the poke lane real, then W second gives the best front-to-back damage conversion.",
  }),
  "xayah:adc": createLevelPath({
    opening: ["Q", "E", "W"],
    maxOrder: ["E", "W", "Q"],
    notes: "Take Q first for easy feather access, but max E before anything else because it is the real root-plus-burst breakpoint.",
  }),
  "zac:top": createLevelPath({
    opening: ["E", "W", "Q"],
    maxOrder: ["W", "E", "Q"],
    notes: "Use E to threaten first contact, then max W because it is the repeatable damage engine in longer trades and grouped fights.",
  }),
};

function normalizeKey(value) {
  return String(value || "").trim().toLowerCase();
}

function dedupeList(values, limit = 3) {
  return [...new Set(values.filter(Boolean))].slice(0, limit);
}

function createLevelPath({ opening, maxOrder, notes }) {
  const skillCounts = {
    Q: 0,
    W: 0,
    E: 0,
    R: 0,
  };
  const levels = [];

  for (let level = 1; level <= 18; level += 1) {
    if (ULTIMATE_LEVELS.has(level)) {
      levels.push("R");
      skillCounts.R += 1;
      continue;
    }

    if (level <= 3) {
      const openingSlot = opening[level - 1];

      if (canRankSlot(openingSlot, skillCounts)) {
        levels.push(openingSlot);
        skillCounts[openingSlot] += 1;
        continue;
      }
    }

    const nextSlot =
      maxOrder.find((slot) => canRankSlot(slot, skillCounts)) ||
      ["Q", "W", "E"].find((slot) => canRankSlot(slot, skillCounts)) ||
      "Q";

    levels.push(nextSlot);
    skillCounts[nextSlot] += 1;
  }

  return {
    levels,
    maxOrder,
    notes,
  };
}

function canRankSlot(slot, counts) {
  if (!slot || slot === "R") {
    return false;
  }

  return Number(counts?.[slot] || 0) < 5;
}

function buildSpellFeatureSet(spell) {
  const text = `${spell.name || ""} ${spell.description || ""}`.toLowerCase();

  return {
    damage: /damage|damaging|deals|deal/.test(text),
    cc: /stun|root|slow|knock|airborne|pull|taunt|suppression|fear|charm/.test(text),
    mobility: /dash|blink|leap|charge|untargetable|movement speed|movespeed/.test(text),
    defense: /shield|heal|barrier|protect|reduce damage|block|dodge/.test(text),
    autoAttack: /attack speed|basic attack|on-hit|empowered attack|bonus attack/.test(text),
    waveclear: /line|cone|area|aoe|pierce|multiple enemies|splash/.test(text),
  };
}

function scoreSpellForMax(spell, role, champion) {
  const features = buildSpellFeatureSet(spell);
  let score = 0;

  if (features.damage) score += 6;
  if (features.waveclear) score += 3;
  if (features.cc) score += 3;
  if (features.mobility) score += 2;
  if (features.defense) score += 2;
  if (features.autoAttack) score += 4;

  if (role === "adc") {
    if (features.autoAttack) score += 7;
    if (features.damage) score += 4;
    if (features.mobility && champion.attackType === "melee") score += 4;
  } else if (role === "support") {
    if (features.cc) score += 6;
    if (features.defense) score += 5;
    if (features.autoAttack) score -= 2;
  } else if (role === "mid") {
    if (features.waveclear) score += 5;
    if (features.damage) score += 5;
  } else if (role === "jungle") {
    if (features.mobility) score += 4;
    if (features.damage) score += 4;
  } else if (role === "top") {
    if (features.damage) score += 4;
    if (features.cc) score += 2;
    if (features.defense) score += 2;
  }

  if (champion.attackType === "melee" && spell.slot === "Q") {
    score += 2;
  }

  return score;
}

function scoreSpellForOpening(spell, role, champion) {
  const features = buildSpellFeatureSet(spell);
  let score = 0;

  if (features.damage) score += 5;
  if (features.cc) score += 3;
  if (features.waveclear) score += 2;
  if (features.mobility) score += 1;
  if (features.defense) score += 1;

  if (role === "support") {
    if (features.cc) score += 5;
    if (features.defense) score += 4;
  }

  if (role === "adc" && champion.attackType === "melee") {
    if (features.mobility) score += 2;
    if (features.autoAttack) score += 2;
  }

  if (role === "top") {
    if (features.cc) score += 2;
    if (features.damage) score += 2;
  }

  return score;
}

function buildFallbackPlan(champion, role) {
  const basicSpells = (champion.spells || [])
    .filter((spell) => ["Q", "W", "E"].includes(String(spell.slot || "").toUpperCase()))
    .map((spell) => ({
      ...spell,
      slot: String(spell.slot || "").toUpperCase(),
    }));

  if (basicSpells.length !== 3) {
    return createLevelPath({
      opening: ["Q", "W", "E"],
      maxOrder: ["Q", "W", "E"],
      notes: "Fallback plan: learn one spell by level three, then max the highest leverage combat spell first.",
    });
  }

  const maxOrder = [...basicSpells]
    .sort(
      (left, right) =>
        scoreSpellForMax(right, role, champion) - scoreSpellForMax(left, role, champion) ||
        left.slot.localeCompare(right.slot)
    )
    .map((spell) => spell.slot);

  const opening = [...basicSpells]
    .sort(
      (left, right) =>
        scoreSpellForOpening(right, role, champion) -
          scoreSpellForOpening(left, role, champion) ||
        left.slot.localeCompare(right.slot)
    )
    .map((spell) => spell.slot);

  return createLevelPath({
    opening,
    maxOrder,
    notes: `Open ${opening.join(" -> ")} for early stability, then max ${maxOrder.join(
      " > "
    )} with R at 6, 11, and 16.`,
  });
}

function buildSpellIndex(champion) {
  const index = new Map();

  for (const spell of champion.spells || []) {
    const slot = String(spell.slot || "").toUpperCase();

    if (["Q", "W", "E", "R"].includes(slot)) {
      index.set(slot, spell);
    }
  }

  return index;
}

export function buildSkillPlan(champion, role) {
  const overrideKey = `${champion.slug}:${role}`;
  const template = EXACT_SKILL_PATHS[overrideKey] || buildFallbackPlan(champion, role);
  const spellIndex = buildSpellIndex(champion);
  const maxOrder = dedupeList(template.maxOrder, 3);
  const levels = template.levels.map((slot, index) => {
    const spell = spellIndex.get(slot);

    return {
      level: index + 1,
      slot,
      spellName: spell?.name || slot,
      imageUrl: spell?.imageUrl || "",
    };
  });

  return {
    levels,
    opening: levels.slice(0, 3),
    maxOrder,
    notes: template.notes || `Max ${maxOrder.join(" > ")} with R at 6, 11, and 16.`,
  };
}

export function buildSkillOrderGuide(champion, role) {
  const skillPlan = buildSkillPlan(champion, role);
  const opening = skillPlan.opening.map((entry) => entry.slot).join(" -> ");
  const [first = "Q", second = "W", third = "E"] = skillPlan.maxOrder;

  return [
    `Levels 1-3: ${opening}.`,
    `Max ${first} first, ${second} second, and ${third} last while taking R at 6, 11, and 16.`,
    skillPlan.notes,
  ];
}

export function shouldReplaceSkillOrder(skillOrder) {
  if (!Array.isArray(skillOrder) || skillOrder.length === 0) {
    return true;
  }

  return skillOrder.every((entry) => {
    const normalized = normalizeKey(entry);

    return (
      normalized.startsWith("q") ||
      normalized.startsWith("w") ||
      normalized.startsWith("e") ||
      normalized.startsWith("levels-1-3") ||
      normalized.includes("highest leverage") ||
      normalized.includes("rank r whenever")
    );
  });
}
