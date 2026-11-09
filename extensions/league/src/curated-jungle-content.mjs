const PROFILE_STYLE_TEMPLATES = {
  "objective-carry": {
    strengths: [
      "Turns first lane move into dragons, heralds, and stacked camps quickly.",
      "Keeps pressure on neutral setups instead of waiting for random picks.",
      "Scales well once allied lanes can hold entrances and reset first.",
    ],
    caution:
      "Needs first-entry information and lane support before committing to long neutral fights.",
    featuredReason: (champion) =>
      `${champion.name} is strongest when your lanes can move first and let jungle tempo convert directly into neutral control.`,
  },
  "engage-tempo": {
    strengths: [
      "Starts fights before enemy poke or setup patterns get comfortable.",
      "Uses fast pathing and first contact to keep side lanes and river on your timing.",
      "Bridges skirmish leads into dragons or heralds by forcing earlier numbers advantage.",
    ],
    caution:
      "Loses value if early windows are missed and the game slows into visionless front-to-back fights.",
    featuredReason: (champion) =>
      `${champion.name} gives the draft a real start button and lets winning lanes cash their tempo out faster.`,
  },
  "frontline-setup": {
    strengths: [
      "Adds reliable frontline and crowd control so carries get cleaner fights.",
      "Makes river entrances and objective turns easier to hold with less execution risk.",
      "Creates predictable follow-up windows for allied mid and support tools.",
    ],
    caution:
      "Damage is usually secondary, so the pick needs allied carries to convert the space it creates.",
    featuredReason: (champion) =>
      `${champion.name} is a low-chaos jungle answer when the draft needs durable engage and cleaner objective setup.`,
  },
  "ap-objective": {
    strengths: [
      "Brings real magic threat so enemy itemization cannot coast through physical lanes.",
      "Punishes stacked frontline or grouped fights with sustained damage around objectives.",
      "Keeps value in slower games because camps, waves, and neutral burn stay efficient.",
    ],
    caution:
      "Usually needs vision and spacing first because getting engaged on before cooldowns land is expensive.",
    featuredReason: (champion) =>
      `${champion.name} gives jungle a true magic damage lane-independent carry profile without giving up map tempo.`,
  },
  "utility-tempo": {
    strengths: [
      "Keeps lanes playable and gives allied carries more space to hit their best damage pattern.",
      "Controls tempo through move-first setups, resets, and safer objective starts.",
      "Stays useful even when the game is not feeding jungle extra gold.",
    ],
    caution:
      "Does not want isolated farm-only games where allied lanes never convert the space or control it creates.",
    featuredReason: (champion) =>
      `${champion.name} is best when the team needs map control, safer setups, and lower execution around neutral fights.`,
  },
  "pick-dive": {
    strengths: [
      "Threatens exposed backliners and punishes every broken vision line.",
      "Turns lane setup into fast picks before a full five-on-five is required.",
      "Keeps side pressure high because carries have to respect fog and flank timing.",
    ],
    caution:
      "Needs target access and good information; blind entries into layered crowd control will flatten the pick.",
    featuredReason: (champion) =>
      `${champion.name} shines when the draft wants to attack side angles, punish squishies, and keep tempo through picks.`,
  },
};

