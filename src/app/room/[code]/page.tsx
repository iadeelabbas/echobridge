'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { addCard, findRoom, setTranscript, updateCard, watchCards, watchRoom, type Card, type Room } from '@/lib/roomStore';
import { Router, speechSupported, startSimulator, startSpeech, type Telemetry } from '@/lib/speechAndRouter';
import { Wave } from '../../Wave';

const BADGE: Record<Card['category'], string> = {
  CONCEPT: 'bg-cyan-400/20 text-cyan-300 border-cyan-400/50',
  ACTION_ITEM: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/50',
  QUESTION: 'bg-violet-400/20 text-violet-300 border-violet-400/50',
};
const AUTO_PULSE_CHARS = 350;

export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const [room, setRoom] = useState<Room | null>(null);
  const [missing, setMissing] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [fontSize, setFontSize] = useState(24);
  const [mic, setMic] = useState(false);
  const [sim, setSim] = useState(false);
  const [interim, setInterim] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState('');
  const [stats, setStats] = useState<Telemetry>({ tier: 'Local Web Speech ($0)', cacheHits: 0, microCalls: 0, liteCalls: 0, costUsd: 0 });
  const [takeaways, setTakeaways] = useState<{ takeaways: string[]; actionItems: string[] } | null>(null);

  const router = useMemo(() => new Router(setStats), []);
  const buffer = useRef('');
  const transcript = useRef('');
  const roomRef = useRef<Room | null>(null);
  const cardsRef = useRef<Card[]>([]);
  const stopMic = useRef<() => void>(() => {});
  const stopSim = useRef<() => void>(() => {});
  const endRef = useRef<HTMLDivElement>(null);
  roomRef.current = room; cardsRef.current = cards;

  useEffect(() => {
    let offs: (() => void)[] = [];
    findRoom(code).then((r) => {
      if (!r) { setMissing(true); return; }
      setRoom(r); transcript.current = r.fullTranscript;
      const q = new URLSearchParams(window.location.search);
      setIsSpeaker(q.get('role') === 'speaker');
      offs = [watchRoom(r.id, setRoom), watchCards(r.id, setCards)];
      if (q.get('sim') === '1') setSim(true);
    });
    return () => { offs.forEach((o) => o()); stopMic.current(); stopSim.current(); };
  }, [code]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [room?.fullTranscript, interim]);

  const pulse = useCallback(async () => {
    const r = roomRef.current; const text = buffer.current.trim();
    if (!r || !text) { setMsg('Nothing new to analyze yet.'); return; }
    buffer.current = '';
    const fresh = await router.extract(r.id, text);
    const known = new Set(cardsRef.current.map((c) => c.contentHash));
    for (const c of fresh) if (!known.has(c.contentHash)) { known.add(c.contentHash); await addCard(c); }
    setMsg(fresh.length ? '' : 'No new cards (cache hit or nothing notable).');
  }, [router]);

  const onSentence = useCallback((s: string) => {
    const r = roomRef.current; if (!r || !s) return;
    transcript.current = `${transcript.current} ${s}`.trim();
    setTranscript(r.id, transcript.current);
    buffer.current += ` ${s}`;
    if (buffer.current.length >= AUTO_PULSE_CHARS) pulse();
  }, [pulse]);

  // Simulator and mic lifecycle
  useEffect(() => {
    if (!sim || !room || !isSpeaker) return;
    transcript.current = ''; buffer.current = ''; setTranscript(room!.id, ''); setTakeaways(null);
    stopSim.current = startSimulator(onSentence, () => { setSim(false); pulse(); });
    return () => stopSim.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, !!room, isSpeaker]);

  useEffect(() => {
    if (!mic) return;
    stopMic.current = startSpeech(onSentence, setInterim, setMsg);
    return () => { stopMic.current(); setInterim(''); };
  }, [mic, onSentence]);

  const simplify = async (card: Card) => {
    setBusyId(card.id);
    const out = await router.simplify(card.term, card.simpleExplanation);
    await updateCard(card, out);
    setBusyId('');
  };
  const genTakeaways = async () => { setMsg('Generating takeaways...'); setTakeaways(await router.takeaways(room?.fullTranscript ?? '')); setMsg(''); };

  const exportMd = () => {
    const by = (c: Card['category']) => cards.filter((x) => x.category === c);
    const fmt = (c: Card) => `- **${c.term}**: ${c.simpleExplanation}${c.analogy ? `\n  - *Analogy:* ${c.analogy}` : ''}`;
    const md = [
      `# ${room?.title}`, `*Speaker: ${room?.speakerName} | Room ${room?.roomCode}*`, '',
      '## Key Concepts', ...by('CONCEPT').map(fmt), '',
      '## Action Items', ...by('ACTION_ITEM').map((c) => `- [ ] ${c.simpleExplanation}`),
      ...(takeaways?.actionItems ?? []).map((a) => `- [ ] ${a}`), '',
      '## Questions', ...by('QUESTION').map((c) => `- ${c.simpleExplanation}`), '',
      ...(takeaways ? ['## Session Takeaways', ...takeaways.takeaways.map((t) => `- ${t}`), ''] : []),
      '## Full Transcript', room?.fullTranscript ?? '',
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
    a.download = `echobridge-${room?.roomCode}.md`; a.click();
  };

  if (missing) return <main className="p-10 text-center"><p>Room not found.</p><Link className="underline text-cyan-300" href="/">Back home</Link></main>;
  if (!room) return <main className="p-10 text-center">Loading room...</main>;

  return (
    <main className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-4 min-h-screen">
      <header className="glass px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <Link href="/" className="text-xs font-bold tracking-wider bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">ECHOBRIDGE</Link>
          <h1 className="text-xl font-bold">{room.title}</h1>
          <p className="text-sm text-slate-300">{room.speakerName} · <button className="font-mono text-cyan-300 text-base tracking-widest hover:underline" title="Copy room code" onClick={() => navigator.clipboard?.writeText(room.roomCode)}>{room.roomCode}</button></p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm" role="status" aria-live="polite" aria-label="Model telemetry">
          <span className="px-3 py-1 rounded-full bg-cyan-400/20 border border-cyan-400/50 text-cyan-200">{stats.tier}</span>
          <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-200">Cache {stats.cacheHits}</span>
          <span className="px-3 py-1 rounded-full bg-violet-400/20 border border-violet-400/50 text-violet-200">Micro {stats.microCalls} · Lite {stats.liteCalls}</span>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/30">${stats.costUsd.toFixed(5)}</span>
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-4 flex-1">
        <section className="glass p-4 flex flex-col" aria-label="Live captions">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h2 className="font-bold text-lg mr-auto flex items-center gap-3">Captions <Wave active={mic || sim} bars={12} /></h2>
            <label className="text-sm flex items-center gap-2" title="Text size">Aa
              <input type="range" min={16} max={48} value={fontSize} onChange={(e) => setFontSize(+e.target.value)} aria-label="Caption font size" />
            </label>
          </div>
          {isSpeaker && (
            <div className="flex flex-wrap gap-2 mb-3">
              <button className={`btn ${mic ? 'bg-rose-400' : 'bg-cyan-400'} text-slate-900`} aria-pressed={mic} disabled={!speechSupported() || sim} onClick={() => setMic(!mic)}>
                {mic ? 'Stop mic' : speechSupported() ? 'Start mic' : 'Mic unsupported'}
              </button>
              <button className="btn bg-violet-400 text-slate-900" disabled={mic} onClick={() => { stopSim.current(); setSim(!sim); }}>{sim ? 'Stop demo' : 'Play demo'}</button>
              <button className="btn bg-emerald-400 text-slate-900" onClick={pulse}>Trigger AI Pulse Now</button>
              <button className="btn bg-white/10 border border-white/30" disabled={mic || sim} onClick={() => { transcript.current = ''; buffer.current = ''; setTranscript(room.id, ''); setTakeaways(null); }}>Clear transcript</button>
            </div>
          )}
          <div className="flex-1 overflow-y-auto max-h-[60vh] rounded-xl bg-black/50 p-4 leading-relaxed" style={{ fontSize }} aria-live="polite">
            {room.fullTranscript || <span className="text-slate-400">{isSpeaker ? 'Start the mic or play the demo.' : 'Waiting for the speaker...'}</span>}
            {interim && <span className="text-slate-400"> {interim}</span>}
            <div ref={endRef} />
          </div>
          {msg && <p className="mt-2 text-sm text-amber-300" role="status">{msg}</p>}
        </section>

        <section className="glass p-4 flex flex-col" aria-label="Concept cards">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <h2 className="font-bold text-lg mr-auto">Concept Cards ({cards.length})</h2>
            <button className="btn bg-white/10 border border-white/30 text-sm" onClick={genTakeaways}>Takeaways</button>
            <button className="btn bg-cyan-400 text-slate-900 text-sm" onClick={exportMd}>Export notes</button>
          </div>
          {takeaways && (
            <div className="rounded-xl bg-emerald-400/10 border border-emerald-400/40 p-3 mb-3 text-sm">
              <h3 className="font-bold text-emerald-300">Takeaways</h3>
              <ul className="list-disc ml-5">{takeaways.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          )}
          <div className="flex-1 overflow-y-auto max-h-[60vh] space-y-3 pr-1">
            {cards.length === 0 && <p className="text-slate-400">Cards appear as key ideas are spoken.</p>}
            {[...cards].reverse().map((c) => (
              <article key={c.id} className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${BADGE[c.category]}`}>{c.category.replace('_', ' ')}</span>
                  <span className="text-xs text-slate-400 ml-auto">{c.modelUsed}</span>
                </div>
                <h3 className="font-bold text-lg">{c.term}</h3>
                <p className="text-slate-100">{c.simpleExplanation}</p>
                {c.analogy && <p className="mt-2 text-sm text-violet-200 border-l-2 border-violet-400 pl-3">Analogy: {c.analogy}</p>}
                {!c.analogy && c.category === 'CONCEPT' && (
                  <button className="btn mt-2 text-sm bg-violet-400/90 text-slate-900" disabled={busyId === c.id} onClick={() => simplify(c)}>
                    {busyId === c.id ? 'Simplifying...' : 'Simplify (Nova Lite)'}
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
