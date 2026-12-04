import { client, backendReady, type Category, type NewCard } from './roomStore';

// ---------- Tier 0: hashing / dedupe ----------
export const normalize = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** FNV-1a 32-bit hash of normalized text. */
export function hashText(t: string): string {
  let h = 0x811c9dc5;
  for (const ch of normalize(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16);
}

// ---------- Tier 0: Web Speech API ----------
export const speechSupported = () =>
  typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

export function startSpeech(onFinal: (t: string) => void, onInterim: (t: string) => void, onError: (m: string) => void) {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Ctor) { onError('Speech recognition is not supported in this browser. Use Chrome/Edge or the simulator.'); return () => {}; }
  const rec = new Ctor();
  let stopped = false;
  rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US';
  rec.onresult = (e: any) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) onFinal(r[0].transcript.trim()); else interim += r[0].transcript;
    }
    onInterim(interim);
  };
  rec.onerror = (e: any) => { if (e.error !== 'no-speech') onError(`Mic error: ${e.error}`); };
  rec.onend = () => { if (!stopped) try { rec.start(); } catch { /* already started */ } };
  rec.start();
  return () => { stopped = true; rec.stop(); };
}

// ---------- Built-in simulated lecture ----------
export const LECTURE_SCRIPT = [
  'Welcome to Cloud Computing one oh one. Today we cover how modern applications run without managing servers.',
  'Let us start with serverless computing, where the cloud provider runs your code and you only pay when it executes.',
  'AWS Lambda is the classic example, a function that scales from zero to thousands of requests automatically.',
  'Your data needs a home, so we use DynamoDB, a NoSQL database that delivers single digit millisecond latency.',
  'Latency is simply the delay between a request and its response, and users feel every extra hundred milliseconds.',
  'To reduce latency for global users we put a CDN in front of the app, which caches content close to the viewer.',
  'Caching in general means storing a copy of expensive results so the next request is nearly instant.',
  'Behind the scenes an API gateway receives requests and routes them to the right backend function.',
  'Teams often package apps in containers so they run identically on a laptop and in production.',
  'When traffic grows, a load balancer spreads requests across many instances so no single machine is overwhelmed.',
  'Security matters too, so data should use encryption both in transit and at rest.',
  'Big O notation describes how an algorithm slows down as the input size grows, and a hash table gives constant time lookups.',
  'Many companies split large apps into microservices, small services that each own one job.',
  'Does anyone know why a cold start happens in serverless functions?',
  'Homework: deploy a small serverless API and submit the link by Friday.',
  'Please read the chapter on event driven architecture before our next class.',
  'Remember to bring your questions about pricing and cost optimization next week.',
];

export function startSimulator(onSentence: (s: string) => void, onDone: () => void, intervalMs = 3500) {
  let i = 0;
  const tick = () => {
    if (i >= LECTURE_SCRIPT.length) { clearInterval(id); onDone(); return; }
    onSentence(LECTURE_SCRIPT[i++]);
  };
  const id = setInterval(tick, intervalMs);
  tick();
  return () => clearInterval(id);
}

