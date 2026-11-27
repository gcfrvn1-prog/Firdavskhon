import React from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {HomeworkTask, UserRole} from '../types';
import {
  addDays,
  formatRussianDate,
  getDayOfWeek1to7,
  getRelativeDateLabel,
  getSchoolWeekDays,
  getShortDayName,
  getTodayISO,
} from '../utils/date';

interface WeekDayStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  tasks: HomeworkTask[];
  role: UserRole;
  studentId?: string;
}

export const WeekDayStrip: React.FC<WeekDayStripProps> = ({
  selectedDate,
  onSelectDate,
  tasks,
  role,
  studentId,
}) => {
  const weekDays = getSchoolWeekDays(selectedDate);
  const today = getTodayISO();
  const todayDow = getDayOfWeek1to7(today);
  const defaultTodayTarget = todayDow === 7 ? addDays(today, 1) : today;
  const relLabel = getRelativeDateLabel(selectedDate);

  const goPrevWeek = () => onSelectDate(addDays(weekDays[0], -7));
  const goNextWeek = () => onSelectDate(addDays(weekDays[0], 7));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-sm font-semibold text-[#F4F4F6] truncate">
            {formatRussianDate(selectedDate)}
          </span>
          {relLabel && (
            <>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">
                {relLabel}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedDate !== defaultTodayTarget && (
            <button
              type="button"
              onClick={() => onSelectDate(defaultTodayTarget)}
              className="min-h-[36px] rounded-lg border border-white/10 bg-[#17171A] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#202024] hover:text-white whitespace-nowrap"
            >
              Сегодня
            </button>
          )}
          <button
            type="button"
            onClick={goPrevWeek}
            aria-label="Предыдущая неделя"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#17171A] text-zinc-300 transition-colors hover:bg-[#202024] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextWeek}
            aria-label="Следующая неделя"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#17171A] text-zinc-300 transition-colors hover:bg-[#202024] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {weekDays.map((dayStr) => {
          const isSelected = dayStr === selectedDate;
          const isToday = dayStr === today;
          const dayNum = Number(dayStr.slice(8, 10));
          const dayTasks = tasks.filter((t) => t.date === dayStr);

          let pendingCount = dayTasks.length;
          if (role === 'student' && studentId) {
            pendingCount = dayTasks.filter(
              (t) => !t.completions[studentId]?.studentDone,
            ).length;
          } else if (role === 'parent' && studentId) {
            pendingCount = dayTasks.filter(
              (t) => !t.completions[studentId]?.parentConfirmed,
            ).length;
          }

          return (
            <button
              key={dayStr}
              type="button"
              onClick={() => onSelectDate(dayStr)}
              className={`flex min-h-[60px] flex-col items-center justify-center rounded-xl border px-1 py-2 transition-colors active:scale-[0.97] ${
                isSelected
                  ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                  : 'border-white/[0.08] bg-[#17171A] text-zinc-300 hover:bg-[#202024]'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'text-zinc-600' : isToday ? 'text-white' : 'text-zinc-500'
                }`}
              >
                {getShortDayName(dayStr)}
              </span>
              <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                {dayNum}
              </span>
              <span
                className={`mt-0.5 font-mono text-[10px] tabular-nums leading-none ${
                  isSelected
                    ? pendingCount > 0
                      ? 'text-zinc-700 font-semibold'
                      : 'text-zinc-500'
                    : pendingCount > 0
                      ? 'text-zinc-300'
                      : 'text-zinc-600'
                }`}
              >
                {dayTasks.length === 0
                  ? '—'
                  : role === 'teacher'
                    ? `${dayTasks.length} дз`
                    : pendingCount > 0
                      ? `${pendingCount} дз`
                      : 'ок'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
