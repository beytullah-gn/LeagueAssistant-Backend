const DATA_DRAGON_BASE = "https://ddragon.leagueoflegends.com/cdn";

const ITEM_DEFINITIONS = {
  "dorans-blade": { id: 1055, name: "Doran's Blade", shortLabel: "Blade" },
  "dorans-shield": { id: 1054, name: "Doran's Shield", shortLabel: "Shield" },
  "dorans-ring": { id: 1056, name: "Doran's Ring", shortLabel: "Ring" },
  "dark-seal": { id: 1082, name: "Dark Seal", shortLabel: "Seal" },
  cull: { id: 1083, name: "Cull", shortLabel: "Cull" },
  "long-sword": { id: 1036, name: "Long Sword", shortLabel: "Sword" },
  "health-potion": { id: 2003, name: "Health Potion", shortLabel: "Potion" },
  "refillable-potion": { id: 2031, name: "Refillable Potion", shortLabel: "Refill" },
  "rejuvenation-bead": { id: 1006, name: "Rejuvenation Bead", shortLabel: "Bead" },
  boots: { id: 1001, name: "Boots", shortLabel: "Boots" },
  dagger: { id: 1042, name: "Dagger", shortLabel: "Dagger" },
  cloak: { id: 1018, name: "Cloak of Agility", shortLabel: "Cloak" },
  pickaxe: { id: 1037, name: "Pickaxe", shortLabel: "Pickaxe" },
  "bf-sword": { id: 1038, name: "B. F. Sword", shortLabel: "BF Sword" },
  "long-sword": { id: 1036, name: "Long Sword", shortLabel: "Sword" },
  "recurve-bow": { id: 1043, name: "Recurve Bow", shortLabel: "Recurve" },
  "vampiric-scepter": { id: 1053, name: "Vampiric Scepter", shortLabel: "Scepter" },
  "amplifying-tome": { id: 1052, name: "Amplifying Tome", shortLabel: "Tome" },
  "blasting-wand": { id: 1026, name: "Blasting Wand", shortLabel: "Wand" },
  "needlessly-large-rod": {
    id: 1058,
    name: "Needlessly Large Rod",
    shortLabel: "Large Rod",
  },
  "null-magic-mantle": { id: 1033, name: "Null-Magic Mantle", shortLabel: "Mantle" },
  "negatron-cloak": { id: 1057, name: "Negatron Cloak", shortLabel: "Negatron" },
  "cloth-armor": { id: 1029, name: "Cloth Armor", shortLabel: "Armor" },
  "chain-vest": { id: 1031, name: "Chain Vest", shortLabel: "Chain Vest" },
  "giants-belt": { id: 1011, name: "Giant's Belt", shortLabel: "Belt" },
  "ruby-crystal": { id: 1028, name: "Ruby Crystal", shortLabel: "Ruby" },
  "kindlegem": { id: 3067, name: "Kindlegem", shortLabel: "Kindlegem" },
  phage: { id: 3044, name: "Phage", shortLabel: "Phage" },
  tiamat: { id: 3077, name: "Tiamat", shortLabel: "Tiamat" },
  tunneler: { id: 2021, name: "Tunneler", shortLabel: "Tunneler" },
  "hearthbound-axe": { id: 3051, name: "Hearthbound Axe", shortLabel: "Axe" },
  "steel-sigil": { id: 2019, name: "Steel Sigil", shortLabel: "Sigil" },
  "caulfields-warhammer": {
    id: 3133,
    name: "Caulfield's Warhammer",
    shortLabel: "Warhammer",
  },
  "spectres-cowl": { id: 3211, name: "Spectre's Cowl", shortLabel: "Cowl" },
  "bamis-cinder": { id: 6660, name: "Bami's Cinder", shortLabel: "Bami's" },
  "bramble-vest": { id: 3076, name: "Bramble Vest", shortLabel: "Bramble" },
  "wardens-mail": { id: 3082, name: "Warden's Mail", shortLabel: "Warden's" },
  "glacial-buckler": {
    id: 3024,
    name: "Glacial Buckler",
    shortLabel: "Buckler",
  },
  "lost-chapter": { id: 3802, name: "Lost Chapter", shortLabel: "Chapter" },
  "fiendish-codex": { id: 3108, name: "Fiendish Codex", shortLabel: "Codex" },
  "fated-ashes": { id: 2508, name: "Fated Ashes", shortLabel: "Ashes" },
  "haunting-guise": { id: 3147, name: "Haunting Guise", shortLabel: "Guise" },
  hexdrinker: { id: 3155, name: "Hexdrinker", shortLabel: "Hexdrinker" },
  "seekers-armguard": { id: 2420, name: "Seeker's Armguard", shortLabel: "Armguard" },
  stopwatch: { id: 2420, name: "Stopwatch", shortLabel: "Stopwatch" },
  "blighting-jewel": { id: 4630, name: "Blighting Jewel", shortLabel: "Jewel" },
  "hextech-alternator": {
    id: 3145,
    name: "Hextech Alternator",
    shortLabel: "Alternator",
  },
  "aether-wisp": { id: 3113, name: "Aether Wisp", shortLabel: "Wisp" },
  "verdant-barrier": { id: 4632, name: "Verdant Barrier", shortLabel: "Verdant" },
  "forbidden-idol": { id: 3114, name: "Forbidden Idol", shortLabel: "Idol" },
  "bandleglass-mirror": {
    id: 4642,
    name: "Bandleglass Mirror",
    shortLabel: "Mirror",
  },
  "crystalline-bracer": {
    id: 3801,
    name: "Crystalline Bracer",
    shortLabel: "Bracer",
  },
  "aegis-of-the-legion": {
    id: 3105,
    name: "Aegis of the Legion",
    shortLabel: "Aegis",
  },
  rectrix: { id: 6690, name: "Rectrix", shortLabel: "Rectrix" },
  "tear-of-the-goddess": { id: 3070, name: "Tear of the Goddess", shortLabel: "Tear" },
  sheen: { id: 3057, name: "Sheen", shortLabel: "Sheen" },
  noonquiver: { id: 6670, name: "Noonquiver", shortLabel: "Noonquiver" },
  zeal: { id: 3086, name: "Zeal", shortLabel: "Zeal" },
  "scouts-slingshot": { id: 3144, name: "Scout's Slingshot", shortLabel: "Slingshot" },
  "kircheis-shard": { id: 2015, name: "Kircheis Shard", shortLabel: "Shard" },
  "last-whisper": { id: 3035, name: "Last Whisper", shortLabel: "LW" },
  "executioners-calling": {
    id: 3123,
    name: "Executioner's Calling",
    shortLabel: "Exec",
  },
  "oblivion-orb": { id: 3916, name: "Oblivion Orb", shortLabel: "Orb" },
  "serrated-dirk": { id: 3134, name: "Serrated Dirk", shortLabel: "Dirk" },
  "the-brutalizer": { id: 2020, name: "The Brutalizer", shortLabel: "Brutalizer" },
  "world-atlas": { id: 3865, name: "World Atlas", shortLabel: "Atlas" },
  "scorchclaw-pup": { id: 1107, name: "Scorchclaw Pup", shortLabel: "Scorch" },
  "gustwalker-hatchling": { id: 1106, name: "Gustwalker Hatchling", shortLabel: "Gust" },
  "mosstomper-seedling": { id: 1105, name: "Mosstomper Seedling", shortLabel: "Moss" },
  "berserkers-greaves": {
    id: 3006,
    name: "Berserker's Greaves",
    shortLabel: "Berserkers",
  },
  "plated-steelcaps": { id: 3047, name: "Plated Steelcaps", shortLabel: "Steelcaps" },
  "mercurys-treads": { id: 3111, name: "Mercury's Treads", shortLabel: "Mercs" },
  "ionian-boots": { id: 3158, name: "Ionian Boots of Lucidity", shortLabel: "Lucidity" },
  "sorcerers-shoes": { id: 3020, name: "Sorcerer's Shoes", shortLabel: "Sorcs" },
  "boots-of-swiftness": { id: 3009, name: "Boots of Swiftness", shortLabel: "Swifties" },
  "mobility-boots": { id: 3117, name: "Mobility Boots", shortLabel: "Mobis" },
  "black-cleaver": { id: 3071, name: "Black Cleaver", shortLabel: "Cleaver" },
  "stridebreaker": { id: 6631, name: "Stridebreaker", shortLabel: "Stride" },
  "steraks-gage": { id: 3053, name: "Sterak's Gage", shortLabel: "Steraks" },
  "dead-mans-plate": { id: 3742, name: "Dead Man's Plate", shortLabel: "Dead Man's" },
  "spirit-visage": { id: 3065, name: "Spirit Visage", shortLabel: "Visage" },
  thornmail: { id: 3075, name: "Thornmail", shortLabel: "Thornmail" },
  "randuins-omen": { id: 3143, name: "Randuin's Omen", shortLabel: "Randuin's" },
  "frozen-heart": { id: 3110, name: "Frozen Heart", shortLabel: "Frozen Heart" },
  "sunfire-aegis": { id: 3068, name: "Sunfire Aegis", shortLabel: "Sunfire" },
  "force-of-nature": { id: 4401, name: "Force of Nature", shortLabel: "FoN" },
  heartsteel: { id: 3084, name: "Heartsteel", shortLabel: "Heartsteel" },
  "trinity-force": { id: 3078, name: "Trinity Force", shortLabel: "Trinity" },
  "deaths-dance": { id: 6333, name: "Death's Dance", shortLabel: "Death's Dance" },
  "blade-of-the-ruined-king": {
    id: 3153,
    name: "Blade of the Ruined King",
    shortLabel: "BORK",
  },
  muramana: { id: 3042, name: "Muramana", shortLabel: "Muramana" },
  "guardian-angel": { id: 3026, name: "Guardian Angel", shortLabel: "GA" },
  "maw-of-malmortius": { id: 3156, name: "Maw of Malmortius", shortLabel: "Maw" },
  "kraken-slayer": { id: 6672, name: "Kraken Slayer", shortLabel: "Kraken" },
  "immortal-shieldbow": {
    id: 6673,
    name: "Immortal Shieldbow",
    shortLabel: "Shieldbow",
  },
  "navori-quickblades": { id: 6675, name: "Navori Quickblades", shortLabel: "Navori" },
  "the-collector": { id: 6676, name: "The Collector", shortLabel: "Collector" },
  "runaans-hurricane": { id: 3085, name: "Runaan's Hurricane", shortLabel: "Runaan's" },
  "phantom-dancer": { id: 3046, name: "Phantom Dancer", shortLabel: "PD" },
  "rapid-firecannon": { id: 3094, name: "Rapid Firecannon", shortLabel: "RFC" },
  "lord-dominiks-regards": {
    id: 3036,
    name: "Lord Dominik's Regards",
    shortLabel: "LDR",
  },
  "mortal-reminder": { id: 3033, name: "Mortal Reminder", shortLabel: "Mortal" },
  bloodthirster: { id: 3072, name: "Bloodthirster", shortLabel: "BT" },
  "infinity-edge": { id: 3031, name: "Infinity Edge", shortLabel: "IE" },
  "essence-reaver": { id: 3508, name: "Essence Reaver", shortLabel: "ER" },
  "statikk-shiv": { id: 3087, name: "Statikk Shiv", shortLabel: "Shiv" },
  "guinsoos-rageblade": { id: 3124, name: "Guinsoo's Rageblade", shortLabel: "Guinsoo's" },
  "liandrys-torment": { id: 6653, name: "Liandry's Torment", shortLabel: "Liandry's" },
  "ludens-companion": { id: 6655, name: "Luden's Companion", shortLabel: "Luden's" },
  "archangels-staff": { id: 3003, name: "Archangel's Staff", shortLabel: "Archangel's" },
  "zhonyas-hourglass": { id: 3157, name: "Zhonya's Hourglass", shortLabel: "Zhonya's" },
  "rabadons-deathcap": { id: 3089, name: "Rabadon's Deathcap", shortLabel: "Deathcap" },
  "void-staff": { id: 3135, name: "Void Staff", shortLabel: "Void" },
  "rylais-crystal-scepter": {
    id: 3116,
    name: "Rylai's Crystal Scepter",
    shortLabel: "Rylai's",
  },
  "seryldas-grudge": { id: 6694, name: "Serylda's Grudge", shortLabel: "Serylda's" },
  morellonomicon: { id: 3165, name: "Morellonomicon", shortLabel: "Morello" },
  shadowflame: { id: 4645, name: "Shadowflame", shortLabel: "Shadowflame" },
  cryptbloom: { id: 3137, name: "Cryptbloom", shortLabel: "Cryptbloom" },
  stormsurge: { id: 4646, name: "Stormsurge", shortLabel: "Stormsurge" },
  "banshees-veil": { id: 3102, name: "Banshee's Veil", shortLabel: "Banshee's" },
  "nashors-tooth": { id: 3115, name: "Nashor's Tooth", shortLabel: "Nashor's" },
  riftmaker: { id: 4633, name: "Riftmaker", shortLabel: "Riftmaker" },
  "cosmic-drive": { id: 4629, name: "Cosmic Drive", shortLabel: "Cosmic" },
  moonstone: { id: 6617, name: "Moonstone Renewer", shortLabel: "Moonstone" },
  redemption: { id: 3107, name: "Redemption", shortLabel: "Redemption" },
  "mikaels-blessing": { id: 3222, name: "Mikael's Blessing", shortLabel: "Mikael's" },
  "ardent-censer": { id: 3504, name: "Ardent Censer", shortLabel: "Ardent" },
  "shurelyas-battlesong": { id: 2065, name: "Shurelya's Battlesong", shortLabel: "Shurelya's" },
  "imperial-mandate": { id: 4005, name: "Imperial Mandate", shortLabel: "Mandate" },
  "locket-of-the-iron-solari": {
    id: 3190,
    name: "Locket of the Iron Solari",
    shortLabel: "Locket",
  },
  "zekes-convergence": { id: 3050, name: "Zeke's Convergence", shortLabel: "Zeke's" },
  "knights-vow": { id: 3109, name: "Knight's Vow", shortLabel: "Knight's Vow" },
  "youmuus-ghostblade": { id: 3142, name: "Youmuu's Ghostblade", shortLabel: "Youmuu's" },
  opportunity: { id: 6701, name: "Opportunity", shortLabel: "Opportunity" },
  "edge-of-night": { id: 3814, name: "Edge of Night", shortLabel: "Edge of Night" },
  "serpents-fang": { id: 6695, name: "Serpent's Fang", shortLabel: "Serpent's" },
  "axiom-arc": { id: 6696, name: "Axiom Arc", shortLabel: "Axiom" },
};

