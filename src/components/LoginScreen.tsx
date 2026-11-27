import React, {useEffect, useState} from 'react';
import {ArrowRight, BookOpen, GraduationCap, ShieldCheck, User} from 'lucide-react';
import {UserRole} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface PublicStudent {
  id: string;
  name: string;
  className: string;
}

interface LoginScreenProps {
  onLogin: (login: string, password: string) => Promise<unknown>;
  onRegister: (payload: {
    login: string;
    password: string;
    name: string;
    role: UserRole;
    className: string;
    studentId?: string;
    childName?: string;
  }) => Promise<unknown>;
}

const DEMO_ACCOUNTS = [
  {
    role: 'Школьник',
    name: 'Артём Смирнов',
    detail: '7А класс · просмотр ДЗ и оценок',
    login: 'artem',
    icon: GraduationCap,
  },
  {
    role: 'Родитель',
    name: 'Елена Смирнова',
    detail: 'Мама Артёма · проверка ДЗ галочками и баллы',
    login: 'mama_artem',
    icon: ShieldCheck,
  },
  {
    role: 'Учительница',
    name: 'Иванова Мария Сергеевна',
    detail: '7А класс · задаёт ДЗ, видит выполнение, ставит оценки',
    login: 'teacher',
    icon: User,
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({onLogin, onRegister}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [className, setClassName] = useState('7А');
  const [studentsList, setStudentsList] = useState<PublicStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [childName, setChildName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'register' || role !== 'parent') return;
    fetch('/api/students/public')
      .then((r) => r.json())
      .then((data) => {
        const list = (data.students ?? []) as PublicStudent[];
        setStudentsList(list);
        if (list.length > 0 && !selectedStudentId) {
          setSelectedStudentId(list[0].id);
        } else if (list.length === 0) {
          setSelectedStudentId('__new__');
        }
      })
      .catch(() => {
        setSelectedStudentId('__new__');
      });
  }, [mode, role, selectedStudentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin(loginInput, password);
      } else {
        await onRegister({
          login: loginInput,
          password,
          name,
          role,
          className,
          studentId: role === 'parent' ? selectedStudentId : undefined,
          childName:
            role === 'parent' && selectedStudentId === '__new__' ? childName : undefined,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoLogin: string) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onLogin(demoLogin, '1234');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось войти');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F4F4F6] flex flex-col justify-between px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-[#17171A]">
            <BookOpen className="h-4 w-4 text-[#F4F4F6]" />
          </div>
          <span className="text-base font-bold tracking-tight whitespace-nowrap">
            Школьный дневник
          </span>
        </div>
        <PWAInstallButton compact />
      </div>

      <div className="mx-auto my-8 grid w-full max-w-4xl grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Login / Register Form */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#17171A] p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F4F6] text-balance">
              {mode === 'login' ? 'Вход в личный кабинет' : 'Регистрация в дневнике'}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              {mode === 'login'
                ? 'Войдите как ученик, родитель или учительница, чтобы открыть дневник.'
                : 'Сразу после регистрации откроется личный кабинет с предметами, заданиями и оценками.'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#111113] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-[#242429] text-[#F4F4F6]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Вход
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-[#242429] text-[#F4F4F6]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Регистрация
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'register' && (
                <>
                  <div>
                    <span className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Кто вы
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          {id: 'student', label: 'Школьник'},
                          {id: 'parent', label: 'Родитель'},
                          {id: 'teacher', label: 'Учительница'},
                        ] as {id: UserRole; label: string}[]
                      ).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRole(r.id)}
                          className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors ${
                            role === r.id
                              ? 'border-[#F4F4F6] bg-[#F4F4F6] text-[#0D0D0F]'
                              : 'border-white/10 bg-[#0D0D0F] text-zinc-300 hover:bg-[#202024]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="block col-span-2">
                      <span className="block text-xs font-medium text-zinc-400 mb-1">
                        Имя и фамилия
                      </span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Иван Петров"
                        required
                        className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-xs font-medium text-zinc-400 mb-1">
                        Класс
                      </span>
                      <input
                        type="text"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        placeholder="7А"
                        className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                      />
                    </label>
                  </div>

                  {role === 'parent' && (
                    <div className="space-y-2.5">
                      <label className="block">
                        <span className="block text-xs font-medium text-zinc-400 mb-1">
                          Ваш ребёнок (ученик)
                        </span>
                        <select
                          value={selectedStudentId}
                          onChange={(e) => setSelectedStudentId(e.target.value)}
                          className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3 text-sm text-[#F4F4F6] focus:border-zinc-400 focus:outline-none"
                        >
                          {studentsList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.className})
                            </option>
                          ))}
                          <option value="__new__">+ Указать нового ученика</option>
                        </select>
                      </label>

                      {selectedStudentId === '__new__' && (
                        <label className="block">
                          <span className="block text-xs font-medium text-zinc-400 mb-1">
                            Имя и фамилия ребёнка
                          </span>
                          <input
                            type="text"
                            value={childName}
                            onChange={(e) => setChildName(e.target.value)}
                            placeholder="Например: Кирилл Сидоров"
                            required
                            className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}

              <label className="block">
                <span className="block text-xs font-medium text-zinc-400 mb-1">Логин</span>
                <input
                  type="text"
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="Например: artem"
                  required
                  autoComplete="username"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-zinc-400 mb-1">Пароль</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="От 4 символов"
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#0D0D0F] px-3.5 text-sm text-[#F4F4F6] placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                />
              </label>

              {errorMsg && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F4F4F6] text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Входим...'
                    : mode === 'login'
                      ? 'Войти в дневник'
                      : 'Создать и открыть кабинет'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right: Quick role login cards */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#17171A] p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F4F4F6]">
              Быстрый вход по ролям (7А класс)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Нажмите на нужную роль, чтобы сразу открыть кабинет и проверить совместную работу школьника, родителей и учительницы.
            </p>

            <div className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215]">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.login}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickDemo(acc.login)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-[#1E1E23] active:bg-[#24242A] disabled:opacity-50"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#1C1C20] text-zinc-200">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-zinc-400">
                          <span className="font-semibold text-zinc-200">{acc.role}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{acc.login}</span>
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#F4F4F6] truncate">
                          {acc.name}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500 leading-snug">
                          {acc.detail}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" />
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 text-xs text-zinc-500">
            Пароль для всех тестовых аккаунтов: <span className="font-mono text-zinc-300">1234</span>
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl text-center text-xs text-zinc-600">
        Единый школьный дневник · Все предметы, задания и оценки синхронизируются между ролями
      </div>
    </div>
  );
};
