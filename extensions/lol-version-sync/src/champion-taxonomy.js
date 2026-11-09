const ROLE_PRIORITY = ["top", "jungle", "mid", "adc", "support"];

const ROLE_BUCKETS = {
  top: new Set([
    "aatrox",
    "akali",
    "ambessa",
    "aurora",
    "camille",
    "chogath",
    "darius",
    "drmundo",
    "fiora",
    "gangplank",
    "garen",
    "gnar",
    "gragas",
    "gwen",
    "illaoi",
    "irelia",
    "jax",
    "jarvaniv",
    "jayce",
    "ksante",
    "kayle",
    "kennen",
    "kled",
    "malphite",
    "mordekaiser",
    "nasus",
    "olaf",
    "ornn",
    "pantheon",
    "poppy",
    "quinn",
    "renekton",
    "riven",
    "rumble",
    "sett",
    "shen",
    "singed",
    "sion",
    "swain",
    "tahmkench",
    "teemo",
    "trundle",
    "tryndamere",
    "udyr",
    "urgot",
    "vladimir",
    "volibear",
    "warwick",
    "monkeyking",
    "yasuo",
    "yone",
    "yorick",
    "zac",
  ]),
  jungle: new Set([
    "amumu",
    "ambessa",
    "belveth",
    "brand",
    "briar",
    "diana",
    "ekko",
    "elise",
    "evelynn",
    "fiddlesticks",
    "gragas",
    "graves",
    "hecarim",
    "ivern",
    "jarvaniv",
    "karthus",
    "kayn",
    "khazix",
    "kindred",
    "leesin",
    "lillia",
    "maokai",
    "masteryi",
    "morgana",
    "naafiri",
    "nidalee",
    "nocturne",
    "nunu",
    "olaf",
    "pantheon",
    "poppy",
    "rammus",
    "reksai",
    "rell",
    "rengar",
    "sejuani",
    "shaco",
    "shyvana",
    "skarner",
    "taliyah",
    "talon",
    "trundle",
    "udyr",
    "vi",
    "viego",
    "volibear",
    "warwick",
    "monkeyking",
    "xinzhao",
    "zaahen",
    "zac",
  ]),
  mid: new Set([
    "ahri",
    "akali",
    "akshan",
    "anivia",
    "annie",
    "aurelionsol",
    "aurora",
    "azir",
    "brand",
    "cassiopeia",
    "corki",
    "diana",
    "ekko",
    "fizz",
    "galio",
    "heimerdinger",
    "hwei",
    "karma",
    "karthus",
    "kassadin",
    "katarina",
    "kayle",
    "leblanc",
    "lissandra",
    "lucian",
    "lux",
    "malzahar",
    "mel",
    "morgana",
    "naafiri",
    "neeko",
    "orianna",
    "pantheon",
    "qiyana",
    "ryze",
    "seraphine",
    "swain",
    "sylas",
    "syndra",
    "taliyah",
    "talon",
    "tristana",
    "twistedfate",
    "veigar",
    "velkoz",
    "vex",
    "viktor",
    "vladimir",
    "xerath",
    "yasuo",
    "yone",
    "zaahen",
    "zed",
    "ziggs",
    "zilean",
    "zoe",
  ]),
  adc: new Set([
    "aphelios",
    "ashe",
    "caitlyn",
    "corki",
    "draven",
    "ezreal",
    "jhin",
    "jinx",
    "kaisa",
    "kalista",
    "kogmaw",
    "lucian",
    "missfortune",
    "nilah",
    "quinn",
    "samira",
    "senna",
    "sivir",
    "smolder",
    "tristana",
    "twitch",
    "varus",
    "vayne",
    "xayah",
    "yunara",
    "zeri",
  ]),
  support: new Set([
    "alistar",
    "amumu",
    "annie",
    "ashe",
    "bard",
    "blitzcrank",
    "brand",
    "braum",
    "heimerdinger",
    "janna",
    "karma",
    "leona",
    "lulu",
    "lux",
    "maokai",
    "mel",
    "milio",
    "morgana",
    "nami",
    "nautilus",
    "neeko",
    "pantheon",
    "pyke",
    "rakan",
    "rell",
    "renata",
    "senna",
    "seraphine",
    "sona",
    "soraka",
    "swain",
    "tahmkench",
    "taric",
    "thresh",
    "velkoz",
    "xerath",
    "yuumi",
    "zilean",
    "zyra",
  ]),
};

const SPLIT_PUSH_CHAMPIONS = new Set([
  "camille",
  "fiora",
  "gwen",
  "illaoi",
  "jax",
  "kayle",
  "nasus",
  "trundle",
  "tryndamere",
  "yorick",
]);

const ENGAGE_CHAMPIONS = new Set([
  "alistar",
  "amumu",
  "diana",
  "galio",
  "hecarim",
  "jarvaniv",
  "ksante",
  "leona",
  "malphite",
  "maokai",
  "nautilus",
  "ornn",
  "pantheon",
  "rell",
  "rakan",
  "sejuani",
  "skarner",
  "vi",
  "volibear",
  "zac",
]);

const PICK_CHAMPIONS = new Set([
  "ahri",
  "annie",
  "ashe",
  "bard",
  "blitzcrank",
  "elise",
  "evelynn",
  "fiddlesticks",
  "leblanc",
  "lux",
  "morgana",
  "nautilus",
  "neeko",
  "pyke",
  "qiyana",
  "rengar",
  "thresh",
  "twistedfate",
  "varus",
  "veigar",
  "vi",
  "zoe",
]);