const ITEM_ALIASES = new Map();

for (const [key, definition] of Object.entries(ITEM_DEFINITIONS)) {
  const aliases = [key, definition.name, definition.shortLabel, String(definition.id)];

  aliases.forEach((alias) => {
    ITEM_ALIASES.set(normalizeKey(alias), key);
  });
}

const ITEM_STYLE_TAGS = {
  "ardent-censer": ["support", "enchanter"],
  "archangels-staff": ["ap", "mana"],
  "axiom-arc": ["ad", "assassin"],
  "banshees-veil": ["ap"],
  "black-cleaver": ["fighter", "ad"],
  "blade-of-the-ruined-king": ["marksman", "ad", "onhit"],
  "bloodthirster": ["marksman", "ad", "crit"],
  "cosmic-drive": ["ap"],
  cryptbloom: ["ap"],
  "dead-mans-plate": ["tank"],
  "edge-of-night": ["ad", "assassin"],
  "essence-reaver": ["marksman", "ad", "crit"],
  "force-of-nature": ["tank"],
  "frozen-heart": ["tank"],
  "guardian-angel": ["ad", "fighter", "marksman", "assassin"],
  "guinsoos-rageblade": ["marksman", "onhit"],
  "immortal-shieldbow": ["marksman", "ad", "crit"],
  "imperial-mandate": ["support", "ap"],
  "infinity-edge": ["marksman", "ad", "crit"],
  "knights-vow": ["support", "tank"],
  "kraken-slayer": ["marksman", "ad", "onhit"],
  "liandrys-torment": ["ap"],
  "locket-of-the-iron-solari": ["support", "tank"],
  "lord-dominiks-regards": ["marksman", "ad", "crit"],
  "ludens-companion": ["ap"],
  "maw-of-malmortius": ["ad", "fighter", "marksman", "assassin"],
  "mikaels-blessing": ["support", "enchanter"],
  moonstone: ["support", "enchanter"],
  morellonomicon: ["ap"],
  "mortal-reminder": ["marksman", "ad", "crit"],
  "nashors-tooth": ["ap", "onhit"],
  "navori-quickblades": ["marksman", "ad", "crit"],
  opportunity: ["ad", "assassin"],
  "phantom-dancer": ["marksman", "ad", "crit"],
  "rabadons-deathcap": ["ap"],
  "rapid-firecannon": ["marksman", "ad", "crit"],
  redemption: ["support", "enchanter"],
  riftmaker: ["ap"],
  "runaans-hurricane": ["marksman", "ad", "crit"],
  "rylais-crystal-scepter": ["ap"],
  "serpents-fang": ["ad", "assassin"],
  "seryldas-grudge": ["ad", "assassin", "fighter"],
  shadowflame: ["ap"],
  "shurelyas-battlesong": ["support", "enchanter"],
  "sorcerers-shoes": ["ap"],
  "spirit-visage": ["tank"],
  "statikk-shiv": ["marksman", "ad", "crit"],
  "steraks-gage": ["fighter"],
  "sunfire-aegis": ["tank"],
  "the-collector": ["marksman", "ad", "crit", "assassin"],
  thornmail: ["tank"],
  "void-staff": ["ap"],
  "zekes-convergence": ["support", "tank"],
  "zhonyas-hourglass": ["ap"],
};

const PURE_DEFENSIVE_ITEM_KEYS = new Set([
  "dead-mans-plate",
  "force-of-nature",
  "frozen-heart",
  "heartsteel",
  "knights-vow",
  "locket-of-the-iron-solari",
  "randuins-omen",
  "spirit-visage",
  "sunfire-aegis",
  "thornmail",
]);

const MAGE_FIRST_CORE_ORDER = [
  "ludens-companion",
  "shadowflame",
  "liandrys-torment",
  "archangels-staff",
  "nashors-tooth",
  "riftmaker",
  "stormsurge",
  "cosmic-drive",
];

const MAGE_DEMOTED_FIRST_KEYS = new Set([
  "banshees-veil",
  "cryptbloom",
  "rabadons-deathcap",
  "void-staff",
  "zhonyas-hourglass",
]);

const MARKSMAN_FIRST_CORE_ORDER = [
  "immortal-shieldbow",
  "kraken-slayer",
  "statikk-shiv",
  "essence-reaver",
  "guinsoos-rageblade",
  "blade-of-the-ruined-king",
  "the-collector",
  "navori-quickblades",
];

const MARKSMAN_DEMOTED_FIRST_KEYS = new Set([
  "bloodthirster",
  "guardian-angel",
  "lord-dominiks-regards",
  "maw-of-malmortius",
  "mortal-reminder",
  "rapid-firecannon",
  "runaans-hurricane",
]);

const FIGHTER_FIRST_CORE_ORDER = [
  "stridebreaker",
  "black-cleaver",
  "trinity-force",
  "blade-of-the-ruined-king",
  "deaths-dance",
  "maw-of-malmortius",
  "steraks-gage",
];

