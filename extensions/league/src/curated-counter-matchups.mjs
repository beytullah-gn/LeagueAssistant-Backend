function dedupeList(values, limit = 4) {
  return [...new Set(values.filter(Boolean))].slice(0, limit);
}

const EXACT_LANE_COUNTERS = [
  {
    role: "adc",
    subject: "xayah",
    enemy: "yasuo",
    score: 14,
    reason:
      "Xayah punishes Yasuo's commit with feather root threat and an untargetable reset window once he goes in.",
  },
  {
    role: "adc",
    subject: "nilah",
    enemy: "yasuo",
    score: 15,
    reason:
      "Nilah can meet Yasuo in melee space and her veil denies a large chunk of his auto-attack driven trade pattern.",
  },
  {
    role: "adc",
    subject: "sivir",
    enemy: "yasuo",
    score: 10,
    reason:
      "Sivir can break Yasuo's all-in timing with Spell Shield and wave control instead of greeting every commit head-on.",
  },
  {
    role: "adc",
    subject: "ezreal",
    enemy: "yasuo",
    score: 8,
    reason:
      "Ezreal can reset Yasuo's first commit window with range discipline and a low-commit reposition tool.",
  },
  {
    role: "top",
    subject: "jax",
    enemy: "masteryi",
    score: 12,
    reason:
      "Jax denies Master Yi's auto-attack DPS pattern and wins the long melee trade once Counter Strike is online.",
  },
  {
    role: "jungle",
    subject: "jax",
    enemy: "masteryi",
    score: 10,
    reason:
      "Jax is one of the cleaner skirmish answers to Master Yi because he directly taxes Yi's reset and auto-attack pattern.",
  },
  {
    role: "top",
    subject: "malphite",
    enemy: "yasuo",
    score: 10,
    reason:
      "Malphite punishes Yasuo's physical melee pattern and gives the lane a far sturdier anti-all-in anchor.",
  },
  {
    role: "mid",
    subject: "vex",
    enemy: "yasuo",
    score: 9,
    reason:
      "Vex punishes repeated dash entries better than most control mages and turns Yasuo's first move into real risk.",
  },
  {
    role: "mid",
    subject: "taliyah",
    enemy: "yasuo",
    score: 8,
    reason:
      "Taliyah can punish dash-reliant melee entries and makes Yasuo work much harder to reach a clean fight angle.",
  },
  {
    role: "mid",
    subject: "cassiopeia",
    enemy: "yasuo",
    score: 8,
    reason:
      "Cassiopeia turns Yasuo's dash pattern into a liability and keeps higher sustained damage once the lane stabilizes.",
  },
  {
    role: "top",
    subject: "poppy",
    enemy: "camille",
    score: 12,
    reason:
      "Poppy directly punishes Camille's dash-dependent entry pattern and makes the lane much harder to brute-force.",
  },
  {
    role: "top",
    subject: "poppy",
    enemy: "riven",
    score: 10,
    reason:
      "Poppy taxes Riven's repeated dash sequence and denies the kind of short-trade freedom Riven usually wants.",
  },
  {
    role: "top",
    subject: "poppy",
    enemy: "irelia",
    score: 10,
    reason:
      "Poppy punishes Irelia's dash-heavy entry pattern and removes a lot of the spacing freedom that lane normally offers.",
  },
];

const TEAM_COUNTER_RULES = [
  {
    role: "adc",
    subject: "xayah",
    enemy: "alistar",
    score: 6,
    reason:
      "Xayah turns hard-engage support entries into feather punish windows instead of letting the lane be purely first-contact driven.",
  },
  {
    role: "adc",
    subject: "xayah",
    enemy: "leona",
    score: 6,
    reason:
      "Xayah can punish Leona's commit window more cleanly than most marksmen once the fight reaches melee range.",
  },
  {
    role: "adc",
    subject: "xayah",
    enemy: "nautilus",
    score: 6,
    reason:
      "Xayah gives bot lane a real punish window whenever Nautilus has to over-commit into feather space.",
  },
  {
    role: "adc",
    subject: "xayah",
    enemy: "pyke",
    score: 5,
    reason:
      "Xayah is better than most marksmen at turning Pyke's first commit into return threat instead of panic disengage.",
  },
  {
    role: "adc",
    subject: "xayah",
    enemy: "rakan",
    score: 5,
    reason:
      "Xayah naturally fits fast engage mirrors because she punishes over-entry without giving up all lane pressure.",
  },
  {
    role: "adc",
    subject: "xayah",
    enemy: "rell",
    score: 5,
    reason:
      "Xayah gives bot lane cleaner anti-engage breathing room than a more static backline marksman would.",
  },
  {
    role: "adc",
    subject: "nilah",
    enemy: "alistar",
    score: 7,
    reason:
      "Nilah handles melee all-in lanes better than most marksmen once she can trade on her own timing instead of at max range.",
  },
  {
    role: "adc",
    subject: "nilah",
    enemy: "leona",
    score: 7,
    reason:
      "Nilah's melee skirmish profile and auto-attack denial give her more counterpunch value into Leona than a standard marksman.",
  },
  {
    role: "adc",
    subject: "nilah",
    enemy: "nautilus",
    score: 5,
    reason:
      "Nilah is more willing than most ADCs to live in short-range all-in windows once Nautilus commits too far forward.",
  },
  {
    role: "adc",
    subject: "nilah",
    enemy: "pyke",
    score: 5,
    reason:
      "Nilah can punish hook-based lanes by taking shorter-range trades that many traditional marksmen cannot hold.",
  },
  {
    role: "adc",
    subject: "sivir",
    enemy: "leona",
    score: 5,
    reason:
      "Sivir gives bot lane cleaner anti-engage timings because Spell Shield forces Leona to earn the first commit.",
  },
  {
    role: "adc",
    subject: "ezreal",
    enemy: "leona",
    score: 4,
    reason:
      "Ezreal lowers how often Leona gets a clean all-in window just from one missed spacing step.",
  },
  {
    role: "top",
    subject: "jax",
    enemy: "masteryi",
    score: 8,
    reason:
      "Jax remains one of the cleaner long-fight answers to Master Yi once side skirmishes and reset fights start deciding the map.",
  },
  {
    role: "top",
    subject: "malphite",
    enemy: "masteryi",
    score: 6,
    reason:
      "Malphite gives the team a sturdier front line into Master Yi and taxes his physical melee pattern better than a greedy carry top.",
  },
  {
    role: "top",
    subject: "poppy",
    enemy: "masteryi",
    score: 6,
    reason:
      "Poppy gives side fights more control into Master Yi's rush pattern than a generic bruiser answer would.",
  },
];

