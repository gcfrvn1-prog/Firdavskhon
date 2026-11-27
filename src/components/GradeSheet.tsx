import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {GradeValue, StudentSummary, Subject, WorkType} from '../types';
import {getTodayISO} from '../utils/date';
import {getGradeTextColor} from '../utils/grades';

const WORK_TYPES: WorkType[] = [
  'Ответ на уроке',
  'Домашняя работа',
  'Контрольная',
  'Самостоятельная',
  'Тест',
  'Проект',
];

const GRADE_OPTIONS: {value: GradeValue; label: string}[] = [
  {value: 5, label: 'Отлично'},
  {value: 4, label: 'Хорошо'},
  {value: 3, label: 'Удовл.'},
  {value: 2, label: 'Неуд.'},
];

interface GradeSheetProps {
  open: boolean;
  onClose: () => void;
  students: StudentSummary[];
  subjects: Subject[];
  defaultStudentId?: string;
  defaultSubjectId?: string;
  onSave: (data: {
    studentId: string;
    subjectId: string;
    value: GradeValue;
    date: string;
    workType: WorkType;
    comment?: string;
  }) => Promise<void> | void;
}

export const GradeSheet: React.FC<GradeSheetProps> = ({
  open,
  onClose,
  students,
  subjects,
  defaultStudentId,
  defaultSubjectId,
  onSave,
}) => {
  const [studentId, setStudentId] = useState(defaultStudentId ?? students[0]?.id ?? '');
  const [subjectId, setSubjectId] = useState(defaultSubjectId ?? subjects[0]?.id ?? '');
  const [value, setValue] = useState<GradeValue>(5);
  const [workType, setWorkType] = useState<WorkType>('Ответ на уроке');
  const [date, setDate] = useState(getTodayISO());
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStudentId(defaultStudentId ?? students[0]?.id ?? '');
    setSubjectId(defaultSubjectId ?? subjects[0]?.id ?? '');
    setValue(5);
    setWorkType('Ответ на уроке');
    setDate(getTodayISO());
    setComment('');
  }, [open, defaultStudentId, defaultSubjectId, students, subjects]);

  if (!open) return null;

  const submitGrade = async (keepOpen: boolean) => {
    if (!subjectId || !studentId) return;
    setSaving(true);
    try {
      await onSave({
        studentId,
        subjectId,
        value,
        date,
        workType,
        comment: comment.trim() || undefined,
      });
      if (keepOpen) {
        const idx = students.findIndex((s) => s.id === studentId);
        const nextStu = students[(idx + 1) % students.length];
        if (nextStu) setStudentId(nextStu.id);
        setComment('');
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitGrade(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#17171A] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-700 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#F4F4F6]">Поставить оценку</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 hover:bg-[#202024] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">Ученик</span>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.className})
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-2">Оценка</span>
            <div className="grid grid-cols-4 gap-2">
              {GRADE_OPTIONS.map((opt) => {
                const active = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setValue(opt.value)}
                    className={`flex min-h-[60px] flex-col items-center justify-center rounded-xl border transition-colors active:scale-[0.97] ${
                      active
                        ? 'border-[#F4F4F6] bg-[#242429]'
                        : 'border-white/10 bg-[#0D0D0F] hover:bg-[#202024]'
                    }`}
                  >
                    <span
                      className={`font-mono text-2xl font-bold tabular-nums ${getGradeTextColor(
                        opt.value,
                      )}`}
                    >
                      {opt.value}
                    </span>
                    <span className="text-[11px] text-zinc-400">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Предмет</span>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Дата урока</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 font-mono text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-2">За что получена</span>
            <div className="flex flex-wrap gap-1.5">
              {WORK_TYPES.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => setWorkType(wt)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    workType === wt
                      ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                      : 'border-white/10 bg-[#0D0D0F] text-zinc-300 hover:bg-[#202024]'
                  }`}
                >
                  {wt}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">
              Комментарий для родителей (необязательно)
            </span>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Например: Отлично работал на уроке"
              className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
            />
          </label>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            {students.length > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitGrade(true)}
                className="h-12 flex-1 rounded-xl border border-white/12 bg-[#202024] px-3 text-xs sm:text-sm font-medium text-zinc-200 hover:bg-[#2A2A30] disabled:opacity-50 whitespace-nowrap"
              >
                Сохранить и ещё
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="h-12 flex-[1.5] rounded-xl bg-[#F4F4F6] px-4 text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white disabled:opacity-50"
            >
              {saving ? 'Сохраняем...' : 'Выставить оценку'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
