import React, {useState} from 'react';
import {Check, CheckCheck, Pencil, Plus, Trash2} from 'lucide-react';
import {
  GradeEntry,
  HomeworkTask,
  ScheduleSlot,
  Subject,
  UserAccount,
} from '../types';
import {getDayOfWeek1to7, getFullDayNameByNumber, pluralizeRu} from '../utils/date';
import {computeGradeStats, formatAverage, getAverageColor, getGradeTextColor} from '../utils/grades';
import {WeekDayStrip} from './WeekDayStrip';

interface ScheduleViewProps {
  user: UserAccount;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  schedule: ScheduleSlot[];
  subjects: Subject[];
  tasks: HomeworkTask[];
  grades: GradeEntry[];
  onOpenAddTask: (subjectId: string) => void;
  onOpenAddGrade: (subjectId: string) => void;
  onOpenAddSlot: (dayOfWeek: number, nextLessonNumber: number) => void;
  onDeleteSlot: (id: string) => void;
  onToggleCompletion: (taskId: string) => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  user,
  selectedDate,
  onSelectDate,
  schedule,
  subjects,
  tasks,
  grades,
  onOpenAddTask,
  onOpenAddGrade,
  onOpenAddSlot,
  onDeleteSlot,
  onToggleCompletion,
}) => {
  const [editMode, setEditMode] = useState(false);

  const isTeacher = user.role === 'teacher';
  const isParent = user.role === 'parent';
  const targetStudentId = user.studentId ?? user.id;

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const dow = getDayOfWeek1to7(selectedDate);
  const effectiveDow = dow === 7 ? 1 : dow;

  const dayLessons = schedule
    .filter((s) => s.dayOfWeek === effectiveDow)
    .sort((a, b) => a.lessonNumber - b.lessonNumber);

  const nextLessonNum =
    dayLessons.length > 0
      ? Math.min(8, Math.max(...dayLessons.map((l) => l.lessonNumber)) + 1)
      : 1;

  const dayTasks = tasks.filter((t) => t.date === selectedDate);

  const weekCounts = [1, 2, 3, 4, 5, 6].map((d) => ({
    day: d,
    name: getFullDayNameByNumber(d),
    count: schedule.filter((s) => s.dayOfWeek === d).length,
  }));

  return (
    <div className="space-y-6">
      <WeekDayStrip
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        tasks={tasks}
        role={user.role}
        studentId={targetStudentId}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-[#F4F4F6]">
                Предметы · {getFullDayNameByNumber(effectiveDow)}
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-zinc-400 tabular-nums">
                {dayLessons.length > 0
                  ? `${dayLessons.length} ${pluralizeRu(dayLessons.length, 'урок', 'урока', 'уроков')} · с ${dayLessons[0].startTime} до ${dayLessons[dayLessons.length - 1].endTime}`
                  : 'На этот день уроки пока не добавлены'}
              </p>
            </div>

            {isTeacher && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    editMode
                      ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                      : 'border-white/12 bg-[#202024] text-zinc-200 hover:bg-[#2A2A30]'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{editMode ? 'Готово' : 'Изменить'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAddSlot(effectiveDow, nextLessonNum)}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F4F4F6] px-3.5 py-2 text-xs font-semibold text-[#0D0D0F] transition-colors hover:bg-white whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Урок</span>
                </button>
              </div>
            )}
          </div>

          {dayLessons.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] px-5 py-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                На {getFullDayNameByNumber(effectiveDow).toLowerCase()} уроков нет
              </p>
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => onOpenAddSlot(effectiveDow, 1)}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F4F4F6] px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-white"
                >
                  <Plus className="h-4 w-4" />
                  Добавить первый урок
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17171A]">
              {dayLessons.map((slot) => {
                const subj = subjectMap[slot.subjectId];
                const subjTasks = dayTasks.filter((t) => t.subjectId === slot.subjectId);
                const subjGrades = grades.filter(
                  (g) =>
                    g.subjectId === slot.subjectId &&
                    (isTeacher || g.studentId === targetStudentId),
                );
                const stats = computeGradeStats(subjGrades);
                const dayGradesForLesson = subjGrades.filter((g) => g.date === selectedDate);

                return (
                  <div key={slot.id} className="p-4 transition-colors hover:bg-[#1B1B1F]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#202024]">
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#F4F4F6]">
                            {slot.lessonNumber}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h3 className="text-base font-semibold text-[#F4F4F6]">
                              {subj?.name ?? 'Предмет'}
                            </h3>
                            {!isTeacher && dayGradesForLesson.length > 0 && (
                              <>
                                <span aria-hidden="true" className="text-zinc-600">
                                  ·
                                </span>
                                <span className="font-mono text-xs font-semibold tabular-nums">
                                  за урок:{' '}
                                  {dayGradesForLesson.map((g, i) => (
                                    <span key={g.id} className={getGradeTextColor(g.value)}>
                                      {i > 0 ? ', ' : ''}
                                      {g.value}
                                    </span>
                                  ))}
                                </span>
                              </>
                            )}
                            {stats.average !== null && (
                              <>
                                <span aria-hidden="true" className="text-zinc-600">
                                  ·
                                </span>
                                <span
                                  className={`font-mono text-xs font-semibold tabular-nums ${getAverageColor(
                                    stats.average,
                                  )}`}
                                >
                                  ср. {formatAverage(stats.average)}
                                </span>
                              </>
                            )}
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                            <span className="font-mono tabular-nums">
                              {slot.startTime}–{slot.endTime}
                            </span>
                            {slot.room && (
                              <>
                                <span aria-hidden="true" className="text-zinc-600">
                                  ·
                                </span>
                                <span>каб. {slot.room}</span>
                              </>
                            )}
                            {subj?.teacher && (
                              <>
                                <span aria-hidden="true" className="text-zinc-600">
                                  ·
                                </span>
                                <span className="truncate">{subj.teacher}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {isTeacher && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {editMode ? (
                            <button
                              type="button"
                              onClick={() => onDeleteSlot(slot.id)}
                              aria-label="Удалить урок из расписания"
                              className="flex h-11 w-11 items-center justify-center rounded-xl text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenAddTask(slot.subjectId)}
                                className="min-h-[40px] rounded-xl border border-white/10 bg-[#202024] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] hover:text-white whitespace-nowrap"
                              >
                                + ДЗ
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenAddGrade(slot.subjectId)}
                                className="min-h-[40px] rounded-xl border border-white/10 bg-[#202024] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] hover:text-white whitespace-nowrap"
                              >
                                + Оценка
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {subjTasks.length > 0 && (
                      <div className="mt-3 ml-[58px] space-y-1.5 border-t border-white/[0.06] pt-2.5">
                        {subjTasks.map((t) => {
                          const comp = t.completions[targetStudentId];
                          const done = isParent
                            ? Boolean(comp?.parentConfirmed)
                            : Boolean(comp?.studentDone);

                          return isTeacher ? (
                            <div key={t.id} className="py-1 text-xs sm:text-sm text-zinc-300">
                              ДЗ: {t.title}
                            </div>
                          ) : (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => onToggleCompletion(t.id)}
                              className="flex w-full items-start gap-2.5 text-left py-1 group"
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                  done
                                    ? 'border-emerald-400 bg-emerald-400 text-[#0D0D0F]'
                                    : 'border-zinc-600 group-hover:border-zinc-400'
                                }`}
                              >
                                {done &&
                                  (isParent ? (
                                    <CheckCheck className="h-3 w-3 stroke-[2.5]" />
                                  ) : (
                                    <Check className="h-3 w-3 stroke-[2.5]" />
                                  ))}
                              </span>
                              <span
                                className={`text-xs sm:text-sm leading-snug ${
                                  done ? 'line-through text-zinc-500' : 'text-zinc-300'
                                }`}
                              >
                                {t.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-[#F4F4F6]">Нагрузка на неделе</h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Количество предметов по дням недели
          </p>

          <div className="mt-4 space-y-2.5">
            {weekCounts.map((item) => {
              const isCurrent = item.day === effectiveDow;
              const widthPct = Math.min(100, Math.round((item.count / 7) * 100));
              return (
                <div key={item.day} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={isCurrent ? 'font-semibold text-white' : 'text-zinc-400'}>
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums text-zinc-300">
                      {item.count} {pluralizeRu(item.count, 'урок', 'урока', 'уроков')}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#242429]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isCurrent ? 'bg-[#F4F4F6]' : 'bg-zinc-600'
                      }`}
                      style={{width: `${widthPct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
