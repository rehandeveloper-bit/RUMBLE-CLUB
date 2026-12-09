import type {
  AccessoryDef,
  CelebrationDef,
  CosmeticCategory,
  CosmeticRarity,
  CostumeDef,
  DailyOfferItem,
  DailyRewardTier,
  DailyShopCatalog,
  FaceDesignDef,
  GameModeId,
  GameModeMeta,
  LeaderboardEntry,
  MapId,
  MapMeta,
  PlayableCharacterDef,
  SkinDef,
  VictoryPoseDef,
} from './types';

export const PLAYABLE_CHARACTERS: PlayableCharacterDef[] = [
  {
    id: 'char-classic',
    name: 'Bean Runner',
    title: 'All-Rounder Rookie',
    price: 0,
    rarity: 'Common',
    bodyType: 'standard',
    primaryColor: '#FACC15',
    secondaryColor: '#FFFFFF',
    accentColor: '#38BDF8',
    abilityId: 'none',
    abilityName: 'Pure Sprint',
    abilityDescription: 'Classic balanced arena challenger with zero extra weight.',
    radiusMeters: 0,
    durationSec: 0,
    cooldownSec: 0,
    description: 'Default nimble bean runner ready for every obstacle course.',
  },
  {
    id: 'char-arman',
    name: 'ARMAN',
    title: 'Eclipse Void Striker',
    price: 300,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#0F172A',
    secondaryColor: '#FFFFFF',
    accentColor: '#A855F7',
    abilityId: 'blindness',
    abilityName: 'Eclipse Blindness',
    abilityDescription: 'Gives Blindness to players in range of 10m for 5 secs.',
    radiusMeters: 10,
    durationSec: 5,
    cooldownSec: 12,
    description:
      'Black crown hoodie & shadow void orb wielder. Blinds every rival within 10m for 5 seconds.',
  },
  {
    id: 'char-zishan',
    name: 'ZISHAN',
    title: 'Spectral Ghost',
    price: 450,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#E0F2FE',
    secondaryColor: '#06B6D4',
    accentColor: '#22D3EE',
    abilityId: 'quake',
    abilityName: 'Spectral Shake',
    abilityDescription: 'Gives Shaky Effect to players for 10s in a radius of 15 m.',
    radiusMeters: 15,
    durationSec: 10,
    cooldownSec: 14,
    description:
      'Floating cyan-white phantom surrounded by spirits. Shakes opponents within 15m for 10 seconds.',
  },
  {
    id: 'char-golu',
    name: 'GOLU',
    title: 'Baguette Brawler',
    price: 400,
    rarity: 'Rare',
    bodyType: 'standard',
    primaryColor: '#EF4444',
    secondaryColor: '#F59E0B',
    accentColor: '#22C55E',
    abilityId: 'bounce',
    abilityName: 'Bounce Back',
    abilityDescription: 'Gives Bounce Back to players nearby within 9m.',
    radiusMeters: 9,
    durationSec: 1.0,
    cooldownSec: 10,
    description:
      'Red-tee & giant golden baguette powerhouse. Launches nearby challengers flying with a 9m bounce wave.',
  },
  {
    id: 'char-shreyanshi',
    name: 'SHREYANSHI',
    title: 'Heart Ring Captor',
    price: 600,
    rarity: 'Legendary',
    bodyType: 'standard',
    primaryColor: '#EC4899',
    secondaryColor: '#0F172A',
    accentColor: '#F472B6',
    abilityId: 'balloon',
    abilityName: 'Twin Capture',
    abilityDescription: 'Captures any two nearby opponents within 14m.',
    radiusMeters: 14,
    maxTargets: 2,
    durationSec: 4,
    cooldownSec: 13,
    description:
      'Pink crown hoodie & ponytail icon. Summons glowing pink energy rings to capture any two nearby opponents.',
  },
  {
    id: 'char-kritika',
    name: 'KRITIKA',
    title: 'Golden Portal Runner',
    price: 650,
    rarity: 'Legendary',
    bodyType: 'standard',
    primaryColor: '#F8FAFC',
    secondaryColor: '#0F172A',
    accentColor: '#FACC15',
    abilityId: 'teleport',
    abilityName: 'Checkpoint Warp',
    abilityDescription: 'Teleports to the next Check Point.',
    radiusMeters: 0,
    durationSec: 1.4,
    cooldownSec: 16,
    description:
      'Star-white outfit & golden halo portal runner. Warps straight ahead to the next Check Point.',
  },
  {
    id: 'char-shadow-ninja',
    name: 'Shadow Ninja',
    title: 'Stealth Shinobi',
    price: 500,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#1E1B4B',
    secondaryColor: '#0F172A',
    accentColor: '#A855F7',
    abilityId: 'vanish',
    abilityName: 'Shadow Vanish',
    abilityDescription:
      'Turns semi-transparent for 4 seconds, making it harder for nearby players to spot. A faint purple outline remains so the effect is fair.',
    radiusMeters: 0,
    durationSec: 4,
    cooldownSec: 12,
    description:
      'Masked night shinobi with a glowing violet headband. Slips into semi-transparent stealth for 4 seconds.',
  },
  {
    id: 'char-cyber-max',
    name: 'Cyber Max',
    title: 'Neon Speedster',
    price: 420,
    rarity: 'Rare',
    bodyType: 'standard',
    primaryColor: '#38BDF8',
    secondaryColor: '#312E81',
    accentColor: '#22D3EE',
    abilityId: 'turboDash',
    abilityName: 'Turbo Dash',
    abilityDescription:
      'Activates a short forward speed burst with a blue electric trail. Great for catching up on straight sections.',
    radiusMeters: 0,
    durationSec: 2.2,
    cooldownSec: 10,
    description:
      'High-tech cybernetic visor racer. Fires a crackling blue electric turbo burst down the track.',
  },
  {
    id: 'char-dragon-boy',
    name: 'Dragon Boy',
    title: 'Flame Ring Brawler',
    price: 480,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#EF4444',
    secondaryColor: '#F59E0B',
    accentColor: '#FB923C',
    abilityId: 'dragonBurst',
    abilityName: 'Dragon Burst',
    abilityDescription:
      'Releases a colourful fire-ring pulse that gently pushes nearby rivals back in the game arena.',
    radiusMeters: 8.5,
    durationSec: 1.2,
    cooldownSec: 11,
    description:
      'Horned crimson dragon hoodie challenger. Unleashes a blazing fire-ring pulse that nudges nearby rivals back.',
  },
  {
    id: 'char-panda-boy',
    name: 'Panda Boy',
    title: 'Bamboo Guardian',
    price: 380,
    rarity: 'Rare',
    bodyType: 'heavy',
    primaryColor: '#F8FAFC',
    secondaryColor: '#1E293B',
    accentColor: '#22C55E',
    abilityId: 'bambooShield',
    abilityName: 'Bamboo Shield',
    abilityDescription:
      'Creates a round shield for 3 seconds that blocks one incoming game ability.',
    radiusMeters: 0,
    durationSec: 3,
    cooldownSec: 11,
    description:
      'Jolly bamboo-armed panda martial artist. Wraps himself in a round emerald shield for 3 seconds.',
  },
  {
    id: 'char-kanish',
    name: 'Kanish',
    title: 'Dino Stomper',
    price: 360,
    rarity: 'Rare',
    bodyType: 'standard',
    primaryColor: '#22C55E',
    secondaryColor: '#7C3AED',
    accentColor: '#4ADE80',
    abilityId: 'dinoStomp',
    abilityName: 'Dino Stomp',
    abilityDescription:
      'Performs a ground stomp that sends a small shockwave, making nearby players hop briefly.',
    radiusMeters: 9,
    durationSec: 1.0,
    cooldownSec: 10,
    description:
      'Spiky green dino-hoodie powerhouse. Slams the floor with a shockwave that makes nearby challengers hop.',
  },
  {
    id: 'char-king-gamer',
    name: 'King Gamer',
    title: 'Royal Streamer',
    price: 720,
    rarity: 'Legendary',
    bodyType: 'heavy',
    primaryColor: '#DC2626',
    secondaryColor: '#FACC15',
    accentColor: '#FDE047',
    abilityId: 'royalGuard',
    abilityName: 'Royal Guard',
    abilityDescription:
      'Summons a golden crown shield that protects against one push or trap effect.',
    radiusMeters: 0,
    durationSec: 4.5,
    cooldownSec: 13,
    description:
      'Crowned headset monarch in a crimson cape. Summons a gilded barrier that absorbs one push or trap.',
  },
  {
    id: 'char-clown',
    name: 'Clown',
    title: 'Chaos Jester',
    price: 350,
    rarity: 'Rare',
    bodyType: 'standard',
    primaryColor: '#FACC15',
    secondaryColor: '#EF4444',
    accentColor: '#38BDF8',
    abilityId: 'partyDecoy',
    abilityName: 'Party Decoy',
    abilityDescription:
      'Drops a funny balloon decoy that distracts nearby players for a moment.',
    radiusMeters: 9,
    durationSec: 4.5,
    cooldownSec: 12,
    description:
      'Polka-dot arena trickster with fluffy fiery hair. Drops a goofy balloon decoy to distract nearby rivals.',
  },
  {
    id: 'char-disha',
    name: 'Disha',
    title: 'Hop Star',
    price: 340,
    rarity: 'Rare',
    bodyType: 'standard',
    primaryColor: '#F472B6',
    secondaryColor: '#FFF1F2',
    accentColor: '#EC4899',
    abilityId: 'bunnyBounce',
    abilityName: 'Bunny Bounce',
    abilityDescription:
      'Performs one extra-high jump, useful for crossing gaps and reaching higher platforms.',
    radiusMeters: 0,
    durationSec: 1.5,
    cooldownSec: 8,
    description:
      'Pink bunny-ear hoodie sprinter. Vaults skyward with an extra-high leap over wide gaps and ledges.',
  },
  {
    id: 'char-wolf-boy',
    name: 'Wolf Boy',
    title: 'Pack Tracker',
    price: 440,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#64748B',
    secondaryColor: '#1E293B',
    accentColor: '#38BDF8',
    abilityId: 'howlRadar',
    abilityName: 'Howl Radar',
    abilityDescription:
      'Sends out a blue howl wave that briefly highlights nearby opponents and the next checkpoint.',
    radiusMeters: 22,
    durationSec: 4.5,
    cooldownSec: 12,
    description:
      'Silver wolf-hood scout. Sends a glowing blue sonar howl revealing nearby challengers and the next checkpoint.',
  },
  {
    id: 'char-space-hero',
    name: 'Space Hero',
    title: 'Zero-G Explorer',
    price: 540,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#F8FAFC',
    secondaryColor: '#2563EB',
    accentColor: '#60A5FA',
    abilityId: 'zeroGravity',
    abilityName: 'Zero Gravity',
    abilityDescription:
      'Enters low gravity for 4 seconds, allowing longer jumps and softer landings.',
    radiusMeters: 0,
    durationSec: 4,
    cooldownSec: 13,
    description:
      'Orbital astronaut equipped with twin thrusters. Activates 4 seconds of low-gravity gliding leaps.',
  },
  {
    id: 'char-samurai',
    name: 'Samurai',
    title: 'Crimson Blade',
    price: 520,
    rarity: 'Epic',
    bodyType: 'standard',
    primaryColor: '#DC2626',
    secondaryColor: '#F59E0B',
    accentColor: '#FACC15',
    abilityId: 'swiftSlice',
    abilityName: 'Swift Slice',
    abilityDescription:
      'Dashes quickly in the chosen direction with a harmless glowing sword-trail effect.',
    radiusMeters: 0,
    durationSec: 0.9,
    cooldownSec: 8.5,
    description:
      'Horned crimson kabuto warrior. Blazes forward in any direction leaving a glowing katana trail.',
  },
  {
    id: 'char-santa',
    name: 'Santa',
    title: 'Winter Trickster',
    price: 400,
    rarity: 'Rare',
    bodyType: 'heavy',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    accentColor: '#BAE6FD',
    abilityId: 'snowGlobe',
    abilityName: 'Snow Globe',
    abilityDescription:
      'Creates a slippery snow patch that briefly changes the footing of players who cross it.',
    radiusMeters: 4.5,
    durationSec: 6,
    cooldownSec: 12,
    description:
      'Jolly winter challenger in fur-trimmed crimson. Drops an icy snow patch that trips up rivals crossing it.',
  },
  {
    id: 'char-agent-47',
    name: 'Agent 47',
    title: 'Phantom Operative',
    price: 680,
    rarity: 'Legendary',
    bodyType: 'standard',
    primaryColor: '#0F172A',
    secondaryColor: '#F8FAFC',
    accentColor: '#EF4444',
    abilityId: 'mirrorDouble',
    abilityName: 'Mirror Double',
    abilityDescription:
      'Creates a short-lived hologram decoy that runs forward while the real character moves away.',
    radiusMeters: 9,
    durationSec: 3.5,
    cooldownSec: 13,
    description:
      'Cool-suited secret agent in dark shades and a red tie. Deploys a sprinting hologram decoy ahead.',
  },
  {
    id: 'char-mahi',
    name: 'Mahi',
    title: 'Synth Popstar',
    price: 660,
    rarity: 'Legendary',
    bodyType: 'standard',
    primaryColor: '#A855F7',
    secondaryColor: '#EC4899',
    accentColor: '#22D3EE',
    abilityId: 'neonBeat',
    abilityName: 'Neon Beat',
    abilityDescription:
      'Sends out a colourful soundwave pulse that gives Mahi a small speed boost and nearby players a brief wobble.',
    radiusMeters: 10,
    durationSec: 3.2,
    cooldownSec: 11,
    description:
      'Electric-cyan twin-tail DJ star. Drops a neon soundwave beat that boosts her speed and wobbles rivals.',
  },
];