const GUIDE_STYLE_TEMPLATES = {
  "objective-carry": {
    overview: (champion) =>
      `${champion.name} should be routed around full clears that still preserve first river information, because its biggest edge is converting winning windows into neutral leads instead of only chasing kills.`,
    starterItems: [
      "Open for a healthy first clear and enough tempo to contest first river without bleeding camps.",
    ],
    coreItems: [
      "Prioritize sustained DPS and tempo so every winning fight immediately becomes dragon, herald, or tower damage.",
    ],
    situationalItems: [
      "Flex into anti-burst or anti-frontline tools only after objective burn stays online.",
    ],
    boots: [
      "Choose boots for fastest repeat access to river and safer entries around vision contests.",
    ],
    lanePlan:
      "Path toward the lane that can move first, then use that push to force river control instead of coinflip ganks.",
    midGamePlan:
      "Stack camps cleanly, sync recalls before objective timers, and make enemy jungle answer neutral pressure on your terms.",
    teamfightPlan:
      "Do not hard-flip first contact. Enter once frontline lines are drawn, then stay on the highest value target you can reach while keeping objective tempo alive.",
    threatNotes:
      "The pick loses value if you trade camps and objectives for low-percentage chases or walk into fog before allied lanes reset.",
  },
  "engage-tempo": {
    overview: (champion) =>
      `${champion.name} is strongest when it dictates first contact, forcing numbers advantage before the enemy comp settles into clean spacing.`,
    starterItems: [
      "Open for a clear that preserves health and your first real lane pressure timer.",
    ],
    coreItems: [
      "Rush move speed, haste, and reliable access tools so repeat engages stay available before every neutral window.",
    ],
    situationalItems: [
      "Buy durability once the enemy comp can punish your first entry harder than your burst can threaten back.",
    ],
    boots: ["Use boots to accelerate first move and make repeat flank entries cleaner."],
    lanePlan:
      "Do not force every lane. Attack whichever wave state already gives you first contact or flash pressure.",
    midGamePlan:
      "Play thirty to forty seconds ahead of dragon or herald, because your value comes from starting the map turn before enemy carries are set.",
    teamfightPlan:
      "Commit with information, not ego. Start the fight where allied damage can immediately follow and then peel back if the first target is already covered.",
    threatNotes:
      "Missed early windows matter. If you arrive late or engage without setup, the pick becomes much more binary.",
  },
  "frontline-setup": {
    overview: (champion) =>
      `${champion.name} should be piloted as the stable bridge between lane pressure and objective fights, buying the team easier execution with reliable space and lockdown.`,
    starterItems: [
      "Open for healthy clears and enough durability that first river or invade answers do not break your tempo.",
    ],
    coreItems: [
      "Prioritize health, haste, and whichever resist profile matches the enemy carry pattern you must stand in front of.",
    ],
    situationalItems: [
      "Add anti-heal, anti-burst, or extra crowd-control uptime depending on the enemy win condition.",
    ],
    boots: [
      "Take boots that let you reach first contact on time and survive the first enemy cooldown chain.",
    ],
    lanePlan:
      "Path to stabilize the lane most likely to be attacked, then use your crowd control to make first move around river predictable.",
    midGamePlan:
      "Start objective setups earlier than greedier jungle picks and hold vision lines so your carries never have to face-check first.",
    teamfightPlan:
      "Be the first body in. Absorb first contact, pin the most reachable threat, and do not outrun allied follow-up.",
    threatNotes:
      "You are not the main damage source. Overchasing beyond allied ranges usually throws the space your draft needed.",
  },
  "ap-objective": {
    overview: (champion) =>
      `${champion.name} adds a magic-heavy jungle threat that stays relevant through camp tempo, grouped fights, and objective burn, especially when the rest of the draft is already physical.`,
    starterItems: [
      "Open for a safe first clear and enough mana or haste to keep second rotation tempo intact.",
    ],
    coreItems: [
      "Rush damage and cooldown access so your first two spell cycles already decide river fights and objective health bars.",
    ],
    situationalItems: [
      "Flex into survivability only after you can still threaten frontlines or grouped fights with real damage.",
    ],
    boots: [
      "Use boots that keep your spacing clean and let you arrive first for objective setups.",
    ],
    lanePlan:
      "Favor lanes that can lock enemies in place or hold wave priority long enough for your damage to land fully.",
    midGamePlan:
      "Play around objective timers and choke points where repeated cooldowns can tax frontlines and force enemy backliners to stand farther away.",
    teamfightPlan:
      "Do not walk in first. Let frontline or vision control reveal targets, then land full damage patterns where the fight is already compressed.",
    threatNotes:
      "These picks punish grouped enemies hard, but they also get punished hard if they are the ones entering blind space first.",
  },
  "utility-tempo": {
    overview: (champion) =>
      `${champion.name} is about making the rest of the draft easier to play, smoothing resets, protecting carries, and reducing how many perfect mechanics a fight needs.`,
    starterItems: [
      "Open for healthy clears and enough movement to keep both Scuttle timing and lane cover realistic.",
    ],
    coreItems: [
      "Invest in utility, movement, and fight-length value so the team keeps control after first contact.",
    ],
    situationalItems: [
      "Adapt toward anti-dive, anti-burst, or extra setup tools based on which allied carry needs the most help.",
    ],
    boots: ["Take boots that improve map reach and repeat support of winning lanes."],
    lanePlan:
      "Path toward the lane with the most reliable follow-up, then use tempo to secure wards, crabs, and safer resets rather than forcing every fight.",
    midGamePlan:
      "Keep neutral setups clean, because your value is highest when the map is already organized before the enemy arrives.",
    teamfightPlan:
      "Protect the carry pattern your composition actually wins through, then layer utility and zone control to deny the enemy's first clean entry.",
    threatNotes:
      "If allied lanes never cash out the extra control you create, the pick can feel low pressure compared to greedier carries.",
  },
  "pick-dive": {
    overview: (champion) =>
      `${champion.name} should be routed through fog pressure, target access, and quick punish windows rather than long, obvious front-to-back fights.`,
    starterItems: [
      "Open for a clear that keeps first gank or invade timing sharp without dropping too much health.",
    ],
    coreItems: [
      "Prioritize damage plus access so every isolated target or blown flash becomes a real threat.",
    ],
    situationalItems: [
      "Layer in survivability only once you still have enough burst or access to finish the first target cleanly.",
    ],
    boots: ["Use boots to shorten flank angles and keep pick timings repeatable."],
    lanePlan:
      "Do not announce yourself. Hover outside vision, punish overextended waves, and only commit when crowd control or lane priority already exists.",
    midGamePlan:
      "Control side vision, attack rotations between waves, and force the enemy backline to arrive late or low to neutral fights.",
    teamfightPlan:
      "Wait for peel tools or vision gaps, then hit the most punishable carry instead of frontlining out of habit.",
    threatNotes:
      "These picks flatten out fast if the enemy draft groups early and you enter through expected vision lines.",
  },
};

