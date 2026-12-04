import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import type { Schema } from '../../data/resource';

const MICRO = 'us.amazon.nova-micro-v1:0';
const LITE = 'us.amazon.nova-lite-v1:0';
const MAX_EXTRACT_CHARS = 800;
const client = new BedrockRuntimeClient({});

const PROMPTS = {
  extract:
    'You extract accessibility study cards from a live lecture transcript chunk. Return ONLY JSON: {"cards":[{"term":string,"simpleExplanation":string (<=25 words),"category":"CONCEPT"|"ACTION_ITEM"|"QUESTION"}]}. Max 3 cards. Return {"cards":[]} if nothing notable.',
  deep_simplify:
    'You explain a concept to a beginner. Return ONLY JSON: {"simpleExplanation":string (plain language, <=60 words),"analogy":string (one real-world analogy, <=40 words)}.',
  takeaways:
    'Summarize the lecture into study notes. Return ONLY JSON: {"takeaways":[string],"actionItems":[string]} with at most 6 takeaways.',
} as const;

type Mode = keyof typeof PROMPTS;

const parseJson = (raw: string) => {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('Model returned no JSON');
  return JSON.parse(m[0]);
};

export const handler: Schema['processSegment']['functionHandler'] = async (event) => {
  const { mode, text, term } = event.arguments;
  if (!(mode in PROMPTS)) throw new Error(`Unknown mode: ${mode}`);
  const m = mode as Mode;

  const isExtract = m === 'extract';
  const modelId = isExtract ? MICRO : LITE;
  const input = isExtract ? text.slice(0, MAX_EXTRACT_CHARS) : term ? `Term: ${term}\nContext: ${text.slice(0, 2000)}` : text.slice(0, 6000);

  const res = await client.send(
    new InvokeModelCommand({
      modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        schemaVersion: 'messages-v1',
        system: [{ text: PROMPTS[m] }],
        messages: [{ role: 'user', content: [{ text: input }] }],
        inferenceConfig: { maxTokens: 600, temperature: 0.2 },
      }),
    }),
  );

  const body = JSON.parse(new TextDecoder().decode(res.body));
  const out = parseJson(body.output?.message?.content?.[0]?.text ?? '');
  return {
    modelUsed: isExtract ? 'Nova Micro' : 'Nova Lite',
    usage: body.usage ?? null,
    result: out,
  };
};