const CURATED_ITEM_OVERRIDES = {
  "darius:top": {
    starter: ["dorans-shield", "health-potion"],
    core: ["stridebreaker", "black-cleaver", "steraks-gage"],
    situational: ["dead-mans-plate", "thornmail", "spirit-visage"],
    boots: ["plated-steelcaps", "mercurys-treads"],
  },
  "xayah:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["navori-quickblades", "infinity-edge", "runaans-hurricane"],
    situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
    boots: ["berserkers-greaves"],
  },
  "nilah:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["kraken-slayer", "infinity-edge", "blade-of-the-ruined-king"],
    situational: ["bloodthirster", "guardian-angel", "maw-of-malmortius"],
    boots: ["berserkers-greaves", "plated-steelcaps"],
  },
  "ezreal:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["essence-reaver", "muramana", "navori-quickblades"],
    situational: ["seryldas-grudge", "guardian-angel", "maw-of-malmortius"],
    boots: ["ionian-boots", "berserkers-greaves"],
  },
  "kaisa:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["kraken-slayer", "guinsoos-rageblade", "nashors-tooth"],
    situational: ["zhonyas-hourglass", "guardian-angel", "lord-dominiks-regards"],
    boots: ["berserkers-greaves"],
  },
  "sivir:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["statikk-shiv", "infinity-edge", "navori-quickblades"],
    situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
    boots: ["berserkers-greaves"],
  },
  "varus:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["statikk-shiv", "guinsoos-rageblade", "blade-of-the-ruined-king"],
    situational: ["lord-dominiks-regards", "zhonyas-hourglass", "guardian-angel"],
    boots: ["berserkers-greaves"],
  },
  "jhin:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["the-collector", "rapid-firecannon", "infinity-edge"],
    situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
    boots: ["berserkers-greaves", "boots-of-swiftness"],
  },
  "ashe:adc": {
    starter: ["dorans-blade", "health-potion"],
    core: ["kraken-slayer", "runaans-hurricane", "infinity-edge"],
    situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
    boots: ["berserkers-greaves"],
  },
  "azir:mid": {
    starter: ["dorans-ring", "health-potion"],
    core: ["nashors-tooth", "liandrys-torment", "zhonyas-hourglass"],
    situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
    boots: ["sorcerers-shoes"],
  },
  "orianna:mid": {
    starter: ["dorans-ring", "health-potion"],
    core: ["ludens-companion", "shadowflame", "zhonyas-hourglass"],
    situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
    boots: ["sorcerers-shoes", "ionian-boots"],
  },
  "hwei:mid": {
    starter: ["dorans-ring", "health-potion"],
    core: ["ludens-companion", "shadowflame", "zhonyas-hourglass"],
    situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
    boots: ["sorcerers-shoes"],
  },
  "cassiopeia:mid": {
    starter: ["dorans-ring", "health-potion"],
    core: ["archangels-staff", "rylais-crystal-scepter", "liandrys-torment"],
    situational: ["zhonyas-hourglass", "rabadons-deathcap", "cryptbloom"],
    boots: ["sorcerers-shoes"],
  },
  "malphite:top": {
    starter: ["dorans-shield", "health-potion"],
    core: ["sunfire-aegis", "frozen-heart", "thornmail"],
    situational: ["force-of-nature", "randuins-omen", "heartsteel"],
    boots: ["plated-steelcaps", "mercurys-treads"],
  },
  "zac:top": {
    starter: ["dorans-shield", "health-potion"],
    core: ["sunfire-aegis", "spirit-visage", "thornmail"],
    situational: ["force-of-nature", "randuins-omen", "frozen-heart"],
    boots: ["plated-steelcaps", "mercurys-treads"],
  },
  "lulu:support": {
    starter: ["world-atlas", "health-potion"],
    core: ["moonstone", "ardent-censer", "redemption"],
    situational: ["mikaels-blessing", "shurelyas-battlesong", "imperial-mandate"],
    boots: ["ionian-boots", "boots-of-swiftness"],
  },
  "morgana:support": {
    starter: ["world-atlas", "health-potion"],
    core: ["imperial-mandate", "zhonyas-hourglass", "shurelyas-battlesong"],
    situational: ["mikaels-blessing", "redemption", "locket-of-the-iron-solari"],
    boots: ["ionian-boots", "sorcerers-shoes"],
  },
  "thresh:support": {
    starter: ["world-atlas", "health-potion"],
    core: ["locket-of-the-iron-solari", "zekes-convergence", "knights-vow"],
    situational: ["redemption", "mikaels-blessing", "shurelyas-battlesong"],
    boots: ["ionian-boots", "mobility-boots"],
  },
};

const ITEM_COMPONENT_MAP = {
  "stridebreaker": ["tiamat", "phage", "dagger"],
  "black-cleaver": ["phage", "kindlegem", "pickaxe"],
  "steraks-gage": ["pickaxe", "tunneler", "ruby-crystal"],
  "dead-mans-plate": ["bamis-cinder", "ruby-crystal", "chain-vest"],
  "spirit-visage": ["spectres-cowl", "kindlegem"],
  thornmail: ["bramble-vest", "chain-vest", "ruby-crystal"],
  "randuins-omen": ["wardens-mail", "giants-belt"],
  "frozen-heart": ["glacial-buckler", "wardens-mail"],
  "sunfire-aegis": ["bamis-cinder", "chain-vest", "ruby-crystal"],
  "force-of-nature": ["negatron-cloak", "ruby-crystal", "bamis-cinder"],
  heartsteel: ["giants-belt", "crystalline-bracer", "giants-belt"],
  "trinity-force": ["sheen", "phage", "hearthbound-axe"],
  "deaths-dance": ["steel-sigil", "pickaxe", "caulfields-warhammer"],
  "blade-of-the-ruined-king": ["recurve-bow", "vampiric-scepter", "pickaxe"],
  muramana: ["tear-of-the-goddess", "pickaxe", "caulfields-warhammer"],
  "guardian-angel": ["steel-sigil", "bf-sword"],
  "maw-of-malmortius": ["hexdrinker", "caulfields-warhammer"],
  "kraken-slayer": ["rectrix", "hearthbound-axe", "recurve-bow"],
  "immortal-shieldbow": ["pickaxe", "noonquiver"],
  "navori-quickblades": ["dagger", "zeal", "dagger"],
  "the-collector": ["pickaxe", "serrated-dirk", "cloak"],
  "runaans-hurricane": ["zeal", "scouts-slingshot"],
  "phantom-dancer": ["dagger", "zeal", "dagger"],
  "rapid-firecannon": ["zeal", "scouts-slingshot"],
  "lord-dominiks-regards": ["last-whisper", "noonquiver"],
  "mortal-reminder": ["executioners-calling", "last-whisper", "cloak"],
  bloodthirster: ["bf-sword", "pickaxe", "vampiric-scepter"],
  "infinity-edge": ["bf-sword", "pickaxe", "cloak"],
  "essence-reaver": ["sheen", "caulfields-warhammer", "cloak"],
  "statikk-shiv": ["scouts-slingshot", "rectrix", "pickaxe"],
  "guinsoos-rageblade": ["amplifying-tome", "recurve-bow", "pickaxe"],
  "liandrys-torment": ["haunting-guise", "fated-ashes"],
  "ludens-companion": ["lost-chapter", "hextech-alternator"],
  "archangels-staff": ["tear-of-the-goddess", "lost-chapter", "fiendish-codex"],
  "zhonyas-hourglass": ["needlessly-large-rod", "seekers-armguard"],
  "rabadons-deathcap": ["needlessly-large-rod", "needlessly-large-rod"],
  "void-staff": ["blighting-jewel", "blasting-wand"],
  "rylais-crystal-scepter": ["blasting-wand", "giants-belt", "amplifying-tome"],
  "seryldas-grudge": ["caulfields-warhammer", "last-whisper"],
  morellonomicon: ["oblivion-orb", "blasting-wand", "kindlegem"],
  shadowflame: ["hextech-alternator", "needlessly-large-rod"],
  cryptbloom: ["blighting-jewel", "fiendish-codex", "amplifying-tome"],
  stormsurge: ["hextech-alternator", "aether-wisp"],
  "banshees-veil": ["needlessly-large-rod", "verdant-barrier"],
  "nashors-tooth": ["recurve-bow", "fiendish-codex", "blasting-wand"],
  riftmaker: ["haunting-guise", "fiendish-codex"],
  "cosmic-drive": ["kindlegem", "aether-wisp", "fiendish-codex"],
  moonstone: ["kindlegem", "bandleglass-mirror"],
  redemption: ["fiendish-codex", "forbidden-idol"],
  "mikaels-blessing": ["kindlegem", "forbidden-idol"],
  "ardent-censer": ["aether-wisp", "forbidden-idol"],
  "shurelyas-battlesong": ["aether-wisp", "bandleglass-mirror"],
  "imperial-mandate": ["fiendish-codex", "bandleglass-mirror"],
  "locket-of-the-iron-solari": ["kindlegem", "cloth-armor", "null-magic-mantle"],
  "zekes-convergence": ["kindlegem", "cloth-armor", "null-magic-mantle"],
  "knights-vow": ["kindlegem", "chain-vest", "rejuvenation-bead"],
  "youmuus-ghostblade": ["serrated-dirk", "rectrix", "long-sword"],
  opportunity: ["pickaxe", "serrated-dirk", "long-sword"],
  "edge-of-night": ["serrated-dirk", "tunneler"],
  "serpents-fang": ["serrated-dirk", "pickaxe"],
  "axiom-arc": ["the-brutalizer", "caulfields-warhammer"],
};

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hasTag(champion, tag) {
  return Array.isArray(champion?.tags) && champion.tags.includes(tag);
}

function hasArchetype(champion, archetype) {
  return Array.isArray(champion?.archetypes) && champion.archetypes.includes(archetype);
}

