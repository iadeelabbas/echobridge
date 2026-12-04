# EchoBridge

**Live app:** https://main.d2qa2k02n5rnla.amplifyapp.com
**Repo:** https://github.com/iadeelabbas/echobridge

Real-time lecture and meeting accessibility co-pilot. **Category: Social Good** (AWS Amplify Hackathon).

Deaf and hard-of-hearing students, non-native speakers, and neurodivergent learners get live resizable captions, plain-language concept cards with analogies, and a study-notes export. Every device in a room stays in sync through Amplify Data subscriptions. No signup is needed to try it.

## Architecture

```
 Browser (Next.js, Amplify JS)
 ┌──────────────────────────────────────────────┐
 │ Web Speech API (mic)  or  Simulated lecture   │  Tier 0: $0
 │ FNV-1a hash dedupe -> skip repeat chunks      │
 └───────┬──────────────────────────────▲───────┘
   mutations / query          GraphQL subscriptions (observeQuery)
         ▼                              │
 AWS AppSync ──► DynamoDB (LiveRoom, ConceptCard)
    │  query processSegment
    ▼
 Lambda processSegment ──► Bedrock
    mode=extract (<=800 chars)           -> Nova Micro  (Tier 1)
    mode=deep_simplify | takeaways       -> Nova Lite   (Tier 2)
 Auth: Cognito (email) + identity pool guest role
```

If the backend is not deployed or Bedrock fails, the app falls back to a local rule engine and stores rooms in localStorage (synced across tabs with BroadcastChannel).

## Model routing and cost

| Tier | Where | Trigger | Price (per 1M tokens, in/out) |
|---|---|---|---|
| 0 | Browser Web Speech API | All transcription | $0 |
| 0 | Browser hash cache | Repeated chunk | $0, Lambda skipped |
| 1 | `us.amazon.nova-micro-v1:0` | Auto/manual pulse, chunk <= 800 chars | $0.035 / $0.14 |
| 2 | `us.amazon.nova-lite-v1:0` | "Simplify / Analogy" click, "Generate Session Takeaways" | $0.06 / $0.24 |

Each call uses `maxTokens: 600`, `temperature: 0.2`, and strict JSON parsing. The simulated 17-sentence lecture needs about 5 Micro calls plus a few Lite clicks, which comes to well under $0.002 (the pill shows the live estimate). Lambda IAM allows only `bedrock:InvokeModel` on the two Nova models.

## Run locally

```bash
npm install
npm run dev        # local demo mode, no AWS needed
```

## Deploy on AWS Amplify (hosting config: `amplify.yml`)

1. Enable **Nova Micro** and **Nova Lite** model access in the Bedrock console (us-east-1 or us-west-2).
2. Push this repo to GitHub.
3. Amplify Console -> Create app -> Host web app -> pick the repo. Amplify Gen 2 detects `amplify/` and deploys the backend and the Next.js frontend.
4. For local development against a sandbox: `npx ampx sandbox`, then `npm run dev`. The sandbox writes `amplify_outputs.json`.

## Structure

- `amplify/auth`, `amplify/data`, `amplify/functions/processSegment`, `amplify/backend.ts`
- `src/lib/speechAndRouter.ts`: speech wrapper, simulator, hashing, router, telemetry
- `src/lib/roomStore.ts`: Amplify Data client with local fallback
- `src/app/page.tsx`, `src/app/room/[code]/page.tsx`

## Known limits

The UI uses the guest identity only. Cognito email login is provisioned in the backend, but no sign-in screen is built. Guest write access to rooms is deliberately open for the hackathon demo and should be tightened for production.
