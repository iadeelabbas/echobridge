'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createRoom, findRoom, backendReady } from '@/lib/roomStore';
import { Wave } from './Wave';

const input = 'w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 placeholder:text-slate-500 focus:outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/30 transition';

export default function Landing() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const launch = async (t: string, s: string, sim = false) => {
    setBusy(true); setErr('');
    try {
      const room = await createRoom(t || 'Untitled Session', s || 'Speaker');
      router.push(`/room/${room.roomCode}?role=speaker${sim ? '&sim=1' : ''}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const join = async () => {
    setBusy(true); setErr('');
    const room = await findRoom(code.trim()).catch(() => null);
    if (!room) { setErr('Room not found. Check the code.'); setBusy(false); return; }
    router.push(`/room/${room.roomCode}?role=listener`);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-4xl">
        <header className="text-center mb-10">
          <div className="flex justify-center"><Wave /></div>
          <h1 className="text-6xl font-extrabold mt-4 tracking-tight bg-gradient-to-r from-cyan-300 via-emerald-300 to-violet-300 bg-clip-text text-transparent">EchoBridge</h1>
          <p className="mt-3 text-xl text-slate-300">Every lecture, understood by everyone.</p>
          <div className="mt-5 flex justify-center gap-2 text-sm">
            {['Live captions', 'AI concept cards', 'Study notes'].map((f, i) => (
              <span key={f} className={`px-3 py-1 rounded-full border ${['border-cyan-400/50 text-cyan-200', 'border-emerald-400/50 text-emerald-200', 'border-violet-400/50 text-violet-200'][i]} bg-white/5`}>{f}</span>
            ))}
          </div>
        </header>

        <button disabled={busy} onClick={() => launch('Cloud Computing 101 (Demo)', 'Demo Lecturer', true)}
          className="btn w-full text-lg py-4 bg-gradient-to-r from-cyan-400 via-emerald-400 to-violet-400 text-slate-900 shadow-[0_0_40px_-8px_rgba(34,211,238,0.7)] hover:brightness-110">
          Launch Simulated Live Lecture
        </button>
        <p className="text-center text-sm text-slate-400 mt-2">No mic or signup needed</p>

        <div className="flex items-center gap-4 my-8 text-slate-500 text-sm"><hr className="flex-1 border-white/10" />or<hr className="flex-1 border-white/10" /></div>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="glass p-6 hover:border-cyan-400/40 transition" aria-labelledby="sp">
            <h2 id="sp" className="text-xl font-bold text-cyan-300 mb-4">Start Live Broadcast</h2>
            <input aria-label="Session title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title" className={input} />
            <input aria-label="Your name" value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Your name" className={`${input} mt-3`} />
            <button disabled={busy} onClick={() => launch(title, speaker)} className="btn mt-4 w-full bg-cyan-400 text-slate-900 hover:bg-cyan-300">Create room</button>
          </section>

          <section className="glass p-6 hover:border-emerald-400/40 transition" aria-labelledby="li">
            <h2 id="li" className="text-xl font-bold text-emerald-300 mb-4">Join as Listener</h2>
            <input aria-label="Room code" value={code} maxLength={6} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && join()} placeholder="ROOM CODE" className={`${input} tracking-[0.4em] text-center text-2xl font-mono`} />
            <button disabled={busy || code.length < 6} onClick={join} className="btn mt-4 w-full bg-emerald-400 text-slate-900 hover:bg-emerald-300">Join room</button>
          </section>
        </div>

        {err && <p role="alert" className="mt-4 text-center text-rose-300">{err}</p>}
        {!backendReady && <p className="mt-6 text-center text-xs text-amber-300">Local mode: rooms sync across tabs on this device only.</p>}
      </div>
    </main>
  );
}