// ---------- Local fallback "model" (used when Bedrock is not configured or errors) ----------
interface Entry { re: RegExp; term: string; explain: string; analogy: string }
const GLOSSARY: Entry[] = [
  { re: /\bs3\b|simple storage/i, term: 'Amazon S3', explain: 'Cloud storage for files (objects) of any size, kept in buckets.', analogy: 'Like an endless digital warehouse where every box has a label.' },
  { re: /\bec2\b/i, term: 'Amazon EC2', explain: 'Virtual computers you rent in the cloud by the hour.', analogy: 'Like renting a car instead of buying one.' },
  { re: /\biam\b/i, term: 'AWS IAM', explain: 'Controls who can access which AWS resources.', analogy: 'Like key cards that open only certain doors in a building.' },
  { re: /devops/i, term: 'DevOps', explain: 'Development and Operations teams working together to build, ship and run software faster and more reliably.', analogy: 'Like a restaurant where chefs and waiters plan together, so food leaves the kitchen quickly and arrives right.' },
  { re: /ci\/?cd|continuous (integration|delivery|deployment)/i, term: 'CI/CD', explain: 'Automatic testing and release of every code change.', analogy: 'Like an assembly line that checks and ships each item without waiting for people.' },
  { re: /serverless/i, term: 'Serverless', explain: 'You run code without managing servers and pay only while it runs.', analogy: 'Like a taxi instead of owning a car: you pay per trip, not for parking.' },
  { re: /lambda/i, term: 'AWS Lambda', explain: 'A cloud function that runs your code on demand and scales automatically.', analogy: 'Like a vending machine: it only does work when someone presses a button.' },
  { re: /dynamodb|nosql/i, term: 'DynamoDB', explain: 'A fast managed NoSQL database that stores items by key.', analogy: 'Like a huge coat check: hand over a ticket (key) and get your item back instantly.' },
  { re: /latency/i, term: 'Latency', explain: 'The delay between asking for something and getting the answer.', analogy: 'Like the pause between asking a question and hearing the reply.' },
  { re: /\bcdn\b/i, term: 'CDN', explain: 'A network of servers that keeps copies of content near users.', analogy: 'Like neighborhood libraries holding popular books so nobody travels to the central one.' },
  { re: /caching|cache/i, term: 'Caching', explain: 'Saving results so repeated requests are answered instantly.', analogy: 'Like keeping your keys by the door instead of searching the house each time.' },
  { re: /api gateway/i, term: 'API Gateway', explain: 'The front door that receives requests and sends them to the right service.', analogy: 'Like a hotel receptionist directing guests to the correct room.' },
  { re: /container/i, term: 'Containers', explain: 'A package holding an app and everything it needs so it runs the same anywhere.', analogy: 'Like a shipping container: same box on any ship, truck, or train.' },
  { re: /load balancer/i, term: 'Load Balancer', explain: 'Spreads incoming requests across several servers.', analogy: 'Like a supermarket greeter sending shoppers to the shortest checkout line.' },
  { re: /encryption/i, term: 'Encryption', explain: 'Scrambling data so only authorized parties can read it.', analogy: 'Like a letter in a locked box that only the receiver has the key for.' },
  { re: /big o/i, term: 'Big O Notation', explain: 'A way to describe how an algorithm slows down as input grows.', analogy: 'Like estimating how much longer a road trip takes as the distance doubles.' },
  { re: /hash table/i, term: 'Hash Table', explain: 'A structure that finds values by key in roughly constant time.', analogy: 'Like a dictionary with a perfect index: jump straight to the word.' },
  { re: /microservice/i, term: 'Microservices', explain: 'An app split into small services that each do one job.', analogy: 'Like a restaurant kitchen with stations: grill, salad, dessert.' },
  { re: /cold start/i, term: 'Cold Start', explain: 'The extra delay when a serverless function runs after being idle.', analogy: 'Like a car engine on a freezing morning: the first start takes longer.' },
];
const ACTION_RE = /\b(homework|submit|deploy|please read|remember to|due|deadline|assignment)\b/i;

const STOP = new Set('so and but we i you he she they it that this which who what the a an of to in on is are was be there here then also now yes no okay well just very our their its'.split(' '));
const SERVICE_RE = /\b(AWS [A-Z][\w]+|Amazon [A-Z]\w+|S3|EC2|IAM|VPC|RDS|SQS|SNS|EBS|EFS|ECS|EKS|Kubernetes|Docker|React|Python|API)\b/;
const DEF_RE = /([A-Za-z0-9][\w\- ]{1,40}?)\s+(?:is|are|means|refers to|allows|lets|helps|stores|provides)\s+(?:a|an|the)?\s*(.{12,})/i;
const QUESTION_START = /^(what|why|how|when|where|who|does|do|can|could|is|are|will)\b/i;

/** Split into sentence-like segments; speech output often has no punctuation, so cut long runs by words. */
function segments(text: string): string[] {
  return text.split(/(?<=[.?!])\s+/).flatMap((s) => {
    const w = s.split(/\s+/);
    if (w.length <= 28) return [s];
    return Array.from({ length: Math.ceil(w.length / 22) }, (_, i) => w.slice(i * 22, i * 22 + 22).join(' '));
  });
}
const clip = (s: string, n = 140) => (s.length > n ? s.slice(0, n - 3) + '...' : s);

function localExtract(text: string): Omit<NewCard, 'roomId' | 'contentHash'>[] {
  const out: Omit<NewCard, 'roomId' | 'contentHash'>[] = [];
  const terms = new Set<string>();
  const mk = (term: string, simpleExplanation: string, category: Category) => {
    const k = term.toLowerCase();
    if (terms.has(k)) return;
    terms.add(k);
    out.push({ term: clip(term, 60), simpleExplanation: clip(simpleExplanation), analogy: '', category, modelUsed: 'Local rules ($0)' });
  };
  for (const s of segments(text)) {
    const t = s.trim();
    if (t.split(/\s+/).length < 4) continue;
    const g = GLOSSARY.find((e) => e.re.test(t));
    if (/\?\s*$/.test(t) || (QUESTION_START.test(t) && /\?/.test(t))) mk(t, t, 'QUESTION');
    else if (ACTION_RE.test(t)) mk('Action item', t, 'ACTION_ITEM');
    else if (g) mk(g.term, g.explain, 'CONCEPT');
    else {
      const svc = t.match(SERVICE_RE);
      const def = t.match(DEF_RE);
      const subj = def?.[1].split(/\s+/).filter((w) => !STOP.has(w.toLowerCase())).slice(-3).join(' ');
      if (svc) mk(svc[1], t, 'CONCEPT');
      else if (subj && def) mk(subj, `${subj} ${t.slice(t.indexOf(def[1]) + def[1].length).trim()}`, 'CONCEPT');
    }
  }
  return out.slice(0, 3);
}
function localSimplify(term: string, explanation: string) {
  const g = GLOSSARY.find((e) => e.re.test(term));
  return {
    simpleExplanation: g?.explain ?? explanation,
    analogy: g?.analogy ?? `Think of "${term}" like a everyday tool: it does one clear job so you don't have to.`,
  };
}

