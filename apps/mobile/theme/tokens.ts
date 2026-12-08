import type { Ionicons } from '@expo/vector-icons'

export const colors = {
  bg: '#06080C',
  bgSoft: '#0A0F16',
  surface: '#0F1620',
  surfaceRaised: '#141D29',
  text: '#F5F8FC',
  textDim: '#A7B4C6',
  textFaint: '#6F7F94',
  line: 'rgba(255,255,255,0.09)',
  lineStrong: 'rgba(255,255,255,0.16)',
  riskLow: '#7DD3FC',
  riskMed: '#FBBF24',
  riskHigh: '#FB7185',
  positive: '#5EEAD4',
  negative: '#FDA4AF',
  profitOnLight: '#05502A',
  lossOnLight: '#8F170F',
  white: '#FFFFFF',
} as const

export type SectionKey = 'lending' | 'staking' | 'lp' | 'rwa' | 'seeker'

export interface SectionStyle {
  label: string
  icon: keyof typeof Ionicons.glyphMap
  hue: string
  soft: string
  border: string
  gradient: readonly [string, string, string]
  /** Solid card background, one color for every card. */
  solid: string
  solidText: string
  solidMuted: string
  solidBorder: string
  solidSoft: string
  solidArc: string
}

/** One card color for the whole app, chosen to sit between profit green and loss red. */
const CARD_SOLID = {
  solid: '#DAA4FF',
  solidText: '#1D0F33',
  solidMuted: 'rgba(29,15,51,0.68)',
  solidBorder: 'rgba(29,15,51,0.18)',
  solidSoft: 'rgba(255,255,255,0.34)',
  solidArc: 'rgba(255,255,255,0.18)',
} as const

/** Section identity: one solid pastel per section, with dark text. */
export const sections: Record<SectionKey, SectionStyle> = {
  lending: {
    label: 'Lending',
    icon: 'wallet-outline',
    hue: '#2DD4BF',
    soft: 'rgba(45,212,191,0.12)',
    border: 'rgba(45,212,191,0.30)',
    gradient: ['rgba(45,212,191,0.24)', 'rgba(45,212,191,0.07)', 'rgba(8,14,20,0.94)'],
    ...CARD_SOLID,
  },
  staking: {
    label: 'Staking',
    icon: 'layers-outline',
    hue: '#A78BFA',
    soft: 'rgba(167,139,250,0.13)',
    border: 'rgba(167,139,250,0.32)',
    gradient: ['rgba(167,139,250,0.24)', 'rgba(167,139,250,0.07)', 'rgba(10,12,22,0.94)'],
    ...CARD_SOLID,
  },
  lp: {
    label: 'LP',
    icon: 'water-outline',
    hue: '#60A5FA',
    soft: 'rgba(96,165,250,0.13)',
    border: 'rgba(96,165,250,0.32)',
    gradient: ['rgba(96,165,250,0.24)', 'rgba(96,165,250,0.07)', 'rgba(8,12,22,0.94)'],
    ...CARD_SOLID,
  },
  rwa: {
    label: 'RWA',
    icon: 'business-outline',
    hue: '#F472B6',
    soft: 'rgba(244,114,182,0.13)',
    border: 'rgba(244,114,182,0.32)',
    gradient: ['rgba(244,114,182,0.24)', 'rgba(244,114,182,0.07)', 'rgba(18,10,18,0.94)'],
    ...CARD_SOLID,
  },
  seeker: {
    label: 'Seeker',
    icon: 'sparkles-outline',
    hue: '#F5C76A',
    soft: 'rgba(245,199,106,0.13)',
    border: 'rgba(245,199,106,0.34)',
    gradient: ['rgba(245,199,106,0.24)', 'rgba(245,199,106,0.07)', 'rgba(18,14,8,0.94)'],
    ...CARD_SOLID,
  },
}

export type RiskTier = 'low' | 'medium' | 'high'

export const riskStyles: Record<
  RiskTier,
  {
    label: string
    color: string
    solid: string
    soft: string
    border: string
    icon: keyof typeof Ionicons.glyphMap
  }
> = {
  low: {
    label: 'Low risk',
    color: colors.riskLow,
    solid: '#334155',
    soft: 'rgba(125,211,252,0.12)',
    border: 'rgba(125,211,252,0.30)',
    icon: 'shield-checkmark-outline',
  },
  medium: {
    label: 'Watch',
    color: colors.riskMed,
    solid: '#7A3305',
    soft: 'rgba(251,191,36,0.12)',
    border: 'rgba(251,191,36,0.32)',
    icon: 'alert-circle-outline',
  },
  high: {
    label: 'High risk',
    color: colors.riskHigh,
    solid: colors.lossOnLight,
    soft: 'rgba(251,113,133,0.12)',
    border: 'rgba(251,113,133,0.34)',
    icon: 'warning-outline',
  },
}

export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
  displayMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const

export const radii = {
  card: 24,
  cardSmall: 20,
  pill: 999,
  sheet: 28,
} as const

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
} as const
