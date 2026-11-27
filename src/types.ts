export type GradeValue = 5 | 4 | 3 | 2;

export type WorkType =
  | 'Ответ на уроке'
  | 'Домашняя работа'
  | 'Контрольная'
  | 'Самостоятельная'
  | 'Тест'
  | 'Проект';

export type UserRole = 'student' | 'parent' | 'teacher';

export interface UserAccount {
  id: string;
  login: string;
  name: string;
  role: UserRole;
  className: string;
  studentId?: string; // for student (self) and parent (linked child)
}

export interface StudentSummary {
  id: string;
  name: string;
  className: string;
  parentName?: string;
}

export interface Subject {
  id: string;
  name: string;
  teacher?: string;
  defaultRoom?: string;
}

export interface ScheduleSlot {
  id: string;
  dayOfWeek: number; // 1 = Пн .. 6 = Сб
  lessonNumber: number;
  subjectId: string;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface HomeworkCompletion {
  studentId: string;
  studentDone: boolean;
  studentDoneAt?: string;
  parentConfirmed: boolean;
  parentName?: string;
  parentConfirmedAt?: string;
}

export interface HomeworkTask {
  id: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  title: string;
  note?: string;
  important: boolean;
  assignedBy: string;
  createdAt: string;
  completions: Record<string, HomeworkCompletion>;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  subjectId: string;
  value: GradeValue;
  date: string; // YYYY-MM-DD
  workType: WorkType;
  comment?: string;
  teacherName: string;
}

export type ActiveTab = 'tasks' | 'schedule' | 'grades' | 'subjects';

export interface DiaryPayload {
  user: UserAccount;
  students: StudentSummary[];
  subjects: Subject[];
  schedule: ScheduleSlot[];
  tasks: HomeworkTask[];
  grades: GradeEntry[];
}