const CURATED_JUNGLE_PROFILE_TUNING = {
  amumu: { style: "frontline-setup", priorityTier: "A", baseScore: 76, blindScore: 56 },
  belveth: { style: "objective-carry", priorityTier: "S", baseScore: 84, blindScore: 58 },
  brand: { style: "ap-objective", priorityTier: "A", baseScore: 77, blindScore: 45 },
  diana: { style: "pick-dive", priorityTier: "A", baseScore: 79, blindScore: 49 },
  ekko: { style: "pick-dive", priorityTier: "B", baseScore: 72, blindScore: 44 },
  elise: { style: "pick-dive", priorityTier: "A", baseScore: 76, blindScore: 47 },
  fiddlesticks: { style: "ap-objective", priorityTier: "A", baseScore: 75, blindScore: 44 },
  graves: { style: "objective-carry", priorityTier: "A", baseScore: 78, blindScore: 52 },
  hecarim: { style: "engage-tempo", priorityTier: "S", baseScore: 82, blindScore: 56 },
  ivern: { style: "utility-tempo", priorityTier: "B", baseScore: 71, blindScore: 53 },
  jarvaniv: { style: "engage-tempo", priorityTier: "S", baseScore: 83, blindScore: 58 },
  karthus: { style: "ap-objective", priorityTier: "A", baseScore: 76, blindScore: 41 },
  kindred: { style: "objective-carry", priorityTier: "A", baseScore: 77, blindScore: 47 },
  lillia: { style: "ap-objective", priorityTier: "S", baseScore: 82, blindScore: 55 },
  maokai: { style: "frontline-setup", priorityTier: "A", baseScore: 75, blindScore: 57 },
  masteryi: { style: "objective-carry", priorityTier: "A", baseScore: 77, blindScore: 43 },
  morgana: { style: "ap-objective", priorityTier: "B", baseScore: 72, blindScore: 48 },
  nocturne: { style: "engage-tempo", priorityTier: "A", baseScore: 79, blindScore: 49 },
  nunu: { style: "utility-tempo", priorityTier: "A", baseScore: 77, blindScore: 56 },
  sejuani: { style: "frontline-setup", priorityTier: "A", baseScore: 77, blindScore: 57 },
  shyvana: { style: "objective-carry", priorityTier: "A", baseScore: 78, blindScore: 50 },
  skarner: { style: "frontline-setup", priorityTier: "S", baseScore: 81, blindScore: 58 },
  taliyah: { style: "ap-objective", priorityTier: "A", baseScore: 75, blindScore: 47 },
  trundle: { style: "objective-carry", priorityTier: "A", baseScore: 79, blindScore: 57 },
  udyr: { style: "objective-carry", priorityTier: "A", baseScore: 80, blindScore: 56 },
  vi: { style: "engage-tempo", priorityTier: "S", baseScore: 82, blindScore: 55 },
  volibear: { style: "engage-tempo", priorityTier: "A", baseScore: 78, blindScore: 54 },
  warwick: { style: "pick-dive", priorityTier: "B", baseScore: 73, blindScore: 48 },
  xinzhao: { style: "engage-tempo", priorityTier: "A", baseScore: 77, blindScore: 51 },
  zac: { style: "frontline-setup", priorityTier: "A", baseScore: 79, blindScore: 56 },
};