const POKE_CHAMPIONS = new Set([
  "ashe",
  "caitlyn",
  "corki",
  "ezreal",
  "heimerdinger",
  "hwei",
  "jayce",
  "jhin",
  "karma",
  "lux",
  "missfortune",
  "nidalee",
  "smolder",
  "varus",
  "velkoz",
  "xerath",
  "ziggs",
  "zoe",
]);

const PEEL_CHAMPIONS = new Set([
  "braum",
  "ezreal",
  "janna",
  "karma",
  "lulu",
  "milio",
  "morgana",
  "nami",
  "poppy",
  "renata",
  "sivir",
  "sona",
  "soraka",
  "tahmkench",
  "taric",
  "thresh",
  "xayah",
  "yuumi",
]);

const ANTI_TANK_CHAMPIONS = new Set([
  "brand",
  "cassiopeia",
  "fiora",
  "gwen",
  "kaisa",
  "kogmaw",
  "lillia",
  "smolder",
  "trundle",
  "varus",
  "vayne",
]);

const SCALING_CHAMPIONS = new Set([
  "aphelios",
  "aurelionsol",
  "jinx",
  "kassadin",
  "kayle",
  "kogmaw",
  "nasus",
  "senna",
  "smolder",
  "veigar",
  "vladimir",
]);

const DIVE_CHAMPIONS = new Set([
  "akali",
  "ambessa",
  "belveth",
  "briar",
  "camille",
  "diana",
  "hecarim",
  "irelia",
  "jarvaniv",
  "jax",
  "kaisa",
  "kayn",
  "khazix",
  "leesin",
  "nilah",
  "nocturne",
  "pantheon",
  "qiyana",
  "rengar",
  "vi",
  "viego",
  "yasuo",
  "yone",
  "zaahen",
]);

const PRIMARY_TAG_COLORS = {
  fighter: "#8f3d3a",
  tank: "#b66b2d",
  mage: "#2d6a94",
  assassin: "#9c4132",
  marksman: "#1e8a73",
  support: "#c89c3c",
};

function normalizeSlug(value) {
  return String(value || "").trim().toLowerCase();
}

function dedupe(values) {
  return [...new Set(values.filter(Boolean))];
}

function hasTag(tags, target) {
  return tags.includes(target);
}

export function resolveAttackType(champion) {
  return Number(champion?.stats?.attackrange ?? 0) >= 450 ? "ranged" : "melee";
}

export function resolveChampionRoles(slug, tags) {
  const normalizedSlug = normalizeSlug(slug);
  const manualRoles = ROLE_PRIORITY.filter((role) =>
    ROLE_BUCKETS[role].has(normalizedSlug)
  );

  if (manualRoles.length > 0) {
    return manualRoles;
  }

  const fallbackRoles = [];

  if (hasTag(tags, "marksman")) {
    fallbackRoles.push("adc");
  }

  if (hasTag(tags, "support")) {
    fallbackRoles.push("support");
  }

  if (hasTag(tags, "mage")) {
    fallbackRoles.push("mid");
  }

  if (hasTag(tags, "assassin")) {
    fallbackRoles.push("mid", "jungle");
  }

  if (hasTag(tags, "fighter")) {
    fallbackRoles.push("top", "jungle");
  }

  if (hasTag(tags, "tank")) {
    fallbackRoles.push("top");
  }

  const roles = dedupe(fallbackRoles).filter((role) =>
    ROLE_PRIORITY.includes(role)
  );

  return roles.length > 0 ? roles : ["mid"];
}

export function resolveChampionArchetypes({
  slug,
  tags,
  roles,
  attackType,
}) {
  const archetypes = [];
  const normalizedSlug = normalizeSlug(slug);

  if (hasTag(tags, "tank")) {
    archetypes.push("frontline");
  }

  if (hasTag(tags, "fighter")) {
    archetypes.push("skirmish");
  }

  if (hasTag(tags, "mage")) {
    archetypes.push("control");
  }

  if (hasTag(tags, "assassin")) {
    archetypes.push("burst");
  }

  if (hasTag(tags, "marksman")) {
    archetypes.push("dps");
  }

  if (hasTag(tags, "support")) {
    archetypes.push("utility");
  }

  if (roles.includes("jungle")) {
    archetypes.push("roam");
  }

  if (roles.includes("support") && attackType === "ranged") {
    archetypes.push("peel");
  }

  if (SPLIT_PUSH_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("split-push");
  }

  if (ENGAGE_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("engage");
  }

  if (PICK_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("pick");
  }

  if (POKE_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("poke");
  }

  if (PEEL_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("peel");
  }

  if (ANTI_TANK_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("anti-tank");
  }

  if (SCALING_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("scaling");
  }

  if (DIVE_CHAMPIONS.has(normalizedSlug)) {
    archetypes.push("dive");
  }

  return dedupe(archetypes).slice(0, 6);
}

export function resolveChampionAccentColor(tags) {
  return PRIMARY_TAG_COLORS[tags[0]] || "#355f52";
}

export function buildLookupTerms(champion, { roles, archetypes }) {
  return dedupe([
    champion.id,
    champion.name,
    champion.title,
    champion.partype,
    ...roles,
    ...archetypes,
    ...(champion.tags || []),
    champion.passive?.name,
    ...(champion.spells || []).map((spell) => spell.name),
  ]).join("\n");
}
