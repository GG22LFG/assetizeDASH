# Personal Assistant — Workspace

This folder is the working memory of your chief-of-staff agent system. Each subfolder has a single purpose.

## Folder map

| Folder | Purpose |
|---|---|
| `inbox-state/` | Raw inputs you paste in: emails, message exports, calendar, social activity. The agents read from here. |
| `drafts/` | Draft email replies the agents write, organised by date. `status: needs-approval` until you send. |
| `briefings/` | Daily morning briefs. One file per day: `YYYY-MM-DD.md`. |
| `debriefs/` | Daily evening debriefs. One file per day: `YYYY-MM-DD.md`. |
| `followups/` | `open.md` — the persistent register of everything you're waiting on. Monthly archives for closed items. |
| `comms-log/` | Optional. Long-term unified log of cross-channel conversations if you want history. |

## How to use it — daily flow

Briefings are **on-demand**. There's no schedule; you trigger them.

### Morning

1. Open Claude Code on this repo.
2. Paste fresh content into `assistant/inbox-state/` (see the file map below). For the on-demand model this is the only manual step — and once MCP connectors are wired up (see *Integrations* below) it disappears.
3. Say: **"morning brief"**.
4. You'll get a single document (also saved to `briefings/YYYY-MM-DD.md`) with: top 3 for today, schedule, inbox triage, messages, social, follow-ups, do-not-forget, and recommended first move.
5. For URGENT and IMPORTANT emails, drafts are already written in `drafts/YYYY-MM-DD/`. Review, edit, send.

### During the day

Ask anytime:

- `triage my inbox` — re-runs email triage on new content.
- `what's on WhatsApp / SMS / LinkedIn` — channel-specific check.
- `next up` — calendar look-ahead.
- `what am I waiting on` — open follow-ups.
- `close <follow-up>` — marks it done.
- `draft a reply to <person>` — explicit drafting on demand.

### Evening

Say: **"debrief"**. You get an honest end-of-day recap (what got done, what slipped, what's open, tomorrow's setup) saved to `debriefs/YYYY-MM-DD.md`. Anything that slipped is rolled forward to follow-ups automatically.

## inbox-state file map

Create or paste into these as content arrives:

| File | Contents |
|---|---|
| `inbox-state/email-<account>.md` | Recent messages from each account. One file per address (e.g. `email-work.md`, `email-personal.md`). |
| `inbox-state/whatsapp.md` | Recent WhatsApp threads (exports, screenshots OCR'd, or pasted text). |
| `inbox-state/sms.md` | SMS / iMessage threads. |
| `inbox-state/messenger.md` | FB Messenger threads. |
| `inbox-state/calls.md` | Missed calls + voicemail transcripts. |
| `inbox-state/linkedin.md` | LinkedIn DMs, connection requests, mentions. |
| `inbox-state/twitter.md` | Twitter/X DMs, mentions, replies. |
| `inbox-state/instagram.md` | IG DMs and mentions. |
| `inbox-state/facebook.md` | Facebook activity (non-Messenger). |
| `inbox-state/calendar-today.md` | Today's events. |
| `inbox-state/calendar-week.md` | Rest of the week. |

You don't need all of these every day — only what's changed.

## Integrations to wire up next

The agents are written to operate the moment a real connector exists. Right now this environment has MCP servers for: **GitHub, Linear, Notion, ClickUp, Vercel, Canva, Google Drive**. None of those covers email, messaging, or social.

To remove the paste step, add these MCP servers (or equivalents) when you're ready:

| Channel | Likely connector |
|---|---|
| Email (Gmail) | Gmail MCP server, or Google Workspace via a custom server |
| Email (Outlook/365) | Microsoft Graph MCP server |
| Calendar | Google Calendar / Microsoft Graph |
| WhatsApp | WhatsApp Business API (or a personal bridge) |
| SMS | Twilio MCP, or carrier API |
| LinkedIn | No official API for DMs — typically a browser-automation MCP |
| Twitter / X | X API v2 (limited DM access) |
| Instagram / Facebook | Meta Graph API (business accounts only for DMs) |
| Calls / Voicemail | Carrier voicemail transcription → forwarded email, then Gmail MCP |

Once a connector is live, edit the matching subagent in `.claude/agents/` to read from the MCP tool instead of `inbox-state/`. The rest of the system — triage rules, draft format, follow-up register, briefing layout — stays the same.

## Subagents (in `.claude/agents/`)

| Agent | Triggers on |
|---|---|
| `email-triage` | "triage", "inbox", "what's in my email" |
| `comms-aggregator` | "messages", "WhatsApp", "SMS" |
| `social-monitor` | "social", "LinkedIn", "Twitter", "IG", "FB" |
| `calendar-manager` | "calendar", "schedule", "what's on today/tomorrow" |
| `morning-briefer` | "morning brief", "brief me", "what's today" |
| `evening-debriefer` | "debrief", "wrap up", "end of day" |
| `followup-tracker` | "follow-ups", "open threads", "what am I waiting on", "close <item>" |

The main agent (Claude Code in this repo) routes based on the operating manual in `/CLAUDE.md`.

## Tuning

- **Voice for drafts:** Once a few drafts have been sent, drop a couple of your own sent emails into `assistant/drafts/voice-samples/` and tell the agent "use these as voice reference." Drafts will match your style.
- **Importance thresholds:** Edit `.claude/agents/email-triage.md` if "URGENT" is being applied too generously or too sparingly.
- **What counts as a priority:** Tell the agent your current goals (e.g. "launch is next Friday, treat anything about launch as URGENT until then"). It carries that through the day.
