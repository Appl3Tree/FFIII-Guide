export type ActiveView =
  | 'skyhub'
  | 'walkthrough'
  | 'chests'
  | 'magic'
  | 'jobs'
  | 'bestiary'
  | 'achievements'
  | 'remake-3d';

export type PlaystyleMode = 'story' | 'platinum' | '100%';
export type GuideTheme = 'dark' | 'light';
export type GuidePlatform = 'pixel-remaster' | '3d-remake';

export type RecoveryStatus =
  | 'permanent-missable'
  | 'pre-saronia-sea'
  | 'revisitable'
  | '3d-remake-only';

export interface GuidePreferences {
  theme: GuideTheme;
  spoilerSafe: boolean;
  platform: GuidePlatform;
}

export interface PersistedGuideState {
  schemaVersion: 2;
  guideSlug: 'ff3';
  checked: Record<string, boolean>;
  preferences: GuidePreferences;
  notes: string;
  updatedAt: number;
}

export interface CompanionState {
  playstyle: PlaystyleMode;
  focusMode: boolean;
  currentLabel: string;
  nextCutoff: string;
  updatedAt: number;
}

export type SyncStatus =
  | 'local-only'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'error';

export interface SyncConflict {
  localState: PersistedGuideState;
  cloudState: PersistedGuideState;
  onlyLocalIds: string[];
  onlyCloudIds: string[];
}

export interface BossQuickCard {
  id: string;
  bestiaryNo: string;
  name: string;
  spoilerName?: string;
  hp: string;
  weaknesses: string;
  elementalResistances: string;
  statusImmunities: string;
  recommendedJobs?: string;
  killMoveWarning: string;
  tactics: string;
  recovery: RecoveryStatus;
}

export interface InlineShopBuy {
  name: string;
  cost: string;
  note: string;
  priority: 'essential' | 'recommended' | 'optional';
}

export interface InlineShopStop {
  town: string;
  targetShopId?: string;
  shopKinds: string;
  cutoffWarning?: string;
  recommendedBuys: readonly InlineShopBuy[];
  tip?: string;
}

export interface RoutePickupCheck {
  id: string;
  label: string;
  location: string;
  category: 'chest-sweep' | 'hidden-item' | 'key-item' | 'missable-bestiary' | 'rare-spawn' | 'summon';
  recovery: RecoveryStatus;
  note?: string;
}

export interface PreCutoffGate {
  id: string;
  title: string;
  warning: string;
  recovery: RecoveryStatus;
  isPermanentPonr: boolean;
  requiredCheckIds: readonly string[];
}

export interface WalkthroughStep {
  id: string;
  order: number;
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  crystalTag: 'wind' | 'fire' | 'water' | 'earth' | 'darkness';
  title: string;
  spoilerTitle?: string;
  location: string;
  recommendedLevel: string;
  chestDelta: number;
  cumulativeChests: number;
  hiddenItemDelta: number;
  cumulativeHiddenItems: number;
  missableChestCount: number;
  missableHiddenCount: number;
  isOneTimeDungeon?: boolean;
  summary: string;
  directions: readonly string[];
  inlineShops?: readonly InlineShopStop[];
  bossCards?: readonly BossQuickCard[];
  linkedBestiaryNos?: readonly string[];
  linkedSpellIds?: readonly string[];
  linkedChestLocationIds?: readonly string[];
  linkedJobIds?: readonly string[];
  linkedAchievementIds?: readonly string[];
  pickupChecks: readonly RoutePickupCheck[];
  gate?: PreCutoffGate;
  editionNote?: string;
  checkId: string;
}

export interface BestiaryDrop {
  item: string;
  kind: 'drop' | 'steal';
}

export interface BestiaryEntry {
  no: string;
  id: string;
  name: string;
  spoilerName?: string;
  hp: string;
  exp: number;
  gil: number;
  attack: number;
  defense: number;
  locations: string;
  weaknesses: string;
  elementalResistances: string;
  statusImmunities: string;
  drops: readonly BestiaryDrop[];
  notes: string;
  isBoss?: boolean;
  isMissable?: boolean;
  missableCutoff?: string;
  isRare?: boolean;
  rareRate?: string;
  act: 1 | 2 | 3 | 4;
}

export type ItemCatalogCategory = 'weapon' | 'armor' | 'consumable' | 'key-item';

export interface ItemEncyclopediaEntry {
  id: string;
  name: string;
  category: ItemCatalogCategory;
  subCategory: string;
  stats: string;
  cost: string;
  jobs?: string;
  effect: string;
  sources: string;
  droppedByNos: readonly string[];
  recovery: RecoveryStatus;
}

export interface MagicSpell {
  id: string;
  school: 'white' | 'black' | 'summon';
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  name: string;
  town: string;
  cost: string;
  effect: string;
  jobs: string;
  recommended: boolean;
}

export interface TownShopEntry {
  id: string;
  town: string;
  act: 1 | 2 | 3 | 4;
  region: 'Floating Continent' | 'Surface World' | 'Saronia' | 'Endgame';
  weapons: readonly { name: string; cost: number; note?: string }[];
  armor: readonly { name: string; cost: number; note?: string }[];
  items: readonly { name: string; cost: number; note?: string }[];
  magic: readonly { name: string; school: 'White' | 'Black' | 'Summon'; level: number; cost: number }[];
}

