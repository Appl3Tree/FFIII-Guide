import type {
  LegendarySmithLocation,
  MognetCorrespondent,
  RemakeCaveEnemy,
  RemakeEditionRow,
  RemakeIronGiant,
  RemakeQuest,
  RemakeRuleNote,
} from '../types/guide';

export const REMAKE_EDITION_MATRIX: readonly RemakeEditionRow[] = [
  {
    edition: 'Famicom / NES (1990)',
    hasBonusQuests: false,
    mognetAccess: 'None',
    note: 'Starts with four unnamed Warriors of Light as Onion Knights. Has no Mognet, no Legendary Smith or Job Level 99 mastery gear, no Ultima Weapon, no underwater ??? Cave, and no #226 Iron Giant. Aeon is only a normal late-game monster, and Onion gear drops rarely from Crystal Tower dragons.',
  },
  {
    edition: 'Pixel Remaster (2021+)',
    hasBonusQuests: false,
    mognetAccess: 'None',
    note: 'Follows the 1990 Famicom structure with four unnamed Onion Knights and a 225-entry Bestiary. Includes none of the 3D Remake Mognet chains, Ultima Weapon, Legendary Smith mastery gear, underwater ??? Cave, or #226 Iron Giant.',
  },
  {
    edition: 'Nintendo DS 3D Remake (2006)',
    hasBonusQuests: true,
    mognetAccess: '7 Friend Letters Required (Local DS Wireless or Wi-Fi)',
    note: 'Introduces Luneth, Arc, Refia, and Ingus as Freelancers plus every 3D Remake bonus quest. Unlocking later character letters requires sending 7 letters to real friends via local DS-to-DS wireless (Nintendo Wi-Fi Connection shut down on May 20, 2014), with a 1-letter-per-hour real-time clock limit.',
  },
  {
    edition: 'Solo 3D Remake Ports (iOS / Android 3D, PSP 2012, Windows / Steam 3D, Ouya)',
    hasBonusQuests: true,
    mognetAccess: 'Solo Offline — Friend & Wi-Fi Requirement Removed',
    note: 'Includes every 3D Remake sidequest, Legendary Smith mastery item, and #226 Iron Giant with zero friend-mail requirement. Letters unlock automatically at story, Bestiary, and quest milestones when you talk to a town Moogle with the required hero in Party Slot 1.',
  },
] as const;

export const MOGNET_RULES: readonly RemakeRuleNote[] = [
  {
    id: 'mognet-rule-solo-unlock',
    title: 'Solo 3D Ports Need Zero Friends or Internet',
    detail:
      'On iOS/Android 3D, PSP, Windows/Steam 3D, and Ouya, you never send mail to real players. Simply talk to any town Moogle (found in towns such as Ur, Kazus, Canaan, Amur, and Saronia) to read incoming letters as you reach story crystals, Bestiary milestones, and earlier quest completions.',
  },
  {
    id: 'mognet-rule-party-leader',
    title: 'Place the Matching Hero in Party Slot 1',
    detail:
      'Four of the six correspondents only deliver their letters when a specific hero leads your party in Slot 1: Luneth for Topapa, Refia for Takka, Ingus for Princess Sara, and Arc for Alus. Cid and the Four Old Men deliver mail regardless of who leads. If an expected letter does not appear, move that hero into Slot 1 and talk to a Moogle again.',
  },
  {
    id: 'mognet-rule-six-correspondents',
    title: '6 Correspondents, 25 Letters Total (No Doga)',
    detail:
      'All 3D Remake Mognet chains come from exactly six correspondents: Topapa (4 letters), Takka (5 letters), Princess Sara (4 letters), Cid (4 letters), the Four Old Men (4 letters), and Alus (4 letters). Doga does not send Mognet mail.',
  },
  {
    id: 'mognet-rule-ds-timer',
    title: 'Nintendo DS Original: 7 Friend Letters & 1-Hour Clock',
    detail:
      'The 2006 Nintendo DS release requires 7 letters sent to real friends to unlock later letters from each correspondent, plus a 1-letter-per-hour real-time wait (a timer also kept on some mobile exchanges). Because Nintendo Wi-Fi Connection ended on May 20, 2014, original DS cartridges rely on local DS-to-DS wireless with another copy of the game.',
  },
] as const;

