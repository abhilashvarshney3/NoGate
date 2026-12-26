import {
  addDays,
  formatDisplayDate,
  getMondayIndex,
  getTodayLocal,
} from '../../core/date';
import { buildLogMap, computeHabitStats, formatStreakValue } from './streakEngine';
import {
  COLOR_MAP,
  formatScheduleLabel,
  type Habit,
  type HabitLog,
} from './types';

export type ShareCardLayout = 'landscape' | 'square';
export type ShareCardTheme = 'dark' | 'light';

export interface ShareCardOptions {
  /** Habit ID for single-habit card, or 'all' for All Habits Overview */
  targetId: string;
  layout: ShareCardLayout;
  theme: ShareCardTheme;
  habits: Habit[];
  logs: HabitLog[];
  todayStr?: string;
}

const SCALE = 2; // Crisp high-DPI 2x export

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStripedTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
  bgColor: string,
  stripeColor: string
): void {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + size);
    ctx.lineTo(x + i + size, y);
    ctx.stroke();
  }
  ctx.restore();
}

function getThemePalette(theme: ShareCardTheme) {
  if (theme === 'dark') {
    return {
      bg: '#09090b',
      cardBg: '#111114',
      cardBorder: '#27272a',
      textPrimary: '#fafafa',
      textSecondary: '#a1a1aa',
      textMuted: '#71717a',
      emptyTile: '#1f1f23',
      restBg: '#27272a',
      restStripe: '#52525b',
      statBg: '#18181b',
      accentDot: '#10b981',
      badgeBg: '#18181b',
    };
  }
  return {
    bg: '#f4f4f5',
    cardBg: '#ffffff',
    cardBorder: '#e4e4e7',
    textPrimary: '#09090b',
    textSecondary: '#52525b',
    textMuted: '#71717a',
    emptyTile: '#f4f4f5',
    restBg: '#f4f4f5',
    restStripe: '#d4d4d8',
    statBg: '#fafafa',
    accentDot: '#10b981',
    badgeBg: '#f4f4f5',
  };
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: number,
  todayStr: string,
  palette: ReturnType<typeof getThemePalette>
): void {
  const footerY = height - pad + 8;

  // Hairline divider
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 34);
  ctx.lineTo(width - pad, footerY - 34);
  ctx.stroke();

  // Left: green dot + credit
  ctx.beginPath();
  ctx.arc(pad + 6, footerY - 12, 5, 0, Math.PI * 2);
  ctx.fillStyle = palette.accentDot;
  ctx.fill();

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Tracked offline on NoGate • Zero Login', pad + 22, footerY - 12);

  // Right: date label
  ctx.fillStyle = palette.textMuted;
  ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    formatDisplayDate(todayStr, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    width - pad,
    footerY - 12
  );
  ctx.textAlign = 'left';
}

function drawStatPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  palette: ReturnType<typeof getThemePalette>,
  accentHex?: string
): void {
  drawRoundedRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = palette.statBg;
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.textMuted;
  ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(label.toUpperCase(), x + 20, y + 18);

  ctx.fillStyle = accentHex ?? palette.textPrimary;
  ctx.font = '700 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(value, x + 20, y + 44);
}

/**
 * Renders a crisp high-DPI (2x) shareable PNG card directly via native HTML5 Canvas.
 */
