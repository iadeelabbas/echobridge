# EchoBridge: 2.5-minute demo script

**0:00-0:20 Problem.** "In a lecture, a deaf student, a non-native speaker, or someone with ADHD can fall behind in seconds. Captions alone don't explain jargon. EchoBridge does both, live, for about a fifth of a cent per session."

**0:20-0:40 Launch.** Open the public URL. "No signup, no mic needed." Click **Launch Simulated Live Lecture**.

**0:40-1:10 Captions.** Captions stream in sentence by sentence. Drag the **text size** slider. "High contrast, resizable, screen-reader live region. Speech runs in the browser through the Web Speech API, so transcription costs $0."

**1:10-1:40 Cards and sync.** Concept, action item, and question cards appear. Open the room code on a phone or second tab as a listener. "Same room, synced through AppSync subscriptions on DynamoDB."

**1:40-2:05 Model routing.** Point at the telemetry pill. "Chunks of 800 characters or less go to Nova Micro. Repeated text hits the hash cache and never reaches Lambda, so the cache-hit counter rises." Click **Simplify / Analogy (Nova Lite)** on a card. "Only this click uses the larger model."

**2:05-2:25 Export.** Click **Generate Session Takeaways**, then **Download Study Notes**. Show the Markdown file.

**2:25-2:30 Close.** "Built on Amplify Gen 2: Cognito, AppSync, DynamoDB, Lambda, Bedrock. Accessible learning for everyone, at near-zero cost."