export const MOGNET_CORRESPONDENTS: readonly MognetCorrespondent[] = [
  {
    id: 'mognet-topapa',
    name: 'Topapa',
    town: 'Ur',
    leadCharacter: 'Luneth',
    letterTitles: [
      'How are you?',
      'Ur',
      'The Children of Ur',
      'The Children are in Trouble!',
    ],
    firstLetterAfter: 'Defeating Djinn in the Sealed Cave.',
    finalLetterHint:
      'Arrives after clearing the Fire Crystal in Molten Cave and reaching roughly 25% Bestiary completion (on Nintendo DS, also requires 7 friend letters sent). Starts the Onion Knight job unlock quest.',
  },
  {
    id: 'mognet-takka',
    name: 'Takka',
    town: 'Kazus',
    leadCharacter: 'Refia',
    letterTitles: [
      'Refia',
      'Kazus',
      'Must Be Getting Old',
      'The Legendary Smith',
      'Orichalcum',
    ],
    firstLetterAfter: "Refia rejoining the party aboard Cid's airship.",
    finalLetterHint:
      'Letter 4 ("The Legendary Smith") opens the repair trail for Sara\'s Pendant. Letter 5 ("Orichalcum") arrives after roughly 60% Bestiary completion and reaching Eureka or defeating Odin.',
  },
  {
    id: 'mognet-sara',
    name: 'Princess Sara',
    town: 'Castle Sasune',
    leadCharacter: 'Ingus',
    letterTitles: [
      'Hello, Ingus',
      'Bored...',
      'Sasune of Late',
      'Help!',
    ],
    firstLetterAfter: 'Defeating Djinn in the Sealed Cave and returning to Castle Sasune.',
    finalLetterHint:
      'Requires Ingus in Party Slot 1 even on Nintendo DS. Letter 4 ("Help!") begins Sara\'s Broken Pendant quest, leading directly to meeting the Legendary Smith.',
  },
  {
    id: 'mognet-cid',
    name: 'Cid',
    town: 'Canaan',
    leadCharacter: 'Anyone',
    letterTitles: [
      'How I Met Mrs. Cid',
      'My First Date with Mrs. Cid',
      'When You Were Babies',
      'Something in the Basement...',
    ],
    firstLetterAfter: 'Escorting Cid safely back to Canaan.',
    finalLetterHint:
      'Arrives after you meet the Legendary Smith in northwestern Saronia and return the repaired pendant to Princess Sara. Opens the basement battle against #162 Aeon.',
  },
  {
    id: 'mognet-four-old-men',
    name: 'Four Old Men',
    town: 'Amur',
    leadCharacter: 'Anyone',
    letterTitles: [
      'Long Time No See!',
      'What a Hero Makes',
      'Sea Voyage',
      'True Heroes',
    ],
    firstLetterAfter: 'Receiving the Levigrass Shoes after clearing Amur Sewers.',
    finalLetterHint:
      'Requires defeating Odin, Leviathan, Bahamut, and the Eureka bosses, opening all Sunken Cave treasure chests, and earning at least one Job Level 99 mastery item from the Legendary Smith.',
  },
  {
    id: 'mognet-alus',
    name: 'Alus',
    town: 'Saronia',
    leadCharacter: 'Arc',
    letterTitles: [
      'Hello, Arc!',
      'Saronia Today',
      'The Nautilus',
      'Saronian Legend',
    ],
    firstLetterAfter: 'Defeating Garuda and restoring Saronia.',
    finalLetterHint:
      'Requires finishing earlier Mognet quests, opening roughly 80% of all chests, and obtaining at least one Job Level 99 mastery item. Alongside "True Heroes", opens the underwater ??? Cave.',
  },
] as const;

