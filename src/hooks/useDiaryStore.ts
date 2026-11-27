import {useCallback, useEffect, useRef, useState} from 'react';
import {
  DiaryPayload,
  GradeValue,
  UserRole,
  WorkType,
} from '../types';

const TOKEN_KEY = 'school_diary_token_v2';
const CACHE_KEY = 'school_diary_cache_v2';

function safeGetStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in strict privacy/iframe modes
  }
}

function safeRemoveStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function readCachedDiary(): DiaryPayload | null {
  try {
    const raw = safeGetStorage(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DiaryPayload;
  } catch {
    return null;
  }
}

export function useDiaryStore() {
  const [token, setToken] = useState<string | null>(() => safeGetStorage(TOKEN_KEY));
  const [diary, setDiary] = useState<DiaryPayload | null>(() => readCachedDiary());
  const [loading, setLoading] = useState<boolean>(() => Boolean(safeGetStorage(TOKEN_KEY)));
  const [actionError, setActionError] = useState<string | null>(null);
  const skipNextFetchRef = useRef(false);

  const reportError = useCallback((err: unknown, fallback: string) => {
    const msg = err instanceof Error ? err.message : fallback;
    setActionError(msg);
  }, []);

  useEffect(() => {
    if (!actionError) return;
    const timer = window.setTimeout(() => setActionError(null), 4500);
    return () => window.clearTimeout(timer);
  }, [actionError]);

  const persistDiary = useCallback((next: DiaryPayload | null) => {
    setDiary(next);
    if (next) {
      safeSetStorage(CACHE_KEY, JSON.stringify(next));
    } else {
      safeRemoveStorage(CACHE_KEY);
    }
  }, []);

  const clearAuth = useCallback(() => {
    setToken(null);
    persistDiary(null);
    safeRemoveStorage(TOKEN_KEY);
  }, [persistDiary]);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}, overrideToken?: string): Promise<T> => {
      const activeToken = overrideToken ?? token;
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }

      let res: Response;
      try {
        res = await fetch(url, {
          ...options,
          headers,
        });
      } catch {
        throw new Error('Нет подключения к серверу — изменения синхронизируются при появлении сети');
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401 && activeToken) {
          clearAuth();
        }
        throw new Error(data.error || 'Ошибка связи с сервером');
      }
      return data as T;
    },
    [token, clearAuth],
  );

  const refresh = useCallback(
    async (silent = false) => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        if (!silent) setLoading(true);
        const data = await apiFetch<DiaryPayload>('/api/diary');
        persistDiary(data);
      } catch (err) {
        if (!silent) {
          reportError(err, 'Не удалось обновить дневник');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, apiFetch, persistDiary, reportError],
  );

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      setLoading(false);
      return;
    }
    refresh(false);
  }, [token, refresh]);

  // Background auto-sync between student, parent, and teacher devices
  useEffect(() => {
    if (!token) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        refresh(true);
      }
    }, 12000);

    const handleFocus = () => {
      if (navigator.onLine) {
        refresh(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [token, refresh]);

  const login = useCallback(
    async (loginStr: string, password: string) => {
      setActionError(null);
      const res = await apiFetch<{token: string; diary: DiaryPayload}>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({login: loginStr, password}),
      });
      skipNextFetchRef.current = true;
      safeSetStorage(TOKEN_KEY, res.token);
      setToken(res.token);
      persistDiary(res.diary);
      return res.diary;
    },
    [apiFetch, persistDiary],
  );

  const register = useCallback(
    async (payload: {
      login: string;
      password: string;
      name: string;
      role: UserRole;
      className: string;
      studentId?: string;
      childName?: string;
    }) => {
      setActionError(null);
      const res = await apiFetch<{token: string; diary: DiaryPayload}>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      skipNextFetchRef.current = true;
      safeSetStorage(TOKEN_KEY, res.token);
      setToken(res.token);
      persistDiary(res.diary);
      return res.diary;
    },
    [apiFetch, persistDiary],
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await apiFetch('/api/auth/logout', {method: 'POST'});
      }
    } catch {
      // Ignore logout network failures
    } finally {
      clearAuth();
    }
  }, [token, apiFetch, clearAuth]);

  const runMutation = useCallback(
    async (fn: () => Promise<DiaryPayload>) => {
      try {
        setActionError(null);
        const updated = await fn();
        persistDiary(updated);
      } catch (err) {
        reportError(err, 'Не удалось сохранить изменение');
        throw err;
      }
    },
    [persistDiary, reportError],
  );

  const addTask = useCallback(
    (task: {
      subjectId: string;
      date: string;
      title: string;
      note?: string;
      important: boolean;
    }) =>
      runMutation(() =>
        apiFetch<DiaryPayload>('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(task),
        }),
      ),
    [apiFetch, runMutation],
  );

  const updateTask = useCallback(
    (
      id: string,
      patch: {
        subjectId?: string;
        date?: string;
        title?: string;
        note?: string;
        important?: boolean;
      },
    ) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/tasks/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }),
      ),
    [apiFetch, runMutation],
  );

  const deleteTask = useCallback(
    (id: string) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/tasks/${id}`, {
          method: 'DELETE',
        }),
      ),
    [apiFetch, runMutation],
  );

  const toggleTaskCompletion = useCallback(
    (taskId: string, body?: {studentDone?: boolean; parentConfirmed?: boolean}) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/tasks/${taskId}/completion`, {
          method: 'POST',
          body: JSON.stringify(body ?? {}),
        }),
      ),
    [apiFetch, runMutation],
  );

  const addGrade = useCallback(
    (grade: {
      studentId: string;
      subjectId: string;
      value: GradeValue;
      date: string;
      workType: WorkType;
      comment?: string;
    }) =>
      runMutation(() =>
        apiFetch<DiaryPayload>('/api/grades', {
          method: 'POST',
          body: JSON.stringify(grade),
        }),
      ),
    [apiFetch, runMutation],
  );

  const deleteGrade = useCallback(
    (id: string) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/grades/${id}`, {
          method: 'DELETE',
        }),
      ),
    [apiFetch, runMutation],
  );

  const addScheduleSlot = useCallback(
    (slot: {
      dayOfWeek: number;
      lessonNumber: number;
      subjectId: string;
      startTime: string;
      endTime: string;
      room?: string;
    }) =>
      runMutation(() =>
        apiFetch<DiaryPayload>('/api/schedule', {
          method: 'POST',
          body: JSON.stringify(slot),
        }),
      ),
    [apiFetch, runMutation],
  );

  const deleteScheduleSlot = useCallback(
    (id: string) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/schedule/${id}`, {
          method: 'DELETE',
        }),
      ),
    [apiFetch, runMutation],
  );

  const addSubject = useCallback(
    (subject: {name: string; defaultRoom?: string; teacher?: string}) =>
      runMutation(() =>
        apiFetch<DiaryPayload>('/api/subjects', {
          method: 'POST',
          body: JSON.stringify(subject),
        }),
      ),
    [apiFetch, runMutation],
  );

  const deleteSubject = useCallback(
    (id: string) =>
      runMutation(() =>
        apiFetch<DiaryPayload>(`/api/subjects/${id}`, {
          method: 'DELETE',
        }),
      ),
    [apiFetch, runMutation],
  );

  const resetDemoData = useCallback(
    () =>
      runMutation(() =>
        apiFetch<DiaryPayload>('/api/demo/reset', {
          method: 'POST',
        }),
      ),
    [apiFetch, runMutation],
  );

  return {
    token,
    diary,
    loading,
    actionError,
    clearActionError: () => setActionError(null),
    login,
    register,
    logout,
    refresh,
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
  };
}
