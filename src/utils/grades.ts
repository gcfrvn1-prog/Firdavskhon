import {GradeEntry, GradeValue} from '../types';

export interface GradeStats {
  total: number;
  average: number | null;
  counts: Record<GradeValue, number>;
  fivesNeededFor: (targetAvg: number) => number;
}

export function computeGradeStats(grades: GradeEntry[]): GradeStats {
  const counts: Record<GradeValue, number> = {5: 0, 4: 0, 3: 0, 2: 0};
  let sum = 0;

  for (const g of grades) {
    counts[g.value] += 1;
    sum += g.value;
  }

  const total = grades.length;
  const average = total > 0 ? sum / total : null;

  const fivesNeededFor = (targetAvg: number): number => {
    if (total === 0) return 0;
    if (sum / total >= targetAvg) return 0;
    // Solve (sum + 5*x) / (total + x) >= targetAvg
    // sum + 5x >= targetAvg*total + targetAvg*x
    // x * (5 - targetAvg) >= targetAvg*total - sum
    if (targetAvg >= 5) return 0;
    const needed = Math.ceil((targetAvg * total - sum) / (5 - targetAvg));
    return Math.max(0, needed);
  };

  return {
    total,
    average,
    counts,
    fivesNeededFor,
  };
}

export function formatAverage(avg: number | null): string {
  if (avg === null) return '—';
  return avg.toFixed(2);
}

export function getGradeTextColor(value: GradeValue): string {
  switch (value) {
    case 5:
      return 'text-emerald-400';
    case 4:
      return 'text-zinc-100';
    case 3:
      return 'text-amber-400';
    case 2:
      return 'text-rose-400';
  }
}

export function getGradeBarColor(value: GradeValue): string {
  switch (value) {
    case 5:
      return 'bg-emerald-400/90';
    case 4:
      return 'bg-zinc-300/85';
    case 3:
      return 'bg-amber-400/85';
    case 2:
      return 'bg-rose-400/85';
  }
}

export function getAverageColor(avg: number | null): string {
  if (avg === null) return 'text-zinc-500';
  if (avg >= 4.5) return 'text-emerald-400';
  if (avg >= 3.5) return 'text-zinc-100';
  if (avg >= 2.6) return 'text-amber-400';
  return 'text-rose-400';
}