export const SKINS: SkinDef[] = [
  {
    id: 'bumble-bean',
    name: 'Bumble Bean',
    primaryColor: '#FACC15',
    secondaryColor: '#1E293B',
    visorColor: '#FFFFFF',
    accentColor: '#F97316',
    price: 0,
    rarity: 'Common',
    pattern: 'stripe',
    description: 'Signature sunny gold & slate racer stripes.',
  },
  {
    id: 'coral-hopper',
    name: 'Coral Hopper',
    primaryColor: '#FF4F79',
    secondaryColor: '#FFF1F2',
    visorColor: '#1E293B',
    accentColor: '#38BDF8',
    price: 0,
    rarity: 'Common',
    pattern: 'solid',
    description: 'Bright coral shell with pearl cream belly.',
  },
  {
    id: 'minty-fox',
    name: 'Minty Dash',
    primaryColor: '#10B981',
    secondaryColor: '#ECFDF5',
    visorColor: '#0F172A',
    accentColor: '#FDE047',
    price: 0,
    rarity: 'Common',
    pattern: 'solid',
    description: 'Fresh mint emerald with citrus highlights.',
  },
  {
    id: 'sky-glider',
    name: 'Sky Glider',
    primaryColor: '#0EA5E9',
    secondaryColor: '#E0F2FE',
    visorColor: '#0F172A',
    accentColor: '#FACC15',
    price: 150,
    rarity: 'Common',
    pattern: 'stripe',
    description: 'Cloud-blue flyer built for high-altitude jumps.',
  },
  {
    id: 'citrus-twist',
    name: 'Citrus Twist',
    primaryColor: '#FB923C',
    secondaryColor: '#FEF08A',
    visorColor: '#1E293B',
    accentColor: '#EF4444',
    price: 220,
    rarity: 'Common',
    pattern: 'duo',
    description: 'Zesty tangerine & lemon split gradient.',
  },
  {
    id: 'berry-fizz',
    name: 'Berry Fizz',
    primaryColor: '#A855F7',
    secondaryColor: '#F472B6',
    visorColor: '#FFF1F2',
    accentColor: '#38BDF8',
    price: 280,
    rarity: 'Rare',
    pattern: 'duo',
    description: 'Vibrant grape-magenta soda pop finish.',
  },
  {
    id: 'volt-ninja',
    name: 'Volt Ninja',
    primaryColor: '#1E1B4B',
    secondaryColor: '#22D3EE',
    visorColor: '#F43F5E',
    accentColor: '#A855F7',
    price: 340,
    rarity: 'Rare',
    pattern: 'visor',
    description: 'Midnight indigo armor laced with neon cyan.',
  },
  {
    id: 'magma-core',
    name: 'Magma Core',
    primaryColor: '#DC2626',
    secondaryColor: '#F97316',
    visorColor: '#FEF08A',
    accentColor: '#450A0A',
    price: 450,
    rarity: 'Rare',
    pattern: 'neon',
    description: 'Superheated caldera crimson and ember glow.',
  },
  {
    id: 'frost-yeti',
    name: 'Frost Yeti',
    primaryColor: '#E2E8F0',
    secondaryColor: '#38BDF8',
    visorColor: '#0284C7',
    accentColor: '#BAE6FD',
    price: 550,
    rarity: 'Rare',
    pattern: 'solid',
    description: 'Glacial ice-white coat with cryo blue trim.',
  },
  {
    id: 'aurora-pulse',
    name: 'Aurora Pulse',
    primaryColor: '#0D9488',
    secondaryColor: '#818CF8',
    visorColor: '#FEF08A',
    accentColor: '#2DD4BF',
    price: 680,
    rarity: 'Epic',
    pattern: 'neon',
    description: 'Polar teal shimmer inspired by northern lights.',
  },
  {
    id: 'cyber-prism',
    name: 'Cyber Prism',
    primaryColor: '#7C3AED',
    secondaryColor: '#06B6D4',
    visorColor: '#FDE047',
    accentColor: '#EC4899',
    price: 780,
    rarity: 'Epic',
    pattern: 'neon',
    description: 'Holographic violet synth-wave challenger.',
  },
  {
    id: 'royal-champ',
    name: 'Royal Champ',
    primaryColor: '#F59E0B',
    secondaryColor: '#FFFBEB',
    visorColor: '#78350F',
    accentColor: '#EF4444',
    price: 1200,
    rarity: 'Legendary',
    pattern: 'crown',
    description: 'Gilded championship gold reserved for legends.',
  },
  {
    id: 'obsidian-ace',
    name: 'Obsidian Ace',
    primaryColor: '#0F172A',
    secondaryColor: '#F43F5E',
    visorColor: '#22D3EE',
    accentColor: '#FACC15',
    price: 1500,
    rarity: 'Legendary',
    pattern: 'visor',
    description: 'Stealth carbon matte with ruby & cyan accents.',
  },
];

