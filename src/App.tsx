import {useState} from 'react';
import {Award, BookOpen, CalendarDays, CheckSquare, LogOut, Plus} from 'lucide-react';
import {GradeSheet} from './components/GradeSheet';
import {GradesView} from './components/GradesView';
import {LoginScreen} from './components/LoginScreen';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ScheduleSlotSheet} from './components/ScheduleSlotSheet';
import {ScheduleView} from './components/ScheduleView';
import {SubjectsView} from './components/SubjectsView';
import {TaskSheet} from './components/TaskSheet';
import {TasksView} from './components/TasksView';
import {useDiaryStore} from './hooks/useDiaryStore';
import {ActiveTab, HomeworkTask, UserRole} from './types';
import {addDays, getDayOfWeek1to7, getTodayISO} from './utils/date';

function getInitialSchoolDate(): string {
  const today = getTodayISO();
  return getDayOfWeek1to7(today) === 7 ? addDays(today, 1) : today;
}

const ROLE_SHORT_LABEL: Record<UserRole, string> = {
  student: 'Ученик',
  parent: 'Родитель',
  teacher: 'Учительница',
};

export default function App() {
  const {
    diary,
    loading,
    actionError,
    clearActionError,
    login,
    register,
    logout,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompletion,
    addGrade,
    deleteGrade,
    addScheduleSlot,
    deleteScheduleSlot,
    addSubject,
    deleteSubject,
    resetDemoData,
  } = useDiaryStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('tasks');
  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialSchoolDate());

  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [taskDefaultSubjectId, setTaskDefaultSubjectId] = useState<string | undefined>(undefined);
  const [editingTask, setEditingTask] = useState<HomeworkTask | null>(null);

  const [gradeSheetOpen, setGradeSheetOpen] = useState(false);
  const [gradeDefaultSubjectId, setGradeDefaultSubjectId] = useState<string | undefined>(undefined);
  const [gradeDefaultStudentId, setGradeDefaultStudentId] = useState<string | undefined>(undefined);

  const [slotSheetOpen, setSlotSheetOpen] = useState(false);
  const [slotSheetDay, setSlotSheetDay] = useState(1);
  const [slotSheetLessonNum, setSlotSheetLessonNum] = useState(1);

  const handleLogin = async (loginStr: string, password: string) => {
    const res = await login(loginStr, password);
    setActiveTab('tasks');
    return res;
  };

  const handleRegister = async (payload: Parameters<typeof register>[0]) => {
    const res = await register(payload);
    setActiveTab('tasks');
    return res;
  };

  const handleLogout = async () => {
    await logout();
    setActiveTab('tasks');
  };

  if (loading && !diary) {
    return (
      <div className="min-h-screen bg-[#0D0D0F] text-[#F4F4F6] flex items-center justify-center p-6">
        <div className="text-sm text-zinc-400">Загружаем школьный дневник...</div>
      </div>
    );
  }

  if (!diary) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} onRegister={handleRegister} />
        <OfflineIndicator />
      </>
    );
  }

  const {user, students, subjects, schedule, tasks, grades} = diary;
  const isTeacher = user.role === 'teacher';

  const openAddTask = (subjectId?: string) => {
    setEditingTask(null);
    setTaskDefaultSubjectId(subjectId);
    setTaskSheetOpen(true);
  };

  const openEditTask = (task: HomeworkTask) => {
    setEditingTask(task);
    setTaskDefaultSubjectId(task.subjectId);
    setTaskSheetOpen(true);
  };

  const openAddGrade = (subjectId?: string, studentId?: string) => {
    setGradeDefaultSubjectId(subjectId);
    setGradeDefaultStudentId(studentId);
    setGradeSheetOpen(true);
  };

  const openAddSlot = (dayOfWeek: number, nextLessonNumber: number) => {
    setSlotSheetDay(dayOfWeek);
    setSlotSheetLessonNum(nextLessonNumber);
    setSlotSheetOpen(true);
  };

  const handlePrimaryHeaderAction = () => {
    if (isTeacher) {
      if (activeTab === 'grades') {
        openAddGrade();
      } else {
        openAddTask();
      }
    } else {
      handleLogout();
    }
  };

  const navItems: {id: ActiveTab; label: string; mobileLabel: string; icon: typeof CheckSquare}[] = [
    {id: 'tasks', label: 'Задачи', mobileLabel: 'Задачи', icon: CheckSquare},
    {id: 'schedule', label: 'Предметы на день', mobileLabel: 'Уроки', icon: CalendarDays},
    {id: 'grades', label: 'Оценки', mobileLabel: 'Оценки', icon: Award},
    {id: 'subjects', label: 'Кабинет и предметы', mobileLabel: 'Кабинет', icon: BookOpen},
  ];

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F4F4F6] flex flex-col">
      {/* Desktop 3-Zone Top Bar */}
      <header className="hidden md:block border-b border-white/[0.08] bg-[#111113]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className="text-lg font-bold tracking-tight text-[#F4F4F6] whitespace-nowrap shrink-0"
          >
            Школьный дневник
          </button>

          <nav className="flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#F4F4F6] underline decoration-2 underline-offset-8'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {isTeacher ? (
              <button
                type="button"
                onClick={handlePrimaryHeaderAction}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F4F4F6] px-4 py-2 text-xs font-semibold text-[#0D0D0F] transition-colors hover:bg-white whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{activeTab === 'grades' ? 'Поставить оценку' : 'Задать ДЗ'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/12 bg-[#17171A] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#202024] whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Выйти</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile non-sticky compact header */}
      <header className="md:hidden border-b border-white/[0.08] bg-[#111113] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-[#F4F4F6] truncate">
              {user.name}
            </div>
            <div className="text-xs text-zinc-400 truncate">
              {ROLE_SHORT_LABEL[user.role]} · {user.className} класс
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Выйти из кабинета"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#17171A] text-zinc-300 hover:bg-[#202024]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Context strip on desktop showing active personal cabinet */}
      <div className="hidden md:block border-b border-white/[0.05] bg-[#0D0D0F]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-2.5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-200">{user.name}</span>
            <span aria-hidden="true">·</span>
            <span>{ROLE_SHORT_LABEL[user.role]}</span>
            <span aria-hidden="true">·</span>
            <span>{user.className} класс</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            Сменить пользователя
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7 pb-24 md:pb-10">
        {actionError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={clearActionError}
              className="shrink-0 text-xs font-medium text-rose-300 hover:text-white"
            >
              Скрыть
            </button>
          </div>
        )}
        {activeTab === 'tasks' && (
          <TasksView
            user={user}
            students={students}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            tasks={tasks}
            subjects={subjects}
            schedule={schedule}
            grades={grades}
            onToggleCompletion={toggleTaskCompletion}
            onDeleteTask={deleteTask}
            onOpenAddTask={openAddTask}
            onOpenEditTask={openEditTask}
            onOpenAddGrade={openAddGrade}
            onGoToSchedule={() => setActiveTab('schedule')}
            onGoToGrades={() => setActiveTab('grades')}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            user={user}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            schedule={schedule}
            subjects={subjects}
            tasks={tasks}
            grades={grades}
            onOpenAddTask={openAddTask}
            onOpenAddGrade={openAddGrade}
            onOpenAddSlot={openAddSlot}
            onDeleteSlot={deleteScheduleSlot}
            onToggleCompletion={toggleTaskCompletion}
          />
        )}

        {activeTab === 'grades' && (
          <GradesView
            user={user}
            students={students}
            subjects={subjects}
            grades={grades}
            onOpenAddGrade={openAddGrade}
            onDeleteGrade={deleteGrade}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsView
            user={user}
            students={students}
            subjects={subjects}
            tasks={tasks}
            grades={grades}
            onAddSubject={addSubject}
            onDeleteSubject={deleteSubject}
            onResetDemo={resetDemoData}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Основная навигация"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#111113]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#F4F4F6]' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals / Bottom Sheets (Teacher actions) */}
      <TaskSheet
        open={taskSheetOpen}
        onClose={() => {
          setTaskSheetOpen(false);
          setEditingTask(null);
        }}
        subjects={subjects}
        schedule={schedule}
        defaultDate={selectedDate}
        defaultSubjectId={taskDefaultSubjectId}
        editingTask={editingTask}
        onSave={async (data) => {
          if (editingTask) {
            await updateTask(editingTask.id, data);
          } else {
            await addTask(data);
          }
        }}
      />

      <GradeSheet
        open={gradeSheetOpen}
        onClose={() => setGradeSheetOpen(false)}
        students={students}
        subjects={subjects}
        defaultStudentId={gradeDefaultStudentId}
        defaultSubjectId={gradeDefaultSubjectId}
        onSave={addGrade}
      />

      <ScheduleSlotSheet
        open={slotSheetOpen}
        onClose={() => setSlotSheetOpen(false)}
        dayOfWeek={slotSheetDay}
        nextLessonNumber={slotSheetLessonNum}
        subjects={subjects}
        onSave={addScheduleSlot}
      />

      <OfflineIndicator />
    </div>
  );
}
