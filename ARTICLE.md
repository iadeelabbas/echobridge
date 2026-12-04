# EchoBridge: a live lecture co-pilot that costs a fraction of a cent

#social-good

## The problem

A lecture moves at the speed of speech. A deaf student reads captions, but captions don't explain jargon. A non-native English speaker catches most words but loses the thread when the speaker says "latency" or "idempotent." A student with ADHD misses an assignment because it was mentioned in one sentence at minute 40. Commercial live-captioning and note-taking tools exist, but they charge per hour or per seat, and many schools and community groups in underserved areas can't pay for them.

EchoBridge is a free live accessibility co-pilot for lectures and meetings. A speaker opens a room and shares a six-character code. Listeners on any device join the room and see three things:

- live captions with an adjustable text size
- concept cards that explain each new term in plain language
- action items and questions pulled out of the talk as they happen

At the end, one click downloads study notes in Markdown, with analogies included.

## How it is built

The backend is AWS Amplify Gen 2, written as TypeScript.

- **Auth:** Cognito with email login, plus the identity pool's guest role, so judges and first-time users can join a room without signing up.
- **Data:** two models, `LiveRoom` and `ConceptCard`, stored in DynamoDB behind AppSync. The room page uses `observeQuery`, so a card created on one device shows up on every other device in the room within a second.
- **Function:** a `processSegment` Lambda that calls Amazon Bedrock.

The main design decision was cost. Live captioning is the expensive part of most tools, so EchoBridge does it in the browser with the Web Speech API. That costs $0 and sends no audio to the cloud. Only text reaches AWS, in three tiers:

1. **Tier 0, the browser.** Speech recognition runs locally. Before any text is sent, the client hashes it, and a repeated chunk never reaches the Lambda.
2. **Tier 1, Nova Micro.** Chunks of 800 characters or less go to `us.amazon.nova-micro-v1:0`, which returns up to three structured cards.
3. **Tier 2, Nova Lite.** Only when a listener clicks "Simplify / Analogy" or "Generate Session Takeaways" does the app call `us.amazon.nova-lite-v1:0`.

Every call is capped at 600 tokens, uses temperature 0.2, and must return strict JSON. The Lambda's IAM policy allows `bedrock:InvokeModel` on those two models and nothing else.

## The "aha" moment

I tested the first version by speaking about Amazon S3 into the mic. Every card that came back was about serverless computing, because my offline fallback only matched a fixed word list from the demo lecture. The app looked smart only on the script I had written for it.

That was a useful failure. It showed me two things. First, a fallback that only works on your own demo isn't a fallback. I rewrote it to find questions, action items, "X is a Y" definitions and service names in any text. Second, browser speech recognition returns long run-on text with no punctuation, so the sentence splitting I'd assumed doesn't hold. The extractor now cuts long runs by word count. The real fix is the Bedrock path, which understands any topic, and the fallback now exists only so the app degrades gracefully.

## A tip that helped

The Amplify skill for the AWS Agent Toolkit is one command: `aws agent-toolkit add-skill --skill-name aws-amplify`. Once it's installed, the coding agent follows Amplify's own conventions for auth, data, functions and deployment. One detail from its deployment guide mattered: `amplify_outputs.json` is gitignored and generated at build time, so the build config calls `npx ampx pipeline-deploy`.

## What I learned and would change

- Build the real model path first and the fallback second. I did it the other way around and had to rewrite the fallback after real speech broke it.
- Guest write access makes the demo frictionless, but it's open to abuse. In production I'd add rate limits and let rooms be owner-controlled.
- I'd add translation. The same pipeline could turn English lectures into Urdu, Hindi or Spanish captions, which would help the learners who most lack tools like this.
- I'd measure the effect on learners. Social good needs numbers, so the next step is a pilot with a classroom and a short comprehension quiz before and after.

## What it costs to run

All figures below are estimates from Bedrock list prices (Nova Micro $0.035 per million input tokens and $0.14 per million output tokens, Nova Lite $0.06 and $0.24). The telemetry pill in the room shows the same estimate live.

- Captions: $0, because they run in the browser.
- A one-hour lecture with an extraction pulse about every 350 characters: roughly 40 Micro calls, which comes to well under one cent.
- Each "Simplify" click: about $0.0001.
- Amplify Hosting, AppSync, DynamoDB, Lambda and Cognito: within the free tier at this scale.

A full class session therefore costs about a cent or less in model fees, which is why a school or a volunteer group can run it.
