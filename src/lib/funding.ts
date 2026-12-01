export type Funding = { target: number | null; received: number; percent: number; barPercent: number; remaining: number | null; complete: boolean };

export function computeFunding(target?: number | null, received?: number | null): Funding {
  const t = target != null && Number(target) > 0 ? Number(target) : null;
  const r = Math.max(Number(received ?? 0), 0);
  const percent = t ? Math.round((r / t) * 1000) / 10 : 0;
  return { target: t, received: r, percent, barPercent: Math.min(percent, 100), remaining: t ? Math.max(t - r, 0) : null, complete: !!t && r >= t };
}

export const acceptsSupport = (p: { accepts_support?: boolean | null; status?: string | null }) =>
  p.accepts_support !== false && !["completed", "in_progress"].includes(p.status ?? "");