function buildImageUrl(patchVersion, itemId) {
  return `${DATA_DRAGON_BASE}/${patchVersion}/img/item/${itemId}.png`;
}

function resolveDefinition(reference) {
  if (!reference) {
    return null;
  }

  if (typeof reference === "object" && reference.key) {
    const lookupKey = ITEM_ALIASES.get(normalizeKey(reference.key)) || normalizeKey(reference.key);
    const base = ITEM_DEFINITIONS[lookupKey];

    if (!base) {
      return null;
    }

    return {
      key: lookupKey,
      id: Number(base.id),
      name: base.name,
      shortLabel: reference.shortLabel || base.shortLabel || base.name,
      note: reference.note || "",
    };
  }

  if (typeof reference === "object" && reference.id && reference.name) {
    return {
      key: normalizeKey(reference.key || reference.name || reference.id),
      id: Number(reference.id),
      name: reference.name,
      shortLabel: reference.shortLabel || reference.name,
      note: reference.note || "",
    };
  }

  const lookupKey = ITEM_ALIASES.get(normalizeKey(reference));

  if (!lookupKey) {
    return null;
  }

  return {
    key: lookupKey,
    ...ITEM_DEFINITIONS[lookupKey],
  };
}

function materializeItem(reference, patchVersion) {
  const definition = resolveDefinition(reference);

  if (!definition) {
    return null;
  }

  return {
    key: definition.key,
    id: definition.id,
    name: definition.name,
    shortLabel: definition.shortLabel,
    note: definition.note || "",
    imageUrl: buildImageUrl(patchVersion, definition.id),
  };
}

function dedupeItems(items, limit = 4) {
  const seen = new Set();
  const output = [];

  for (const item of items) {
    if (!item || seen.has(item.key)) {
      continue;
    }

    seen.add(item.key);
    output.push(item);

    if (output.length >= limit) {
      break;
    }
  }

  return output;
}

function buildSectionEntries(references, patchVersion) {
  return dedupeItems(references.map((reference) => materializeItem(reference, patchVersion)));
}

function appendNote(existingNote, newNote) {
  if (!newNote) {
    return existingNote || "";
  }

  if (!existingNote) {
    return newNote;
  }

  if (existingNote.includes(newNote)) {
    return existingNote;
  }

  return `${existingNote} ${newNote}`;
}

function hasAnyArchetype(champion, archetypes) {
  return archetypes.some((archetype) => hasArchetype(champion, archetype));
}

function inferDamageProfile(champion) {
  if (champion?.damageProfile) {
    return champion.damageProfile;
  }

  const physicalSignal =
    Number(champion?.infoScores?.attack || 0) +
    (hasTag(champion, "marksman") ? 6 : 0) +
    (hasTag(champion, "fighter") ? 4 : 0) +
    (hasTag(champion, "assassin") ? 3 : 0);
  const magicalSignal =
    Number(champion?.infoScores?.magic || 0) +
    (hasTag(champion, "mage") ? 7 : 0) +
    (champion?.partype && champion.partype !== "None" ? 1 : 0);

  if (Math.abs(physicalSignal - magicalSignal) <= 2) {
    return "hybrid";
  }

  return magicalSignal > physicalSignal ? "magic" : "physical";
}

const HEALING_THREAT_SLUGS = new Set([
  "aatrox",
  "briar",
  "dr-mundo",
  "fiora",
  "hecarim",
  "irelia",
  "maokai",
  "milio",
  "nami",
  "nilah",
  "renekton",
  "samira",
  "senna",
  "seraphine",
  "soraka",
  "swain",
  "sylas",
  "taric",
  "vladimir",
  "warwick",
  "xayah",
  "yuumi",
]);

const SHIELD_HEAVY_SLUGS = new Set([
  "ivern",
  "janna",
  "karma",
  "lulu",
  "lux",
  "milio",
  "morgana",
  "orianna",
  "rakan",
  "renata-glasc",
  "seraphine",
  "sona",
  "taric",
  "thresh",
  "yuumi",
]);

const AUTO_ATTACK_THREAT_SLUGS = new Set([
  "ashe",
  "belveth",
  "corki",
  "irelia",
  "jax",
  "jinx",
  "kaisa",
  "kalista",
  "kog-maw",
  "master-yi",
  "nilah",
  "nocturne",
  "sivir",
  "tryndamere",
  "trundle",
  "twitch",
  "vayne",
  "warwick",
  "xayah",
  "yasuo",
  "yone",
  "zeri",
]);

const HYPERCARRY_SLUGS = new Set([
  "aphelios",
  "jinx",
  "kog-maw",
  "smolder",
  "twitch",
  "vayne",
  "zeri",
]);

function isFrontlineChampion(champion) {
  return (
    hasAnyArchetype(champion, ["frontline"]) &&
    Number(champion?.durabilityTier || 0) >= 3
  );
}

function isDiveThreat(champion) {
  return (
    hasAnyArchetype(champion, ["engage", "dive", "burst"]) ||
    Number(champion?.engageTier || 0) >= 4
  );
}

function isPokeThreat(champion) {
  return (
    hasAnyArchetype(champion, ["poke", "control"]) ||
    (champion?.attackType === "ranged" && Number(champion?.waveclearTier || 0) >= 4)
  );
}

function isAutoAttackThreat(champion) {
  return (
    AUTO_ATTACK_THREAT_SLUGS.has(champion?.slug) ||
    hasTag(champion, "marksman") ||
    (champion?.attackType === "ranged" &&
      Number(champion?.infoScores?.attack || 0) >= 7)
  );
}

function isHealingThreat(champion) {
  return (
    HEALING_THREAT_SLUGS.has(champion?.slug) ||
    hasAnyArchetype(champion, ["dps", "skirmish"]) &&
      Number(champion?.utilityTier || 0) >= 4
  );
}

function isShieldHeavy(champion) {
  return (
    SHIELD_HEAVY_SLUGS.has(champion?.slug) ||
    (hasAnyArchetype(champion, ["utility", "peel"]) &&
      Number(champion?.utilityTier || 0) >= 4)
  );
}

function isHyperCarry(champion) {
  return (
    HYPERCARRY_SLUGS.has(champion?.slug) ||
    (hasTag(champion, "marksman") && hasAnyArchetype(champion, ["dps", "scaling"]))
  );
}

function analyzeDraftContext(champion, role, draftContext = {}) {
  const alliedChampions = draftContext.alliedChampions || [];
  const enemyChampions = draftContext.enemyChampions || [];
  const laneOpponent = draftContext.laneOpponent || null;
  const enemyDamageProfiles = enemyChampions.map(inferDamageProfile);
  const alliedCarries = alliedChampions.filter((entry) => isHyperCarry(entry));
  const allyHasFragileCarry = alliedChampions.some(
    (entry) =>
      (entry.roles?.includes("adc") || hasTag(entry, "marksman")) &&
      Number(entry?.mobilityTier || 0) <= 2
  );

  return {
    alliedChampions,
    enemyChampions,
    laneOpponent,
    enemyMagicCount: enemyDamageProfiles.filter((entry) => entry === "magic").length,
    enemyPhysicalCount: enemyDamageProfiles.filter((entry) => entry === "physical").length,
    enemyHybridCount: enemyDamageProfiles.filter((entry) => entry === "hybrid").length,
    enemyFrontlineCount: enemyChampions.filter((entry) => isFrontlineChampion(entry)).length,
    enemyDiveCount: enemyChampions.filter((entry) => isDiveThreat(entry)).length,
    enemyPokeCount: enemyChampions.filter((entry) => isPokeThreat(entry)).length,
    enemyAutoAttackCount: enemyChampions.filter((entry) => isAutoAttackThreat(entry)).length,
    enemyHealingCount: enemyChampions.filter((entry) => isHealingThreat(entry)).length,
    enemyShieldCount: enemyChampions.filter((entry) => isShieldHeavy(entry)).length,
    enemyHighCcCount: enemyChampions.filter(
      (entry) =>
        Number(entry?.crowdControlTier || 0) >= 4 ||
        hasAnyArchetype(entry, ["engage", "pick", "control"])
    ).length,
    allyFrontlineCount: alliedChampions.filter((entry) => isFrontlineChampion(entry)).length,
    allyHyperCarryCount: alliedCarries.length,
    allyHasFragileCarry,
    championDamage: inferDamageProfile(champion),
    isMarksman: role === "adc" || hasTag(champion, "marksman"),
    isSupport: role === "support" || hasTag(champion, "support"),
    isMage: hasTag(champion, "mage"),
    isTank: hasTag(champion, "tank") || hasArchetype(champion, "frontline"),
    isAssassin: hasTag(champion, "assassin"),
    isMeleeCarry:
      role === "adc" &&
      (champion.attackType === "melee" || ["nilah", "yasuo", "samira"].includes(champion.slug)),
    teamState: draftContext.teamState || null,
    role,
  };
}

function mergeSection(baseItems, biasItems, limit = 4) {
  const ordered = [];
  const seen = new Set();

  for (const item of [...biasItems, ...baseItems]) {
    if (!item) {
      continue;
    }

    const existingIndex = ordered.findIndex((entry) => entry.key === item.key);

    if (existingIndex >= 0) {
      ordered[existingIndex] = {
        ...ordered[existingIndex],
        note: appendNote(ordered[existingIndex].note, item.note),
      };
      continue;
    }

    if (!seen.has(item.key)) {
      seen.add(item.key);
      ordered.push(item);
    }
  }

  return ordered.slice(0, limit);
}

function itemRef(key, note = "") {
  return { key, note };
}