export const CURATED_JUNGLE_METRIC_OVERRIDES = {
  amumu: { objectiveTier: 3 },
  belveth: { objectiveTier: 5 },
  brand: { objectiveTier: 4 },
  diana: { damageProfile: "magic", objectiveTier: 4 },
  ekko: { objectiveTier: 3 },
  elise: { objectiveTier: 3 },
  fiddlesticks: { objectiveTier: 3 },
  graves: { objectiveTier: 4 },
  hecarim: { objectiveTier: 3 },
  ivern: { objectiveTier: 3 },
  jarvaniv: { objectiveTier: 3 },
  karthus: { objectiveTier: 4 },
  kindred: { objectiveTier: 4 },
  lillia: { objectiveTier: 4 },
  maokai: { objectiveTier: 3 },
  morgana: { objectiveTier: 3 },
  nocturne: { objectiveTier: 3 },
  nunu: { objectiveTier: 4 },
  sejuani: { objectiveTier: 3 },
  shyvana: { damageProfile: "hybrid", objectiveTier: 4 },
  skarner: { objectiveTier: 3 },
  taliyah: { objectiveTier: 3 },
  trundle: { objectiveTier: 5 },
  udyr: { objectiveTier: 4 },
  vi: { objectiveTier: 3 },
  volibear: { objectiveTier: 3 },
  warwick: { objectiveTier: 3 },
  xinzhao: { objectiveTier: 3 },
  zac: { objectiveTier: 3 },
};

export const CURATED_JUNGLE_OBJECTIVE_SPECIALISTS = new Set([
  "belveth",
  "brand",
  "diana",
  "graves",
  "hecarim",
  "jarvaniv",
  "karthus",
  "kindred",
  "lillia",
  "masteryi",
  "nocturne",
  "nunu",
  "shyvana",
  "trundle",
  "udyr",
  "vi",
  "volibear",
  "warwick",
  "xinzhao",
]);

export const CURATED_JUNGLE_ENGAGE_TEMPO = new Set([
  "amumu",
  "hecarim",
  "jarvaniv",
  "maokai",
  "nocturne",
  "sejuani",
  "skarner",
  "vi",
  "volibear",
  "xinzhao",
  "zac",
]);

export const CURATED_JUNGLE_FRONTLINE_SETUP = new Set([
  "amumu",
  "maokai",
  "nunu",
  "poppy",
  "rammus",
  "rell",
  "sejuani",
  "skarner",
  "volibear",
  "zac",
]);

export const CURATED_JUNGLE_MAGIC_SOURCES = new Set([
  "amumu",
  "brand",
  "diana",
  "ekko",
  "elise",
  "fiddlesticks",
  "gragas",
  "ivern",
  "karthus",
  "lillia",
  "maokai",
  "morgana",
  "nidalee",
  "nunu",
  "taliyah",
]);

export const CURATED_JUNGLE_ANTI_TANK = new Set([
  "belveth",
  "brand",
  "graves",
  "kindred",
  "lillia",
  "masteryi",
  "trundle",
  "udyr",
]);

export const CURATED_JUNGLE_ANTI_POKE = new Set([
  "amumu",
  "diana",
  "elise",
  "hecarim",
  "jarvaniv",
  "nocturne",
  "sejuani",
  "skarner",
  "vi",
  "volibear",
  "zac",
]);

export const CURATED_JUNGLE_PICK_DIVE = new Set([
  "diana",
  "ekko",
  "elise",
  "hecarim",
  "khazix",
  "nocturne",
  "rengar",
  "vi",
  "warwick",
]);

export function getCuratedJungleProfileOverride(champion) {
  const tuning = CURATED_JUNGLE_PROFILE_TUNING[champion.slug];

  if (!tuning || !champion.roles.includes("jungle")) {
    return null;
  }

  const template = PROFILE_STYLE_TEMPLATES[tuning.style];

  return {
    priorityTier: tuning.priorityTier,
    baseScore: tuning.baseScore,
    blindScore: tuning.blindScore,
    strengths: tuning.strengths || template.strengths,
    caution: tuning.caution || template.caution,
    featuredReason:
      tuning.featuredReason || template.featuredReason(champion),
  };
}

export function getCuratedJungleGuideOverride(champion) {
  const tuning = CURATED_JUNGLE_PROFILE_TUNING[champion.slug];

  if (!tuning || !champion.roles.includes("jungle")) {
    return null;
  }

  const template = GUIDE_STYLE_TEMPLATES[tuning.style];

  return {
    overview: template.overview(champion),
    starterItems: template.starterItems,
    coreItems: template.coreItems,
    situationalItems: template.situationalItems,
    boots: template.boots,
    lanePlan: template.lanePlan,
    midGamePlan: template.midGamePlan,
    teamfightPlan: template.teamfightPlan,
    threatNotes: template.threatNotes,
  };
}