export const MOGNET_QUESTS: readonly RemakeQuest[] = [
  {
    id: 'r3d-quest-onion-knight',
    title: 'Onion Knight Job Unlock',
    prerequisite:
      'Read Topapa\'s 4th letter ("The Children are in Trouble!") with Luneth in Party Slot 1.',
    steps: [
      'Fly to Ur on the Floating Continent and speak with Elder Topapa inside his lower-left house by the healing springs. He tells you the village children wandered into Altar Cave.',
      'Enter Altar Cave north of Ur and head into the second room (walk south, then west and north) to trigger a rescue scene.',
      'Defeat the 3 Bombs (375 HP each; weak to Ice). Focus them down one at a time so wounded Bombs do not self-destruct.',
      'The rescued children give Arc a Crystal Fragment, permanently unlocking the Onion Knight job.',
    ],
    reward:
      'Onion Knight job unlocked (casts all Level 1–8 White and Black Magic, equips almost all standard weapons and armor, and wears exclusive Onion gear).',
    tip: '3D Remake stat curve: Onion Knight stays weak from Level 1 (5 in all five stats) through Level 92 (15 in all stats). From Level 93 to Level 99 it gains +12 per level to Strength, Agility, Vitality, Intelligence, and Mind, reaching 99 in every stat at Level 99 (unlike the Level 90 curve in Famicom and Pixel Remaster). Because Max HP growth uses your equipped job\'s base Vitality at level-up, avoid leveling in Onion Knight until Level 93 or higher.',
  },
  {
    id: 'r3d-quest-sara-pendant',
    title: "Sara's Broken Pendant & Meeting the Legendary Smith",
    prerequisite:
      'Read Princess Sara\'s 4th letter ("Help!") with Ingus in Slot 1, plus Takka\'s 4th letter ("The Legendary Smith") with Refia in Slot 1.',
    steps: [
      'Visit Princess Sara at the top of Castle Sasune\'s East Tower to receive the broken Sara\'s Pendant key item.',
      'Take Sara\'s Pendant to Takka inside his Kazus house behind the Inn; he cannot repair it himself.',
      'With Takka\'s "The Legendary Smith" letter read, travel to northwestern Saronia and speak to the silver-haired Legendary Smith standing behind the Inn on the east side near the trees.',
      'She repairs Sara\'s Pendant for free and asks you to bring her Orichalcum if you ever uncover any.',
      'Bring the repaired pendant back to Princess Sara in Castle Sasune\'s East Tower to complete this leg and unlock Cid\'s 4th letter.',
    ],
    reward:
      'Repaired pendant returned, Legendary Smith unlocked for future quests, and Cid\'s basement letter chain opened.',
    tip: 'Remember to return the repaired pendant to Princess Sara right away; Cid\'s 4th letter will not advance until you have met the Legendary Smith and wrapped up the repair.',
  },
  {
    id: 'r3d-quest-cid-aeon-ultima',
    title: "Cid's Basement (#162 Aeon), Orichalcum & Ultima Weapon",
    prerequisite:
      'Finish Sara\'s Pendant, read Cid\'s 4th letter ("Something in the Basement..."), read Takka\'s 5th letter ("Orichalcum"), and unlock the Eureka door on Crystal Tower 1F.',
    steps: [
      'Enter Cid\'s house in upper-left Canaan and talk to Cid, who explains that a monster drove Mrs. Cid out of the basement.',
      'Head down into Cid\'s basement and defeat #162 Aeon (Level 43, 10,060 HP, 2 actions per turn with party-wide Earthquake). After the fight, Arc picks up the Unknown Metal key item.',
      'Return upstairs and speak to Cid so he identifies the Unknown Metal as Orichalcum.',
      'Unlock the door to Eureka on Crystal Tower 1F, which triggers the Legendary Smith to appear in Falgabard.',
      'Fly the Invincible over the low mountains to Falgabard and talk to the Legendary Smith near the river and weapon shop to receive Ultima Weapon.',
    ],
    reward:
      'Ultima Weapon (Sword, Attack 155, +15 to Strength, Agility, Vitality, Intelligence, and Mind; equippable by Onion Knight, Freelancer, Warrior, Red Mage, Knight, and Dark Knight) plus the Steam 3D achievement "One Sword to Slay Them All".',
    tip: 'In Final Fantasy III (3D Remake), Ultima Weapon is a fixed 155-Attack sword — it does NOT scale with current HP or ignore Defense. Once she hands it over, the Legendary Smith starts wandering her 10 random locations to award Job Level 99 mastery gear.',
  },
  {
    id: 'r3d-quest-iron-giant-cave',
    title: 'Unlocking the Underwater ??? Cave (Iron Giant\'s Cave)',
    prerequisite:
      'Complete the Onion Knight and Ultima Weapon quests, defeat Odin, Leviathan, Bahamut, and the Eureka bosses, open all Sunken Cave chests (~80% total chests), earn at least one Job Level 99 mastery item, and read both "True Heroes" (Four Old Men) and "Saronian Legend" (Alus).',
    steps: [
      'Confirm you have read both the Four Old Men\'s 4th letter ("True Heroes", any leader) and Alus\'s 4th letter ("Saronian Legend", Arc in Slot 1) at a town Moogle.',
      'Board the Nautilus submarine on the Surface World ocean and sail due east of the Floating Continent, halfway toward the southwestern edge of the Dalg Continent.',
      'Locate the large dark circular shadow on the ocean surface and dive underwater.',
      'Sail into the northern coral opening of the shadow to enter the hidden ??? Cave.',
    ],
    reward:
      'Access to the ??? Cave for endgame EXP, Elixirs, and Onion equipment farming, plus the optional superboss battle against #226 Iron Giant.',
    tip: 'You can enter and exit the ??? Cave freely to grind levels and Onion armor before challenging Iron Giant at the far end of the single-floor tunnel.',
  },
] as const;

