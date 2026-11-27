import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import type {
  GradeEntry,
  GradeValue,
  HomeworkCompletion,
  HomeworkTask,
  ScheduleSlot,
  StudentSummary,
  Subject,
  UserAccount,
  UserRole,
  WorkType,
} from './src/types.ts';

interface StoredUser extends UserAccount {
  passwordHash: string;
  salt: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  sessions: SessionRecord[];
  subjects: Subject[];
  schedule: ScheduleSlot[];
  tasks: HomeworkTask[];
  grades: GradeEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'school-db.json');

function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

function getDayOfWeek1to7(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 ? 7 : day;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function makeUser(
  id: string,
  login: string,
  name: string,
  role: UserRole,
  className: string,
  password: string,
  studentId?: string,
): StoredUser {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    id,
    login,
    name,
    role,
    className,
    studentId,
    salt,
    passwordHash: hashPassword(password, salt),
  };
}

function sanitizeUser(u: StoredUser): UserAccount {
  return {
    id: u.id,
    login: u.login,
    name: u.name,
    role: u.role,
    className: u.className,
    studentId: u.studentId,
  };
}

function createInitialDb(): DatabaseSchema {
  const today = toISODate(new Date());
  const todayDow = getDayOfWeek1to7(today);
  const activeDay = todayDow === 7 ? addDays(today, 1) : today;
  const nextDay = addDays(activeDay, todayDow === 6 ? 2 : 1);

  const users: StoredUser[] = [
    makeUser('stu-artem', 'artem', 'Артём Смирнов', 'student', '7А', '1234', 'stu-artem'),
    makeUser('par-artem', 'mama_artem', 'Елена Смирнова', 'parent', '7А', '1234', 'stu-artem'),
    makeUser('stu-sofia', 'sofia', 'София Кузнецова', 'student', '7А', '1234', 'stu-sofia'),
    makeUser('par-sofia', 'mama_sofia', 'Ольга Кузнецова', 'parent', '7А', '1234', 'stu-sofia'),
    makeUser('stu-maxim', 'maxim', 'Максим Волков', 'student', '7А', '1234', 'stu-maxim'),
    makeUser('par-maxim', 'papa_maxim', 'Андрей Волков', 'parent', '7А', '1234', 'stu-maxim'),
    makeUser('stu-darya', 'darya', 'Дарья Морозова', 'student', '7А', '1234', 'stu-darya'),
    makeUser('par-darya', 'mama_darya', 'Наталья Морозова', 'parent', '7А', '1234', 'stu-darya'),
    makeUser('tch-ivanova', 'teacher', 'Иванова Мария Сергеевна', 'teacher', '7А', '1234'),
  ];

  const subjects: Subject[] = [
    {id: 'alg', name: 'Алгебра', teacher: 'Иванова М. С.', defaultRoom: '204'},
    {id: 'geom', name: 'Геометрия', teacher: 'Иванова М. С.', defaultRoom: '204'},
    {id: 'rus', name: 'Русский язык', teacher: 'Соколова Е. А.', defaultRoom: '312'},
    {id: 'lit', name: 'Литература', teacher: 'Соколова Е. А.', defaultRoom: '312'},
    {id: 'eng', name: 'Английский язык', teacher: 'Волкова Н. В.', defaultRoom: '108'},
    {id: 'phys', name: 'Физика', teacher: 'Петров Д. И.', defaultRoom: '401'},
    {id: 'hist', name: 'История', teacher: 'Морозов А. К.', defaultRoom: '215'},
    {id: 'inf', name: 'Информатика', teacher: 'Кузнецов С. П.', defaultRoom: '305'},
    {id: 'bio', name: 'Биология', teacher: 'Орлова Т. Н.', defaultRoom: '209'},
    {id: 'chem', name: 'Химия', teacher: 'Белова О. Г.', defaultRoom: '407'},
    {id: 'geo', name: 'География', teacher: 'Лебедев В. М.', defaultRoom: '211'},
    {id: 'pe', name: 'Физкультура', teacher: 'Тихонов Р. А.', defaultRoom: 'Спортзал'},
  ];

  const lessonTimes = [
    {start: '08:30', end: '09:15'},
    {start: '09:25', end: '10:10'},
    {start: '10:30', end: '11:15'},
    {start: '11:35', end: '12:20'},
    {start: '12:35', end: '13:20'},
    {start: '13:30', end: '14:15'},
  ];

  const dayPlan: Record<number, string[]> = {
    1: ['alg', 'rus', 'eng', 'hist', 'phys', 'pe'],
    2: ['geom', 'lit', 'chem', 'bio', 'inf', 'geo'],
    3: ['rus', 'alg', 'eng', 'phys', 'hist', 'pe'],
    4: ['geom', 'lit', 'chem', 'eng', 'inf', 'bio'],
    5: ['alg', 'rus', 'phys', 'geo', 'hist', 'lit'],
    6: ['inf', 'eng', 'alg', 'pe'],
  };

  const roomMap = Object.fromEntries(subjects.map((s) => [s.id, s.defaultRoom]));
  const schedule: ScheduleSlot[] = Object.entries(dayPlan).flatMap(([dowStr, subjIds]) => {
    const dayOfWeek = Number(dowStr);
    return subjIds.map((subjectId, idx) => ({
      id: `sch-${dayOfWeek}-${idx + 1}`,
      dayOfWeek,
      lessonNumber: idx + 1,
      subjectId,
      startTime: lessonTimes[idx]?.start ?? '14:25',
      endTime: lessonTimes[idx]?.end ?? '15:10',
      room: roomMap[subjectId],
    }));
  });

  const activeDow = getDayOfWeek1to7(activeDay);
  const activeSubjects = dayPlan[activeDow] ?? dayPlan[1];
  const nextDow = getDayOfWeek1to7(nextDay);
  const nextSubjects = dayPlan[nextDow] ?? dayPlan[2];

  const sampleTaskText: Record<string, {title: string; note?: string; important?: boolean}> = {
    alg: {title: '№ 314 (а, б), № 316, повторить формулы', note: 'В рабочей тетради', important: true},
    geom: {title: '§ 24 читать, задачи № 182, 184', note: 'Сделать чертёж карандашом'},
    rus: {title: 'Упр. 148 письменно, выучить правило на стр. 92'},
    lit: {title: 'Прочитать главы 4–6, выписать 3 цитаты'},
    eng: {title: 'Workbook p. 42 ex. 1–3, слова модуля 4', important: true},
    phys: {title: '§ 19, ответить на вопросы 1–4 устно', note: 'Принести калькулятор'},
    hist: {title: '§ 15, заполнить таблицу реформ в тетради'},
    inf: {title: 'Доделать задачу на циклы и массивы'},
    bio: {title: '§ 18, зарисовать схему строения клетки'},
    chem: {title: 'Уравнения реакций: задания 2 и 4 на стр. 74', important: true},
    geo: {title: 'Контурная карта: отметить крупные реки'},
    pe: {title: 'Принести спортивную форму в зал'},
  };

  const tasks: HomeworkTask[] = [
    ...activeSubjects.slice(0, 4).map((subjId, idx) => {
      const completions: Record<string, HomeworkCompletion> = {
        'stu-sofia': {
          studentId: 'stu-sofia',
          studentDone: true,
          studentDoneAt: activeDay,
          parentConfirmed: true,
          parentName: 'Ольга Кузнецова',
          parentConfirmedAt: activeDay,
        },
        'stu-maxim': {
          studentId: 'stu-maxim',
          studentDone: idx < 3,
          studentDoneAt: idx < 3 ? activeDay : undefined,
          parentConfirmed: idx < 2,
          parentName: idx < 2 ? 'Андрей Волков' : undefined,
          parentConfirmedAt: idx < 2 ? activeDay : undefined,
        },
        'stu-artem': {
          studentId: 'stu-artem',
          studentDone: idx < 2,
          studentDoneAt: idx < 2 ? activeDay : undefined,
          parentConfirmed: idx === 0,
          parentName: idx === 0 ? 'Елена Смирнова' : undefined,
          parentConfirmedAt: idx === 0 ? activeDay : undefined,
        },
        'stu-darya': {
          studentId: 'stu-darya',
          studentDone: idx === 0,
          studentDoneAt: idx === 0 ? activeDay : undefined,
          parentConfirmed: false,
        },
      };

      return {
        id: `task-today-${idx + 1}`,
        subjectId: subjId,
        date: activeDay,
        title: sampleTaskText[subjId]?.title ?? 'Повторить материал урока',
        note: sampleTaskText[subjId]?.note,
        important: Boolean(sampleTaskText[subjId]?.important),
        assignedBy: 'Иванова М. С.',
        createdAt: activeDay,
        completions,
      };
    }),
    ...nextSubjects.slice(0, 2).map((subjId, idx) => ({
      id: `task-next-${idx + 1}`,
      subjectId: subjId,
      date: nextDay,
      title: sampleTaskText[subjId]?.title ?? 'Подготовиться к уроку',
      note: sampleTaskText[subjId]?.note,
      important: Boolean(sampleTaskText[subjId]?.important),
      assignedBy: 'Иванова М. С.',
      createdAt: activeDay,
      completions: {},
    })),
  ];

  const grades: GradeEntry[] = [
    // Оценки на сегодняшний день от учительницы
    {
      id: 'g-today-1',
      studentId: 'stu-artem',
      subjectId: activeSubjects[0] ?? 'alg',
      value: 5,
      date: today,
      workType: 'Ответ на уроке',
      comment: 'Отличное решение у доски',
      teacherName: 'Иванова М. С.',
    },
    {
      id: 'g-today-2',
      studentId: 'stu-artem',
      subjectId: activeSubjects[1] ?? 'rus',
      value: 4,
      date: today,
      workType: 'Самостоятельная',
      comment: 'Небольшая помарка в 3 задании',
      teacherName: 'Иванова М. С.',
    },
    {
      id: 'g-today-3',
      studentId: 'stu-sofia',
      subjectId: activeSubjects[0] ?? 'alg',
      value: 5,
      date: today,
      workType: 'Ответ на уроке',
      teacherName: 'Иванова М. С.',
    },
    {
      id: 'g-today-4',
      studentId: 'stu-maxim',
      subjectId: activeSubjects[0] ?? 'alg',
      value: 4,
      date: today,
      workType: 'Самостоятельная',
      teacherName: 'Иванова М. С.',
    },
    // Предыдущие оценки Артёма по разным предметам
    {id: 'g-a1', studentId: 'stu-artem', subjectId: 'alg', value: 5, date: addDays(today, -9), workType: 'Контрольная', teacherName: 'Иванова М. С.'},
    {id: 'g-a2', studentId: 'stu-artem', subjectId: 'alg', value: 4, date: addDays(today, -5), workType: 'Домашняя работа', teacherName: 'Иванова М. С.'},
    {id: 'g-a3', studentId: 'stu-artem', subjectId: 'alg', value: 5, date: addDays(today, -2), workType: 'Тест', teacherName: 'Иванова М. С.'},
    {id: 'g-a4', studentId: 'stu-artem', subjectId: 'rus', value: 5, date: addDays(today, -8), workType: 'Домашняя работа', teacherName: 'Соколова Е. А.'},
    {id: 'g-a5', studentId: 'stu-artem', subjectId: 'rus', value: 4, date: addDays(today, -4), workType: 'Тест', teacherName: 'Соколова Е. А.'},
    {id: 'g-a6', studentId: 'stu-artem', subjectId: 'eng', value: 5, date: addDays(today, -7), workType: 'Ответ на уроке', teacherName: 'Волкова Н. В.'},
    {id: 'g-a7', studentId: 'stu-artem', subjectId: 'eng', value: 5, date: addDays(today, -3), workType: 'Тест', teacherName: 'Волкова Н. В.'},
    {id: 'g-a8', studentId: 'stu-artem', subjectId: 'phys', value: 4, date: addDays(today, -10), workType: 'Ответ на уроке', teacherName: 'Петров Д. И.'},
    {id: 'g-a9', studentId: 'stu-artem', subjectId: 'phys', value: 3, date: addDays(today, -6), workType: 'Самостоятельная', teacherName: 'Петров Д. И.'},
    {id: 'g-a10', studentId: 'stu-artem', subjectId: 'phys', value: 5, date: addDays(today, -1), workType: 'Проект', teacherName: 'Петров Д. И.'},
    {id: 'g-a11', studentId: 'stu-artem', subjectId: 'geom', value: 4, date: addDays(today, -7), workType: 'Самостоятельная', teacherName: 'Иванова М. С.'},
    {id: 'g-a12', studentId: 'stu-artem', subjectId: 'geom', value: 5, date: addDays(today, -3), workType: 'Ответ на уроке', teacherName: 'Иванова М. С.'},
    {id: 'g-a13', studentId: 'stu-artem', subjectId: 'hist', value: 5, date: addDays(today, -6), workType: 'Ответ на уроке', teacherName: 'Морозов А. К.'},
    {id: 'g-a14', studentId: 'stu-artem', subjectId: 'inf', value: 5, date: addDays(today, -4), workType: 'Проект', teacherName: 'Кузнецов С. П.'},
    {id: 'g-a15', studentId: 'stu-artem', subjectId: 'chem', value: 4, date: addDays(today, -5), workType: 'Контрольная', teacherName: 'Белова О. Г.'},
    {id: 'g-a16', studentId: 'stu-artem', subjectId: 'bio', value: 5, date: addDays(today, -8), workType: 'Ответ на уроке', teacherName: 'Орлова Т. Н.'},
    {id: 'g-a17', studentId: 'stu-artem', subjectId: 'lit', value: 5, date: addDays(today, -4), workType: 'Ответ на уроке', teacherName: 'Соколова Е. А.'},
    {id: 'g-a18', studentId: 'stu-artem', subjectId: 'geo', value: 4, date: addDays(today, -5), workType: 'Домашняя работа', teacherName: 'Лебедев В. М.'},
    {id: 'g-a19', studentId: 'stu-artem', subjectId: 'pe', value: 5, date: addDays(today, -2), workType: 'Ответ на уроке', teacherName: 'Тихонов Р. А.'},
    // Оценки других учеников
    {id: 'g-s1', studentId: 'stu-sofia', subjectId: 'rus', value: 5, date: addDays(today, -4), workType: 'Тест', teacherName: 'Соколова Е. А.'},
    {id: 'g-d1', studentId: 'stu-darya', subjectId: 'alg', value: 4, date: addDays(today, -3), workType: 'Ответ на уроке', teacherName: 'Иванова М. С.'},
  ];

  return {
    users,
    sessions: [],
    subjects,
    schedule,
    tasks,
    grades,
  };
}

function loadDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (Array.isArray(parsed.users) && Array.isArray(parsed.subjects)) {
        return parsed;
      }
    }
  } catch {
    // Re-seed if unreadable
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(data: DatabaseSchema): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

let db = loadDb();

function getStudentSummaries(database: DatabaseSchema): StudentSummary[] {
  const parentsByStudent = new Map<string, string>();
  for (const u of database.users) {
    if (u.role === 'parent' && u.studentId) {
      parentsByStudent.set(u.studentId, u.name);
    }
  }
  return database.users
    .filter((u) => u.role === 'student')
    .map((u) => ({
      id: u.id,
      name: u.name,
      className: u.className,
      parentName: parentsByStudent.get(u.id),
    }));
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({error: 'Необходим вход в личный кабинет'});
    return;
  }
  const session = db.sessions.find((s) => s.token === token);
  if (!session) {
    res.status(401).json({error: 'Сессия устарела. Войдите снова.'});
    return;
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({error: 'Пользователь не найден'});
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'teacher') {
    res.status(403).json({error: 'Действие доступно только учительнице'});
    return;
  }
  next();
}

function buildDiaryForUser(user: StoredUser) {
  const allStudents = getStudentSummaries(db);

  if (user.role === 'teacher') {
    return {
      user: sanitizeUser(user),
      students: allStudents,
      subjects: db.subjects,
      schedule: db.schedule,
      tasks: db.tasks,
      grades: db.grades,
    };
  }

  const targetStudentId = user.studentId ?? user.id;
  const scopedStudents = allStudents.filter((s) => s.id === targetStudentId);
  const scopedTasks: HomeworkTask[] = db.tasks.map((t) => {
    const mine = t.completions[targetStudentId];
    return {
      ...t,
      completions: mine ? {[targetStudentId]: mine} : {},
    };
  });
  const scopedGrades = db.grades.filter((g) => g.studentId === targetStudentId);

  return {
    user: sanitizeUser(user),
    students: scopedStudents,
    subjects: db.subjects,
    schedule: db.schedule,
    tasks: scopedTasks,
    grades: scopedGrades,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/students/public', (_req, res) => {
    const list = db.users
      .filter((u) => u.role === 'student')
      .map((u) => ({
        id: u.id,
        name: u.name,
        className: u.className,
      }));
    res.json({students: list});
  });

  app.post('/api/auth/login', (req, res) => {
    const login = String(req.body?.login ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!login || !password) {
      res.status(400).json({error: 'Введите логин и пароль'});
      return;
    }

    const found = db.users.find((u) => u.login.toLowerCase() === login);
    if (!found || !verifyPassword(password, found.salt, found.passwordHash)) {
      res.status(401).json({error: 'Неверный логин или пароль'});
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.push({token, userId: found.id, createdAt: new Date().toISOString()});
    if (db.sessions.length > 100) {
      db.sessions = db.sessions.slice(-100);
    }
    saveDb(db);

    res.json({
      token,
      diary: buildDiaryForUser(found),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const login = String(req.body?.login ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const name = String(req.body?.name ?? '').trim();
    const role = (req.body?.role ?? 'student') as UserRole;
    const className = String(req.body?.className ?? '7А').trim() || '7А';
    const linkedStudentId = req.body?.studentId ? String(req.body.studentId) : undefined;
    const childName = req.body?.childName ? String(req.body.childName).trim() : undefined;

    if (!login || !password || !name) {
      res.status(400).json({error: 'Заполните имя, логин и пароль'});
      return;
    }
    if (role !== 'student' && role !== 'parent' && role !== 'teacher') {
      res.status(400).json({error: 'Некорректная роль'});
      return;
    }
    if (db.users.some((u) => u.login.toLowerCase() === login)) {
      res.status(409).json({
        error: `Логин «${login}» уже занят. Выберите другой логин или войдите во вкладке «Вход».`,
      });
      return;
    }

    const id = `${role === 'student' ? 'stu' : role === 'parent' ? 'par' : 'tch'}-${Date.now()}`;
    let studentId: string | undefined;
    if (role === 'student') {
      studentId = id;
    } else if (role === 'parent') {
      if (linkedStudentId && linkedStudentId !== '__new__') {
        const validStudent = db.users.find((u) => u.role === 'student' && u.id === linkedStudentId);
        studentId = validStudent?.id;
      }
      if (!studentId && childName) {
        const childId = `stu-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
        const childLogin = `${login}_child_${crypto.randomBytes(2).toString('hex')}`;
        const childUser = makeUser(childId, childLogin, childName, 'student', className, password, childId);
        db.users.push(childUser);
        studentId = childId;
      }
      if (!studentId) {
        studentId = db.users.find((u) => u.role === 'student')?.id;
      }
      if (!studentId) {
        res.status(400).json({error: 'Выберите ученика или укажите имя вашего ребёнка'});
        return;
      }
    }

    const created = makeUser(id, login, name, role, className, password, studentId);
    db.users.push(created);

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.push({token, userId: created.id, createdAt: new Date().toISOString()});
    saveDb(db);

    res.status(201).json({
      token,
      diary: buildDiaryForUser(created),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    db.sessions = db.sessions.filter((s) => s.token !== req.authToken);
    saveDb(db);
    res.json({ok: true});
  });

  app.get('/api/diary', requireAuth, (req: AuthedRequest, res) => {
    res.json(buildDiaryForUser(req.authUser!));
  });

  // Teacher posts homework task after lesson
  app.post('/api/tasks', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const subjectId = String(req.body?.subjectId ?? '');
    const date = String(req.body?.date ?? '');
    const title = String(req.body?.title ?? '').trim();
    const note = req.body?.note ? String(req.body.note).trim() : undefined;
    const important = Boolean(req.body?.important);

    if (!subjectId || !date || !title) {
      res.status(400).json({error: 'Укажите предмет, дату и текст задания'});
      return;
    }
    if (!db.subjects.some((s) => s.id === subjectId)) {
      res.status(400).json({error: 'Предмет не найден'});
      return;
    }

    const newTask: HomeworkTask = {
      id: `t-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      subjectId,
      date,
      title,
      note: note || undefined,
      important,
      assignedBy: req.authUser!.name,
      createdAt: toISODate(new Date()),
      completions: {},
    };

    db.tasks.unshift(newTask);
    saveDb(db);
    res.status(201).json(buildDiaryForUser(req.authUser!));
  });

  app.patch('/api/tasks/:id', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({error: 'Задание не найдено'});
      return;
    }
    if (typeof req.body?.subjectId === 'string') task.subjectId = req.body.subjectId;
    if (typeof req.body?.date === 'string') task.date = req.body.date;
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      task.title = req.body.title.trim();
    }
    if (req.body?.note !== undefined) {
      task.note = String(req.body.note).trim() || undefined;
    }
    if (typeof req.body?.important === 'boolean') task.important = req.body.important;

    saveDb(db);
    res.json(buildDiaryForUser(req.authUser!));
  });

  app.delete('/api/tasks/:id', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    db.tasks = db.tasks.filter((t) => t.id !== req.params.id);
    saveDb(db);
    res.json(buildDiaryForUser(req.authUser!));
  });

  // Student marks done OR Parent puts verification checkmark
  app.post('/api/tasks/:id/completion', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role === 'teacher') {
      res.status(403).json({error: 'Отметку выполнения ставит ученик или родитель'});
      return;
    }

    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({error: 'Задание не найдено'});
      return;
    }

    const targetStudentId = user.studentId ?? user.id;
    const prev: HomeworkCompletion = task.completions[targetStudentId] ?? {
      studentId: targetStudentId,
      studentDone: false,
      parentConfirmed: false,
    };

    const nowDate = toISODate(new Date());

    if (user.role === 'student') {
      const nextDone =
        typeof req.body?.studentDone === 'boolean' ? req.body.studentDone : !prev.studentDone;
      task.completions[targetStudentId] = {
        ...prev,
        studentDone: nextDone,
        studentDoneAt: nextDone ? nowDate : undefined,
      };
    } else if (user.role === 'parent') {
      const nextConfirmed =
        typeof req.body?.parentConfirmed === 'boolean'
          ? req.body.parentConfirmed
          : !prev.parentConfirmed;
      task.completions[targetStudentId] = {
        ...prev,
        studentDone: nextConfirmed ? true : prev.studentDone,
        studentDoneAt: nextConfirmed ? prev.studentDoneAt ?? nowDate : prev.studentDoneAt,
        parentConfirmed: nextConfirmed,
        parentName: nextConfirmed ? user.name : undefined,
        parentConfirmedAt: nextConfirmed ? nowDate : undefined,
      };
    }

    saveDb(db);
    res.json(buildDiaryForUser(user));
  });

  // Teacher sets grade (e.g. for today's lesson so parents can see the scores)
  app.post('/api/grades', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const studentId = String(req.body?.studentId ?? '');
    const subjectId = String(req.body?.subjectId ?? '');
    const value = Number(req.body?.value) as GradeValue;
    const date = String(req.body?.date ?? toISODate(new Date()));
    const workType = (req.body?.workType ?? 'Ответ на уроке') as WorkType;
    const comment = req.body?.comment ? String(req.body.comment).trim() : undefined;

    if (!studentId || !subjectId || ![5, 4, 3, 2].includes(value)) {
      res.status(400).json({error: 'Выберите ученика, предмет и оценку (2–5)'});
      return;
    }

    const newGrade: GradeEntry = {
      id: `g-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      studentId,
      subjectId,
      value,
      date,
      workType,
      comment: comment || undefined,
      teacherName: req.authUser!.name,
    };

    db.grades.unshift(newGrade);
    saveDb(db);
    res.status(201).json(buildDiaryForUser(req.authUser!));
  });

  app.delete('/api/grades/:id', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    db.grades = db.grades.filter((g) => g.id !== req.params.id);
    saveDb(db);
    res.json(buildDiaryForUser(req.authUser!));
  });

  app.post('/api/schedule', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const dayOfWeek = Number(req.body?.dayOfWeek);
    const lessonNumber = Number(req.body?.lessonNumber);
    const subjectId = String(req.body?.subjectId ?? '');
    const startTime = String(req.body?.startTime ?? '08:30');
    const endTime = String(req.body?.endTime ?? '09:15');
    const room = req.body?.room ? String(req.body.room).trim() : undefined;

    if (!subjectId || dayOfWeek < 1 || dayOfWeek > 6 || lessonNumber < 1 || lessonNumber > 8) {
      res.status(400).json({error: 'Некорректные данные урока'});
      return;
    }

    db.schedule.push({
      id: `sch-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      dayOfWeek,
      lessonNumber,
      subjectId,
      startTime,
      endTime,
      room: room || undefined,
    });
    saveDb(db);
    res.status(201).json(buildDiaryForUser(req.authUser!));
  });

  app.delete('/api/schedule/:id', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    db.schedule = db.schedule.filter((s) => s.id !== req.params.id);
    saveDb(db);
    res.json(buildDiaryForUser(req.authUser!));
  });

  app.post('/api/subjects', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const name = String(req.body?.name ?? '').trim();
    const defaultRoom = req.body?.defaultRoom ? String(req.body.defaultRoom).trim() : undefined;
    const teacher = req.body?.teacher ? String(req.body.teacher).trim() : undefined;

    if (!name) {
      res.status(400).json({error: 'Введите название предмета'});
      return;
    }

    db.subjects.push({
      id: `subj-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      defaultRoom: defaultRoom || undefined,
      teacher: teacher || undefined,
    });
    saveDb(db);
    res.status(201).json(buildDiaryForUser(req.authUser!));
  });

  app.delete('/api/subjects/:id', requireAuth, requireTeacher, (req: AuthedRequest, res) => {
    const id = req.params.id;
    db.subjects = db.subjects.filter((s) => s.id !== id);
    db.schedule = db.schedule.filter((s) => s.subjectId !== id);
    db.tasks = db.tasks.filter((t) => t.subjectId !== id);
    db.grades = db.grades.filter((g) => g.subjectId !== id);
    saveDb(db);
    res.json(buildDiaryForUser(req.authUser!));
  });

  app.post('/api/demo/reset', requireAuth, (req: AuthedRequest, res) => {
    const activeToken = req.authToken!;
    const currentLogin = req.authUser!.login;
    db = createInitialDb();
    const matched = db.users.find((u) => u.login === currentLogin) ?? db.users[0];
    db.sessions.push({token: activeToken, userId: matched.id, createdAt: new Date().toISOString()});
    saveDb(db);
    res.json(buildDiaryForUser(matched));
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('sw.js')) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          }
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT ?? 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`School Diary server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
