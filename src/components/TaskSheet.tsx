import React, {useEffect, useState} from 'react';
import {AlertCircle, X} from 'lucide-react';
import {HomeworkTask, ScheduleSlot, Subject} from '../types';
import {getDayOfWeek1to7} from '../utils/date';

interface TaskSheetProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  schedule: ScheduleSlot[];
  defaultDate: string;
  defaultSubjectId?: string;
  editingTask?: HomeworkTask | null;
  onSave: (data: {
    subjectId: string;
    date: string;
    title: string;
    note?: string;
    important: boolean;
  }) => void;
}

export const TaskSheet: React.FC<TaskSheetProps> = ({
  open,
  onClose,
  subjects,
  schedule,
  defaultDate,
  defaultSubjectId,
  editingTask,
  onSave,
}) => {
  const [subjectId, setSubjectId] = useState(defaultSubjectId ?? subjects[0]?.id ?? '');
  const [date, setDate] = useState(defaultDate);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [important, setImportant] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setSubjectId(editingTask.subjectId);
      setDate(editingTask.date);
      setTitle(editingTask.title);
      setNote(editingTask.note ?? '');
      setImportant(editingTask.important);
    } else {
      const dow = getDayOfWeek1to7(defaultDate);
      const daySlots = schedule.filter((s) => s.dayOfWeek === dow);
      const fallbackSubj = daySlots[0]?.subjectId ?? subjects[0]?.id ?? '';
      setSubjectId(defaultSubjectId ?? fallbackSubj);
      setDate(defaultDate);
      setTitle('');
      setNote('');
      setImportant(false);
    }
  }, [open, editingTask, defaultDate, defaultSubjectId, schedule, subjects]);

  if (!open) return null;

  const dow = getDayOfWeek1to7(date);
  const daySubjectIds = Array.from(
    new Set(
      schedule
        .filter((s) => s.dayOfWeek === dow)
        .sort((a, b) => a.lessonNumber - b.lessonNumber)
        .map((s) => s.subjectId),
    ),
  );
  const quickSubjects = daySubjectIds
    .map((id) => subjects.find((s) => s.id === id))
    .filter((s): s is Subject => Boolean(s));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId) return;
    onSave({
      subjectId,
      date,
      title: title.trim(),
      note: note.trim() || undefined,
      important,
    });
    onClose();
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
          <h2 className="text-lg font-semibold text-[#F4F4F6]">
            {editingTask ? 'Редактировать задание' : 'Новое домашнее задание'}
          </h2>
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
          {quickSubjects.length > 0 && (
            <div>
              <span className="block text-xs font-medium text-zinc-400 mb-2">
                Уроки выбранного дня
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickSubjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSubjectId(s.id)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      subjectId === s.id
                        ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                        : 'border-white/10 bg-[#202024] text-zinc-300 hover:text-white'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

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
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">На какую дату</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 font-mono text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">
              Что нужно сделать
            </span>
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: § 14 читать, упр. 205–207"
              rows={3}
              required
              autoFocus
              className="w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">
              Заметка (необязательно)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Тетрадь, атлас, сдать на проверку..."
              className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => setImportant((v) => !v)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
              important
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                : 'border-white/10 bg-[#0D0D0F] text-zinc-300 hover:bg-[#202024]'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className={`h-4 w-4 ${important ? 'text-amber-400' : 'text-zinc-500'}`} />
              Важное задание (контрольная / проверка)
            </span>
            <span className="font-mono text-xs">{important ? 'Да' : 'Нет'}</span>
          </button>

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-12 flex-1 rounded-xl border border-white/12 bg-[#202024] text-sm font-medium text-zinc-200 hover:bg-[#2A2A30]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="h-12 flex-[2] rounded-xl bg-[#F4F4F6] text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white disabled:opacity-40"
            >
              {editingTask ? 'Сохранить' : 'Добавить задание'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
