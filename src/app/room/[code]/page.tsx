'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence } from 'framer-motion';
import { Check, Contrast, Copy, Download, Eraser, Mic, MicOff, Pause, Play, Sparkles, Wand2 } from 'lucide-react';
import { addCard, findRoom, setTranscript, updateCard, watchCards, watchRoom, type Card, type Room } from '@/lib/roomStore';
import { LECTURE_SCRIPT, Router, speechSupported, startSpeech, type Telemetry } from '@/lib/speechAndRouter';
import { AcousticVisualizer } from '@/components/AcousticVisualizer';
import { CaptionFeed } from '@/components/CaptionFeed';
import { ConceptCardItem } from '@/components/ConceptCardItem';
import { RouterPill } from '@/components/RouterPill';

const AUTO_PULSE_CHARS = 350;
const TRANSCRIBE_PER_MIN = 0.024; // AWS Transcribe streaming list price, baseline for "saved"
const FILTERS = [
  { key: 'ALL', label: 'All' }, { key: 'CONCEPT', label: 'Concepts' },
  { key: 'ACTION_ITEM', label: 'Action Items' }, { key: 'QUESTION', label: 'Questions' },
] as const;

export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const [room, setRoom] = useState<Room | null>(null);
  const [missing, setMissing] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [fontSize, setFontSize] = useState(24);
  const [hc, setHc] = useState(false);
  const [mic, setMic] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [interim, setInterim] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState('');
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('ALL');
  const [activeSec, setActiveSec] = useState(0);
  const [stats, setStats] = useState<Telemetry>({ tier: 'Local Web Speech ($0)', cacheHits: 0, microCalls: 0, liteCalls: 0, costUsd: 0 });
  const [takeaways, setTakeaways] = useState<{ takeaways: string[]; actionItems: string[] } | null>(null);

  const router = useMemo(() => new Router(setStats), []);
  const buffer = useRef('');
  const transcript = useRef('');
  const simIdx = useRef(0);
  const roomRef = useRef<Room | null>(null);
  const cardsRef = useRef<Card[]>([]);
  const stopMic = useRef<() => void>(() => {});
  roomRef.current = room; cardsRef.current = cards;

  useEffect(() => {
    let offs: (() => void)[] = [];
    findRoom(code).then((r) => {
      if (!r) { setMissing(true); return; }
      setRoom(r); transcript.current = r.fullTranscript;
      const q = new URLSearchParams(window.location.search);
      setIsSpeaker(q.get('role') === 'speaker');
      offs = [watchRoom(r.id, setRoom), watchCards(r.id, setCards)];
      if (q.get('sim') === '1') setPlaying(true);
    });
    return () => { offs.forEach((o) => o()); stopMic.current(); };
  }, [code]);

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
  const onSentenceRef = useRef(onSentence); onSentenceRef.current = onSentence;
  const pulseRef = useRef(pulse); pulseRef.current = pulse;

  // Simulated lecture: pausable, 1x / 1.5x. A fresh start (index 0) clears the transcript first.
  useEffect(() => {
    if (!playing || !room || !isSpeaker) return;
    if (simIdx.current === 0) { transcript.current = ''; buffer.current = ''; setTranscript(room.id, ''); setTakeaways(null); }
    const tick = () => {
      if (simIdx.current >= LECTURE_SCRIPT.length) { simIdx.current = 0; setPlaying(false); pulseRef.current(); return; }
      onSentenceRef.current(LECTURE_SCRIPT[simIdx.current++]);
    };
    if (simIdx.current === 0) tick();
    const id = setInterval(tick, 3500 / speed);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, !!room, isSpeaker]);

  useEffect(() => {
    if (!mic) return;
    stopMic.current = startSpeech(onSentence, setInterim, setMsg);
    return () => { stopMic.current(); setInterim(''); };
  }, [mic, onSentence]);

  const streaming = mic || playing;
  useEffect(() => {
    if (!streaming) return;
    const id = setInterval(() => setActiveSec((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [streaming]);

  const baseline = (activeSec / 60) * TRANSCRIBE_PER_MIN;
  const savedPct = activeSec > 0 ? Math.round((baseline / (baseline + stats.costUsd)) * 100) : null;
  const terms = useMemo(() => cards.filter((c) => c.category === 'CONCEPT').map((c) => c.term), [cards]);
  const shown = cards.filter((c) => filter === 'ALL' || c.category === filter).reverse();
  const count = (k: string) => (k === 'ALL' ? cards.length : cards.filter((c) => c.category === k).length);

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

  const copyCode = () => { navigator.clipboard?.writeText(room!.roomCode); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const tools = 'btn inline-flex items-center gap-2 text-sm border border-white/15 bg-white/5 hover:bg-white/10';

  if (missing) return <main className="p-10 text-center"><p>Room not found.</p><Link className="underline text-cyan-300" href="/">Back home</Link></main>;
  if (!room) return <main className="p-10 text-center text-slate-300">Loading room...</main>;

  return (
    <main className={`max-w-[1500px] mx-auto px-4 py-4 flex flex-col gap-4 min-h-screen ${hc ? 'hc' : ''}`}>
      <header className="glass px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="min-w-0">
          <Link href="/" className="text-[11px] font-extrabold tracking-[0.25em] bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">ECHOBRIDGE</Link>
          <h1 className="text-lg font-bold truncate">{room.title}</h1>
        </div>
        <button onClick={copyCode} title="Copy room code" aria-label={`Room code ${room.roomCode.split('').join(' ')}. Copy`}
          className="chip border-cyan-400/40 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/20 text-base font-mono tracking-[0.3em]">
          {room.roomCode.slice(0, 3)}-{room.roomCode.slice(3)} {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
        <span className="chip border-emerald-400/40 text-emerald-200">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>LIVE SYNC
        </span>
        <RouterPill stats={stats} savedPct={savedPct} />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/15 overflow-hidden" role="group" aria-label="Caption size">
            <button className="px-3 py-1.5 hover:bg-white/10 text-sm" aria-label="Smaller text" onClick={() => setFontSize((f) => Math.max(16, f - 4))}>A-</button>
            <button className="px-3 py-1.5 hover:bg-white/10 border-x border-white/15" aria-label="Reset text size" onClick={() => setFontSize(24)}>A</button>
            <button className="px-3 py-1.5 hover:bg-white/10 text-lg leading-none" aria-label="Larger text" onClick={() => setFontSize((f) => Math.min(48, f + 4))}>A+</button>
          </div>
          <button className={`${tools} ${hc ? '!bg-white !text-black' : ''}`} aria-pressed={hc} onClick={() => setHc(!hc)}><Contrast size={16} />High contrast</button>
          <button className="btn inline-flex items-center gap-2 text-sm bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950" onClick={exportMd}><Download size={16} />Export Study Kit (.md)</button>
        </div>
      </header>

      <div className="grid lg:grid-cols-[55fr_45fr] gap-4 flex-1">
        <section className="glass p-4 flex flex-col gap-3" aria-label="Live captions">
          <div className="rounded-2xl bg-black/30 border border-white/5 py-3">
            <AcousticVisualizer active={streaming} />
          </div>
          <CaptionFeed text={room.fullTranscript} interim={interim} terms={terms} fontSize={fontSize}
            empty={isSpeaker ? 'Start the mic or play the demo.' : 'Waiting for the speaker...'} />
          {msg && <p className="text-sm text-amber-300" role="status">{msg}</p>}
          {isSpeaker && (
            <div className="sticky bottom-3 mt-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/80 backdrop-blur-xl p-2 shadow-[0_8px_32px_rgba(0,0,0,.5)]">
              <button className={`btn inline-flex items-center gap-2 ${mic ? 'bg-rose-500 text-white' : 'bg-white/10 border border-white/15'}`} aria-pressed={mic}
                disabled={!speechSupported() || playing} onClick={() => setMic(!mic)}>
                {mic ? <MicOff size={18} /> : <Mic size={18} />}{mic ? 'Stop mic' : speechSupported() ? 'Mic' : 'Mic unsupported'}
              </button>
              <button className="btn inline-flex items-center gap-2 bg-white/10 border border-white/15" disabled={mic} onClick={() => setPlaying(!playing)}>
                {playing ? <Pause size={18} /> : <Play size={18} />}{playing ? 'Pause demo' : simIdx.current > 0 ? 'Resume demo' : 'Play demo'}
              </button>
              <div className="inline-flex rounded-xl border border-white/15 overflow-hidden" role="group" aria-label="Demo speed">
                {([1, 1.5] as const).map((v) => (
                  <button key={v} aria-pressed={speed === v} onClick={() => setSpeed(v)} className={`px-3 py-2 text-sm ${speed === v ? 'bg-violet-500 text-white' : 'hover:bg-white/10'}`}>{v}x</button>
                ))}
              </div>
              <button className="btn inline-flex items-center gap-2 text-slate-950 bg-gradient-to-r from-emerald-300 to-cyan-300 shadow-[0_0_28px_-4px_rgba(52,211,153,.8)] hover:brightness-110 ml-auto" onClick={pulse}>
                <Wand2 size={18} />Pulse AI Cards Now
              </button>
              <button className="btn p-2 border border-white/15 bg-white/5" aria-label="Clear transcript" title="Clear transcript" disabled={mic || playing}
                onClick={() => { transcript.current = ''; buffer.current = ''; simIdx.current = 0; setTranscript(room.id, ''); setTakeaways(null); }}><Eraser size={18} /></button>
            </div>
          )}
        </section>

        <section className="glass p-4 flex flex-col gap-3" aria-label="Concept cards">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5 mr-auto" role="tablist" aria-label="Filter cards">
              {FILTERS.map((f) => (
                <button key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
                  className={`chip transition ${filter === f.key ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100' : 'border-white/15 text-slate-300 hover:bg-white/10'}`}>
                  {f.label} <span className="opacity-60">{count(f.key)}</span>
                </button>
              ))}
            </div>
            <button className={tools} onClick={genTakeaways}><Sparkles size={16} />Takeaways</button>
          </div>
          {takeaways && (
            <div className="rounded-xl bg-emerald-400/10 border border-emerald-400/40 p-3 text-sm">
              <h3 className="font-bold text-emerald-300 mb-1">Session Takeaways</h3>
              <ul className="list-disc ml-5 space-y-0.5">{takeaways.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          )}
          <div className="flex-1 overflow-y-auto max-h-[72vh] space-y-3 pr-1">
            {shown.length === 0 && <p className="text-slate-500">Cards appear as key ideas are spoken.</p>}
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((c) => <ConceptCardItem key={c.id} card={c} busy={busyId === c.id} onSimplify={simplify} />)}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </main>
  );
}