function buildStarterBiases(champion, signal) {
  const bias = [];
  const laneOpponent = signal.laneOpponent;

  if (signal.role === "jungle") {
    if (signal.enemyDiveCount >= 2 || signal.allyFrontlineCount === 0) {
      bias.push(itemRef("mosstomper-seedling", "Need extra front-loaded durability into dive and first-contact fights."));
    } else if (signal.enemyPokeCount >= 2 || signal.enemyAutoAttackCount <= 1) {
      bias.push(itemRef("gustwalker-hatchling", "Extra move speed helps shorten space into poke and reach resets faster."));
    } else if (signal.enemyFrontlineCount === 0 && signal.enemyDiveCount === 0) {
      bias.push(itemRef("scorchclaw-pup", "Use the faster skirmish pet when enemy backline is easier to punish."));
    }

    bias.push(itemRef("health-potion"));
    return bias;
  }

  if (
    laneOpponent &&
    champion.attackType === "melee" &&
    laneOpponent.attackType === "ranged" &&
    signal.role !== "support"
  ) {
    bias.push(itemRef("dorans-shield", `Lane starts under ranged pressure from ${laneOpponent.name}, so early sustain matters more.`));
    bias.push(itemRef("health-potion"));
    return bias;
  }

  if (
    signal.isMarksman &&
    signal.isMeleeCarry &&
    laneOpponent &&
    laneOpponent.attackType === "ranged"
  ) {
    bias.push(itemRef("dorans-shield", `Short-range ADC lane into ${laneOpponent.name} needs more health retention before first all-ins.`));
    bias.push(itemRef("health-potion"));
    return bias;
  }

  if (
    signal.role === "mid" &&
    signal.isMage &&
    laneOpponent &&
    !isDiveThreat(laneOpponent) &&
    !isPokeThreat(laneOpponent)
  ) {
    bias.push(itemRef("dark-seal", `Softer lane pressure from ${laneOpponent.name} gives room to accelerate scaling value.`));
    bias.push(itemRef("health-potion"));
  }

  return bias;
}

function buildBootBiases(signal) {
  const bias = [];

  if (
    signal.enemyHighCcCount >= 2 &&
    (signal.enemyMagicCount >= signal.enemyPhysicalCount || signal.enemyDiveCount >= 2)
  ) {
    bias.push(itemRef("mercurys-treads", "Heavy crowd control and magic threat make tenacity the safest first boot solve."));
  }

  if (signal.enemyAutoAttackCount >= 2 || signal.enemyPhysicalCount >= signal.enemyMagicCount + 2) {
    bias.push(itemRef("plated-steelcaps", "Enemy profile leans auto-attack and physical, so early armor boots buy real time."));
  }

  if (signal.isMarksman && signal.enemyDiveCount === 0 && signal.enemyHighCcCount <= 1) {
    bias.push(itemRef("berserkers-greaves", "Lower punish pressure lets you keep the highest pure DPS boot timing."));
  } else if (signal.role === "support") {
    if (signal.enemyPokeCount >= 2) {
      bias.push(itemRef("boots-of-swiftness", "Move speed helps your support slot break poke resets and cover more map."));
    } else {
      bias.push(itemRef("ionian-boots", "Cheap haste keeps support cooldowns online for every setup window."));
    }
  } else if (signal.role === "mid" && signal.isMage) {
    if (signal.enemyFrontlineCount >= 2) {
      bias.push(itemRef("sorcerers-shoes", "Flat penetration is still the best first damage breakpoint into heavier front lines."));
    } else {
      bias.push(itemRef("ionian-boots", "Lower cooldowns improve spell tempo into skirmish-heavy drafts."));
    }
  } else if (signal.role === "jungle") {
    bias.push(itemRef("ionian-boots", "Lower cooldowns and smite tempo keep first objective cycles cleaner."));
  }

  return bias;
}

function buildCoreBiases(champion, signal) {
  const bias = [];

  if (signal.isMarksman) {
    if (signal.enemyFrontlineCount >= 2) {
      bias.push(
        itemRef(
          ["nilah", "kaisa", "varus", "kog-maw", "vayne"].includes(champion.slug)
            ? "blade-of-the-ruined-king"
            : "lord-dominiks-regards",
          "Double frontline means your first real damage cycle must threaten durable targets."
        )
      );
    }

    if (signal.enemyDiveCount >= 2) {
      bias.push(itemRef("immortal-shieldbow", "Enemy dive can reach you fast, so an anti-burst spike becomes more valuable."));
    }

    if (signal.enemyPokeCount >= 2) {
      bias.push(itemRef("bloodthirster", "Extra sustain helps keep your DPS pattern online through poke attrition."));
    }
  } else if (signal.isSupport) {
    if (signal.allyHyperCarryCount >= 1 || signal.allyHasFragileCarry) {
      bias.push(itemRef("moonstone", "Your side has a real carry to keep topped through longer fights."));
      bias.push(itemRef("ardent-censer", "Buffing allied carry uptime converts your draft win condition more cleanly."));
    }

    if (signal.enemyDiveCount >= 2) {
      bias.push(itemRef("locket-of-the-iron-solari", "Team-wide shielding matters more when enemy engage reaches backline easily."));
      bias.push(itemRef("knights-vow", "Direct carry protection is worth more into repeated dive entries."));
    }

    if (signal.enemyPokeCount >= 2) {
      bias.push(itemRef("redemption", "Long-range sustain helps your team survive poke before the real fight starts."));
      bias.push(itemRef("shurelyas-battlesong", "Extra move speed helps your side either engage first or break poke spacing."));
    }
  } else if (signal.role === "mid" && signal.isMage) {
    if (signal.enemyFrontlineCount >= 2) {
      bias.push(itemRef("liandrys-torment", "Heavier frontline increases the value of sustained burn and anti-tank uptime."));
      bias.push(itemRef("cryptbloom", "You need real percent-pen follow-through once enemy front line stacks resistance."));
    }

    if (signal.enemyDiveCount >= 2) {
      bias.push(itemRef("zhonyas-hourglass", "Stasis is too valuable to delay when enemy dive can force your cooldowns first."));
    }

    if (signal.enemyShieldCount >= 2) {
      bias.push(itemRef("shadowflame", "Enemy shielding raises the value of earlier flat penetration and burst-through windows."));
    }
  } else if (signal.isTank) {
    if (signal.enemyMagicCount >= signal.enemyPhysicalCount + 1) {
      bias.push(itemRef("spirit-visage", "Magic-heavy enemy damage makes early MR and sustain amplification more valuable."));
    }

    if (signal.enemyAutoAttackCount >= 2) {
      bias.push(itemRef("frozen-heart", "Multiple auto-attack threats make attack-speed reduction and armor especially efficient."));
    }

    if (signal.allyFrontlineCount === 0) {
      bias.push(itemRef("sunfire-aegis", "Your slot has to become the real first-contact anchor for your team."));
    }
  } else {
    if (signal.enemyFrontlineCount >= 2) {
      bias.push(itemRef("black-cleaver", "Armor shred rises in value when enemy side can front-to-back through multiple tanks."));
    }

    if (signal.enemyDiveCount >= 2) {
      bias.push(itemRef("steraks-gage", "The extra survival window matters when enemy dive hits you on first contact."));
    }
  }

  return bias;
}

function buildSituationalBiases(champion, signal) {
  const bias = [];

  if (signal.enemyHealingCount >= 2) {
    if (signal.isTank) {
      bias.push(itemRef("thornmail", "Enemy sustain profile is high enough that you want anti-heal on contact."));
    } else if (signal.isMage) {
      bias.push(itemRef("morellonomicon", "AP anti-heal is worth a real slot when enemy sustain can reset fights."));
    } else {
      bias.push(itemRef("mortal-reminder", "You need a reliable anti-heal branch into enemy sustain-heavy fights."));
    }
  }

  if (signal.enemyShieldCount >= 2) {
    if (signal.isAssassin || (!signal.isMage && signal.championDamage === "physical")) {
      bias.push(itemRef("serpents-fang", "Shield-heavy enemy champions make anti-shield value more efficient than usual."));
    } else if (signal.isMage) {
      bias.push(itemRef("shadowflame", "Flat penetration gains extra value once enemy shields start padding HP bars."));
    }
  }

  if (signal.enemyDiveCount >= 2) {
    if (signal.isSupport) {
      bias.push(itemRef("mikaels-blessing", "Single-target cleanse value rises when enemy dive or pick tools are easy to layer."));
      bias.push(itemRef("redemption", "Longer sustain windows help your backline survive the second dive cycle."));
    } else if (signal.isMage) {
      bias.push(itemRef("zhonyas-hourglass", "Dive-heavy enemies make a defensive stopwatch item hard to skip."));
      bias.push(itemRef("banshees-veil", "Spell shield helps deny the first pick tool or engage trigger."));
    } else if (signal.isMarksman) {
      bias.push(itemRef("guardian-angel", "Second-life insurance matters once enemy divers are guaranteed to target you."));
      bias.push(itemRef("bloodthirster", "Extra sustain and overheal reduce how easily dive converts into a kill."));
    } else if (signal.isTank) {
      bias.push(itemRef("randuins-omen", "High dive pressure and crit threats reward direct anti-burst armor."));
    } else {
      bias.push(itemRef("guardian-angel", "A second life matters when your melee entry path is easy to punish."));
    }
  }

  if (signal.enemyMagicCount >= signal.enemyPhysicalCount + 1) {
    if (signal.isTank) {
      bias.push(itemRef("force-of-nature", "Magic-heavy enemy profile makes layered MR the cleanest late defensive branch."));
    } else if (!signal.isMage) {
      bias.push(itemRef("maw-of-malmortius", "Burst magic threats justify a dedicated MR shield item."));
    } else {
      bias.push(itemRef("banshees-veil", "Spell shield and MR help survive first contact into magic-heavy drafts."));
    }
  }

  if (signal.enemyFrontlineCount >= 2) {
    if (signal.isMage) {
      bias.push(itemRef("void-staff", "You eventually need real percent pen once the enemy front line stacks MR."));
    } else if (signal.isMarksman) {
      bias.push(itemRef("lord-dominiks-regards", "Armor penetration becomes mandatory once two durable targets anchor fights."));
    }
  }

  return bias;
}

