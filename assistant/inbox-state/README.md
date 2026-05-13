# inbox-state — paste raw inputs here

The agents read from this folder. Until MCP connectors for email / messaging / social are wired up, this is the manual handoff point.

Conventions:

- One file per source, plain text or markdown.
- For email, one file per account: `email-<label>.md` (e.g. `email-work.md`, `email-personal.md`, `email-investor.md`).
- For each message, include sender, timestamp, subject (if email), and body. Threading: keep replies in order under the original.
- After triage, you can clear the file or move processed content into `assistant/comms-log/` if you want history.

Expected files (create as needed, none are required):

- `email-<account>.md`
- `whatsapp.md`
- `sms.md`
- `messenger.md`
- `calls.md`
- `linkedin.md`
- `twitter.md`
- `instagram.md`
- `facebook.md`
- `calendar-today.md`
- `calendar-week.md`

See `assistant/README.md` for the full daily flow.