// ---------- Router with telemetry ----------
export type Tier = 'Local Web Speech ($0)' | 'Nova Micro' | 'Nova Lite';
export interface Telemetry { tier: Tier; cacheHits: number; microCalls: number; liteCalls: number; costUsd: number }

// USD per 1M tokens (Nova Micro 0.035/0.14, Nova Lite 0.06/0.24)
const PRICE = { micro: [0.035, 0.14], lite: [0.06, 0.24] } as const;
const tok = (s: string) => Math.ceil(s.length / 4);

export class Router {
  private seen = new Set<string>();
  stats: Telemetry = { tier: 'Local Web Speech ($0)', cacheHits: 0, microCalls: 0, liteCalls: 0, costUsd: 0 };
  constructor(private onChange: (t: Telemetry) => void) {}

  private bump(patch: Partial<Telemetry>) { this.stats = { ...this.stats, ...patch }; this.onChange(this.stats); }
  private cost(kind: 'micro' | 'lite', input: string, output: string) {
    const [pi, po] = PRICE[kind];
    return ((tok(input) + 150) * pi + Math.max(tok(output), 80) * po) / 1e6;
  }
  private async call(mode: string, text: string, term?: string): Promise<any | null> {
    if (!client) return null;
    try {
      const { data, errors } = await client.queries.processSegment({ mode, text, term });
      if (errors?.length || data == null) return null;
      return typeof data === 'string' ? JSON.parse(data) : data;
    } catch { return null; }
  }

  /** Tier 1: Nova Micro extraction. Returns [] on a cache hit without calling the Lambda. */
  async extract(roomId: string, text: string): Promise<NewCard[]> {
    const chunk = text.slice(0, 800);
    const h = hashText(chunk);
    if (this.seen.has(h)) { this.bump({ cacheHits: this.stats.cacheHits + 1 }); return []; }
    this.seen.add(h);
    const res = await this.call('extract', chunk);
    let cards: Omit<NewCard, 'roomId' | 'contentHash'>[];
    if (res?.result?.cards) {
      cards = (res.result.cards as any[]).slice(0, 3).map((c) => ({
        term: String(c.term), simpleExplanation: String(c.simpleExplanation), analogy: '',
        category: (['CONCEPT', 'ACTION_ITEM', 'QUESTION'].includes(c.category) ? c.category : 'CONCEPT') as Category,
        modelUsed: 'Nova Micro',
      }));
      this.bump({ tier: 'Nova Micro', microCalls: this.stats.microCalls + 1, costUsd: this.stats.costUsd + this.cost('micro', chunk, JSON.stringify(cards)) });
    } else {
      cards = localExtract(chunk);
      this.bump({ tier: 'Local Web Speech ($0)' });
    }
    return cards.map((c) => ({ ...c, roomId, contentHash: hashText(c.term + c.simpleExplanation) }));
  }

  /** Tier 2: Nova Lite plain-language breakdown plus analogy for one card. */
  async simplify(term: string, explanation: string) {
    const res = await this.call('deep_simplify', explanation, term);
    if (res?.result?.analogy) {
      this.bump({ tier: 'Nova Lite', liteCalls: this.stats.liteCalls + 1, costUsd: this.stats.costUsd + this.cost('lite', explanation, JSON.stringify(res.result)) });
      return { simpleExplanation: String(res.result.simpleExplanation ?? explanation), analogy: String(res.result.analogy), modelUsed: 'Nova Lite' };
    }
    return { ...localSimplify(term, explanation), modelUsed: backendReady ? 'Local fallback' : 'Local rules ($0)' };
  }

  /** Tier 2: Nova Lite session takeaways. */
  async takeaways(transcript: string): Promise<{ takeaways: string[]; actionItems: string[] }> {
    const res = await this.call('takeaways', transcript);
    if (res?.result?.takeaways) {
      this.bump({ tier: 'Nova Lite', liteCalls: this.stats.liteCalls + 1, costUsd: this.stats.costUsd + this.cost('lite', transcript, JSON.stringify(res.result)) });
      return { takeaways: res.result.takeaways, actionItems: res.result.actionItems ?? [] };
    }
    const sentences = segments(transcript).filter((x) => x.split(/\s+/).length >= 6);
    const score = (x: string) => (GLOSSARY.some((g) => g.re.test(x)) ? 3 : 0) + (DEF_RE.test(x) ? 2 : 0) + (SERVICE_RE.test(x) ? 2 : 0);
    const top = sentences.map((x, i) => ({ x, i, sc: score(x) })).filter((o) => o.sc > 0).sort((p, q) => q.sc - p.sc).slice(0, 6).sort((p, q) => p.i - q.i);
    return { takeaways: top.map((o) => clip(o.x, 200)), actionItems: sentences.filter((x) => ACTION_RE.test(x)) };
  }
}