function buildGenericTemplate(champion, role) {
  const isSupport = role === "support" || hasTag(champion, "support");
  const isMarksman = role === "adc" || hasTag(champion, "marksman");
  const isTank = hasTag(champion, "tank") || hasArchetype(champion, "frontline");
  const isMage = hasTag(champion, "mage");
  const isAssassin = hasTag(champion, "assassin");
  const isMeleeCarry =
    role === "adc" &&
    (champion.attackType === "melee" || ["nilah", "yasuo", "samira"].includes(champion.slug));

  if (isSupport) {
    if (hasArchetype(champion, "engage") || hasArchetype(champion, "frontline")) {
      return {
        starter: ["world-atlas", "health-potion"],
        core: ["locket-of-the-iron-solari", "zekes-convergence", "knights-vow"],
        situational: ["redemption", "mikaels-blessing", "shurelyas-battlesong"],
        boots: ["ionian-boots", "mobility-boots"],
      };
    }

    if (hasArchetype(champion, "poke")) {
      return {
        starter: ["world-atlas", "health-potion"],
        core: ["imperial-mandate", "shurelyas-battlesong", "redemption"],
        situational: ["mikaels-blessing", "moonstone", "zhonyas-hourglass"],
        boots: ["ionian-boots", "sorcerers-shoes"],
      };
    }

    return {
      starter: ["world-atlas", "health-potion"],
      core: ["moonstone", "ardent-censer", "redemption"],
      situational: ["mikaels-blessing", "shurelyas-battlesong", "imperial-mandate"],
      boots: ["ionian-boots", "boots-of-swiftness"],
    };
  }

  if (isMarksman) {
    if (isMeleeCarry) {
      return {
        starter: ["dorans-blade", "health-potion"],
        core: ["kraken-slayer", "infinity-edge", "blade-of-the-ruined-king"],
        situational: ["bloodthirster", "guardian-angel", "maw-of-malmortius"],
        boots: ["berserkers-greaves", "plated-steelcaps"],
      };
    }

    if (hasArchetype(champion, "poke")) {
      return {
        starter: ["dorans-blade", "health-potion"],
        core: ["statikk-shiv", "the-collector", "infinity-edge"],
        situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
        boots: ["berserkers-greaves"],
      };
    }

    return {
      starter: ["dorans-blade", "health-potion"],
      core: ["kraken-slayer", "infinity-edge", "phantom-dancer"],
      situational: ["lord-dominiks-regards", "bloodthirster", "guardian-angel"],
      boots: ["berserkers-greaves"],
    };
  }

  if (role === "mid") {
    if (isAssassin && !isMage) {
      return {
        starter: ["long-sword", "refillable-potion"],
        core: ["opportunity", "youmuus-ghostblade", "edge-of-night"],
        situational: ["serpents-fang", "guardian-angel", "axiom-arc"],
        boots: ["ionian-boots", "boots-of-swiftness"],
      };
    }

    if (hasArchetype(champion, "control")) {
      return {
        starter: ["dorans-ring", "health-potion"],
        core: ["ludens-companion", "shadowflame", "zhonyas-hourglass"],
        situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
        boots: ["sorcerers-shoes"],
      };
    }

    if (hasAnyArchetype(champion, ["burst", "poke", "pick"])) {
      return {
        starter: ["dorans-ring", "health-potion"],
        core: ["ludens-companion", "shadowflame", "zhonyas-hourglass"],
        situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
        boots: ["sorcerers-shoes"],
      };
    }

    return {
      starter: ["dorans-ring", "health-potion"],
      core: ["liandrys-torment", "zhonyas-hourglass", "cryptbloom"],
      situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
      boots: ["sorcerers-shoes", "ionian-boots"],
    };
  }

  if (role === "jungle") {
    if (isMage) {
      return {
        starter: ["gustwalker-hatchling", "health-potion"],
        core: ["liandrys-torment", "zhonyas-hourglass", "riftmaker"],
        situational: ["cosmic-drive", "rabadons-deathcap", "banshees-veil"],
        boots: ["ionian-boots", "sorcerers-shoes"],
      };
    }

    if (isTank) {
      return {
        starter: ["mosstomper-seedling", "health-potion"],
        core: ["sunfire-aegis", "frozen-heart", "spirit-visage"],
        situational: ["thornmail", "force-of-nature", "randuins-omen"],
        boots: ["plated-steelcaps", "mercurys-treads"],
      };
    }

    return {
      starter: ["gustwalker-hatchling", "health-potion"],
      core: ["black-cleaver", "steraks-gage", "dead-mans-plate"],
      situational: ["guardian-angel", "maw-of-malmortius", "spirit-visage"],
      boots: ["ionian-boots", "plated-steelcaps"],
    };
  }

  if (role === "top") {
    if (isTank) {
      return {
        starter: ["dorans-shield", "health-potion"],
        core: ["sunfire-aegis", "thornmail", "spirit-visage"],
        situational: ["force-of-nature", "frozen-heart", "randuins-omen"],
        boots: ["plated-steelcaps", "mercurys-treads"],
      };
    }

    return {
      starter: ["dorans-shield", "health-potion"],
      core: ["black-cleaver", "steraks-gage", "dead-mans-plate"],
      situational: ["spirit-visage", "thornmail", "guardian-angel"],
      boots: ["plated-steelcaps", "mercurys-treads"],
    };
  }

  return {
    starter: ["dorans-ring", "health-potion"],
    core: ["liandrys-torment", "zhonyas-hourglass", "cryptbloom"],
    situational: ["rabadons-deathcap", "void-staff", "banshees-veil"],
    boots: ["ionian-boots"],
  };
}

function buildItemPermissions(champion, role) {
  const marksmanItemChampions = new Set([
    "akshan",
    "aphelios",
    "ashe",
    "caitlyn",
    "corki",
    "draven",
    "ezreal",
    "graves",
    "jinx",
    "jhin",
    "kaisa",
    "kalista",
    "kindred",
    "kogmaw",
    "lucian",
    "miss-fortune",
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
    "yasuo",
    "zeri",
  ]);
  const isMage = hasTag(champion, "mage");
  const isTank = hasTag(champion, "tank") || hasArchetype(champion, "frontline");
  const isSupport = role === "support" || hasTag(champion, "support");
  const isAssassin = hasTag(champion, "assassin");
  const isFighter = hasTag(champion, "fighter") || role === "top" || role === "jungle";
  const hybridMarksmanMid =
    role === "mid" && ["akshan", "corki", "lucian", "tristana"].includes(champion.slug);
  const utilitySupportMage =
    role === "support" &&
    (isMage ||
      ["brand", "lux", "morgana", "seraphine", "velkoz", "xerath", "zyra"].includes(
        champion.slug
      ));
  const allowMarksmanItems =
    role === "adc" || hybridMarksmanMid || marksmanItemChampions.has(champion.slug);

  return {
    ap:
      (role === "mid" && (isMage || hybridMarksmanMid)) ||
      (role === "jungle" && isMage) ||
      utilitySupportMage ||
      ["kaisa", "varus"].includes(champion.slug),
    marksman: allowMarksmanItems,
    tank: isTank || role === "jungle" || role === "support",
    support: isSupport,
    enchanter: isSupport && !hasArchetype(champion, "engage") && !hasArchetype(champion, "frontline"),
    assassin: isAssassin || (role === "mid" && !isMage && champion.attackType === "melee"),
    fighter: isFighter,
    blockApFrontlineTop: role === "top" && isTank,
  };
}

function isItemAllowedForChampion(item, champion, role) {
  if (!item?.key) {
    return false;
  }

  const tags = ITEM_STYLE_TAGS[item.key];

  if (!tags) {
    return true;
  }

  const permissions = buildItemPermissions(champion, role);

  if (permissions.blockApFrontlineTop && tags.includes("ap")) {
    return false;
  }

  return tags.some((tag) => permissions[tag]);
}

function getCoreRebalanceProfile(champion, role, draftContext = null) {
  const signal = analyzeDraftContext(champion, role, draftContext || {});
  const championIsTrueTank =
    hasTag(champion, "tank") &&
    !hasTag(champion, "fighter") &&
    !hasTag(champion, "marksman");

  if (signal.isSupport) {
    return {
      preferredFirstKeys: [
        "imperial-mandate",
        "locket-of-the-iron-solari",
        "moonstone",
        "shurelyas-battlesong",
      ],
      demotedFirstKeys: new Set(["knights-vow", "mikaels-blessing", "redemption"]),
    };
  }

  if (signal.isMarksman) {
    return {
      preferredFirstKeys:
        signal.enemyFrontlineCount >= 2
          ? [
              "kraken-slayer",
              "blade-of-the-ruined-king",
              "guinsoos-rageblade",
              "immortal-shieldbow",
              ...MARKSMAN_FIRST_CORE_ORDER,
            ]
          : MARKSMAN_FIRST_CORE_ORDER,
      demotedFirstKeys: MARKSMAN_DEMOTED_FIRST_KEYS,
    };
  }

  if (signal.isMage && (role === "mid" || role === "jungle")) {
    const burstMage = hasAnyArchetype(champion, ["burst", "poke", "pick"]);

    return {
      preferredFirstKeys:
        signal.enemyFrontlineCount >= 2
          ? [
              "liandrys-torment",
              "ludens-companion",
              "shadowflame",
              ...MAGE_FIRST_CORE_ORDER,
            ]
          : burstMage
            ? ["ludens-companion", "shadowflame", "liandrys-torment", ...MAGE_FIRST_CORE_ORDER]
            : MAGE_FIRST_CORE_ORDER,
      demotedFirstKeys: MAGE_DEMOTED_FIRST_KEYS,
    };
  }

  if (!championIsTrueTank && (role === "top" || role === "jungle" || hasTag(champion, "fighter"))) {
    return {
      preferredFirstKeys: FIGHTER_FIRST_CORE_ORDER,
      demotedFirstKeys: PURE_DEFENSIVE_ITEM_KEYS,
    };
  }

  return null;
}

