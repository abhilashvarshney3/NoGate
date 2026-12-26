import React from 'react';
import {
  Apple,
  BedDouble,
  Bike,
  BookOpen,
  Brain,
  Briefcase,
  Clock,
  Code2,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Home,
  Laptop,
  Leaf,
  Moon,
  Music,
  PenLine,
  PhoneOff,
  Pill,
  Salad,
  Smile,
  Sparkles,
  Sun,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { COLOR_MAP, type HabitColor } from './types';

export interface HabitIconDefinition {
  id: string;
  label: string;
  Icon: LucideIcon;
}

/**
 * 28 curated, uniform-stroke Lucide icons for everyday habits.
 * Stored inside `habit.emoji` using the string `id` for zero-migration
 * backward compatibility with `nogate_db` and `backup.ts`.
 */
export const HABIT_ICONS: readonly HabitIconDefinition[] = [
  { id: 'dumbbell', label: 'Workout', Icon: Dumbbell },
  { id: 'moon', label: 'Sleep', Icon: Moon },
  { id: 'droplets', label: 'Hydrate', Icon: Droplets },
  { id: 'book-open', label: 'Read', Icon: BookOpen },
  { id: 'brain', label: 'Focus', Icon: Brain },
  { id: 'footprints', label: 'Walk', Icon: Footprints },
  { id: 'heart', label: 'Health', Icon: Heart },
  { id: 'apple', label: 'Fruit', Icon: Apple },
  { id: 'salad', label: 'Nutrition', Icon: Salad },
  { id: 'laptop', label: 'Deep Work', Icon: Laptop },
  { id: 'target', label: 'Goal', Icon: Target },
  { id: 'sun', label: 'Morning', Icon: Sun },
  { id: 'leaf', label: 'Mindful', Icon: Leaf },
  { id: 'music', label: 'Music', Icon: Music },
  { id: 'wallet', label: 'Finance', Icon: Wallet },
  { id: 'pill', label: 'Supplements', Icon: Pill },
  { id: 'bike', label: 'Cycling', Icon: Bike },
  { id: 'coffee', label: 'Morning Brew', Icon: Coffee },
  { id: 'pen-line', label: 'Journal', Icon: PenLine },
  { id: 'clock', label: 'Timebox', Icon: Clock },
  { id: 'sparkles', label: 'Tidy', Icon: Sparkles },
  { id: 'flame', label: 'Intensity', Icon: Flame },
  { id: 'bed-double', label: 'Rest', Icon: BedDouble },
  { id: 'phone-off', label: 'No Phone', Icon: PhoneOff },
  { id: 'smile', label: 'Mood', Icon: Smile },
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'code-2', label: 'Code', Icon: Code2 },
  { id: 'briefcase', label: 'Career', Icon: Briefcase },
] as const;

const ICON_BY_ID: Record<string, LucideIcon> = HABIT_ICONS.reduce(
  (acc, item) => {
    acc[item.id] = item.Icon;
    return acc;
  },
  {} as Record<string, LucideIcon>
);

/**
 * Legacy Unicode emoji -> Lucide icon ID mapper so existing habits stored in
 * IndexedDB or imported from older JSON backups render crisp vector icons
 * automatically without missing glyphs.
 */
const LEGACY_EMOJI_MAP: Record<string, string> = {
  '💪': 'dumbbell',
  '🏋️': 'dumbbell',
  '😴': 'moon',
  '🌙': 'moon',
  '💧': 'droplets',
  '💦': 'droplets',
  '📚': 'book-open',
  '📖': 'book-open',
  '🧠': 'brain',
  '🧘': 'leaf',
  '🚶': 'footprints',
  '🏃': 'footprints',
  '❤️': 'heart',
  '🫀': 'heart',
  '🍎': 'apple',
  '🥗': 'salad',
  '💻': 'laptop',
  '🎯': 'target',
  '☀️': 'sun',
  '🌅': 'sun',
  '🌱': 'leaf',
  '🌿': 'leaf',
  '🎵': 'music',
  '🎸': 'music',
  '💰': 'wallet',
  '💸': 'wallet',
  '💊': 'pill',
  '🚴': 'bike',
  '🍵': 'coffee',
  '☕': 'coffee',
  '✍️': 'pen-line',
  '📝': 'pen-line',
  '⏱️': 'clock',
  '⏰': 'clock',
  '✨': 'sparkles',
  '🧹': 'sparkles',
  '🔥': 'flame',
  '🛏️': 'bed-double',
  '📵': 'phone-off',
  '😊': 'smile',
  '🏠': 'home',
  '🎨': 'sparkles',
  '🪥': 'sparkles',
  '💼': 'briefcase',
};

export function resolveHabitIconId(value: string): string {
  const trimmed = value.trim();
  if (ICON_BY_ID[trimmed]) return trimmed;
  if (LEGACY_EMOJI_MAP[trimmed]) return LEGACY_EMOJI_MAP[trimmed];
  return 'target';
}

export function getHabitIconComponent(value: string): LucideIcon {
  const id = resolveHabitIconId(value);
  return ICON_BY_ID[id] ?? Target;
}

export function getHabitIconLabel(value: string): string {
  const id = resolveHabitIconId(value);
  return HABIT_ICONS.find((i) => i.id === id)?.label ?? 'Goal';
}

interface HabitIconProps {
  value: string;
  className?: string;
  strokeWidth?: number;
}

export const HabitIcon: React.FC<HabitIconProps> = ({
  value,
  className = 'h-4 w-4',
  strokeWidth = 2,
}) => {
  const Icon = getHabitIconComponent(value);
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface HabitIconBadgeProps {
  value: string;
  color: HabitColor;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Crisp accent-tinted squircle badge (12% accent background + solid accent icon stroke)
 * matching Apple Health / Linear / HabitKit craft in both Light and Dark mode.
 */
export const HabitIconBadge: React.FC<HabitIconBadgeProps> = ({
  value,
  color,
  size = 'md',
  className = '',
}) => {
  const palette = COLOR_MAP[color];
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-10 w-10 rounded-xl';
  const iconClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[19px] w-[19px]';

  return (
    <div
      style={{
        backgroundColor: hexToRgba(palette.hex, 0.12),
        borderColor: hexToRgba(palette.hex, 0.24),
      }}
      className={`flex shrink-0 items-center justify-center border ${palette.text} ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      <HabitIcon value={value} className={iconClass} strokeWidth={2} />
    </div>
  );
};