export const COSTUMES: CostumeDef[] = [
  {
    id: 'costume-none',
    name: 'Classic Bean',
    price: 0,
    rarity: 'Common',
    primaryColor: '#94A3B8',
    accentColor: '#CBD5E1',
    description: 'Pure streamlined bean silhouette.',
  },
  {
    id: 'costume-hoodie',
    name: 'Arena Hoodie',
    price: 240,
    rarity: 'Common',
    primaryColor: '#3B82F6',
    accentColor: '#FACC15',
    description: 'Cozy sport collar with golden drawstring & pocket.',
  },
  {
    id: 'costume-cape',
    name: 'Hero Cape',
    price: 420,
    rarity: 'Rare',
    primaryColor: '#EF4444',
    accentColor: '#FDE047',
    description: 'Flowing arena hero cape with star emblem.',
  },
  {
    id: 'costume-mech',
    name: 'Mech Pauldrons',
    price: 640,
    rarity: 'Epic',
    primaryColor: '#38BDF8',
    accentColor: '#0F172A',
    description: 'Armored shoulder plates and glowing chest core.',
  },
  {
    id: 'costume-dino',
    name: 'Dino Spikes',
    price: 720,
    rarity: 'Epic',
    primaryColor: '#22C55E',
    accentColor: '#FACC15',
    description: 'Playful dorsal spikes and bouncy dino tail.',
  },
  {
    id: 'costume-astronaut',
    name: 'Astro Rig',
    price: 880,
    rarity: 'Epic',
    primaryColor: '#F8FAFC',
    accentColor: '#F97316',
    description: 'Orbital collar ring with dual booster thrusters.',
  },
  {
    id: 'costume-royal',
    name: 'Sovereign Mantle',
    price: 1150,
    rarity: 'Legendary',
    primaryColor: '#7C3AED',
    accentColor: '#FACC15',
    description: 'Imperial velvet cloak trimmed in championship gold.',
  },
];