function rebalanceCoreSection(section, fallbackSection, profile) {
  if (!profile) {
    return section;
  }

  const limit = Math.max(section?.length || 0, fallbackSection?.length || 0, 3);
  const pool = dedupeItems([...(section || []), ...(fallbackSection || [])], Math.max(limit + 2, 5));
  const preferredOrder = Array.isArray(profile.preferredFirstKeys) ? profile.preferredFirstKeys : [];
  const preferredSet = new Set(preferredOrder);
  const preferredRank = new Map(preferredOrder.map((key, index) => [key, index]));

  if (!pool.length) {
    return section;
  }

  const preferred = pool
    .filter((item) => preferredSet.has(item.key))
    .sort((left, right) => {
      const leftRank = preferredRank.get(left.key) ?? Number.MAX_SAFE_INTEGER;
      const rightRank = preferredRank.get(right.key) ?? Number.MAX_SAFE_INTEGER;
      return leftRank - rightRank;
    });
  const neutral = pool.filter(
    (item) => !preferredSet.has(item.key) && !profile.demotedFirstKeys.has(item.key)
  );
  const demoted = pool.filter((item) => profile.demotedFirstKeys.has(item.key));

  return dedupeItems([...preferred, ...neutral, ...demoted], limit);
}

function sanitizeSectionForChampion(section, champion, role, fallbackSection = []) {
  const filtered = (section || []).filter((item) =>
    isItemAllowedForChampion(item, champion, role)
  );

  if (filtered.length >= Math.min((fallbackSection || []).length, 2)) {
    return filtered;
  }

  return dedupeItems(
    [
      ...filtered,
      ...(fallbackSection || []).filter((item) =>
        isItemAllowedForChampion(item, champion, role)
      ),
    ],
    Math.max(filtered.length, fallbackSection?.length || 0, 3)
  );
}

function sanitizePlanForChampion(itemPlan, fallbackPlan, champion, role, draftContext = null) {
  const sanitizedPlan = {
    starter: sanitizeSectionForChampion(itemPlan.starter, champion, role, fallbackPlan.starter),
    core: sanitizeSectionForChampion(itemPlan.core, champion, role, fallbackPlan.core),
    situational: sanitizeSectionForChampion(
      itemPlan.situational,
      champion,
      role,
      fallbackPlan.situational
    ),
    boots: sanitizeSectionForChampion(itemPlan.boots, champion, role, fallbackPlan.boots),
  };

  return {
    ...sanitizedPlan,
    core: rebalanceCoreSection(
      sanitizedPlan.core,
      fallbackPlan.core,
      getCoreRebalanceProfile(champion, role, draftContext)
    ),
  };
}

function buildFallbackPlan(champion, role, currentPatch) {
  const patchVersion = currentPatch || champion.patchVersion || "16.6.1";
  const overrideKey = `${champion.slug}:${role}`;
  const template = CURATED_ITEM_OVERRIDES[overrideKey] || buildGenericTemplate(champion, role);

  return {
    starter: buildSectionEntries(template.starter || [], patchVersion),
    core: buildSectionEntries(template.core || [], patchVersion),
    situational: buildSectionEntries(template.situational || [], patchVersion),
    boots: buildSectionEntries(template.boots || [], patchVersion),
  };
}

function mergeSectionWithFallback(legacyItems, fallbackSection, patchVersion) {
  if (!Array.isArray(legacyItems) || legacyItems.length === 0) {
    return fallbackSection;
  }

  const matched = dedupeItems(legacyItems.map((entry) => materializeItem(entry, patchVersion)));

  if (matched.length === 0) {
    return fallbackSection;
  }

  return dedupeItems([...matched, ...fallbackSection], Math.max(fallbackSection.length, matched.length));
}

function applyDraftAwareBiases(champion, role, patchVersion, itemPlan, draftContext) {
  const signal = analyzeDraftContext(champion, role, draftContext);
  const starterBiases = buildSectionEntries(buildStarterBiases(champion, signal), patchVersion);
  const coreBiases = buildSectionEntries(buildCoreBiases(champion, signal), patchVersion);
  const situationalBiases = buildSectionEntries(
    buildSituationalBiases(champion, signal),
    patchVersion
  );
  const bootBiases = buildSectionEntries(buildBootBiases(signal), patchVersion);

  return {
    starter: mergeSection(itemPlan.starter || [], starterBiases, 3),
    core: mergeSection(itemPlan.core || [], coreBiases, 3),
    situational: mergeSection(itemPlan.situational || [], situationalBiases, 4),
    boots: mergeSection(itemPlan.boots || [], bootBiases, 2),
  };
}

export function buildItemPlan(
  champion,
  role,
  currentPatch,
  legacyGuide = null,
  draftContext = null
) {
  const patchVersion = currentPatch || champion.patchVersion || "16.6.1";
  const fallbackPlan = buildFallbackPlan(champion, role, patchVersion);
  const mergedPlan = !legacyGuide
    ? fallbackPlan
    : {
        starter: mergeSectionWithFallback(
          legacyGuide.starterItems,
          fallbackPlan.starter,
          patchVersion
        ),
        core: mergeSectionWithFallback(legacyGuide.coreItems, fallbackPlan.core, patchVersion),
        situational: mergeSectionWithFallback(
          legacyGuide.situationalItems,
          fallbackPlan.situational,
          patchVersion
        ),
        boots: mergeSectionWithFallback(legacyGuide.boots, fallbackPlan.boots, patchVersion),
      };
  const finalPlan = !draftContext
    ? mergedPlan
    : applyDraftAwareBiases(champion, role, patchVersion, mergedPlan, draftContext);
  const sanitizedPlan = sanitizePlanForChampion(
    finalPlan,
    fallbackPlan,
    champion,
    role,
    draftContext
  );

  return {
    ...sanitizedPlan,
    helper: buildItemHelper(champion, role, patchVersion, sanitizedPlan, draftContext),
  };
}

function buildComponentPath(targetItem, patchVersion, limit = 3) {
  if (!targetItem?.key) {
    return [];
  }

  const componentKeys = ITEM_COMPONENT_MAP[targetItem.key] || [];
  return buildSectionEntries(componentKeys, patchVersion).slice(0, limit);
}

function buildBootTiming(signal, bootsItem, patchVersion) {
  const earlyBoots =
    signal.role === "support" ||
    (signal.laneOpponent &&
      signal.role !== "jungle" &&
      signal.laneOpponent.attackType === "ranged" &&
      signal.isMeleeCarry) ||
    signal.enemyDiveCount >= 2 ||
    signal.enemyHighCcCount >= 2;
  const delayedBoots = signal.enemyFrontlineCount >= 2 && signal.isMarksman;
  const baseBoots = materializeItem("boots", patchVersion);

  if (!bootsItem) {
    return null;
  }

  return {
    timingLabel: earlyBoots
      ? "Early Boots"
      : delayedBoots
        ? "After First Item Spike"
        : "After First Major Component",
    note: earlyBoots
      ? "Complete basic boots early if lane pressure, engage range, or support tempo matters before your first full item."
      : delayedBoots
        ? "Greed your first major damage item first, then finish boots once the first real DPS breakpoint is online."
        : "Buy basic boots on the first clean recall, then finish the upgrade after the first major component unless the lane turns volatile.",
    target: bootsItem,
    components: baseBoots ? [baseBoots] : [],
  };
}

function buildFirstRecallPlan(signal, patchVersion, itemPlan, bootsPlan) {
  const firstTarget = itemPlan.core?.[0] || itemPlan.situational?.[0] || null;
  const targetComponents = buildComponentPath(firstTarget, patchVersion, 2);
  const recallItems = [];

  if (bootsPlan?.timingLabel === "Early Boots" && bootsPlan.components?.length) {
    recallItems.push(...bootsPlan.components);
  }

  recallItems.push(...targetComponents);

  if (signal.enemyPokeCount >= 2 && !signal.isSupport) {
    const refillable = materializeItem("refillable-potion", patchVersion);

    if (refillable) {
      recallItems.push(refillable);
    }
  }

  const note = signal.enemyDiveCount >= 2
    ? "First base should solve safety before greed. Take move speed or the first defensive component if enemy engage reaches you immediately."
    : signal.enemyPokeCount >= 2
      ? "Spend the first recall on lane stability so poke does not tax every next reset."
      : "First recall should lock in the first high-value component toward your main item spike.";

  return {
    label: "First Recall",
    goldHint:
      signal.role === "support"
        ? "650-900g"
        : signal.isMarksman || signal.role === "mid"
          ? "850-1100g"
          : "900-1200g",
    note,
    items: dedupeItems(recallItems, 3),
  };
}

function buildMajorItemRoute(label, targetItem, patchVersion, note) {
  if (!targetItem) {
    return null;
  }

  return {
    label,
    target: targetItem,
    components: buildComponentPath(targetItem, patchVersion, 3),
    note,
  };
}

function pickComponentByPriority(targetItem, patchVersion, priorities) {
  const components = buildComponentPath(targetItem, patchVersion, 3);

  for (const predicate of priorities) {
    const match = components.find(predicate);

    if (match) {
      return match;
    }
  }

  return components[0] || null;
}

function isDamageComponent(item) {
  return [
    "bf-sword",
    "pickaxe",
    "noonquiver",
    "blasting-wand",
    "needlessly-large-rod",
    "hextech-alternator",
    "serrated-dirk",
    "last-whisper",
  ].includes(item?.key);
}

