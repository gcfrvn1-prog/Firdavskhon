import React, {useState} from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  GradeEntry,
  HomeworkTask,
  ScheduleSlot,
  StudentSummary,
  Subject,
  UserAccount,
} from '../types';
import {getDayOfWeek1to7, getFullDayName, getTodayISO, pluralizeRu} from '../utils/date';
import {getGradeTextColor} from '../utils/grades';
import {WeekDayStrip} from './WeekDayStrip';

type TaskFilter = 'all' | 'pending' | 'completed';

interface TasksViewProps {
  user: UserAccount;
  students: StudentSummary[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  tasks: HomeworkTask[];
  subjects: Subject[];
  schedule: ScheduleSlot[];
  grades: GradeEntry[];
  onToggleCompletion: (taskId: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenAddTask: (subjectId?: string) => void;
  onOpenEditTask: (task: HomeworkTask) => void;
  onOpenAddGrade: (subjectId?: string) => void;
  onGoToSchedule: () => void;
  onGoToGrades: () => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  user,
  students,
  selectedDate,
  onSelectDate,
  tasks,
  subjects,
  schedule,
  grades,
  onToggleCompletion,
  onDeleteTask,
  onOpenAddTask,
  onOpenEditTask,
  onOpenAddGrade,
  onGoToSchedule,
  onGoToGrades,
}) => {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [expandedTaskStudentsId, setExpandedTaskStudentsId] = useState<string | null>(null);

  const isTeacher = user.role === 'teacher';
  const isParent = user.role === 'parent';
  const targetStudentId = user.studentId ?? user.id;

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const dayTasks = tasks.filter((t) => t.date === selectedDate);

  const isTaskCompletedForCurrentUser = (t: HomeworkTask): boolean => {
    if (isTeacher) {
      if (students.length === 0) return false;
      return students.every((st) => t.completions[st.id]?.parentConfirmed);
    }
    const comp = t.completions[targetStudentId];
    return isParent ? Boolean(comp?.parentConfirmed) : Boolean(comp?.studentDone);
  };

  const completedCount = dayTasks.filter(isTaskCompletedForCurrentUser).length;
  const pendingCount = dayTasks.length - completedCount;
  const progress = dayTasks.length > 0 ? Math.round((completedCount / dayTasks.length) * 100) : 0;

  const dow = getDayOfWeek1to7(selectedDate);
  const dayLessons = schedule
    .filter((s) => s.dayOfWeek === dow)
    .sort((a, b) => a.lessonNumber - b.lessonNumber);

  const filteredTasks = dayTasks
    .filter((t) => {
      const done = isTaskCompletedForCurrentUser(t);
      if (filter === 'pending') return !done;
      if (filter === 'completed') return done;
      return true;
    })
    .sort((a, b) => {
      const aDone = isTaskCompletedForCurrentUser(a);
      const bDone = isTaskCompletedForCurrentUser(b);
      if (aDone !== bDone) return aDone ? 1 : -1;
      if (a.important !== b.important) return a.important ? -1 : 1;
      return 0;
    });

  const todayISO = getTodayISO();
  const todayGrades = grades.filter(
    (g) => g.date === todayISO && (isTeacher || g.studentId === targetStudentId),
  );

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progress / 100) * circumference;

  const activeChild = students.find((s) => s.id === targetStudentId);