export const AEON_MINI_BOSS_CARD: RemakeCaveEnemy = {
  id: 'r3d-boss-aeon',
  bestiaryNo: '162',
  name: 'Aeon',
  level: 43,
  hp: '10,060',
  combatStats:
    'Attack 98 (some guides list 96), Defense 28, no elemental weaknesses, 2 actions per turn.',
  threat:
    'Combines heavy physical hits with party-wide Earthquake for roughly 500 to 1,000 damage. Dragoons using Jump avoid Earthquake completely, and steady Curaga healing keeps the whole party safe.',
  rewards:
    '10,200 EXP, 3,200 Gil, and the Unknown Metal key item (which Cid identifies as Orichalcum). Aeon also spawns as a regular monster outside Crystal Tower and inside the Ancients\' Maze.',
};

export const LEGENDARY_SMITH_RULES: readonly RemakeRuleNote[] = [
  {
    id: 'smith-rule-wandering-start',
    title: 'Wandering Starts After Ultima Weapon',
    detail:
      'Meet the Legendary Smith first in northwestern Saronia for Sara\'s Pendant, then in Falgabard (after unlocking Crystal Tower 1F\'s Eureka door) for Ultima Weapon. Right after forging Ultima Weapon, she begins appearing at random across 10 locations.',
  },
  {
    id: 'smith-rule-fast-loop',
    title: 'Fastest Reset Loop: Gysahl ↔ Healing Copse',
    detail:
      'Her spot rerolls whenever you enter and leave a location or collect a reward. Park the Nautilus outside Gysahl and bounce between Gysahl\'s Chocobo stable and the nearby Healing Copse just west of town instead of flying around both worlds.',
  },
  {
    id: 'smith-rule-job-level-99',
    title: 'Keep a Job Level 99 Hero Active in Your Party',
    detail:
      'Have a character at Job Level 99 in your active party (ideally Party Slot 1) wearing that mastered job when speaking to her. She gives 1 Mastery Item and 1 Mastery Card per job once per save file across all 23 jobs (Freelancer plus the 22 Crystal and Onion jobs), and each item is usable only by that job.',
  },
  {
    id: 'smith-rule-card-editions',
    title: 'Mastery Cards: Nintendo DS vs. Solo Ports',
    detail:
      'On Nintendo DS, Mastery Cards could be stamped onto Mognet letters sent to friends so the recipient could claim that job\'s Mastery Item without reaching Job Level 99. On iOS/Android 3D, PSP, Windows/Steam 3D, and Ouya, friend mail is removed so Mastery Cards serve purely as collectible trophies.',
  },
] as const;

