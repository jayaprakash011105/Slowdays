import { BookOpen, Dumbbell, GlassWater, Laptop, Leaf, Moon, PenLine, Phone, PiggyBank, Sparkles, Languages, Footprints, Brush } from 'lucide-react'

export const HABIT_ICONS = {
  water: GlassWater, move: Dumbbell, sleep: Moon, mind: Leaf, read: BookOpen, write: PenLine,
  work: Laptop, care: Sparkles, call: Phone, save: PiggyBank, walk: Footprints, learn: Languages, clean: Brush,
} as const

export const HABIT_COLORS = ['#5b8fbf', '#c4785a', '#7d78b8', '#6f9a7a', '#a98563', '#b4687f', '#d09a3f', '#5f8f95']