  return (
    <div className="space-y-6">
      <WeekDayStrip
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        tasks={tasks}
        role={user.role}
        studentId={targetStudentId}
      />

      {/* Mobile Today's Grades Quick Strip so parents/students immediately see today's scores */}
      {!isTeacher && todayGrades.length > 0 && (
        <div className="lg:hidden rounded-2xl border border-white/[0.08] bg-[#17171A] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-300">Оценки за сегодня</span>
            <button
              type="button"
              onClick={onGoToGrades}
              className="text-xs font-medium text-zinc-400 hover:text-white"
            >
              Все баллы
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-3">
            {todayGrades.map((g) => {
              const subj = subjectMap[g.subjectId];
              return (
                <div
                  key={g.id}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#121215] px-3 py-1.5"
                >
                  <span className="text-xs text-zinc-300">{subj?.name ?? 'Предмет'}</span>
                  <span
                    className={`font-mono text-base font-bold tabular-nums ${getGradeTextColor(
                      g.value,
                    )}`}
                  >
                    {g.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main homework column */}
        <div className="lg:col-span-7 space-y-4">
          {/* Summary header */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={radius}
                    fill="none"
                    stroke="#F4F4F6"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>
                <span className="absolute font-mono text-[11px] font-semibold tabular-nums text-[#F4F4F6]">
                  {progress}%
                </span>
              </div>

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-semibold text-[#F4F4F6] truncate">
                  {getFullDayName(selectedDate)}
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-zinc-400 tabular-nums">
                  {isTeacher ? (
                    <>
                      Задано классу {user.className}: {dayTasks.length}{' '}
                      {pluralizeRu(dayTasks.length, 'задание', 'задания', 'заданий')}
                    </>
                  ) : isParent ? (
                    dayTasks.length === 0 ? (
                      `У ${activeChild?.name ?? 'ученика'} заданий нет`
                    ) : pendingCount === 0 ? (
                      `Все ${dayTasks.length} задания подтверждены вами`
                    ) : (
                      `Нужно проверить: ${pendingCount} из ${dayTasks.length}`
                    )
                  ) : dayTasks.length === 0 ? (
                    'Домашних заданий нет'
                  ) : pendingCount === 0 ? (
                    `Все ${dayTasks.length} ${pluralizeRu(dayTasks.length, 'задача выполнена', 'задачи выполнены', 'задач выполнено')}`
                  ) : (
                    <>
                      Осталось {pendingCount}{' '}
                      {pluralizeRu(pendingCount, 'задача', 'задачи', 'задач')}
                      <span aria-hidden="true" className="mx-1.5 text-zinc-600">
                        ·
                      </span>
                      Сделано {completedCount} из {dayTasks.length}
                    </>
                  )}
                </p>
              </div>
            </div>

            {isTeacher && (
              <button
                type="button"
                onClick={() => onOpenAddTask()}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F4F4F6] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Задать ДЗ</span>
              </button>
            )}
          </div>

          {/* Interactive filter tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#17171A] p-1">
              {(
                [
                  {key: 'all', label: `Все (${dayTasks.length})`},
                  {
                    key: 'pending',
                    label: isParent ? `Не проверено (${pendingCount})` : `Осталось (${pendingCount})`,
                  },
                  {
                    key: 'completed',
                    label: isParent ? `Проверено (${completedCount})` : `Сделано (${completedCount})`,
                  },
                ] as {key: TaskFilter; label: string}[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                    filter === tab.key
                      ? 'bg-[#28282E] text-[#F4F4F6]'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Task list */}
          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] px-5 py-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                {dayTasks.length === 0
                  ? 'На этот день учительница ещё не добавила заданий'
                  : filter === 'pending'
                    ? isParent
                      ? 'Все домашние задания подтверждены'
                      : 'Все задания на этот день уже выполнены'
                    : 'Подходящих заданий пока нет'}
              </p>
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => onOpenAddTask()}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F4F4F6] px-4 py-2 text-xs font-semibold text-[#0D0D0F] hover:bg-white"
                >
                  <Plus className="h-4 w-4" />
                  Задать домашнюю работу
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17171A]">
              {filteredTasks.map((task) => {
                const subj = subjectMap[task.subjectId];
                const myComp = task.completions[targetStudentId];
                const studentDone = Boolean(myComp?.studentDone);
                const parentConfirmed = Boolean(myComp?.parentConfirmed);

                const confirmedCount = students.filter(
                  (st) => task.completions[st.id]?.parentConfirmed,
                ).length;
                const doneByStudentCount = students.filter(
                  (st) =>
                    task.completions[st.id]?.studentDone ||
                    task.completions[st.id]?.parentConfirmed,
                ).length;

                const isExpanded = expandedTaskStudentsId === task.id;

                return (
                  <div key={task.id} className="p-3.5 sm:p-4">
                    <div className="flex items-start gap-3">
                      {!isTeacher && (
                        <button
                          type="button"
                          onClick={() => onToggleCompletion(task.id)}
                          aria-label={
                            isParent
                              ? parentConfirmed
                                ? 'Снять галочку родителя'
                                : 'Подтвердить выполнение галочкой'
                              : studentDone
                                ? 'Отметить невыполненным'
                                : 'Отметить выполненным'
                          }
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-white/[0.05] active:scale-95"
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                              (isParent ? parentConfirmed : studentDone)
                                ? 'border-emerald-400 bg-emerald-400 text-[#0D0D0F]'
                                : 'border-zinc-500 bg-transparent text-transparent hover:border-zinc-300'
                            }`}
                          >
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </span>
                        </button>
                      )}

                      <div className="min-w-0 flex-1 py-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-semibold text-zinc-200">
                            {subj?.name ?? 'Предмет'}
                          </span>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span className="text-zinc-500">задала {task.assignedBy}</span>
                          {task.important && (
                            <>
                              <span aria-hidden="true" className="text-zinc-600">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1 font-medium text-amber-400">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Важно
                              </span>
                            </>
                          )}
                        </div>

                        <p
                          className={`mt-1 text-sm sm:text-[15px] leading-snug ${
                            (!isTeacher && (isParent ? parentConfirmed : studentDone))
                              ? 'line-through text-zinc-500'
                              : 'text-[#F4F4F6]'
                          }`}
                        >
                          {task.title}
                        </p>

                        {task.note && (
                          <p className="mt-1 text-xs text-zinc-500">{task.note}</p>
                        )}

                        {/* Role-specific status footer */}
                        {!isTeacher ? (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-x-2 text-xs">
                              {parentConfirmed ? (
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                                  <CheckCheck className="h-3.5 w-3.5" />
                                  Проверено родителем
                                  {myComp?.parentName ? ` (${myComp.parentName})` : ''}
                                </span>
                              ) : studentDone ? (
                                <span className="text-zinc-300">
                                  Ученик выполнил · ожидает галочки родителя
                                </span>
                              ) : (
                                <span className="text-zinc-500">Ещё не выполнено</span>
                              )}
                            </div>

                            {isParent && (
                              <button
                                type="button"
                                onClick={() => onToggleCompletion(task.id)}
                                className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                                  parentConfirmed
                                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
                                    : 'border-white/15 bg-[#242429] text-[#F4F4F6] hover:bg-[#2E2E35]'
                                }`}
                              >
                                {parentConfirmed ? 'Галочка поставлена ✓' : 'Поставить галочку'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTaskStudentsId(isExpanded ? null : task.id)
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#202024] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] tabular-nums"
                            >
                              <Users className="h-3.5 w-3.5 text-zinc-400" />
                              <span>
                                Подтвердили родители: {confirmedCount} из {students.length} (сделали {doneByStudentCount})
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {isTeacher && (
                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenEditTask(task)}
                            aria-label="Редактировать задание"
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-[#242429] hover:text-zinc-200"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label="Удалить задание"
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Teacher's student completion checklist */}
                    {isTeacher && isExpanded && (
                      <div className="mt-3 divide-y divide-white/[0.05] rounded-xl border border-white/[0.07] bg-[#121215]">
                        {students.map((st) => {
                          const stComp = task.completions[st.id];
                          const isConfirmed = Boolean(stComp?.parentConfirmed);
                          const isStudentDone = Boolean(stComp?.studentDone);

                          return (
                            <div
                              key={st.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-[#F4F4F6] truncate">
                                  {st.name}
                                </div>
                                {st.parentName && (
                                  <div className="text-[11px] text-zinc-500 truncate">
                                    Родитель: {st.parentName}
                                  </div>
                                )}
                              </div>

                              <div className="shrink-0 text-right">
                                {isConfirmed ? (
                                  <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    Родитель проверил
                                  </span>
                                ) : isStudentDone ? (
                                  <span className="text-zinc-300">
                                    Ученик отметил · без подписи
                                  </span>
                                ) : (
                                  <span className="text-zinc-500">Не выполнено</span>
                                )}
                              </div>
                            </div>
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

        {/* Right column: Today's grades + Subjects of the day */}
        <div className="lg:col-span-5 space-y-4">
          {/* Today's grades card (Visible immediately to parents/students & teacher) */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F4F6]">
                  Оценки за сегодня
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                  {todayGrades.length > 0
                    ? `Выставлено учительницей: ${todayGrades.length}`
                    : 'Сегодня оценки ещё не выставлены'}
                </p>
              </div>
              {isTeacher ? (
                <button
                  type="button"
                  onClick={() => onOpenAddGrade()}
                  className="min-h-[36px] rounded-lg border border-white/12 bg-[#202024] px-3 text-xs font-medium text-zinc-200 hover:bg-[#2A2A30] hover:text-white whitespace-nowrap"
                >
                  + Оценка
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToGrades}
                  className="min-h-[36px] rounded-lg px-2.5 text-xs font-medium text-zinc-300 hover:bg-[#242429] hover:text-white whitespace-nowrap"
                >
                  Все оценки
                </button>
              )}
            </div>

            {todayGrades.length > 0 && (
              <div className="mt-3 divide-y divide-white/[0.06]">
                {todayGrades.slice(0, 5).map((g) => {
                  const subj = subjectMap[g.subjectId];
                  const stu = students.find((s) => s.id === g.studentId);
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F4F4F6] truncate">
                          {subj?.name ?? 'Предмет'}
                          {isTeacher && stu ? ` · ${stu.name}` : ''}
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          {g.workType}
                          {g.comment ? ` · ${g.comment}` : ''}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-xl font-bold tabular-nums shrink-0 ${getGradeTextColor(
                          g.value,
                        )}`}
                      >
                        {g.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Subjects for selected day */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F4F6]">
                  Предметы на {getFullDayName(selectedDate).toLowerCase()}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                  {dayLessons.length > 0
                    ? `${dayLessons.length} ${pluralizeRu(dayLessons.length, 'урок', 'урока', 'уроков')} по расписанию`
                    : 'Выходной или уроки не указаны'}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToSchedule}
                className="min-h-[36px] rounded-lg px-2.5 text-xs font-medium text-zinc-300 hover:bg-[#242429] hover:text-white whitespace-nowrap"
              >
                Открыть всё
              </button>
            </div>

            {dayLessons.length > 0 && (
              <div className="mt-3 divide-y divide-white/[0.06]">
                {dayLessons.map((slot) => {
                  const subj = subjectMap[slot.subjectId];
                  const subjTasks = dayTasks.filter((t) => t.subjectId === slot.subjectId);

                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs text-zinc-500 tabular-nums w-5 shrink-0">
                          {String(slot.lessonNumber).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F4F4F6] truncate">
                            {subj?.name ?? 'Предмет'}
                          </div>
                          <div className="text-xs text-zinc-500 font-mono tabular-nums">
                            {slot.startTime}–{slot.endTime}
                            {slot.room ? ` · каб. ${slot.room}` : ''}
                          </div>
                        </div>
                      </div>

                      {isTeacher ? (
                        <button
                          type="button"
                          onClick={() => onOpenAddTask(slot.subjectId)}
                          className="min-h-[36px] rounded-lg border border-white/10 bg-[#202024] px-2.5 text-xs font-medium text-zinc-300 hover:bg-[#2A2A30] hover:text-white whitespace-nowrap shrink-0"
                        >
                          + ДЗ
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-500 tabular-nums whitespace-nowrap shrink-0">
                          {subjTasks.length > 0 ? `${subjTasks.length} дз` : 'нет дз'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
