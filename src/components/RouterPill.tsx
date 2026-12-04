'use client';
import { Cpu, Mic, Sparkles } from 'lucide-react';
import type { Telemetry } from '@/lib/speechAndRouter';

const TIERS = {
  'Local Web Speech ($0)': { label: 'TIER 0: EDGE SPEECH $0', Icon: Mic, cls: 'text-emerald-200 border-emerald-400/60 bg-emerald-400/10 shadow-[0_0_20px_-4px_rgba(16,185,129,.7)]' },
  'Nova Micro': { label: 'TIER 1: NOVA MICRO', Icon: Cpu, cls: 'text-cyan-200 border-cyan-400/60 bg-cyan-400/10 shadow-[0_0_20px_-4px_rgba(6,182,212,.7)]' },
  'Nova Lite': { label: 'TIER 2: NOVA LITE', Icon: Sparkles, cls: 'text-violet-200 border-violet-400/60 bg-violet-400/10 shadow-[0_0_20px_-4px_rgba(139,92,246,.7)]' },
} as const;

/** savedPct compares against AWS Transcribe streaming at $0.024/min for the same speaking time. */
export function RouterPill({ stats, savedPct }: { stats: Telemetry; savedPct: number | null }) {
  const t = TIERS[stats.tier];
  return (
    <div className="flex flex-wrap items-center gap-2" role="status" aria-live="polite" aria-label="Model router telemetry">
      <span className={`chip ${t.cls}`}><t.Icon size={13} />{t.label}</span>
      <span className="chip border-white/20 bg-white/5 text-slate-200">
        ${stats.costUsd.toFixed(4)} spent{savedPct !== null && <> · {savedPct}% saved</>}
      </span>
      <span className="chip border-white/10 text-slate-400">Cache {stats.cacheHits} · Micro {stats.microCalls} · Lite {stats.liteCalls}</span>
    </div>
  );
}
