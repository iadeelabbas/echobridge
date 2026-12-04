export function Wave({ active = true, bars = 24 }: { active?: boolean; bars?: number }) {
  return (
    <div className="wave flex items-center h-8 justify-center" aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} style={{ animationDelay: `${(i % 8) * 0.12}s`, animationPlayState: active ? 'running' : 'paused', opacity: active ? 1 : 0.3 }} />
      ))}
    </div>
  );
}