export const FACE_DESIGNS: FaceDesignDef[] = [
  {
    id: 'face-classic',
    name: 'Bright Eyes',
    price: 0,
    rarity: 'Common',
    eyeColor: '#0F172A',
    style: 'classic',
    description: 'Cheerful glossy bean eyes with bright sparkles.',
  },
  {
    id: 'face-determined',
    name: 'Turbo Focus',
    price: 120,
    rarity: 'Common',
    eyeColor: '#0F172A',
    style: 'determined',
    description: 'Focused racer brows locked on the finish line.',
  },
  {
    id: 'face-wink',
    name: 'Cheeky Wink',
    price: 180,
    rarity: 'Common',
    eyeColor: '#0F172A',
    style: 'wink',
    description: 'Playful mid-sprint wink for the cameras.',
  },
  {
    id: 'face-starry',
    name: 'Starlight Gaze',
    price: 240,
    rarity: 'Rare',
    eyeColor: '#FACC15',
    style: 'starry',
    description: 'Dazzling golden star pupils with bright shimmer.',
  },
  {
    id: 'face-cyber',
    name: 'Holo Matrix',
    price: 360,
    rarity: 'Rare',
    eyeColor: '#22D3EE',
    style: 'cyber',
    description: 'Glowing cyan LED bar display eyes.',
  },
  {
    id: 'face-cyclops',
    name: 'Mono-Optic',
    price: 440,
    rarity: 'Epic',
    eyeColor: '#38BDF8',
    style: 'cyclops',
    description: 'Single oversized gleaming arena lens.',
  },
  {
    id: 'face-fierce',
    name: 'Ember Glare',
    price: 560,
    rarity: 'Epic',
    eyeColor: '#F97316',
    style: 'fierce',
    description: 'Intense glowing volcanic eyes of a finalist.',
  },
];

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'hat-none',
    name: 'No Headgear',
    type: 'hat',
    price: 0,
    color: '#94A3B8',
    rarity: 'Common',
    description: 'Clean aerodynamic dome.',
  },
  {
    id: 'hat-propeller',
    name: 'Sky Propeller',
    type: 'hat',
    price: 200,
    color: '#EF4444',
    rarity: 'Common',
    description: 'Spinning rainbow beanie rotor.',
  },
  {
    id: 'hat-cat-ears',
    name: 'Neko Headband',
    type: 'hat',
    price: 280,
    color: '#F472B6',
    rarity: 'Rare',
    description: 'Perked neon-pink cat ear headband.',
  },
  {
    id: 'hat-visor',
    name: 'Cyber Visor',
    type: 'hat',
    price: 350,
    color: '#06B6D4',
    rarity: 'Rare',
    description: 'Sleek neon arena shades.',
  },
  {
    id: 'hat-wizard',
    name: 'Star Wizard Hat',
    type: 'hat',
    price: 420,
    color: '#6366F1',
    rarity: 'Rare',
    description: 'Pointed arcane hat with a golden star band.',
  },
  {
    id: 'hat-headphones',
    name: 'Synth Beats',
    type: 'hat',
    price: 480,
    color: '#22D3EE',
    rarity: 'Epic',
    description: 'Glowing DJ headset tuned to arena bass.',
  },
  {
    id: 'hat-horns',
    name: 'Turbo Horns',
    type: 'hat',
    price: 500,
    color: '#F97316',
    rarity: 'Rare',
    description: 'Fierce volcanic challenger horns.',
  },
  {
    id: 'hat-viking',
    name: 'Fjord Helm',
    type: 'hat',
    price: 580,
    color: '#94A3B8',
    rarity: 'Epic',
    description: 'Sturdy metallic helm with ivory horns.',
  },
  {
    id: 'hat-halo',
    name: 'Starlight Halo',
    type: 'hat',
    price: 800,
    color: '#38BDF8',
    rarity: 'Epic',
    description: 'Floating radiant arena ring.',
  },
  {
    id: 'hat-crown',
    name: 'Arena Crown',
    type: 'hat',
    price: 1200,
    color: '#FACC15',
    rarity: 'Legendary',
    description: 'Golden crown of Rumble Club.',
  },
  {
    id: 'trail-none',
    name: 'Standard Trail',
    type: 'trail',
    price: 0,
    color: '#E2E8F0',
    rarity: 'Common',
    description: 'Classic jump dust puffs.',
  },
  {
    id: 'trail-spark',
    name: 'Gold Sparkles',
    type: 'trail',
    price: 400,
    color: '#FACC15',
    rarity: 'Rare',
    description: 'Dazzling golden stardust while dashing.',
  },
  {
    id: 'trail-ember',
    name: 'Ember Boost',
    type: 'trail',
    price: 550,
    color: '#F97316',
    rarity: 'Epic',
    description: 'Blazing volcanic sparks off every dive.',
  },
  {
    id: 'trail-neon',
    name: 'Cyber Streak',
    type: 'trail',
    price: 650,
    color: '#22D3EE',
    rarity: 'Epic',
    description: 'Electric cyan & magenta slipstream.',
  },
  {
    id: 'trail-rainbow',
    name: 'Prismatic Burst',
    type: 'trail',
    price: 850,
    color: '#EC4899',
    rarity: 'Legendary',
    description: 'Radiant multi-color aurora wake.',
  },
];

