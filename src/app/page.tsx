'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Mic, Play, Sparkles, Users, Zap } from 'lucide-react';
import { createRoom, findRoom, backendReady } from '@/lib/roomStore';
import { AcousticVisualizer } from '@/components/AcousticVisualizer';

const rise = (i: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.1 * i, type: 'spring' as const, stiffness: 120, damping: 18 } });

const PIPELINE = [
  { Icon: Mic, name: 'Browser Web Speech', note: '$0 captions', cls: 'text-emerald-300 border-emerald-400/40' },
  { Icon: Zap, name: 'Nova Micro', note: 'Concept extraction', cls: 'text-cyan-300 border-cyan-400/40' },
  { Icon: Sparkles, name: 'Nova Lite', note: 'Deep analogy on demand', cls: 'text-violet-300 border-violet-400/40' },
];

function PinInput({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter: () => void }) {
  return (
    <label className="relative block cursor-text" aria-label="Room code">
      <input
        value={value} maxLength={6} autoComplete="off" spellCheck={false}
        onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
        className="peer absolute inset-0 w-full opacity-0 cursor-text" aria-label="6-character room code"
      />
      <div className="flex items-center justify-center gap-2 peer-focus:[&>span]:border-cyan-300/70">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="contents">
            {i === 3 && <span className="text-slate-500 text-2xl">-</span>}
            <span className="w-11 h-14 flex items-center justify-center rounded-xl border border-white/15 bg-black/40 text-2xl font-mono font-bold transition">
              {value[i] ?? <span className="text-slate-600">{'ABC123'[i]}</span>}
            </span>
          </span>
        ))}
      </div>
    </label>
  );
}

export default function Landing() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const launch = async (t: string, sim: boolean) => {
    setBusy(true); setErr('');
    try {
      const room = await createRoom(t || 'Live Session', sim ? 'Demo Lecturer' : 'Speaker');
      router.push(`/room/${room.roomCode}?role=speaker${sim ? '&sim=1' : ''}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const join = async () => {
    if (code.length < 6) return;
    setBusy(true); setErr('');
    const room = await findRoom(code).catch(() => null);
    if (!room) { setErr('Room not found. Check the code.'); setBusy(false); return; }
    router.push(`/room/${room.roomCode}?role=listener`);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-5 py-14">
      <div className="w-full max-w-5xl">
        <motion.header {...rise(0)} className="text-center">
          <span className="chip border-emerald-400/40 bg-emerald-400/10 text-emerald-200 text-[11px] sm:text-xs">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
            LIVE ACCESSIBILITY CO-PILOT • $0 EDGE SPEECH + SMART BEDROCK ROUTING
          </span>
          <h1 className="mt-6 text-5xl sm:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-violet-200 bg-clip-text text-transparent">EchoBridge</h1>
          <p className="mt-3 text-lg sm:text-xl text-slate-300">Every lecture, understood by everyone, in real time.</p>
          <div className="mt-6 opacity-80"><AcousticVisualizer active bars={56} height={44} /></div>
        </motion.header>

        <div className="mt-10 grid md:grid-cols-2 gap-6">
          <motion.div {...rise(2)} className="rounded-[1.35rem] p-px bg-gradient-to-br from-cyan-400 via-violet-500 to-cyan-400 shadow-[0_0_60px_-14px_rgba(139,92,246,.7)]">
            <section className="glass !rounded-[1.3rem] h-full p-6 flex flex-col gap-3 !bg-slate-950/80" aria-labelledby="speak">
              <h2 id="speak" className="text-xl font-bold flex items-center gap-2"><Play size={18} className="text-cyan-300" />Start a session</h2>
              <button disabled={busy} onClick={() => launch('Cloud Computing 101 (Demo)', true)}
                className="btn group flex items-center justify-between text-lg py-4 bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_32px_-6px_rgba(34,211,238,.8)] hover:brightness-110">
                Launch Simulated Live Lecture <ArrowRight className="transition group-hover:translate-x-1" />
              </button>
              <p className="text-xs text-slate-400 -mt-1">No mic or signup needed. One click.</p>
              <div className="flex items-center gap-3 text-xs text-slate-500"><hr className="flex-1 border-white/10" />or broadcast live<hr className="flex-1 border-white/10" /></div>
              <input aria-label="Session title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title (optional)"
                className="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 placeholder:text-slate-500 focus:outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/30" />
              <button disabled={busy} onClick={() => launch(title, false)} className="btn flex items-center justify-center gap-2 border border-cyan-400/50 text-cyan-100 hover:bg-cyan-400/10">
                <Mic size={18} />Start Live Mic Broadcast
              </button>
            </section>
          </motion.div>

          <motion.section {...rise(3)} className="glass p-6 flex flex-col gap-4" aria-labelledby="join">
            <h2 id="join" className="text-xl font-bold flex items-center gap-2"><Users size={18} className="text-emerald-300" />Join a sync room</h2>
            <p className="text-sm text-slate-400">Enter the code on the speaker's screen to follow along on your own device.</p>
            <div className="my-auto py-2"><PinInput value={code} onChange={setCode} onEnter={join} /></div>
            <button disabled={busy || code.length < 6} onClick={join} className="btn bg-emerald-400 text-slate-950 hover:bg-emerald-300 flex items-center justify-center gap-2">
              Join as Listener <ArrowRight size={18} />
            </button>
          </motion.section>
        </div>

        {err && <p role="alert" className="mt-4 text-center text-rose-300">{err}</p>}

        <motion.div {...rise(4)} className="glass mt-6 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3" aria-label="How EchoBridge routes models">
          {PIPELINE.map((n, i) => (
            <div key={n.name} className="flex items-center gap-3 sm:flex-1">
              <div className={`flex-1 flex items-center gap-3 rounded-xl border bg-black/30 px-3 py-2 ${n.cls}`}>
                <n.Icon size={18} />
                <div className="leading-tight"><div className="text-sm font-semibold text-white">{n.name}</div><div className="text-xs text-slate-400">{n.note}</div></div>
              </div>
              {i < PIPELINE.length - 1 && <ArrowRight size={18} className="hidden sm:block text-slate-500 shrink-0" />}
            </div>
          ))}
        </motion.div>

        {!backendReady && <p className="mt-5 text-center text-xs text-amber-300">Local mode: rooms sync across tabs on this device only.</p>}
      </div>
    </main>
  );
}
