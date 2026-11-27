import React, {useState} from 'react';
import {ChevronDown, ChevronUp, Plus, Trash2} from 'lucide-react';
import {GradeEntry, GradeValue, StudentSummary, Subject, UserAccount} from '../types';
import {formatShortDate, getTodayISO, pluralizeRu} from '../utils/date';
import {
  computeGradeStats,
  formatAverage,
  getAverageColor,
  getGradeBarColor,
  getGradeTextColor,
} from '../utils/grades';

type GradeSort = 'name' | 'avg-desc' | 'avg-asc' | 'count-desc';

interface GradesViewProps {
  user: UserAccount;
  students: StudentSummary[];
  subjects: Subject[];
  grades: GradeEntry[];
  onOpenAddGrade: (subjectId?: string, studentId?: string) => void;
  onDeleteGrade: (id: string) => void;
}

export const GradesView: React.FC<GradesViewProps> = ({
  user,
  students,
  subjects,
  grades,
  onOpenAddGrade,
  onDeleteGrade,
}) => {
  const [sortBy, setSortBy] = useState<GradeSort>('name');
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');

  const isTeacher = user.role === 'teacher';
  const targetStudentId = user.studentId ?? user.id;

  const scopedGrades = isTeacher
    ? selectedStudentFilter === 'all'
      ? grades
      : grades.filter((g) => g.studentId === selectedStudentFilter)
    : grades.filter((g) => g.studentId === targetStudentId);

  const todayISO = getTodayISO();
  const todayGrades = scopedGrades.filter((g) => g.date === todayISO);

  const globalStats = computeGradeStats(scopedGrades);
  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]));

  const subjectRows = subjects
    .map((subject) => {
      const subjectGrades = scopedGrades
        .filter((g) => g.subjectId === subject.id)
        .sort((a, b) => (a.date < b.date ? 1 : -1));
      const stats = computeGradeStats(subjectGrades);
      return {
        subject,
        grades: subjectGrades,
        stats,
      };
    })
    .sort((a, b) => {
      if (sortBy === 'avg-desc') {
        return (b.stats.average ?? -1) - (a.stats.average ?? -1);
      }
      if (sortBy === 'avg-asc') {
        return (a.stats.average ?? 99) - (b.stats.average ?? 99);
      }
      if (sortBy === 'count-desc') {
        return b.stats.total - a.stats.total;
      }
      return a.subject.name.localeCompare(b.subject.name, 'ru');
    });

  const gradeValues: GradeValue[] = [5, 4, 3, 2];

  return (
    <div className="space-y-6">
      {/* Today's grades spotlight */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-[#F4F4F6]">
              Оценки за сегодня
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">
              {todayGrades.length > 0
                ? `Выставлено после уроков: ${todayGrades.length} ${pluralizeRu(todayGrades.length, 'оценка', 'оценки', 'оценок')}`
                : 'Сегодня новых оценок пока нет'}
            </p>
          </div>

          {isTeacher && (
            <button
              type="button"
              onClick={() =>
                onOpenAddGrade(
                  undefined,
                  selectedStudentFilter !== 'all' ? selectedStudentFilter : undefined,
                )
              }
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F4F4F6] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white active:scale-[0.98] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Поставить оценку</span>
            </button>
          )}
        </div>

        {todayGrades.length > 0 && (
          <div className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#121215]">
            {todayGrades.map((g) => {
              const subj = subjectMap[g.subjectId];
              const stu = studentMap[g.studentId];
              return (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F4F4F6] truncate">
                      {subj?.name ?? 'Предмет'}
                      {isTeacher && stu ? ` · ${stu.name}` : ''}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-400 truncate">
                      {g.workType}
                      <span aria-hidden="true" className="mx-1.5 text-zinc-600">
                        ·
                      </span>
                      {g.teacherName}
                      {g.comment ? ` · ${g.comment}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-2xl font-bold tabular-nums ${getGradeTextColor(
                        g.value,
                      )}`}
                    >
                      {g.value}
                    </span>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => onDeleteGrade(g.id)}
                        aria-label="Удалить оценку"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Teacher student filter */}
      {isTeacher && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedStudentFilter('all')}
            className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedStudentFilter === 'all'
                ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                : 'border-white/10 bg-[#17171A] text-zinc-300 hover:bg-[#202024]'
            }`}
          >
            Весь класс ({user.className})
          </button>
          {students.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStudentFilter(st.id)}
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedStudentFilter === st.id
                  ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                  : 'border-white/10 bg-[#17171A] text-zinc-300 hover:bg-[#202024]'
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>
      )}

      {/* Top KPI summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4">
          <div className="text-xs text-zinc-400">Общий средний балл</div>
          <div
            className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${getAverageColor(
              globalStats.average,
            )}`}
          >
            {formatAverage(globalStats.average)}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4">
          <div className="text-xs text-zinc-400">Всего оценок</div>
          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F4F4F6]">
            {globalStats.total}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4">
          <div className="text-xs text-zinc-400">Пятёрок и четвёрок</div>
          <div className="mt-1.5 flex items-baseline gap-2 font-mono text-lg sm:text-xl font-semibold tabular-nums">
            <span className="text-emerald-400">{globalStats.counts[5]} «5»</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-200">{globalStats.counts[4]} «4»</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4">
          <div className="text-xs text-zinc-400">Троек и двоек</div>
          <div className="mt-1.5 flex items-baseline gap-2 font-mono text-lg sm:text-xl font-semibold tabular-nums">
            <span className="text-amber-400">{globalStats.counts[3]} «3»</span>
            <span className="text-zinc-600">·</span>
            <span className="text-rose-400">{globalStats.counts[2]} «2»</span>
          </div>
        </div>
      </div>

      {/* Sort bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-white/[0.08] bg-[#17171A] p-1">
          {(
            [
              {key: 'name', label: 'По алфавиту'},
              {key: 'avg-desc', label: 'Выше балл'},
              {key: 'avg-asc', label: 'Ниже балл'},
              {key: 'count-desc', label: 'Больше оценок'},
            ] as {key: GradeSort; label: string}[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSortBy(item.key)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                sortBy === item.key
                  ? 'bg-[#28282E] text-[#F4F4F6]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Per-subject grade cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subjectRows.map(({subject, grades: subjectGrades, stats}) => {
          const isExpanded = expandedSubjectId === subject.id;
          const neededFor5 = stats.fivesNeededFor(4.5);

          return (
            <div
              key={subject.id}
              className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[#F4F4F6] truncate">
                      {subject.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                      {stats.total === 0
                        ? 'Оценок пока нет'
                        : `${stats.total} ${pluralizeRu(stats.total, 'оценка', 'оценки', 'оценок')}`}
                      {stats.average !== null && stats.average < 4.5 && neededFor5 > 0 && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 text-zinc-600">
                            ·
                          </span>
                          <span className="text-zinc-400">
                            До 4.50: {neededFor5}{' '}
                            {pluralizeRu(neededFor5, 'пятёрка', 'пятёрки', 'пятёрок')}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono text-2xl font-bold tabular-nums leading-none ${getAverageColor(
                        stats.average,
                      )}`}
                    >
                      {formatAverage(stats.average)}
                    </div>
                    <div className="mt-1 text-[11px] text-zinc-500">средний балл</div>
                  </div>
                </div>

                {/* Exact counts of how many 5s, 4s, 3s, 2s received */}
                <div className="mt-4 grid grid-cols-4 divide-x divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#121215]">
                  {gradeValues.map((val) => {
                    const count = stats.counts[val];
                    return (
                      <div key={val} className="px-2 py-2.5 text-center">
                        <div
                          className={`font-mono text-sm font-bold tabular-nums ${
                            count > 0 ? getGradeTextColor(val) : 'text-zinc-600'
                          }`}
                        >
                          {val}
                        </div>
                        <div className="mt-0.5 font-mono text-xs tabular-nums text-zinc-300">
                          {count} шт.
                        </div>
                      </div>
                    );
                  })}
                </div>

                {stats.total > 0 && (
                  <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#242429]">
                    {gradeValues.map((val) => {
                      const count = stats.counts[val];
                      if (count === 0) return null;
                      const pct = (count / stats.total) * 100;
                      return (
                        <div
                          key={val}
                          style={{width: `${pct}%`}}
                          className={`${getGradeBarColor(val)} transition-all`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/[0.06]">
                <div className="flex items-center justify-between gap-2">
                  {subjectGrades.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubjectId(isExpanded ? null : subject.id)
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-300 hover:bg-[#242429] hover:text-white"
                    >
                      <span>{isExpanded ? 'Скрыть оценки' : 'История оценок'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  ) : (
                    <span className="text-xs text-zinc-600 px-1">Нет записей</span>
                  )}

                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAddGrade(
                          subject.id,
                          selectedStudentFilter !== 'all' ? selectedStudentFilter : undefined,
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#202024] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] hover:text-white whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Оценка</span>
                    </button>
                  )}
                </div>

                {isExpanded && subjectGrades.length > 0 && (
                  <div className="mt-2.5 divide-y divide-white/[0.05] rounded-xl border border-white/[0.06] bg-[#121215]">
                    {subjectGrades.map((entry) => {
                      const stu = studentMap[entry.studentId];
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`font-mono text-base font-bold tabular-nums w-5 text-center shrink-0 ${getGradeTextColor(
                                entry.value,
                              )}`}
                            >
                              {entry.value}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-zinc-200 truncate">
                                {entry.workType}
                                {isTeacher && stu ? ` · ${stu.name}` : ''}
                              </div>
                              <div className="text-[11px] text-zinc-500 font-mono tabular-nums truncate">
                                {formatShortDate(entry.date)}
                                {entry.comment ? ` · ${entry.comment}` : ''}
                              </div>
                            </div>
                          </div>

                          {isTeacher && (
                            <button
                              type="button"
                              onClick={() => onDeleteGrade(entry.id)}
                              aria-label="Удалить оценку"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