export const LEGENDARY_SMITH_LOCATIONS: readonly LegendarySmithLocation[] = [
  {
    id: 'smith-loc-ur',
    region: 'Floating Continent',
    town: 'Ur',
    exactSpot: 'Climb down inside the village well.',
  },
  {
    id: 'smith-loc-sasune',
    region: 'Floating Continent',
    town: 'Castle Sasune',
    exactSpot: 'East Tower, 3F.',
  },
  {
    id: 'smith-loc-healing-copse',
    region: 'Floating Continent',
    town: 'Healing Copse',
    exactSpot:
      'Inside the small wooded clearing west of Gysahl and north of Tozus (ideal fast-reset pair with Gysahl).',
  },
  {
    id: 'smith-loc-village-of-the-ancients',
    region: 'Floating Continent',
    town: 'Village of the Ancients',
    exactSpot: 'Inside the town Inn.',
  },
  {
    id: 'smith-loc-gysahl',
    region: 'Floating Continent',
    town: 'Gysahl',
    exactSpot:
      'Inside the Chocobo stable past the first bridge and hidden passage (fastest reset pair with Healing Copse).',
  },
  {
    id: 'smith-loc-dwarven-hollows',
    region: 'Floating Continent',
    town: 'Dwarven Hollows',
    exactSpot: 'Right beside the entrance to the Subterranean Lake.',
  },
  {
    id: 'smith-loc-replito',
    region: 'Surface World',
    town: 'Replito',
    exactSpot: 'Inside the northern house via its hidden rear door.',
  },
  {
    id: 'smith-loc-saronia-castle',
    region: 'Surface World',
    town: 'Saronia Castle',
    exactSpot:
      'In the basement, down the hidden left passageway near the two Black Mages.',
  },
  {
    id: 'smith-loc-dogas-village',
    region: 'Surface World',
    town: "Doga's Village",
    exactSpot: 'On the central island beside the tree in the middle of the magic shops.',
  },
  {
    id: 'smith-loc-ancient-ruins',
    region: 'Surface World',
    town: 'Ancient Ruins',
    exactSpot: 'Inside the Inn.',
  },
] as const;

export const IRON_GIANT_CAVE_SUMMARY: {
  readonly location: string;
  readonly farmingTip: string;
  readonly preparationChecklist: readonly string[];
} = {
  location:
    'After reading "True Heroes" (Four Old Men) and "Saronian Legend" (Alus), sail the Nautilus on the Surface World ocean due east of the Floating Continent, roughly halfway toward the southwestern shore of the Dalg Continent. Dive into the dark circular shadow on the water and enter its northern coral edge.',
  farmingTip:
    'This straight single-floor cavern spawns only Yellow, Green, and Red Dragons, and every fight guarantees a drop (usually an Elixir, plus rare Onion equipment). It is the fastest place in the 3D Remake to farm EXP toward Level 93–99, stock Elixirs, and complete Onion Knight armor sets.',
  preparationChecklist: [
    'Build high Max HP (aim for 7,000+ HP, or push toward 9,999 HP by leveling with high-Vitality jobs like Viking or Black Belt before switching).',
    'Farm Elixirs and status-immune gear (Ribbons, Aegis Shields, or Onion armor) from the cave Dragons so Iron Giant\'s status ailments never lock down your healer.',
    'Keep healers, mages, and Provoke tanks in the Back Row to halve physical damage — vital once Phase 2 Swipe starts below 35% HP.',
    'Stock Protect, Haste, Curaja, Arise, and either Ninja Shurikens or Bard Harps (Apollo Harp, Madhura Harp, and Lamia Harp) before interacting with Iron Giant at the far end of the cave.',
  ],
};

export const IRON_GIANT_CAVE_ENEMIES: readonly RemakeCaveEnemy[] = [
  {
    id: 'r3d-enemy-yellow-dragon',
    bestiaryNo: '185',
    name: 'Yellow Dragon',
    level: 50,
    hp: '79,999',
    combatStats: 'Attack 107, Defense 40; yields 30,000 EXP and 12,000 Gil.',
    threat:
      'Physical strikes can inflict Silence, shutting down healers who lack Ribbon or Onion Helm protection.',
    rewards:
      'Elixir (common), Onion Shield, Onion Helm (exclusive to Yellow Dragon), and Onion Sword (rare).',
  },
  {
    id: 'r3d-enemy-green-dragon',
    bestiaryNo: '186',
    name: 'Green Dragon',
    level: 60,
    hp: '89,999',
    combatStats: 'Attack 129, Defense 45; yields 45,000 EXP and 13,330 Gil.',
    threat:
      'Physical strikes can inflict Confuse, turning strong melee fighters against your own team without status immunity.',
    rewards:
      'Elixir (common), Onion Shield, Onion Gauntlets (exclusive to Green Dragon), and Onion Sword (rare).',
  },
  {
    id: 'r3d-enemy-red-dragon',
    bestiaryNo: '187',
    name: 'Red Dragon',
    level: 70,
    hp: '99,999',
    combatStats:
      'Attack 150, Defense 50, 2 actions per turn; yields 60,000 EXP and 14,666 Gil.',
    threat:
      'Acts twice every round and can inflict Poison with its strikes; heal aggressively while farming.',
    rewards:
      'Elixir (common), Onion Shield, Onion Armor (exclusive to Red Dragon), and Onion Sword (rare).',
  },
] as const;