export function renderShareCard(
  canvas: HTMLCanvasElement,
  options: ShareCardOptions
): void {
  const { targetId, layout, theme, habits, logs } = options;
  const todayStr = options.todayStr ?? getTodayLocal();

  const logicalW = layout === 'landscape' ? 1200 : 1080;
  const logicalH = layout === 'landscape' ? 675 : 1080;

  canvas.width = logicalW * SCALE;
  canvas.height = logicalH * SCALE;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  const palette = getThemePalette(theme);

  // Outer canvas backdrop
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Inner card surface
  const outerMargin = 28;
  drawRoundedRect(
    ctx,
    outerMargin,
    outerMargin,
    logicalW - outerMargin * 2,
    logicalH - outerMargin * 2,
    28
  );
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const pad = outerMargin + 48;
  const contentW = logicalW - pad * 2;

  const activeHabits = habits.filter((h) => !h.archived);
  const singleHabit =
    targetId !== 'all' ? habits.find((h) => h.id === targetId) : undefined;

  if (singleHabit) {
    drawSingleHabitCard(
      ctx,
      singleHabit,
      logs,
      todayStr,
      logicalW,
      logicalH,
      pad,
      contentW,
      layout,
      theme,
      palette
    );
  } else {
    drawOverviewCard(
      ctx,
      activeHabits.length > 0 ? activeHabits : habits,
      logs,
      todayStr,
      logicalW,
      logicalH,
      pad,
      contentW,
      layout,
      theme,
      palette
    );
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Draws a crisp vector-style rounded monogram squircle badge (zero OS emojis on Canvas).
 */
function drawHabitVectorBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  habitName: string,
  accentHex: string
): void {
  const radius = Math.round(size * 0.28);
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.fillStyle = hexToRgba(accentHex, 0.14);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accentHex, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();

  const initial = (habitName.trim().charAt(0) || 'N').toUpperCase();
  ctx.fillStyle = accentHex;
  ctx.font = `700 ${Math.round(size * 0.48)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, x + size / 2, y + size / 2 + 1);
  ctx.textAlign = 'left';
}

function drawSingleHabitCard(
  ctx: CanvasRenderingContext2D,
  habit: Habit,
  logs: HabitLog[],
  todayStr: string,
  logicalW: number,
  logicalH: number,
  pad: number,
  contentW: number,
  layout: ShareCardLayout,
  theme: ShareCardTheme,
  palette: ReturnType<typeof getThemePalette>
): void {
  const colorInfo = COLOR_MAP[habit.color];
  const accent = theme === 'dark' ? colorInfo.hexDark : colorInfo.hex;
  const stats = computeHabitStats(habit, logs, todayStr);
  const logMap = buildLogMap(habit.id, logs);

  // Subtle top accent bar
  ctx.save();
  drawRoundedRect(ctx, pad, pad - 6, 56, 6, 3);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();

  // Header row: Crisp vector monogram badge + Title + Category/Schedule tag
  drawHabitVectorBadge(ctx, pad, pad + 14, 56, habit.name, accent);

  const titleX = pad + 74;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(truncateText(ctx, habit.name, contentW - 320), titleX, pad + 42);

  // Right badge
  const badgeText = `${habit.category} • ${formatScheduleLabel(habit.schedule)}`;
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const badgeW = Math.min(280, ctx.measureText(badgeText).width + 28);
  const badgeX = logicalW - pad - badgeW;
  drawRoundedRect(ctx, badgeX, pad + 20, badgeW, 38, 19);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.textSecondary;
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, pad + 39);
  ctx.textAlign = 'left';

  // Stats row (3 clean cards)
  const statY = layout === 'landscape' ? pad + 100 : pad + 128;
  const statGap = 20;
  const statW = (contentW - statGap * 2) / 3;
  const statH = 104;

  drawStatPill(
    ctx,
    pad,
    statY,
    statW,
    statH,
    'Current Streak',
    formatStreakValue(stats.currentStreak, stats.streakUnit),
    palette,
    accent
  );
  drawStatPill(
    ctx,
    pad + statW + statGap,
    statY,
    statW,
    statH,
    'Best Streak',
    formatStreakValue(stats.bestStreak, stats.streakUnit),
    palette
  );
  drawStatPill(
    ctx,
    pad + (statW + statGap) * 2,
    statY,
    statW,
    statH,
    '30-Day Consistency',
    `${stats.consistency30d}%`,
    palette
  );

  // Heatmap grid
  const weeksToShow = layout === 'landscape' ? 26 : 18;
  const gridLabelY = statY + statH + (layout === 'landscape' ? 38 : 66);

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(`LAST ${weeksToShow} WEEKS`, pad, gridLabelY);

  // Legend top right
  const legendY = gridLabelY;
  ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textBaseline = 'middle';
  drawRoundedRect(ctx, logicalW - pad - 196, legendY + 1, 14, 14, 4);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = palette.textMuted;
  ctx.fillText('Done', logicalW - pad - 175, legendY + 8);

  drawStripedTile(
    ctx,
    logicalW - pad - 116,
    legendY + 1,
    14,
    4,
    palette.restBg,
    palette.restStripe
  );
  ctx.fillStyle = palette.textMuted;
  ctx.fillText('Rest', logicalW - pad - 95, legendY + 8);

  drawRoundedRect(ctx, logicalW - pad - 46, legendY + 1, 14, 14, 4);
  ctx.fillStyle = palette.emptyTile;
  ctx.fill();
  ctx.fillStyle = palette.textMuted;
  ctx.fillText('Off', logicalW - pad - 25, legendY + 8);

  const gridStartY = gridLabelY + 34;
  const tileGap = layout === 'landscape' ? 7 : 9;
  const tileSize = Math.floor((contentW - tileGap * (weeksToShow - 1)) / weeksToShow);
  const totalGridW = tileSize * weeksToShow + tileGap * (weeksToShow - 1);
  const gridStartX = pad + Math.floor((contentW - totalGridW) / 2);

  // Align last column so todayStr is in its proper Monday-first row
  const todayDowMon = getMondayIndex(todayStr);
  const startOffset = (weeksToShow - 1) * 7 + todayDowMon;
  const firstDate = addDays(todayStr, -startOffset);

  for (let col = 0; col < weeksToShow; col++) {
    for (let row = 0; row < 7; row++) {
      const dateStr = addDays(firstDate, col * 7 + row);
      if (dateStr > todayStr) continue;

      const x = gridStartX + col * (tileSize + tileGap);
      const y = gridStartY + row * (tileSize + tileGap);
      const status = logMap.get(dateStr)?.status;

      if (status === 'done') {
        drawRoundedRect(ctx, x, y, tileSize, tileSize, Math.max(4, Math.floor(tileSize * 0.22)));
        ctx.fillStyle = accent;
        ctx.fill();
      } else if (status === 'rest') {
        drawStripedTile(
          ctx,
          x,
          y,
          tileSize,
          Math.max(4, Math.floor(tileSize * 0.22)),
          palette.restBg,
          palette.restStripe
        );
      } else {
        drawRoundedRect(ctx, x, y, tileSize, tileSize, Math.max(4, Math.floor(tileSize * 0.22)));
        ctx.fillStyle = palette.emptyTile;
        ctx.fill();
      }
    }
  }

  // Extra summary line on square layout for visual balance
  if (layout === 'square') {
    const summaryY = gridStartY + 7 * (tileSize + tileGap) + 52;
    ctx.fillStyle = palette.textMuted;
    ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `${stats.totalCompletions} total check-ins logged privately on this device.`,
      pad,
      summaryY
    );
  }

  drawFooter(ctx, logicalW, logicalH, pad, todayStr, palette);
}

function drawOverviewCard(
  ctx: CanvasRenderingContext2D,
  habits: Habit[],
  logs: HabitLog[],
  todayStr: string,
  logicalW: number,
  logicalH: number,
  pad: number,
  contentW: number,
  layout: ShareCardLayout,
  theme: ShareCardTheme,
  palette: ReturnType<typeof getThemePalette>
): void {
  // Title
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 42px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('Habit Grid Overview', pad, pad);

  ctx.fillStyle = palette.textSecondary;
  ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`${habits.length} active habit${habits.length === 1 ? '' : 's'} tracked offline`, pad, pad + 54);

  const allStats = habits.map((h) => ({
    habit: h,
    stats: computeHabitStats(h, logs, todayStr),
  }));

  const avgConsistency =
    allStats.length === 0
      ? 0
      : Math.round(
          allStats.reduce((sum, item) => sum + item.stats.consistency30d, 0) /
            allStats.length
        );
  const totalCheckIns = allStats.reduce(
    (sum, item) => sum + item.stats.totalCompletions,
    0
  );
  const bestActive =
    allStats.length === 0
      ? '0d'
      : allStats
          .slice()
          .sort((a, b) => b.stats.currentStreak - a.stats.currentStreak)[0]
          .stats.currentStreak +
        (allStats
          .slice()
          .sort((a, b) => b.stats.currentStreak - a.stats.currentStreak)[0]
          .stats.streakUnit === 'weeks'
          ? 'w'
          : 'd');

  // Top 3 overview metrics
  const statY = pad + 102;
  const statGap = 20;
  const statW = (contentW - statGap * 2) / 3;
  const statH = 98;

  drawStatPill(ctx, pad, statY, statW, statH, 'Top Active Streak', bestActive, palette, '#10b981');
  drawStatPill(
    ctx,
    pad + statW + statGap,
    statY,
    statW,
    statH,
    'Avg 30d Consistency',
    `${avgConsistency}%`,
    palette
  );
  drawStatPill(
    ctx,
    pad + (statW + statGap) * 2,
    statY,
    statW,
    statH,
    'Total Check-Ins',
    String(totalCheckIns),
    palette
  );

  // List up to maxRows habits with compact mini-heatmaps
  const maxRows = layout === 'landscape' ? 3 : 6;
  const visibleHabits = allStats.slice(0, maxRows);
  const rowStartY = statY + statH + 34;
  const rowH = layout === 'landscape' ? 76 : 92;
  const miniDays = layout === 'landscape' ? 28 : 20;

  visibleHabits.forEach(({ habit, stats }, idx) => {
    const y = rowStartY + idx * (rowH + 14);
    const colorInfo = COLOR_MAP[habit.color];
    const accent = theme === 'dark' ? colorInfo.hexDark : colorInfo.hex;
    const logMap = buildLogMap(habit.id, logs);

    drawRoundedRect(ctx, pad, y, contentW, rowH, 16);
    ctx.fillStyle = palette.statBg;
    ctx.fill();
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp vector badge + Name + Streak (zero OS emojis)
    const badgeSize = 40;
    drawHabitVectorBadge(
      ctx,
      pad + 18,
      y + (rowH - badgeSize) / 2,
      badgeSize,
      habit.name,
      accent
    );

    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.textPrimary;
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(truncateText(ctx, habit.name, 260), pad + 72, y + rowH / 2 - 12);

    ctx.fillStyle = palette.textMuted;
    ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(
      `${formatStreakValue(stats.currentStreak, stats.streakUnit)} streak  •  ${stats.consistency30d}% (30d)`,
      pad + 72,
      y + rowH / 2 + 15
    );

    // Mini day strip on right
    const stripTile = layout === 'landscape' ? 16 : 18;
    const stripGap = 4;
    const stripW = miniDays * stripTile + (miniDays - 1) * stripGap;
    const stripStartX = pad + contentW - 22 - stripW;
    const stripY = y + (rowH - stripTile) / 2;

    for (let i = 0; i < miniDays; i++) {
      const dateStr = addDays(todayStr, -(miniDays - 1 - i));
      const tx = stripStartX + i * (stripTile + stripGap);
      const status = logMap.get(dateStr)?.status;

      if (status === 'done') {
        drawRoundedRect(ctx, tx, stripY, stripTile, stripTile, 4);
        ctx.fillStyle = accent;
        ctx.fill();
      } else if (status === 'rest') {
        drawStripedTile(ctx, tx, stripY, stripTile, 4, palette.restBg, palette.restStripe);
      } else {
        drawRoundedRect(ctx, tx, stripY, stripTile, stripTile, 4);
        ctx.fillStyle = palette.emptyTile;
        ctx.fill();
      }
    }
  });

  if (allStats.length > maxRows) {
    const moreY = rowStartY + maxRows * (rowH + 14) + 2;
    ctx.fillStyle = palette.textMuted;
    ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(`+ ${allStats.length - maxRows} more habits tracked privately`, pad, moreY);
  }

  drawFooter(ctx, logicalW, logicalH, pad, todayStr, palette);
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 0 && ctx.measureText(result + '…').width > maxWidth) {
    result = result.slice(0, -1);
  }
  return result + '…';
}