export const CELEBRATIONS: CelebrationDef[] = [
  {
    id: 'celeb-cheer',
    name: 'Sky Cheer',
    price: 0,
    rarity: 'Common',
    style: 'cheer',
    description: 'Joyful high-bounce wave after crossing the finish.',
  },
  {
    id: 'celeb-spin',
    name: 'Tornado Spin',
    price: 260,
    rarity: 'Common',
    style: 'spin',
    description: 'Rapid 360-degree celebratory whirlwind bounce.',
  },
  {
    id: 'celeb-disco',
    name: 'Disco Groove',
    price: 360,
    rarity: 'Rare',
    style: 'disco',
    description: 'Alternating sky-point dance moves on the podium.',
  },
  {
    id: 'celeb-backflip',
    name: 'Acrobat Flip',
    price: 460,
    rarity: 'Epic',
    style: 'backflip',
    description: 'Continuous mid-air celebratory somersaults.',
  },
  {
    id: 'celeb-rocket',
    name: 'Rocket Hover',
    price: 620,
    rarity: 'Legendary',
    style: 'rocket',
    description: 'Jetpack-powered victory hover with fist pump.',
  },
];

export const VICTORY_POSES: VictoryPoseDef[] = [
  {
    id: 'pose-champion',
    name: 'Crown Wave',
    price: 0,
    rarity: 'Common',
    style: 'champion',
    description: 'Tall confident podium wave to the arena crowd.',
  },
  {
    id: 'pose-salute',
    name: 'Ace Salute',
    price: 220,
    rarity: 'Common',
    style: 'salute',
    description: 'Crisp challenger salute after a clean run.',
  },
  {
    id: 'pose-hero',
    name: 'Hero Landing',
    price: 300,
    rarity: 'Rare',
    style: 'hero',
    description: 'Power stance with one arm skyward.',
  },
  {
    id: 'pose-flex',
    name: 'Titan Flex',
    price: 380,
    rarity: 'Rare',
    style: 'flex',
    description: 'Double-arm champion flex on the winner pedestal.',
  },
  {
    id: 'pose-zen',
    name: 'Sky Levitate',
    price: 580,
    rarity: 'Legendary',
    style: 'zen',
    description: 'Calm zero-gravity victory levitation.',
  },
];