const CLUSTER_RULES = [
  {
    id: "anti-auto-attack",
    roles: new Set(["top", "jungle", "adc"]),
    subjects: new Set(["jax", "malphite", "nilah", "poppy", "rammus", "teemo"]),
    enemies: new Set(["belveth", "kalista", "masteryi", "samira", "tryndamere", "yasuo", "yone"]),
    score: 4,
    reason:
      "Punishes auto-attack reliant or melee carry patterns more directly than a generic stat-check answer.",
  },
  {
    id: "anti-engage-bot",
    roles: new Set(["adc"]),
    subjects: new Set(["ezreal", "nilah", "sivir", "xayah"]),
    enemies: new Set(["alistar", "leona", "nautilus", "pyke", "rakan", "rell"]),
    score: 4,
    reason:
      "Gives bot lane a more reliable answer into hard-commit engage supports.",
  },
  {
    id: "anti-dash-disruptor",
    roles: new Set(["top", "mid", "support"]),
    subjects: new Set(["cassiopeia", "janna", "poppy", "taliyah", "vex"]),
    enemies: new Set(["akali", "camille", "irelia", "leblanc", "naafiri", "pyke", "rakan", "yasuo", "yone"]),
    score: 4,
    reason:
      "Punishes dash-heavy champions instead of letting them choose fight timing for free.",
  },
];

export function evaluateCuratedCounterFit({ candidate, role, enemyChampions, laneOpponent }) {
  const reasons = [];
  let score = 0;
  const enemySlugs = new Set(enemyChampions.map((champion) => champion.slug));
  const enemyHasHardEngageSupport = [...enemySlugs].some((enemySlug) =>
    ["alistar", "leona", "nautilus", "pyke", "rakan", "rell"].includes(enemySlug)
  );

  for (const rule of EXACT_LANE_COUNTERS) {
    if (
      rule.role === role &&
      rule.subject === candidate.slug &&
      laneOpponent &&
      laneOpponent.slug === rule.enemy
    ) {
      score += rule.score;
      reasons.push(rule.reason);
    }
  }

  for (const rule of TEAM_COUNTER_RULES) {
    if (rule.role === role && rule.subject === candidate.slug && enemySlugs.has(rule.enemy)) {
      score += rule.score;
      reasons.push(rule.reason);
    }
  }

  if (role === "adc" && enemySlugs.has("yasuo") && enemyHasHardEngageSupport) {
    if (candidate.slug === "xayah") {
      score += 12;
      reasons.push(
        "Xayah is one of the cleanest bot-lane answers when enemy lane stacks Yasuo with hard engage support."
      );
    } else if (candidate.slug === "nilah") {
      score += 14;
      reasons.push(
        "Nilah thrives more than standard marksmen when enemy bot lane wants repeated melee all-ins with engage backup."
      );
    } else if (candidate.slug === "sivir") {
      score += 8;
      reasons.push(
        "Sivir is a stable anti-all-in answer when Yasuo is paired with a hard-engage support."
      );
    } else if (candidate.slug === "ezreal") {
      score += 7;
      reasons.push(
        "Ezreal can keep Yasuo-engage bot lanes from ever getting the clean first commit they want."
      );
    }
  }

  if ((role === "top" || role === "jungle") && enemySlugs.has("masteryi")) {
    if (candidate.slug === "jax") {
      score += 10;
      reasons.push(
        "Jax is one of the clearest side-fight answers to Master Yi once the game turns into longer melee skirmishes."
      );
    } else if (candidate.slug === "malphite") {
      score += 7;
      reasons.push(
        "Malphite gives the team a sturdier answer into Master Yi than another greedy damage-side top would."
      );
    } else if (candidate.slug === "poppy") {
      score += 6;
      reasons.push(
        "Poppy adds much cleaner control into Master Yi's rush pattern than a generic bruiser answer."
      );
    } else if (role === "jungle" && candidate.slug === "rammus") {
      score += 10;
      reasons.push(
        "Rammus is one of the strongest direct anti-auto-attack jungle answers into Master Yi."
      );
    }
  }

  for (const rule of CLUSTER_RULES) {
    if (!rule.roles.has(role) || !rule.subjects.has(candidate.slug)) {
      continue;
    }

    if ([...enemySlugs].some((enemySlug) => rule.enemies.has(enemySlug))) {
      score += rule.score;
      reasons.push(rule.reason);
    }
  }

  return {
    score,
    reasons: dedupeList(reasons, 3),
  };
}
