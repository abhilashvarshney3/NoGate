import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  formatDisplayDate,
  getMondayIndex,
  getShortMonthLabel,
} from '../../../core/date';
import { useTheme } from '../../../core/theme';
import { isScheduledOnDate } from '../streakEngine';
import { COLOR_MAP, type Habit, type HabitLog } from '../types';

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const ROW_INDICES = [0, 1, 2, 3, 4, 5, 6] as const;

interface HeatmapGridProps {
  habit: Habit;
  logMap: Map<string, HabitLog>;
  todayStr: string;
  onSelectDay: (dateStr: string) => void;
}

interface WeekColumn {
  dates: string[];
  monthLabel: string | null;
}

interface HoveredTileInfo {
  dateStr: string;
  formattedDate: string;
  statusText: string;
  note?: string;
  centerX: number;
  topY: number;
  containerW: number;
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({
  habit,
  logMap,
  todayStr,
  onSelectDay,
}) => {
  const { theme } = useTheme();
  const [weeksToShow, setWeeksToShow] = useState<26 | 52>(26);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hovered, setHovered] = useState<HoveredTileInfo | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, startScrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);

  const color = COLOR_MAP[habit.color];

  // Build week columns with collision-free month labels (minimum 3 columns apart)
  const { columns, rangeCaption } = useMemo(() => {
    const todayMonIdx = getMondayIndex(todayStr);
    const startOffset = (weeksToShow - 1) * 7 + todayMonIdx;
    const startMonday = addDays(todayStr, -startOffset);

    const rawCols: { dates: string[]; monthKey: string; label: string }[] = [];
    let prevMonthKey = '';
    const candidates: { colIdx: number; label: string }[] = [];

    for (let w = 0; w < weeksToShow; w++) {
      const dates: string[] = [];
      for (let d = 0; d < 7; d++) {
        dates.push(addDays(startMonday, w * 7 + d));
      }
      const mondayKey = dates[0].slice(0, 7);
      const label = getShortMonthLabel(dates[0]);
      rawCols.push({ dates, monthKey: mondayKey, label });

      if (mondayKey !== prevMonthKey) {
        candidates.push({ colIdx: w, label });
        prevMonthKey = mondayKey;
      }
    }

    // Suppress earlier/partial label when consecutive labels are < 3 columns apart
    const accepted = new Map<number, string>();
    for (let i = 0; i < candidates.length; i++) {
      const curr = candidates[i];
      const next = candidates[i + 1];
      if (next && next.colIdx - curr.colIdx < 3) {
        continue;
      }
      if (weeksToShow - curr.colIdx < 2 && i > 0) {
        continue;
      }
      accepted.set(curr.colIdx, curr.label);
    }

    const cols: WeekColumn[] = rawCols.map((c, idx) => ({
      dates: c.dates,
      monthLabel: accepted.get(idx) ?? null,
    }));

    const firstStartLabel = formatDisplayDate(startMonday, {
      month: 'short',
      year: 'numeric',
    });
    const endLabel = formatDisplayDate(todayStr, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    return {
      columns: cols,
      rangeCaption: `Showing ${firstStartLabel} – ${endLabel}`,
    };
  }, [todayStr, weeksToShow]);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < maxScroll - 4);
  }, []);

  const scrollToRightEdge = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
    updateScrollButtons();
  }, [updateScrollButtons]);

  useLayoutEffect(() => {
    scrollToRightEdge();
    const raf = window.requestAnimationFrame(scrollToRightEdge);
    return () => window.cancelAnimationFrame(raf);
  }, [habit.id, todayStr, weeksToShow, scrollToRightEdge]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleResize = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const distanceFromRight = maxScroll - el.scrollLeft;
      if (distanceFromRight < 60) {
        el.scrollLeft = el.scrollWidth;
      }
      updateScrollButtons();
    };

    window.addEventListener('resize', handleResize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(el);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [updateScrollButtons]);

  const handleStepScroll = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.floor(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || e.button !== 0) return;
    if (el.scrollWidth <= el.clientWidth + 2) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollRef.current;
    if (!drag.isDown || !el) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
      setHovered(null);
    }
    if (drag.moved) {
      el.scrollLeft = drag.startScrollLeft - dx;
    }
  };

  const endMouseDrag = () => {
    if (dragStateRef.current.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    dragStateRef.current.isDown = false;
    dragStateRef.current.moved = false;
  };

  const handleTileEnter = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    dateStr: string,
    formattedDate: string,
    statusText: string,
    note?: string
  ) => {
    const wrap = wrapperRef.current;
    if (!wrap) return;
    const wrapRect = wrap.getBoundingClientRect();
    const tileRect = e.currentTarget.getBoundingClientRect();

    setHovered({
      dateStr,
      formattedDate,
      statusText,
      note,
      centerX: tileRect.left - wrapRect.left + tileRect.width / 2,
      topY: tileRect.top - wrapRect.top,
      containerW: wrapRect.width,
    });
  };

  const tooltipLeft = hovered
    ? Math.max(92, Math.min(hovered.containerW - 92, hovered.centerX))
    : 0;

  const gridGapClass = weeksToShow === 26 ? 'gap-[4px] sm:gap-[5px]' : 'gap-[3px] sm:gap-[4px]';
  const minScrollWidthClass =
    weeksToShow === 26 ? 'min-w-[540px] lg:min-w-0' : 'min-w-[820px] lg:min-w-0';

  return (
    <div ref={wrapperRef} className="relative w-full min-w-0">
      {/* Subtle top control row: range caption + 26w/52w + chevron scroll buttons */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {weeksToShow === 26 ? 'Last 26 weeks' : 'Full 52 weeks'}
        </span>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-xl bg-zinc-100 p-1 text-[11px] dark:bg-zinc-800/80">
            <button
              type="button"
              onClick={() => setWeeksToShow(26)}
              className={`rounded-lg px-2.5 py-0.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                weeksToShow === 26
                  ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                  : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              26w
            </button>
            <button
              type="button"
              onClick={() => setWeeksToShow(52)}
              className={`rounded-lg px-2.5 py-0.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                weeksToShow === 52
                  ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                  : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              52w
            </button>
          </div>

          {(canScrollLeft || canScrollRight) && (
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!canScrollLeft}
                onClick={() => handleStepScroll(-1)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                aria-label="Scroll heatmap earlier"
                title="Earlier dates"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={!canScrollRight}
                onClick={() => handleStepScroll(1)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                aria-label="Scroll heatmap toward today"
                title="Newer dates"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating instant tooltip on hover */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: `${tooltipLeft}px`,
            top: `${Math.max(0, hovered.topY - 8)}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="pointer-events-none absolute z-30 max-w-[240px] rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-center shadow-lg dark:border-zinc-700 dark:bg-zinc-100"
        >
          <div className="whitespace-nowrap text-[11px] font-semibold text-white tabular-nums dark:text-zinc-900">
            {hovered.formattedDate}
            <span className="mx-1.5 opacity-50">•</span>
            <span
              style={
                hovered.statusText.startsWith('Done')
                  ? { color: theme === 'dark' ? color.hex : color.hexDark }
                  : undefined
              }
              className={
                hovered.statusText.startsWith('Done')
                  ? 'font-semibold'
                  : 'font-medium opacity-85'
              }
            >
              {hovered.statusText}
            </span>
          </div>
          {hovered.note && (
            <div className="mt-0.5 truncate text-[10px] text-zinc-300 dark:text-zinc-600">
              “{hovered.note}”
            </div>
          )}
        </div>
      )}

      {/* Full-width responsive heatmap (scrolls smoothly on mobile/tablet, fits 100% edge-to-edge on desktop) */}
      <div
        ref={scrollRef}
        onScroll={() => {
          updateScrollButtons();
          if (hovered) setHovered(null);
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={endMouseDrag}
        onMouseLeave={() => {
          endMouseDrag();
          setHovered(null);
        }}
        className={`scrollbar-none w-full overflow-x-auto py-1 ${
          canScrollLeft || canScrollRight ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div className={`flex w-full flex-col ${minScrollWidthClass} ${gridGapClass}`}>
          {/* Month labels row aligned pixel-perfectly to columns */}
          <div className="mb-0.5 flex items-center">
            <span
              aria-hidden="true"
              className="sticky left-0 z-10 h-3.5 w-7 shrink-0 bg-white pr-1.5 dark:bg-[#121215]"
            />
            <div
              className={`grid flex-1 ${gridGapClass}`}
              style={{
                gridTemplateColumns: `repeat(${weeksToShow}, minmax(0, 1fr))`,
              }}
            >
              {columns.map((col, colIdx) => (
                <div key={colIdx} className="relative h-3.5">
                  {col.monthLabel && (
                    <span className="absolute left-0 top-0 whitespace-nowrap text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      {col.monthLabel}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 7 calendar rows (Mon–Sun) spanning full card width on desktop */}
          {ROW_INDICES.map((rowIdx) => (
            <div key={rowIdx} className="flex items-center">
              <span
                aria-hidden="true"
                className="sticky left-0 z-10 flex w-7 shrink-0 items-center justify-end bg-white pr-1.5 text-[10px] font-medium leading-none text-zinc-400 dark:bg-[#121215] dark:text-zinc-500"
              >
                {DAY_LABELS[rowIdx]}
              </span>

              <div
                className={`grid flex-1 ${gridGapClass}`}
                style={{
                  gridTemplateColumns: `repeat(${weeksToShow}, minmax(0, 1fr))`,
                }}
              >
                {columns.map((col) => {
                  const dateStr = col.dates[rowIdx];
                  const isFuture = dateStr > todayStr;
                  const isToday = dateStr === todayStr;
                  const log = logMap.get(dateStr);
                  const status = log?.status;
                  const note = log?.note?.trim();
                  const hasNote = Boolean(note);
                  const scheduled = isScheduledOnDate(habit, dateStr);

                  const formattedDate = formatDisplayDate(dateStr, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });

                  const statusText = isFuture
                    ? 'Future'
                    : status === 'done'
                      ? scheduled
                        ? 'Done'
                        : 'Done (Bonus)'
                      : status === 'rest'
                        ? 'Rest Day'
                        : scheduled
                          ? 'Not done'
                          : 'Off schedule';

                  let tileClass =
                    'bg-[#E6E8EC] border border-transparent hover:border-zinc-400/70 dark:bg-[#232329] dark:hover:border-zinc-500/80';
                  if (isFuture) {
                    tileClass =
                      'cursor-not-allowed bg-[#EFF1F4]/60 opacity-45 dark:bg-[#19191E]';
                  } else if (status === 'done') {
                    tileClass = `${color.bg} border border-transparent hover:brightness-110 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]`;
                  } else if (status === 'rest') {
                    tileClass =
                      'rest-tile border border-[#C8CDD5] hover:border-zinc-400 dark:border-[#45454F] dark:hover:border-zinc-400';
                  } else if (!scheduled) {
                    tileClass =
                      'bg-[#EEF0F3] border border-transparent hover:border-zinc-300 dark:bg-[#1B1B20] dark:hover:border-zinc-600';
                  }

                  const todayRingClass = isToday
                    ? `relative z-10 ring-2 ${color.ringSolid} ring-offset-1 ring-offset-white dark:ring-offset-[#121215]`
                    : '';

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={isFuture}
                      onClick={() => {
                        if (suppressClickRef.current) return;
                        onSelectDay(dateStr);
                      }}
                      onMouseEnter={(e) =>
                        handleTileEnter(e, dateStr, formattedDate, statusText, note)
                      }
                      onFocus={(e) => {
                        if (e.currentTarget.matches(':focus-visible')) {
                          handleTileEnter(e, dateStr, formattedDate, statusText, note);
                        }
                      }}
                      onBlur={() => setHovered(null)}
                      aria-label={`${habit.name}, ${formattedDate}: ${statusText}${
                        hasNote ? `, note: ${note}` : ''
                      }`}
                      className={`relative aspect-square w-full rounded-[4px] transition duration-150 focus:outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-1 dark:focus-visible:ring-zinc-100 ${tileClass} ${todayRingClass} ${
                        !isFuture ? 'active:scale-90' : ''
                      }`}
                    >
                      {hasNote && !isFuture && (
                        <span
                          aria-hidden="true"
                          className={`absolute right-[2px] top-[2px] h-[4px] w-[4px] rounded-full ${
                            status === 'done'
                              ? 'bg-white'
                              : 'bg-zinc-600 dark:bg-zinc-300'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom status line: hovered exact date OR range caption + crisp legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="min-h-[16px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {hovered ? (
            <>
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {hovered.formattedDate}
              </span>
              <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
              <span className={hovered.statusText.startsWith('Done') ? color.text : ''}>
                {hovered.statusText}
              </span>
              {hovered.note ? ` — “${hovered.note}”` : ''}
            </>
          ) : (
            rangeCaption
          )}
        </span>

        <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-[3px] ${color.bg}`} />
            Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="rest-tile h-2.5 w-2.5 rounded-[3px] border border-[#C8CDD5] dark:border-[#45454F]" />
            Rest
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="relative h-2.5 w-2.5 rounded-[3px] bg-[#E6E8EC] dark:bg-[#232329]">
              <span className="absolute right-[1px] top-[1px] h-[3px] w-[3px] rounded-full bg-zinc-600 dark:bg-zinc-300" />
            </span>
            Note
          </span>
        </div>
      </div>
    </div>
  );
};
