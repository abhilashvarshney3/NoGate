export interface ToolDefinition {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  path: string;
  badge: string;
  highlights: string[];
}

export interface CategoryDefinition {
  id: string;
  name: string;
  slug: string;
  path: string;
  description: string;
}

/**
 * Central Mother Brand -> Category -> Tool registry.
 *
 * Only LIVE categories and tools are registered here.
 * Future categories/tools (e.g. Fasting, Expenses, Gym) can be added cleanly
 * once built — never show empty "Coming Soon" placeholders on the live UI.
 */
export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    id: 'everyday-admin',
    name: 'Everyday Admin',
    slug: 'everyday',
    path: '/everyday',
    description:
      'Calm, instant-load daily trackers that keep your routines private and right on your device.',
  },
] as const;

export const TOOLS: readonly ToolDefinition[] = [
  {
    id: 'habit-grid',
    name: 'Habit Grid',
    shortDescription: 'Visual streak heatmap & guilt-free daily check-ins.',
    description:
      'Build lasting routines with GitHub-style calendar grids, flexible schedules, guilt-free rest days, daily notes, and shareable PNG streak cards — 100% offline.',
    categoryId: 'everyday-admin',
    path: '/everyday/habit-grid',
    badge: 'Live',
    highlights: [
      'GitHub-style 52-week heatmap',
      'Guilt-free rest days & flexible weeks',
      'PNG streak cards & JSON/CSV export',
    ],
  },
] as const;

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getToolsForCategory(categoryId: string): ToolDefinition[] {
  return TOOLS.filter((t) => t.categoryId === categoryId);
}