export interface ChestLocation {
  id: string;
  name: string;
  spoilerName?: string;
  act: 1 | 2 | 3 | 4;
  chestCount: number;
  hiddenItemCount: number;
  missableChestCount: number;
  missableHiddenCount: number;
  notableLoot: readonly string[];
  walkthroughStepId: string;
  notes: string;
  recovery: RecoveryStatus;
}

export interface JobAbilityEntry {
  name: string;
  kind: 'command' | 'passive' | 'magic';
  detail: string;
}

export interface JobMastery3DReward {
  card: string;
  item: string;
  slot: string;
  stats: string;
}

export interface JobClassEntry {
  id: string;
  name: string;
  crystal: 'Starter' | 'Wind Crystal' | 'Fire Crystal' | 'Water Crystal' | 'Earth Crystal';
  role: string;
  walkthroughIntro: string;
  signatureCommands: string;
  strengths: string;
  bestUseWindows: string;
  endgameGear: string;
  prAbilities: readonly JobAbilityEntry[];
  remake3dDelta: string;
  lv99Stats: {
    str: number;
    agi: number;
    vit: number;
    int: number;
    spr: number;
  };
  lv99Mp?: string;
  equippableWeapons: string;
  equippableArmor: string;
  mastery3d?: JobMastery3DReward;
}

export interface GeomancerTerrainSpell {
  id: string;
  name: string;
  jpName: string;
  target: 'All Enemies' | '1 Random Enemy';
  element: string;
  effect: string;
  groups: readonly ('A' | 'B' | 'C' | 'D' | 'E')[];
  hasInstantDeath?: boolean;
}

export interface GeomancerTerrainGroup {
  id: string;
  group: 'A' | 'B' | 'C' | 'D' | 'E';
  spells: readonly string[];
  overworld: string;
  dungeons: string;
  spoilerDungeons?: string;
}

export interface BardSongEntry {
  id: string;
  edition: 'pixel-remaster' | '3d-remake';
  name: string;
  jpName?: string;
  unlockRequirement: string;
  target: string;
  duration: string;
  effect: string;
}

export interface SummonEffectComparison {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  eidolon: string;
  spellName: string;
  spellId: string;
  cost: string;
  evokerWhite: {
    name: string;
    effect: string;
    powerOrHit: string;
  };
  evokerBlack: {
    name: string;
    effect: string;
    powerOrHit: string;
  };
  highLevel: {
    name: string;
    effect: string;
    powerOrHit: string;
  };
}

export interface Mastery3DEntry {
  id: string;
  jobId?: string;
  jobName: string;
  crystal3d: string;
  card: string;
  item: string;
  slot: string;
  stats: string;
  note?: string;
}

export interface HpGrowthAndJlRules {
  hpRetentionRule: string;
  hpFormula: string;
  topHpJobs: readonly {
    jobId: string;
    jobName: string;
    lv99Vit: number;
    guidance: string;
  }[];
  prJobLevelRule: string;
  prActionNotes: string;
  remake3dJobLevelRule: string;
  remake3dAdjustmentRule: string;
}

export interface PartyPreset {
  id: string;
  name: string;
  window: string;
  composition: readonly [string, string, string, string];
  whyItWorks: string;
  watchOutFor: string;
}

export interface AchievementEntry {
  id: string;
  name: string;
  trophyGrade: 'Platinum' | 'Gold' | 'Silver' | 'Bronze';
  condition: string;
  category: 'story' | 'collectible' | 'bestiary' | 'jobs' | 'magic';
  missable: boolean;
  xboxIncluded: boolean;
  linkedStepId?: string;
  tip: string;
}

export interface EditionDeltaEntry {
  id: string;
  title: string;
  editions: string;
  pixelRemasterStatus: string;
  details: string;
}

export interface RemakeEditionRow {
  edition: string;
  hasBonusQuests: boolean;
  mognetAccess: string;
  note: string;
}

export interface RemakeRuleNote {
  id: string;
  title: string;
  detail: string;
}

export interface MognetCorrespondent {
  id: string;
  name: string;
  town: string;
  leadCharacter: 'Luneth' | 'Arc' | 'Refia' | 'Ingus' | 'Anyone';
  letterTitles: readonly string[];
  firstLetterAfter: string;
  finalLetterHint: string;
}

export interface RemakeQuest {
  id: string;
  title: string;
  prerequisite: string;
  steps: readonly string[];
  reward: string;
  tip?: string;
}

export interface LegendarySmithLocation {
  id: string;
  region: 'Floating Continent' | 'Surface World';
  town: string;
  exactSpot: string;
}

export interface RemakeCaveEnemy {
  id: string;
  bestiaryNo: string;
  name: string;
  level: number;
  hp: string;
  combatStats: string;
  threat: string;
  rewards: string;
}

export interface RemakeIronGiant {
  id: string;
  name: string;
  bestiaryNo: string;
  level: number;
  hp: string;
  combatStats: string;
  affinities: string;
  phaseOne: string;
  phaseTwo: string;
  strategy: readonly { readonly title: string; readonly detail: string }[];
  rewards: string;
  sourceCaveat: string;
}

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category:
    | 'Walkthrough'
    | 'Bestiary'
    | 'Magic & Shops'
    | 'Chests & Items'
    | '22 Jobs'
    | 'Achievements'
    | '3D Remake Bonus';
  view: ActiveView;
  targetId: string;
  keywords: string;
}
