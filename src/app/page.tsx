'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createRoom, findRoom, backendReady } from '@/lib/roomStore';
import { Wave } from './Wave';

export default function Landing() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const launch = async (opts: { title: string; speaker: string; sim?: boolean }) => {
    setBusy(true); setErr('');
    try {
      const room = await createRoom(opts.title || 'Untitled Session', opts.speaker || 'Speaker');
      router.push(`/room/${room.roomCode}?role=speaker${opts.sim ? '&sim=1' : ''}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const join = async () => {
    setBusy(true); setErr('');
    const room = await findRoom(code.trim()).catch(() => null);
    if (!room) { setErr('Room not found. Check the 6-character code.'); setBusy(false); return; }
    router.push(`/room/${room.roomCode}?role=listener`);
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-14">
      <header className="text-center mb-12">
        <Wave />
        <h1 className="text-5xl font-extrabold mt-4 bg-gradient-to-r from-cyan-300 via-emerald-300 to-violet-300 bg-clip-text text-transparent">EchoBridge</h1>
        <p className="mt-3 text-lg text-slate-200 max-w-2xl mx-auto">
          A live accessibility co-pilot for lectures and meetings. Captions you can resize, plain-language concept cards, and rooms that sync across every device.
        </p>
        <span className={`inline-block mt-4 text-xs px-3 py-1 rounded-full border ${backendReady ? 'border-emerald-400 text-emerald-300' : 'border-amber-400 text-amber-300'}`}>
          {backendReady ? 'Connected to AWS Amplify' : 'Local demo mode (deploy the backend for multi-device sync)'}
        </span>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="glass p-6" aria-labelledby="speaker-h">
          <h2 id="speaker-h" className="text-xl font-bold text-cyan-300">Start Live Broadcast (Speaker)</h2>
          <label className="block mt-4 text-sm" htmlFor="t">Session title</label>
          <input id="t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Intro to Cloud Computing" className="w-full mt-1 rounded-lg bg-black/40 border border-white/20 px-3 py-2" />
          <label className="block mt-3 text-sm" htmlFor="s">Your name</label>
          <input id="s" value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Dr. Rivera" className="w-full mt-1 rounded-lg bg-black/40 border border-white/20 px-3 py-2" />
          <button disabled={busy} onClick={() => launch({ title, speaker })} className="btn mt-5 w-full bg-cyan-400 text-slate-900 hover:bg-cyan-300">Create room</button>
        </section>

        <section className="glass p-6" aria-labelledby="listener-h">
          <h2 id="listener-h" className="text-xl font-bold text-emerald-300">Join Room Code (Listener)</h2>
          <label className="block mt-4 text-sm" htmlFor="c">6-character room code</label>
          <input id="c" value={code} maxLength={6} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="w-full mt-1 rounded-lg bg-black/40 border border-white/20 px-3 py-2 tracking-[0.4em] text-center text-2xl font-mono" />
          <button disabled={busy || code.length < 6} onClick={join} className="btn mt-5 w-full bg-emerald-400 text-slate-900 hover:bg-emerald-300">Join room</button>
        </section>
      </div>

      <section className="glass p-6 mt-6 text-center border-violet-400/40">
        <p className="text-slate-200">No microphone? Judges and first-timers can watch a full demo lecture stream in live.</p>
        <button disabled={busy} onClick={() => launch({ title: 'Cloud Computing 101 (Simulated)', speaker: 'Demo Lecturer', sim: true })} className="btn mt-4 bg-violet-400 text-slate-900 hover:bg-violet-300 text-lg px-8">
          Launch Simulated Live Lecture
        </button>
      </section>
      {err && <p role="alert" className="mt-4 text-center text-rose-300">{err}</p>}
    </main>
  );
}