function isSafetyComponent(item) {
  return [
    "boots",
    "vampiric-scepter",
    "kindlegem",
    "phage",
    "cloth-armor",
    "null-magic-mantle",
    "chain-vest",
    "spectres-cowl",
    "lost-chapter",
    "forbidden-idol",
    "bamis-cinder",
  ].includes(item?.key);
}

function buildEconomyBranches(signal, patchVersion, itemPlan, bootsPlan) {
  const firstTarget = itemPlan.core?.[0] || itemPlan.situational?.[0] || null;
  const secondTarget = itemPlan.core?.[1] || itemPlan.situational?.[1] || null;
  const firstComponents = buildComponentPath(firstTarget, patchVersion, 3);
  const secondComponents = buildComponentPath(secondTarget, patchVersion, 3);
  const bootsBase = materializeItem("boots", patchVersion);
  const aheadItems = dedupeItems(
    [
      pickComponentByPriority(firstTarget, patchVersion, [isDamageComponent]),
      pickComponentByPriority(firstTarget, patchVersion, [() => true]),
      pickComponentByPriority(secondTarget, patchVersion, [isDamageComponent]),
    ],
    3
  );
  const evenItems = dedupeItems(
    [
      bootsPlan?.timingLabel === "Early Boots" ? bootsBase : null,
      firstComponents[0],
      firstComponents[1],
    ],
    3
  );
  const behindItems = dedupeItems(
    [
      bootsBase,
      pickComponentByPriority(firstTarget, patchVersion, [isSafetyComponent, () => true]),
      pickComponentByPriority(secondTarget, patchVersion, [isSafetyComponent, () => true]),
    ],
    3
  );

  return [
    {
      state: "ahead",
      label: "If Ahead",
      goldHint: signal.role === "support" ? "900g+" : "1300g+",
      note:
        "When the lane or first skirmish goes in your favor, convert the lead into the hardest damage breakpoint instead of overbuying safety.",
      items: aheadItems,
    },
    {
      state: "even",
      label: "If Even",
      goldHint: signal.role === "support" ? "700-900g" : "900-1200g",
      note:
        "On a neutral base, buy the cleanest path toward first-item timing without delaying essential move speed or lane stability.",
      items: evenItems,
    },
    {
      state: "behind",
      label: "If Behind",
      goldHint: signal.role === "support" ? "500-800g" : "700-1000g",
      note:
        signal.enemyDiveCount >= 2
          ? "When behind into dive, default to move speed and survivable components so one more death does not collapse the lane."
          : "When behind, stabilize wave access and health first, then reconnect to the main item route on the next reset.",
      items: behindItems,
    },
  ];
}

function buildItemHelper(champion, role, currentPatch, itemPlan, draftContext) {
  const patchVersion = currentPatch || champion.patchVersion || "16.6.1";
  const signal = analyzeDraftContext(champion, role, draftContext || {});
  const firstTarget = itemPlan.core?.[0] || itemPlan.situational?.[0] || null;
  const secondTarget = itemPlan.core?.[1] || itemPlan.situational?.[0] || null;
  const thirdTarget =
    itemPlan.core?.[2] ||
    itemPlan.situational?.[0] ||
    itemPlan.situational?.[1] ||
    null;
  const bootsTarget = itemPlan.boots?.[0] || null;
  const bootsPlan = buildBootTiming(signal, bootsTarget, patchVersion);

  const firstItemNote = firstTarget?.note
    ? firstTarget.note
    : signal.enemyFrontlineCount >= 2
      ? "First full item must let you function into durable frontliners instead of only hitting squishy targets."
      : signal.enemyDiveCount >= 2
        ? "First item should stop the enemy from turning one clean engage into a lost fight."
        : "First item should be the fastest reliable spike for your lane and first skirmishes.";

  const secondItemNote = secondTarget?.note
    ? secondTarget.note
    : signal.enemyPokeCount >= 2
      ? "Second item should help you keep uptime through poke and reset-heavy map states."
      : signal.enemyShieldCount >= 2 || signal.enemyHealingCount >= 2
        ? "Second item is where you start solving the exact defensive layer enemy fights rely on."
        : "Second item should round out your real teamfight pattern after the first spike is online.";

  const thirdItemNote = thirdTarget?.note
    ? thirdTarget.note
    : signal.enemyFrontlineCount >= 2
      ? "Third item is where you fully commit to killing the frontline without losing uptime into the rest of the fight."
      : signal.enemyDiveCount >= 2
        ? "Third item should stop repeated second-entry threats from collapsing your carry spacing."
        : signal.enemyPokeCount >= 2
          ? "Third item should keep you online through longer setups and repeated resets."
          : "Third item is your pivot slot: solve the enemy's real win condition, not just the default build order.";

  return {
    firstRecall: buildFirstRecallPlan(signal, patchVersion, itemPlan, bootsPlan),
    economyBranches: buildEconomyBranches(signal, patchVersion, itemPlan, bootsPlan),
    bootsPlan,
    firstItem: buildMajorItemRoute("First Item", firstTarget, patchVersion, firstItemNote),
    secondItem: buildMajorItemRoute("Second Item", secondTarget, patchVersion, secondItemNote),
    thirdItem: buildMajorItemRoute("Third Item", thirdTarget, patchVersion, thirdItemNote),
    pivots: buildPivotBranches(champion, role, signal, patchVersion, itemPlan),
  };
}

function buildPivotBranches(champion, role, signal, patchVersion, itemPlan) {
  const pivots = [];
  const situational = (itemPlan.situational || []).filter((item) =>
    isItemAllowedForChampion(item, champion, role)
  );

  function frontlinePivotKeys() {
    if (signal.isMarksman) {
      return ["lord-dominiks-regards", "blade-of-the-ruined-king", "kraken-slayer"];
    }

    if (signal.isMage) {
      return ["liandrys-torment", "cryptbloom", "void-staff"];
    }

    if (signal.isSupport) {
      return ["imperial-mandate", "redemption", "ardent-censer"];
    }

    if (signal.isTank) {
      return ["thornmail", "sunfire-aegis", "frozen-heart"];
    }

    return ["black-cleaver", "blade-of-the-ruined-king", "seryldas-grudge"];
  }

  function healingPivotKeys() {
    if (signal.isMarksman) {
      return ["executioners-calling", "mortal-reminder"];
    }

    if (signal.isMage) {
      return ["oblivion-orb", "morellonomicon"];
    }

    if (signal.isSupport || signal.isTank) {
      return ["thornmail", "redemption"];
    }

    return ["executioners-calling", "thornmail", "mortal-reminder"];
  }

  function shieldPivotKeys() {
    if (signal.isMage) {
      return ["shadowflame", "cryptbloom"];
    }

    if (signal.isSupport) {
      return ["imperial-mandate", "ardent-censer"];
    }

    return ["serpents-fang", "shadowflame", "cryptbloom"];
  }

  function divePivotKeys() {
    if (signal.isMage) {
      return ["zhonyas-hourglass", "banshees-veil", "cosmic-drive"];
    }

    if (signal.isMarksman) {
      return ["guardian-angel", "immortal-shieldbow", "bloodthirster"];
    }

    if (signal.isSupport) {
      return ["locket-of-the-iron-solari", "knights-vow", "redemption", "mikaels-blessing"];
    }

    if (signal.isTank) {
      return ["locket-of-the-iron-solari", "frozen-heart", "randuins-omen", "force-of-nature"];
    }

    return ["steraks-gage", "maw-of-malmortius", "deaths-dance", "guardian-angel"];
  }

  function pokePivotKeys() {
    if (signal.isMage) {
      return ["banshees-veil", "cosmic-drive", "zhonyas-hourglass"];
    }

    if (signal.isMarksman) {
      return ["bloodthirster", "rapid-firecannon", "guardian-angel"];
    }

    if (signal.isSupport) {
      return ["redemption", "shurelyas-battlesong", "moonstone"];
    }

    return ["spirit-visage", "force-of-nature", "dead-mans-plate"];
  }

  function pushPivot(condition, label, note, preferredKeys = []) {
    if (!condition) {
      return;
    }

    const candidates = dedupeItems(
      [
        ...preferredKeys
          .map((key) => materializeItem(key, patchVersion))
          .filter((item) => isItemAllowedForChampion(item, champion, role)),
        ...situational,
      ],
      3
    );

    if (!candidates.length) {
      return;
    }

    pivots.push({
      label,
      note,
      items: candidates,
    });
  }

  pushPivot(
    signal.enemyFrontlineCount >= 2,
    "Into Double Frontline",
    "Commit one pivot slot to armor-shred, percent-health burn, or sustained DPS so the first target actually falls.",
    frontlinePivotKeys()
  );
  pushPivot(
    signal.enemyHealingCount >= 2,
    "Vs Heavy Healing",
    "If two or more enemy champions heal through extended fights, pivot into grievous wounds before the third item window closes.",
    healingPivotKeys()
  );
  pushPivot(
    signal.enemyShieldCount >= 2,
    "Vs Shield Layering",
    "When the enemy comp buys time through repeated shielding, spend a pivot slot on shield-breaking or higher burst penetration.",
    shieldPivotKeys()
  );
  pushPivot(
    signal.enemyDiveCount >= 2,
    "Vs Dive",
    "If the fight starts on top of you, trade a greedier damage slot for a survival piece that keeps uptime alive.",
    divePivotKeys()
  );
  pushPivot(
    signal.enemyPokeCount >= 2,
    "Vs Poke",
    "Repeated chip damage means your third-item pivot should buy sustain, move speed, or safer re-entry windows.",
    pokePivotKeys()
  );

  return pivots.slice(0, 3);
}

export function buildLegacyItemLists(itemPlan) {
  return {
    starterItems: (itemPlan.starter || []).map((item) => item.name),
    coreItems: (itemPlan.core || []).map((item) => item.name),
    situationalItems: (itemPlan.situational || []).map((item) => item.name),
    boots: (itemPlan.boots || []).map((item) => item.name),
  };
}
