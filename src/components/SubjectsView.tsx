import React, {useState} from 'react';
import {LogOut, Plus, RotateCcw, Smartphone, Trash2, User} from 'lucide-react';
import {GradeEntry, HomeworkTask, StudentSummary, Subject, UserAccount} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface SubjectsViewProps {
  user: UserAccount;
  students: StudentSummary[];
  subjects: Subject[];
  tasks: HomeworkTask[];
  grades: GradeEntry[];
  onAddSubject: (subject: {name: string; defaultRoom?: string; teacher?: string}) => Promise<void>;
  onDeleteSubject: (id: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
  onLogout: () => Promise<void>;
}

const ROLE_LABELS: Record<UserAccount['role'], string> = {
  student: 'Школьник',
  parent: 'Родитель',
  teacher: 'Учительница',
};

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  user,
  students,
  subjects,
  tasks,
  grades,
  onAddSubject,
  onDeleteSubject,
  onResetDemo,
  onLogout,
}) => {
  const [name, setName] = useState('');
  const [room, setRoom] = useState('');
  const [teacher, setTeacher] = useState('');
  const [confirmDeleteSubjId, setConfirmDeleteSubjId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const isTeacher = user.role === 'teacher';
  const linkedChild = students.find((s) => s.id === (user.studentId ?? user.id));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAddSubject({
      name: name.trim(),
      defaultRoom: room.trim() || undefined,
      teacher: teacher.trim() || undefined,
    });
    setName('');
    setRoom('');
    setTeacher('');
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDemo();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left column: Subjects list */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5">
          <h1 className="text-base sm:text-lg font-semibold text-[#F4F4F6]">
            Все школьные предметы ({subjects.length})
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">
            {isTeacher
              ? 'Добавляйте или удаляйте предметы класса — они сразу появятся в дневнике каждого ученика.'
              : 'Полный список предметов класса с преподавателями, кабинетами и количеством заданий.'}
          </p>

          {isTeacher && (
            <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Название предмета"
                required
                className="sm:col-span-5 h-11 rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
              />
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Кабинет"
                className="sm:col-span-3 h-11 rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
              />
              <input
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Учитель"
                className="sm:col-span-4 h-11 rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!name.trim()}
                className="sm:col-span-12 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F4F4F6] text-xs sm:text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                Добавить предмет
              </button>
            </form>
          )}
        </div>

        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17171A]">
          {subjects.map((s) => {
            const tCount = tasks.filter((t) => t.subjectId === s.id).length;
            const gCount = grades.filter((g) => g.subjectId === s.id).length;
            const isConfirming = confirmDeleteSubjId === s.id;

            return (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#F4F4F6] truncate">
                    {s.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 tabular-nums">
                    {s.defaultRoom && <span>каб. {s.defaultRoom}</span>}
                    {s.teacher && (
                      <>
                        {s.defaultRoom && <span aria-hidden="true">·</span>}
                        <span>{s.teacher}</span>
                      </>
                    )}
                    {(s.defaultRoom || s.teacher) && <span aria-hidden="true">·</span>}
                    <span>{tCount} дз</span>
                    <span aria-hidden="true">·</span>
                    <span>{gCount} оценок</span>
                  </div>
                </div>

                {isTeacher &&
                  (isConfirming ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteSubject(s.id);
                          setConfirmDeleteSubjId(null);
                        }}
                        className="min-h-[38px] rounded-lg bg-rose-500/20 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/30"
                      >
                        Удалить
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSubjId(null)}
                        className="min-h-[38px] rounded-lg bg-[#242429] px-3 text-xs text-zinc-300"
                      >
                        Отмена
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSubjId(s.id)}
                      aria-label={`Удалить предмет ${s.name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: Personal Cabinet + PWA + Data */}
      <div className="lg:col-span-5 space-y-4">
        {/* Account Cabinet Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#202024] text-zinc-200">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-zinc-400">
                {ROLE_LABELS[user.role]} · {user.className} класс
              </div>
              <div className="mt-0.5 text-base font-semibold text-[#F4F4F6] truncate">
                {user.name}
              </div>
              <div className="mt-0.5 text-xs text-zinc-500 font-mono">
                логин: {user.login}
              </div>
              {user.role === 'parent' && linkedChild && (
                <div className="mt-1 text-xs text-zinc-300">
                  Ученик: {linkedChild.name}
                </div>
              )}
              {user.role === 'student' && linkedChild?.parentName && (
                <div className="mt-1 text-xs text-zinc-300">
                  Родитель: {linkedChild.parentName}
                </div>
              )}
              {isTeacher && (
                <div className="mt-1 text-xs text-zinc-300">
                  Учеников в классе: {students.length}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#202024] px-4 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Выйти / сменить роль
          </button>
        </div>

        {/* PWA Install */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#202024] text-zinc-200">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F6]">
                Приложение на телефон (PWA)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Установите дневник на главный экран смартфона для быстрого доступа к заданиям и оценкам.
              </p>
            </div>
          </div>

          <PWAInstallButton />
        </div>

        {/* Demo Reset */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#F4F4F6]">Демо-данные класса</h2>
          <p className="text-xs leading-relaxed text-zinc-400">
            Все изменения синхронизируются между кабинетами школьника, родителей и учительницы.
          </p>
          <button
            type="button"
            disabled={resetting}
            onClick={handleReset}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#202024] px-4 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {resetting ? 'Восстанавливаем...' : 'Восстановить исходный пример 7А'}
          </button>
        </div>
      </div>
    </div>
  );
};
