export const TEXT_STYLES = [
  { name: 'Default', class: 'text-on-surface', cost: 0, tier: 'Classic' },
  { name: 'Primary', class: 'text-primary', cost: 50, tier: 'Classic' },
  { name: 'Secondary', class: 'text-secondary', cost: 50, tier: 'Classic' },
  { name: 'Blue', class: 'text-blue-400', cost: 75, tier: 'Classic' },
  { name: 'Green', class: 'text-green-400', cost: 100, tier: 'Classic' },
  { name: 'Red', class: 'text-red-400', cost: 200, tier: 'Classic' },
  { name: 'Error', class: 'text-error', cost: 300, tier: 'Classic' },
  { name: 'Purple', class: 'text-purple-400', cost: 550, tier: 'Classic' },
  { name: 'Pink', class: 'text-pink-400', cost: 650, tier: 'Classic' },
  { name: 'Orange', class: 'text-orange-400', cost: 750, tier: 'Classic' },
  { name: 'Gold', class: 'text-yellow-500', cost: 900, tier: 'Classic' },
  {
    name: 'Sacred Saffron',
    class: 'text-amber-300 drop-shadow-[0_0_24px_rgba(251,191,36,0.45)]',
    cost: 1200,
    tier: 'Radiant'
  },
  {
    name: 'Lotus Glow',
    class: 'text-rose-300 drop-shadow-[0_0_24px_rgba(251,113,133,0.45)]',
    cost: 1500,
    tier: 'Radiant'
  },
  {
    name: 'Celestial Cyan',
    class: 'text-cyan-300 drop-shadow-[0_0_28px_rgba(34,211,238,0.5)]',
    cost: 1800,
    tier: 'Radiant'
  },
  {
    name: 'Mystic Violet',
    class: 'text-violet-300 drop-shadow-[0_0_28px_rgba(167,139,250,0.5)]',
    cost: 2200,
    tier: 'Radiant'
  },
  {
    name: 'Divine Gold',
    class: 'text-yellow-300 drop-shadow-[0_0_32px_rgba(250,204,21,0.6)]',
    cost: 3000,
    tier: 'Mythic'
  }
];

export const RING_THEMES = [
  {
    id: 'default',
    name: 'Classic Teal',
    description: 'Evolves color as you surpass your daily goal.',
    previewClass: 'text-primary',
    ringClass: '',
    cost: 0
  },
  {
    id: 'saffron',
    name: 'Sacred Saffron',
    description: 'Warm devotional amber aura ring.',
    previewClass: 'text-amber-400',
    ringClass: 'text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.4)]',
    cost: 120
  },
  {
    id: 'lotus',
    name: 'Lotus Bloom',
    description: 'Serene rose-pink progress ring.',
    previewClass: 'text-pink-400',
    ringClass: 'text-pink-400 drop-shadow-[0_0_10px_rgba(244,114,182,0.4)]',
    cost: 200
  },
  {
    id: 'emerald',
    name: 'Emerald Zen',
    description: 'Calming forest emerald energy.',
    previewClass: 'text-emerald-400',
    ringClass: 'text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.4)]',
    cost: 320
  },
  {
    id: 'royal',
    name: 'Royal Amethyst',
    description: 'Deep meditative violet glow.',
    previewClass: 'text-violet-400',
    ringClass: 'text-violet-400 drop-shadow-[0_0_12px_rgba(167,139,250,0.45)]',
    cost: 500
  },
  {
    id: 'solar',
    name: 'Solar Radiance',
    description: 'Luminous golden halo around your Mala.',
    previewClass: 'text-yellow-300',
    ringClass: 'text-yellow-300 drop-shadow-[0_0_14px_rgba(253,224,71,0.55)]',
    cost: 800
  }
];

export const TAP_EFFECTS = [
  {
    id: 'classic',
    name: 'Minimalist',
    description: 'Clean, distraction-free tapping.',
    cost: 0
  },
  {
    id: 'pulse',
    name: 'Sacred Pulse',
    description: 'Floating +N feedback at your fingertip.',
    cost: 150
  },
  {
    id: 'lotus_aura',
    name: 'Golden Aura',
    description: 'Luminous expanding ring + floating count.',
    cost: 350
  }
];

export const UPGRADES = [
  {
    id: 'coinBoost',
    name: 'Punya Multiplier',
    description: 'Increases coins earned from Malas, Level-ups & Goals.',
    maxLevel: 10,
    baseCost: 45,
    costMultiplier: 1.55,
    effectText: (lvl) => `+${lvl * 20}% Coins`
  },
  {
    id: 'xpBoost',
    name: 'Sadhana XP Boost',
    description: 'Earn more XP per Jap for faster leveling.',
    maxLevel: 10,
    baseCost: 40,
    costMultiplier: 1.5,
    effectText: (lvl) => `+${lvl * 25}% XP`
  },
  {
    id: 'malaBonus',
    name: 'Mala Mastery',
    description: 'Adds extra base coins every 108-bead Mala completed.',
    maxLevel: 8,
    baseCost: 60,
    costMultiplier: 1.6,
    effectText: (lvl) => `+${5 + lvl * 3} Base / Mala`
  },
  {
    id: 'autoEfficiency',
    name: 'Dhyana Auto-Sync',
    description: 'Boosts XP & coin yield from Background Auto-Jap.',
    maxLevel: 5,
    baseCost: 75,
    costMultiplier: 1.75,
    effectText: (lvl) => `${50 + lvl * 20}% Auto Yield`
  },
  {
    id: 'tapPower',
    name: 'Multi-Tap Blessing',
    description: 'Add +1 Jap per manual tap (toggle 1x/Max anytime).',
    maxLevel: 4,
    baseCost: 120,
    costMultiplier: 2.1,
    effectText: (lvl) => `${1 + lvl} Jap / Tap`
  }
];

export const BOOSTERS = [
  {
    id: 'doubleCoins',
    field: 'doubleCoinsUntil',
    name: '2x Punya Blessing',
    description: 'Doubles all coin rewards for 15 minutes.',
    durationMs: 15 * 60 * 1000,
    cost: 40
  },
  {
    id: 'doubleXp',
    field: 'doubleXpUntil',
    name: '2x Sadhana Flow',
    description: 'Doubles all XP earned for 15 minutes.',
    durationMs: 15 * 60 * 1000,
    cost: 30
  },
  {
    id: 'autoAura',
    field: 'autoAuraUntil',
    name: 'Auto-Jap Aura',
    description: '+50% Auto-Jap yield for 15 minutes (works offline).',
    durationMs: 15 * 60 * 1000,
    cost: 35
  }
];

export const MILESTONES = [
  108, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000
];

export function getUpgradeCost(upgrade, currentLevel) {
  if (currentLevel >= upgrade.maxLevel) return null;
  return Math.round(upgrade.baseCost * Math.pow(upgrade.costMultiplier, currentLevel));
}

export function getRingTheme(id) {
  return RING_THEMES.find((r) => r.id === id) || RING_THEMES[0];
}
