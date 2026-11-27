import {useCallback, useEffect, useState} from 'react';
import {
  DiaryPayload,
  GradeValue,
  UserRole,
  WorkType,
} from '../types';

const TOKEN_KEY = 'school_diary_token_v2';
const CACHE_KEY = 'school_diary_cache_v2';

function readCachedDiary(): DiaryPayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DiaryPayload;
  } catch {
    return null;
  }
}

export function useDiaryStore() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [diary, setDiary] = useState<DiaryPayload | null>(() => readCachedDiary());
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [error, setError] = useState<string | null>(null);

  const persistDiary = useCallback((next: DiaryPayload | null) => {
    setDiary(next);
    try {
      if (next) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const clearAuth = useCallback(() => {
    setToken(null);
    persistDiary(null);
    localStorage.removeItem(TOKEN_KEY);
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

      const res = await fetch(url, {
        ...options,
        headers,
      });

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

  const refresh = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await apiFetch<DiaryPayload>('/api/diary');
      persistDiary(data);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить дневник';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [token, apiFetch, persistDiary]);

  useEffect(() => {
    if (token) {
      refresh();
    } else {
      setLoading(false);
    }
  }, [token, refresh]);

  const login = useCallback(
    async (loginStr: string, password: string) => {
      setError(null);
      const res = await apiFetch<{token: string; diary: DiaryPayload}>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({login: loginStr, password}),
      });
      localStorage.setItem(TOKEN_KEY, res.token);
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
    }) => {
      setError(null);
      const res = await apiFetch<{token: string; diary: DiaryPayload}>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      localStorage.setItem(TOKEN_KEY, res.token);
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

  const addTask = useCallback(
    async (task: {
      subjectId: string;
      date: string;
      title: string;
      note?: string;
      important: boolean;
    }) => {
      const updated = await apiFetch<DiaryPayload>('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(task),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const updateTask = useCallback(
    async (
      id: string,
      patch: {
        subjectId?: string;
        date?: string;
        title?: string;
        note?: string;
        important?: boolean;
      },
    ) => {
      const updated = await apiFetch<DiaryPayload>(`/api/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const updated = await apiFetch<DiaryPayload>(`/api/tasks/${id}`, {
        method: 'DELETE',
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const toggleTaskCompletion = useCallback(
    async (taskId: string, body?: {studentDone?: boolean; parentConfirmed?: boolean}) => {
      const updated = await apiFetch<DiaryPayload>(`/api/tasks/${taskId}/completion`, {
        method: 'POST',
        body: JSON.stringify(body ?? {}),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const addGrade = useCallback(
    async (grade: {
      studentId: string;
      subjectId: string;
      value: GradeValue;
      date: string;
      workType: WorkType;
      comment?: string;
    }) => {
      const updated = await apiFetch<DiaryPayload>('/api/grades', {
        method: 'POST',
        body: JSON.stringify(grade),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const deleteGrade = useCallback(
    async (id: string) => {
      const updated = await apiFetch<DiaryPayload>(`/api/grades/${id}`, {
        method: 'DELETE',
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const addScheduleSlot = useCallback(
    async (slot: {
      dayOfWeek: number;
      lessonNumber: number;
      subjectId: string;
      startTime: string;
      endTime: string;
      room?: string;
    }) => {
      const updated = await apiFetch<DiaryPayload>('/api/schedule', {
        method: 'POST',
        body: JSON.stringify(slot),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const deleteScheduleSlot = useCallback(
    async (id: string) => {
      const updated = await apiFetch<DiaryPayload>(`/api/schedule/${id}`, {
        method: 'DELETE',
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const addSubject = useCallback(
    async (subject: {name: string; defaultRoom?: string; teacher?: string}) => {
      const updated = await apiFetch<DiaryPayload>('/api/subjects', {
        method: 'POST',
        body: JSON.stringify(subject),
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const deleteSubject = useCallback(
    async (id: string) => {
      const updated = await apiFetch<DiaryPayload>(`/api/subjects/${id}`, {
        method: 'DELETE',
      });
      persistDiary(updated);
    },
    [apiFetch, persistDiary],
  );

  const resetDemoData = useCallback(async () => {
    const updated = await apiFetch<DiaryPayload>('/api/demo/reset', {
      method: 'POST',
    });
    persistDiary(updated);
  }, [apiFetch, persistDiary]);

  return {
    token,
    diary,
    loading,
    error,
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