export const DAILY_REWARD_TIERS: DailyRewardTier[] = [
  { day: 1, coins: 100, xp: 60, label: 'Day 1 Kickoff' },
  { day: 2, coins: 140, xp: 85, label: 'Day 2 Streak' },
  { day: 3, coins: 180, xp: 110, label: 'Day 3 Runner' },
  { day: 4, coins: 220, xp: 140, label: 'Day 4 Jumper' },
  { day: 5, coins: 280, xp: 175, label: 'Day 5 Challenger' },
  { day: 6, coins: 340, xp: 210, label: 'Day 6 Finalist' },
  { day: 7, coins: 500, xp: 320, label: 'Day 7 Crown Jackpot' },
];

export function getXpRequiredForLevel(level: number): number {
  const safeLvl = Math.max(1, Math.floor(level));
  return 100 + safeLvl * 60;
}

export function getLevelFromXp(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  rankTitle: string;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 100) {
    const req = getXpRequiredForLevel(level);
    if (remaining < req) {
      return {
        level,
        xpIntoLevel: remaining,
        xpForNextLevel: req,
        progressPct: Math.min(100, Math.round((remaining / req) * 100)),
        rankTitle: getRankTitleForLevel(level),
      };
    }
    remaining -= req;
    level++;
  }
  const req = getXpRequiredForLevel(100);
  return {
    level: 100,
    xpIntoLevel: req,
    xpForNextLevel: req,
    progressPct: 100,
    rankTitle: getRankTitleForLevel(100),
  };
}

export function getRankTitleForLevel(level: number): string {
  if (level >= 30) return 'Crown Sovereign';
  if (level >= 20) return 'Arena Legend';
  if (level >= 12) return 'Obstacle Ace';
  if (level >= 7) return 'Sky Acrobat';
  if (level >= 3) return 'Dash Contender';
  return 'Rookie Bean';
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getPreviousUtcDateKey(date = new Date()): string {
  const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return prev.toISOString().slice(0, 10);
}

export function getNextUtcMidnightIso(date = new Date()): string {
  const next = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0)
  );
  return next.toISOString();
}

export interface CatalogItemRecord {
  itemId: string;
  category: CosmeticCategory;
  name: string;
  description: string;
  rarity: CosmeticRarity;
  price: number;
  previewColor: string;
}

export function getAllPurchasableCatalog(): CatalogItemRecord[] {
  const list: CatalogItemRecord[] = [];
  for (const ch of PLAYABLE_CHARACTERS) {
    if (ch.price > 0) {
      list.push({
        itemId: ch.id,
        category: 'character',
        name: ch.name,
        description: ch.abilityDescription,
        rarity: ch.rarity,
        price: ch.price,
        previewColor: ch.primaryColor,
      });
    }
  }
  for (const s of SKINS) {
    if (s.price > 0) {
      list.push({
        itemId: s.id,
        category: 'skin',
        name: s.name,
        description: s.description || `${s.rarity} Bean Skin`,
        rarity: s.rarity,
        price: s.price,
        previewColor: s.primaryColor,
      });
    }
  }
  for (const c of COSTUMES) {
    if (c.price > 0) {
      list.push({
        itemId: c.id,
        category: 'costume',
        name: c.name,
        description: c.description,
        rarity: c.rarity,
        price: c.price,
        previewColor: c.primaryColor,
      });
    }
  }
  for (const a of ACCESSORIES) {
    if (a.price > 0) {
      list.push({
        itemId: a.id,
        category: a.type === 'hat' ? 'hat' : 'trail',
        name: a.name,
        description: a.description,
        rarity: a.rarity,
        price: a.price,
        previewColor: a.color,
      });
    }
  }
  for (const f of FACE_DESIGNS) {
    if (f.price > 0) {
      list.push({
        itemId: f.id,
        category: 'face',
        name: f.name,
        description: f.description,
        rarity: f.rarity,
        price: f.price,
        previewColor: f.eyeColor,
      });
    }
  }
  for (const c of CELEBRATIONS) {
    if (c.price > 0) {
      list.push({
        itemId: c.id,
        category: 'celebration',
        name: c.name,
        description: c.description,
        rarity: c.rarity,
        price: c.price,
        previewColor: '#FACC15',
      });
    }
  }
  for (const v of VICTORY_POSES) {
    if (v.price > 0) {
      list.push({
        itemId: v.id,
        category: 'victoryPose',
        name: v.name,
        description: v.description,
        rarity: v.rarity,
        price: v.price,
        previewColor: '#38BDF8',
      });
    }
  }
  return list;
}

