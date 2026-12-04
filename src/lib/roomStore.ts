import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import outputs from '../../amplify_outputs.json';

export type Category = 'CONCEPT' | 'ACTION_ITEM' | 'QUESTION';
export interface Card {
  id: string; roomId: string; term: string; simpleExplanation: string; analogy: string;
  category: Category; modelUsed: string; contentHash: string; createdAt: string;
}
export interface Room { id: string; roomCode: string; title: string; speakerName: string; isActive: boolean; fullTranscript: string }
export type NewCard = Omit<Card, 'id' | 'createdAt'>;

/** True when amplify_outputs.json came from a deployed sandbox/branch. */
export const backendReady = !!(outputs as Record<string, unknown>).data;
if (backendReady) Amplify.configure(outputs, { ssr: true });
export const client = backendReady ? generateClient<Schema>() : null;

const now = () => new Date().toISOString();
const makeCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

// ---- local fallback (localStorage + BroadcastChannel: syncs across tabs on one device) ----
const listeners = new Set<() => void>();
const chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('echobridge') : null;
chan?.addEventListener('message', () => listeners.forEach((l) => l()));
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return d; } };
const write = (k: string, v: unknown) => { localStorage.setItem(k, JSON.stringify(v)); listeners.forEach((l) => l()); chan?.postMessage(1); };
const localWatch = (get: () => void) => { listeners.add(get); get(); return () => { listeners.delete(get); }; };

const toRoom = (r: any): Room => ({
  id: r.id, roomCode: r.roomCode, title: r.title, speakerName: r.speakerName ?? '',
  isActive: r.isActive ?? true, fullTranscript: r.fullTranscript ?? '',
});
const toCard = (c: any): Card => ({
  id: c.id, roomId: c.roomId, term: c.term, simpleExplanation: c.simpleExplanation, analogy: c.analogy ?? '',
  category: (c.category ?? 'CONCEPT') as Category, modelUsed: c.modelUsed ?? '', contentHash: c.contentHash ?? '',
  createdAt: c.createdAt ?? '',
});

export async function createRoom(title: string, speakerName: string): Promise<Room> {
  const base = { roomCode: makeCode(), title, speakerName, isActive: true, fullTranscript: '', createdAt: now() };
  if (client) {
    const { data, errors } = await client.models.LiveRoom.create(base);
    if (!data) throw new Error(errors?.[0]?.message ?? 'Could not create room');
    return toRoom(data);
  }
  const room = { ...base, id: crypto.randomUUID() };
  write('eb:rooms', [...read<Room[]>('eb:rooms', []), room]);
  return room;
}

export async function findRoom(code: string): Promise<Room | null> {
  const roomCode = code.toUpperCase();
  if (client) {
    const { data } = await client.models.LiveRoom.listLiveRoomByRoomCode({ roomCode });
    return data[0] ? toRoom(data[0]) : null;
  }
  return read<Room[]>('eb:rooms', []).find((r) => r.roomCode === roomCode) ?? null;
}

export function watchRoom(id: string, cb: (r: Room) => void): () => void {
  if (client) {
    const sub = client.models.LiveRoom.observeQuery({ filter: { id: { eq: id } } }).subscribe({
      next: ({ items }) => items[0] && cb(toRoom(items[0])),
    });
    return () => sub.unsubscribe();
  }
  return localWatch(() => { const r = read<Room[]>('eb:rooms', []).find((x) => x.id === id); if (r) cb(r); });
}

export function watchCards(roomId: string, cb: (c: Card[]) => void): () => void {
  const sort = (c: Card[]) => [...c].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (client) {
    const sub = client.models.ConceptCard.observeQuery({ filter: { roomId: { eq: roomId } } }).subscribe({
      next: ({ items }) => cb(sort(items.map(toCard))),
    });
    return () => sub.unsubscribe();
  }
  return localWatch(() => cb(sort(read<Card[]>(`eb:cards:${roomId}`, []))));
}

export async function addCard(c: NewCard): Promise<void> {
  if (client) { await client.models.ConceptCard.create({ ...c, createdAt: now() }); return; }
  const k = `eb:cards:${c.roomId}`;
  write(k, [...read<Card[]>(k, []), { ...c, id: crypto.randomUUID(), createdAt: now() }]);
}

export async function updateCard(card: Card, patch: Partial<Pick<Card, 'simpleExplanation' | 'analogy' | 'modelUsed'>>): Promise<void> {
  if (client) { await client.models.ConceptCard.update({ id: card.id, ...patch }); return; }
  const k = `eb:cards:${card.roomId}`;
  write(k, read<Card[]>(k, []).map((x) => (x.id === card.id ? { ...x, ...patch } : x)));
}

export async function setTranscript(id: string, fullTranscript: string): Promise<void> {
  if (client) { await client.models.LiveRoom.update({ id, fullTranscript }); return; }
  write('eb:rooms', read<Room[]>('eb:rooms', []).map((r) => (r.id === id ? { ...r, fullTranscript } : r)));
}
