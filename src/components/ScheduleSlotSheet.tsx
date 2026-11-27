import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {Subject} from '../types';
import {getFullDayNameByNumber} from '../utils/date';

const DEFAULT_BELL_TIMES: Record<number, {start: string; end: string}> = {
  1: {start: '08:30', end: '09:15'},
  2: {start: '09:25', end: '10:10'},
  3: {start: '10:30', end: '11:15'},
  4: {start: '11:35', end: '12:20'},
  5: {start: '12:35', end: '13:20'},
  6: {start: '13:30', end: '14:15'},
  7: {start: '14:25', end: '15:10'},
  8: {start: '15:20', end: '16:05'},
};

interface ScheduleSlotSheetProps {
  open: boolean;
  onClose: () => void;
  dayOfWeek: number;
  nextLessonNumber: number;
  subjects: Subject[];
  onSave: (slot: {
    dayOfWeek: number;
    lessonNumber: number;
    subjectId: string;
    startTime: string;
    endTime: string;
    room?: string;
  }) => void;
}

export const ScheduleSlotSheet: React.FC<ScheduleSlotSheetProps> = ({
  open,
  onClose,
  dayOfWeek,
  nextLessonNumber,
  subjects,
  onSave,
}) => {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [lessonNumber, setLessonNumber] = useState(nextLessonNumber);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('09:15');
  const [room, setRoom] = useState('');

  useEffect(() => {
    if (!open) return;
    const initialSubj = subjects[0];
    setSubjectId(initialSubj?.id ?? '');
    setLessonNumber(nextLessonNumber);
    const bell = DEFAULT_BELL_TIMES[nextLessonNumber] ?? {start: '14:25', end: '15:10'};
    setStartTime(bell.start);
    setEndTime(bell.end);
    setRoom(initialSubj?.defaultRoom ?? '');
  }, [open, nextLessonNumber, subjects]);

  if (!open) return null;

  const handleSubjectChange = (id: string) => {
    setSubjectId(id);
    const found = subjects.find((s) => s.id === id);
    if (found?.defaultRoom) {
      setRoom(found.defaultRoom);
    }
  };

  const handleLessonNumChange = (num: number) => {
    setLessonNumber(num);
    const bell = DEFAULT_BELL_TIMES[num];
    if (bell) {
      setStartTime(bell.start);
      setEndTime(bell.end);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) return;
    onSave({
      dayOfWeek,
      lessonNumber,
      subjectId,
      startTime,
      endTime,
      room: room.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#17171A] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-zinc-700 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#F4F4F6]">
            Добавить урок · {getFullDayNameByNumber(dayOfWeek)}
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Предмет</span>
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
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
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Номер урока</span>
              <select
                value={lessonNumber}
                onChange={(e) => handleLessonNumChange(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 font-mono text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} урок
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Начало</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 font-mono text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Конец</span>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 font-mono text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-400 mb-1.5">Кабинет</span>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="204"
                className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
              />
            </label>
          </div>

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
              className="h-12 flex-[2] rounded-xl bg-[#F4F4F6] text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white"
            >
              Добавить в расписание
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
