'use client';

/** Multi-bar waveform. Bars animate while `active`, rest as a flat line otherwise. */
export function AcousticVisualizer({ active, bars = 48, height = 56 }: { active: boolean; bars?: number; height?: number }) {
  return (
    <div className="flex items-center justify-center gap-[3px]" style={{ height }} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const envelope = Math.sin((i / (bars - 1)) * Math.PI); // taller in the middle
        return (
          <span
            key={i}
            className="bar w-[3px] rounded-full bg-gradient-to-t from-cyan-400 via-violet-400 to-emerald-300"
            style={{
              height: `${20 + envelope * 80}%`,
              animationDuration: `${0.7 + ((i * 37) % 10) / 10}s`,
              animationDelay: `${-((i * 53) % 13) / 10}s`,
              animationPlayState: active ? 'running' : 'paused',
              opacity: active ? 0.55 + envelope * 0.45 : 0.25,
              transform: active ? undefined : 'scaleY(.12)',
            }}
          />
        );
      })}
    </div>
  );
}
