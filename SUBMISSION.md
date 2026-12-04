# Submission checklist

| Requirement | Status | Evidence / next step |
|---|---|---|
| Agent Toolkit proof | Done | `docs/agent-toolkit-proof.txt` (`aws agent-toolkit add-skill --skill-name aws-amplify`). Add a screenshot of the terminal. |
| Amplify deployment | You | `aws login`, push to GitHub, then Amplify Console -> Host web app. `amplify.yml` is ready. |
| Live public URL | You | Open the `*.amplifyapp.com` URL in a private window and run the simulated lecture. |
| GitHub repo | You | Create a public repo and push (see below). README is ready. |
| Demo video (< 3 min) | You | Follow `DEMO_SCRIPT.md` (2.5 min). |
| Article (500+ words) | Draft ready | `ARTICLE.md`. Replace the cost estimates with real numbers from your deployed run, then publish on Builder Center. |
| Category tag | You | Add `#social-good` in Builder Center. |
| Original work | Yes | Not published before. |

## Before judging
1. Enable Nova Micro and Nova Lite in Bedrock (us-east-1 or us-west-2).
2. After deploy, confirm the pill shows "Nova Micro" after a pulse. If it shows "Local", check the Lambda logs.
3. Test the public URL on a phone as a listener.

## Push to GitHub
```bash
git add -A && git commit -m "EchoBridge"
git branch -M main
git remote add origin https://github.com/<you>/echobridge.git
git push -u origin main
```