export function getCatalogItemById(itemId: string): CatalogItemRecord | null {
  return getAllPurchasableCatalog().find((item) => item.itemId === itemId) ?? null;
}

function hashDateSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getDailyShopCatalog(date = new Date()): DailyShopCatalog {
  const dateKey = getUtcDateKey(date);
  const items = getAllPurchasableCatalog();
  let seed = hashDateSeed(dateKey);

  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const picked: CatalogItemRecord[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<CosmeticCategory>();

  // First pick items across diverse categories for balanced daily rotation
  for (let attempt = 0; attempt < items.length * 3 && picked.length < 4; attempt++) {
    const idx = Math.floor(nextRand() * items.length);
    const candidate = items[idx];
    if (!candidate || usedIds.has(candidate.itemId)) continue;
    if (picked.length < 3 && usedCategories.has(candidate.category)) continue;
    usedIds.add(candidate.itemId);
    usedCategories.add(candidate.category);
    picked.push(candidate);
  }

  const discountPool = [20, 25, 30, 35];
  const offers: DailyOfferItem[] = picked.map((item, i) => {
    const discountPercent = discountPool[(Math.floor(nextRand() * discountPool.length) + i) % discountPool.length];
    const discountedPrice = Math.max(50, Math.round((item.price * (100 - discountPercent)) / 100 / 5) * 5);
    return {
      itemId: item.itemId,
      category: item.category,
      name: item.name,
      description: item.description,
      rarity: item.rarity,
      originalPrice: item.price,
      discountedPrice,
      discountPercent,
      previewColor: item.previewColor,
    };
  });

  return {
    dateKey,
    nextResetIso: getNextUtcMidnightIso(date),
    offers,
  };
}

export function getEffectiveItemPrice(itemId: string, date = new Date()): number | null {
  const catalogItem = getCatalogItemById(itemId);
  if (!catalogItem) return null;
  const daily = getDailyShopCatalog(date);
  const dailyMatch = daily.offers.find((o) => o.itemId === itemId);
  return dailyMatch ? dailyMatch.discountedPrice : catalogItem.price;
}

export const MAPS: MapMeta[] = [
  {
    id: 'sky-rush',
    name: 'Sky Rush',
    subtitle: 'Floating-Island Obstacle Race',
    modeSupport: ['race', 'team', 'final', 'practice'],
    skyTop: '#0284C7',
    skyBottom: '#BAE6FD',
    fogColor: '#BAE6FD',
    accentColor: '#38BDF8',
    lengthZ: 152,
    durationSec: 90,
    description:
      'Leap across wide and narrow cloud hops, dodge rotating sweepers, cross the sliding island bridge, and ride directional wind gusts to the Finish.',
  },
  {
    id: 'lava-land',
    name: 'Lava Land',
    subtitle: 'Volcano Factory Survival Course',
    modeSupport: ['race', 'survival', 'final', 'practice'],
    skyTop: '#450A0A',
    skyBottom: '#EA580C',
    fogColor: '#7C2D12',
    accentColor: '#F97316',
    lengthZ: 156,
    durationSec: 90,
    description:
      'Cross staggered basalt steps above glowing magma, dodge warning-marked falling boulders, balance the tilting causeway, and time rhythmic steam vents.',
  },
  {
    id: 'ice-kingdom',
    name: 'Ice Kingdom',
    subtitle: 'Slippery Glacier Adventure',
    modeSupport: ['race', 'team', 'final', 'practice'],
    skyTop: '#0369A1',
    skyBottom: '#E0F2FE',
    fogColor: '#BAE6FD',
    accentColor: '#38BDF8',
    lengthZ: 156,
    durationSec: 90,
    description:
      'Carve down a banked ice slide with snow bumpers, weave through Snowball Alley, cross wobbling cracked ice pads, and dash through the frozen tunnel.',
  },
  {
    id: 'cyber-city',
    name: 'Cyber City',
    subtitle: 'Neon Technology Challenge',
    modeSupport: ['race', 'team', 'final', 'practice'],
    skyTop: '#090D1F',
    skyBottom: '#312E81',
    fogColor: '#1E1B4B',
    accentColor: '#22D3EE',
    lengthZ: 156,
    durationSec: 90,
    description:
      'Read colour-coded pulse platforms and laser gates (blue safe, amber changing, pink active), weave moving wall grids, and hit neon speed boosters.',
  },
  {
    id: 'jungle-run',
    name: 'Jungle Run',
    subtitle: 'Overgrown Temple Expedition',
    modeSupport: ['race', 'survival', 'team', 'final', 'practice'],
    skyTop: '#064E3B',
    skyBottom: '#A7F3D0',
    fogColor: '#6EE7B7',
    accentColor: '#22C55E',
    lengthZ: 156,
    durationSec: 90,
    description:
      'Bounce across giant springy leaf steps, dodge swinging padded logs, balance the swaying vine bridge, and weave past rolling jungle fruit.',
  },
  {
    id: 'candy-world',
    name: 'Candy World',
    subtitle: 'Sweet and Bouncy Fantasy Course',
    modeSupport: ['race', 'team', 'final', 'practice'],
    skyTop: '#BE185D',
    skyBottom: '#FDE68A',
    fogColor: '#FCE7F3',
    accentColor: '#F472B6',
    lengthZ: 156,
    durationSec: 90,
    description:
      'Hop colourful gumdrop steps, carve down candy-cane frosting slides, bounce off marshmallows, cross the chocolate river, and dodge the lollipop spinner.',
  },
];

export const RACE_COURSE_MAP_IDS: MapId[] = [
  'sky-rush',
  'lava-land',
  'ice-kingdom',
  'cyber-city',
  'jungle-run',
  'candy-world',
];

export function rollRandomMapId(mode: GameModeId, excludeIds: MapId[] = []): MapId {
  const exclude = new Set(excludeIds);
  if (mode === 'final') {
    const finalPool: MapId[] = ['lava-land', 'cyber-city', 'candy-world'];
    const filtered = finalPool.filter((id) => !exclude.has(id));
    const candidates = filtered.length > 0 ? filtered : finalPool;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const pool =
    mode === 'survival'
      ? (['lava-land', 'jungle-run', 'ice-kingdom', 'cyber-city'] as MapId[])
      : RACE_COURSE_MAP_IDS;
  const filtered = pool.filter((id) => !exclude.has(id));
  const candidates = filtered.length > 0 ? filtered : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const GAME_MODES: GameModeMeta[] = [
  {
    id: 'race',
    name: 'Race Mode',
    shortDesc: '3-round knockout tournament across Rumble Club obstacle courses!',
    playerCount: 20,
    rounds: 3,
    defaultMap: 'sky-rush',
  },
  {
    id: 'survival',
    name: 'Survival Mode',
    shortDesc: 'Conquer dangerous volcano & expedition hazards to qualify!',
    playerCount: 20,
    rounds: 1,
    defaultMap: 'lava-land',
  },
  {
    id: 'team',
    name: 'Team Challenge',
    shortDesc: 'Red vs Blue relay sprint — combined team score wins!',
    playerCount: 20,
    rounds: 1,
    defaultMap: 'candy-world',
  },
  {
    id: 'final',
    name: 'Final Round',
    shortDesc: 'Winner-take-all championship sprint for the Crown.',
    playerCount: 10,
    rounds: 1,
    defaultMap: 'lava-land',
  },
  {
    id: 'practice',
    name: 'Practice Mode',
    shortDesc: 'Pick any of the 6 courses and sharpen your run against AI bots.',
    playerCount: 12,
    rounds: 1,
    defaultMap: 'sky-rush',
  },
];

export const BOT_NAMES: string[] = [
  'PixelDash',
  'MochiJump',
  'TurboBean',
  'NovaHop',
  'ZippyPuff',
  'BlazeRunner',
  'CloudSkipper',
  'FizzBounce',
  'BoltChaser',
  'LunaSprint',
  'MangoFlip',
  'EchoVault',
  'CobaltKid',
  'SunnyRoll',
  'VortexPip',
  'KoiZoom',
  'RumbleTumble',
  'AstroBerry',
  'ZestLeaper',
];

export const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'lb-1', name: 'SkyKing_99', crowns: 24, wins: 24, level: 22, bestTimeSec: 34.8, skinId: 'royal-champ' },
  { id: 'lb-2', name: 'NeonBolt', crowns: 18, wins: 18, level: 17, bestTimeSec: 36.2, skinId: 'volt-ninja' },
  { id: 'lb-3', name: 'LavaSurfer', crowns: 14, wins: 14, level: 14, bestTimeSec: 38.5, skinId: 'magma-core' },
  { id: 'lb-4', name: 'FrostByte', crowns: 11, wins: 11, level: 12, bestTimeSec: 40.1, skinId: 'frost-yeti' },
  { id: 'lb-5', name: 'CoralQueen', crowns: 8, wins: 8, level: 9, bestTimeSec: 42.4, skinId: 'coral-hopper' },
];

export function getCharacterById(id: string): PlayableCharacterDef {
  return PLAYABLE_CHARACTERS.find((c) => c.id === id) ?? PLAYABLE_CHARACTERS[0];
}

export function getSkinById(id: string): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function getCostumeById(id: string): CostumeDef {
  return COSTUMES.find((c) => c.id === id) ?? COSTUMES[0];
}

export function getFaceById(id: string): FaceDesignDef {
  return FACE_DESIGNS.find((f) => f.id === id) ?? FACE_DESIGNS[0];
}

export function getCelebrationById(id: string): CelebrationDef {
  return CELEBRATIONS.find((c) => c.id === id) ?? CELEBRATIONS[0];
}

export function getVictoryPoseById(id: string): VictoryPoseDef {
  return VICTORY_POSES.find((p) => p.id === id) ?? VICTORY_POSES[0];
}

export function getMapById(id: string): MapMeta {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getAccessoryById(id: string): AccessoryDef {
  return ACCESSORIES.find((a) => a.id === id) ?? ACCESSORIES[0];
}