export const IRON_GIANT_BOSS: RemakeIronGiant = {
  id: 'r3d-boss-iron-giant',
  name: 'Iron Giant',
  bestiaryNo: '226',
  level: 81,
  hp: '199,999',
  combatStats:
    'Attack 255 (maximum), Defense 150 (some guides list 155), lower Magic Defense than physical Defense, and 4 actions every turn.',
  affinities:
    'No elemental weaknesses or resistances; immune to instant death. Drops nothing and has nothing to steal.',
  phaseOne:
    'From 100% down to roughly 35% HP, takes 4 actions per turn: 3 physical attacks (each able to inflict random status ailments) plus party-wide non-elemental Meteor. Keep Protect active and cure ailments immediately.',
  phaseTwo:
    'Below roughly 35% HP (around 70,000 HP remaining), stops casting Meteor and switches its 4th action to party-wide Swipe — a heavy physical sweep dealing about double basic-attack damage (roughly 4,000+ HP to every party member). Keep support jobs in the Back Row and heal every turn.',
  strategy: [
    {
      title: '4x Level 93–99 Onion Knights (Full Onion Gear)',
      detail:
        'Equip Onion Helm, Onion Armor, Onion Gauntlets, and Onion Shield for status immunity and massive Defense and Magic Defense, paired with Onion Swords, Onion Blade, or Ultima Weapon. Put one Onion Knight on Curaja, Protect, Haste, and Elixir duty while the other three attack or cast Flare, Holy, and Bio. At Level 99, Phase 1 Meteor deals almost zero damage.',
    },
    {
      title: 'Back-Row Job Level 99 Viking + Devout + Bard + High-Damage Attacker',
      detail:
        'Place a Job Level 99 Viking in the Back Row dual-wielding Aegis Shield and Crystal Shield to use Provoke every turn (100% draw rate at Job Level 99, halves Iron Giant\'s Defense, and blocks status ailments). Have a Bard rotate Apollo Harp (damage reduction), Madhura Harp (Defense boost), and Lamia Harp (percentage HP damage), a Devout cast Curaja and Arise, and a Ninja (Job Level 65+ throwing Shurikens for 9,999), Warrior (Ultima Weapon, Gigantic Axe, and Advance), or Black Belt (Boost) deal the finishing damage.',
    },
    {
      title: 'Back-Row Dual-Shield Casters',
      detail:
        'Put all four party members in the Back Row carrying two shields each (such as Aegis Shields, Crystal Shields, or Onion Shields) alongside Ribbons for status immunity. Target Iron Giant\'s lower Magic Defense with Flare, Bio, Holy, and Bahamut while sustaining the team with Curaja and Elixirs farmed from the cave Dragons.',
    },
  ],
  rewards:
    '99,999 EXP, 99,999 Gil, the Metal Card key item trophy, and the Steam 3D achievement "Steely Resolve".',
  sourceCaveat:
    'Guide note: Most 3D Remake bestiary tables record Iron Giant at 150 Defense, 99,999 EXP, and 99,999 Gil, while a few guides list 155 Defense or 99,000 EXP and Gil. Meteor and Swipe are its only special moves alongside basic physical attacks.',
};

export const ALL_REMAKE3D_CHECK_IDS: readonly string[] = [
  ...MOGNET_QUESTS.map((q) => q.id),
  AEON_MINI_BOSS_CARD.id,
  IRON_GIANT_BOSS.id,
];
