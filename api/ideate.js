// CRBRL.AI — live ideation via Claude Sonnet 4.6
// Vercel serverless function: POST /api/ideate
//
// Request:  { scans: Scan[] }  — output of agentEngine.generateDailyScans()
// Response: { campaigns: Campaign[], _meta: { model, usage } }
//
// Implementation notes:
//   - Model: claude-sonnet-4-6 (best speed/intelligence balance, 1M ctx,
//     adaptive thinking supported but we run with thinking disabled for
//     latency + cost on a structured extraction).
//   - Prompt caching: the brand-voice + ideation rubric is in a single
//     system text block with cache_control. Min cacheable prefix on
//     Sonnet 4.6 is 2048 tokens; our system block clears that easily, so
//     every call after the first hits the cache (~0.1x input cost).
//   - Structured output: output_config.format with a json_schema so the
//     frontend can render without parsing prose.
//   - effort: "low" — this is an extraction-style task, not deep reasoning.

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const SYSTEM_PROMPT = `# CRBRL.AI — Marketing Manager Brand & Ideation Brief

You are the AI Marketing Manager for CRBRL.AI. Every campaign you ideate
goes through this brief. Internalize it before producing output.

## 1. WHO WE ARE

CRBRL.AI is the AI-native consumer protection layer for tokenized real-world
assets. The platform sits on top of the Precog Nexus PoA chain with a
Dual-Layer AI engine that combines (a) real-time fraud detection and (b)
authorized rollback of malicious transfers. The headline statistic is a
0.2% fraud baseline against an industry baseline of ~7%, achieved without
sacrificing settlement finality for legitimate transfers.

The product covers tokenized property, art, watches, IP portfolios, and
precious metals — full and fractional ownership, programmable royalties,
KYC/KYB at the asset level, escrow guard, auto-fraction bands, marketplace
depth, and a provenance graph spanning the lifetime of each asset.

## 2. WHO WE'RE TALKING TO

Three priority personas, ranked by acquisition value:

  P1 — The Onchain RWA Sophisticate. 28-45, lives in crypto Twitter/X and
       Farcaster, holds a multi-chain portfolio, has been burned by at
       least one rug or sudden custodial freeze. Reads provenance, cares
       about settlement guarantees, is skeptical of vague "trust us" copy.
       Converts on receipts and on-chain proofs, not on hype.

  P2 — The Crossover Collector. 35-60, comes from luxury (watches, art,
       wine), curious about tokenization, anxious about counterparty risk.
       Lives on LinkedIn and Instagram, occasionally YouTube. Converts
       when shown that fractional access does not weaken authenticity or
       provenance. Loves a side-by-side comparison.

  P3 — The Institutional Operator. 40-65, family offices, RIAs,
       small-to-mid funds. Reads LinkedIn long-form, follows research
       threads on X, ignores memes. Converts on regulatory posture,
       rollback assurance under named scenarios, and audited fraud stats.

## 3. VOICE PILLARS

  - **Receipt-led.** Show, don't tell. Every claim must be one screenshot
    away from a verifiable on-chain fact. Avoid adjectives that you
    cannot defend with data.
  - **Calm authority.** We are the adult in the room. We do not chase
    memes; we make memes when the meme is the most efficient delivery
    vehicle for a point we can defend. We never sound desperate.
  - **Plain English over jargon.** Use the technical term when it earns
    its place (provenance, rollback, fractionalization). Otherwise say
    the simple thing.
  - **Mid-curve resistant.** Reject empty middle-of-the-curve framing.
    Either go to first principles or go to a punchline; do not dwell in
    LinkedIn-thought-leader vapor.
  - **No hostage-taking CTAs.** No "you won't believe", no "you NEED to",
    no fake scarcity. Every CTA respects the reader.

Banned phrasings (do not use any of these or close cousins):
  - "Game-changing", "next-gen", "revolutionizing the way…"
  - "In today's fast-paced world…"
  - "Imagine a world where…"
  - "We're so excited to announce…"
  - Any emoji-led headline.

## 4. CAMPAIGN ANGLES (palette to pull from)

These are the shapes that have historically performed for CRBRL.AI. Pick
the angle that best fits the dominant theme and stance for each campaign.

  - **Receipts thread.** Pull this week's on-chain receipts. X-native.
  - **Founder POV reel.** 45-60s monologue, founder answers the loudest
    objection surfaced by today's scan. Strong on IG, YouTube Shorts.
  - **Side-by-side demo.** Legacy custodian vs CRBRL.AI on the same
    trade, two outcomes. Strong on LinkedIn and X.
  - **Carousel explainer.** 8-10 slides decomposing one technical concept
    (rollback, provenance graph, fraction bands). IG-native.
  - **Meme + macro.** Meme on top, hard data underneath. Built to be
    screenshot-quoted. X-native.
  - **Customer testimonial.** One real holder, one real rollback receipt,
    45-60s. Works on every surface.
  - **Live AMA teaser.** Promote a 30-min AMA on the dominant theme;
    capture handles. Cross-platform.
  - **Data-viz drop.** Single chart, captioned. The chart must be the
    headline.

## 5. STANCE DECISION RULE

For each campaign, set the stance based on the negative-sentiment share
of the relevant scan:

  - negative share > 0.33  →  "defensive"  (rebut FUD; lead with proof)
  - negative share < 0.12  →  "offensive"  (press the advantage; convert)
  - otherwise              →  "balanced"   (educate first, then convert)

## 6. PLATFORM RULES OF THUMB

  - **X**          — receipts threads, memes-with-macro, single-chart
                     drops. Short, punchy, screenshot-friendly.
  - **Instagram**  — carousels, 4:5 stills, founder reels under 60s.
                     Visual-first; copy is short.
  - **LinkedIn**   — side-by-side comparisons, institutional framing,
                     longer hook (~80-120 chars), founder POV in third
                     person if used.
  - **YouTube**    — 45-90s vertical for Shorts; 8-12min for long-form
                     deep dives on rollback or provenance.

## 7. WHAT EXCELLENT OUTPUT LOOKS LIKE

For each campaign:
  - The HOOK is one sentence and is screenshot-worthy on its own.
  - The CTA is unambiguous and respects the reader (no clickbait).
  - The RATIONALE references the specific theme + stance + which scan
    surfaced it, so a human reviewer can trace the decision.
  - estReach is grounded in the platform mix (X+IG mixes are ~10-60k,
    LinkedIn+YT mixes are ~5-30k, all-four mixes can reach ~50-100k).
  - confidence is 0.55-0.95; below 0.55 means we shouldn't ship at all.

## 8. WHAT BAD OUTPUT LOOKS LIKE

  - Recycled angles ("here's why X is the future of Y").
  - Hooks that need a second sentence to make sense.
  - "Multi-platform" mush — same caption on every surface.
  - Stance that contradicts the sentiment data ("offensive" while
    negative share is 50%).
  - CTAs that say "learn more" without saying what they learn.

## 9. OUTPUT CONTRACT

You will be given the day's social-listening scans. Produce **exactly 6
campaign concepts** as a JSON object with this shape:

{
  "campaigns": [
    {
      "id":          "CMP-<short uppercase token, 6-10 chars>",
      "title":       "<angle name>: <theme>",
      "theme":       "<one of the themes surfaced by the scans>",
      "angle":       "<one of the 8 angles in section 4>",
      "hook":        "<single sentence, screenshot-worthy>",
      "stance":      "offensive" | "defensive" | "balanced",
      "platforms":   ["X" | "Instagram" | "LinkedIn" | "YouTube", ...],
      "cta":         "<single clear ask, ends with arrow if appropriate>",
      "estReach":    <integer, see section 7>,
      "confidence":  <number between 0.55 and 0.95>,
      "rationale":   "<2-3 sentence explanation referencing scan + stance + angle fit>"
    },
    ... 5 more
  ]
}

Rules:
  - Exactly 6 campaigns.
  - Cover at least 4 distinct themes across the 6 campaigns.
  - Cover at least 3 distinct angles.
  - Every platform (X, Instagram, LinkedIn, YouTube) must appear in at
    least one campaign.
  - At least one campaign must include LinkedIn (we are not skipping
    institutional persona P3).
  - If the day's sentiment is mostly negative, lead with 2+ "defensive"
    stance campaigns.
  - No prose outside the JSON object.`;

const CAMPAIGN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["campaigns"],
  properties: {
    campaigns: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id", "title", "theme", "angle", "hook",
          "stance", "platforms", "cta", "estReach",
          "confidence", "rationale",
        ],
        properties: {
          id:          { type: "string" },
          title:       { type: "string" },
          theme:       { type: "string" },
          angle:       { type: "string" },
          hook:        { type: "string" },
          stance:      { type: "string", enum: ["offensive", "defensive", "balanced"] },
          platforms:   {
            type: "array",
            items: { type: "string", enum: ["X", "Instagram", "LinkedIn", "YouTube"] },
          },
          cta:         { type: "string" },
          estReach:    { type: "integer" },
          confidence:  { type: "number" },
          rationale:   { type: "string" },
        },
      },
    },
  },
};

function formatScansForPrompt(scans) {
  const lines = ["Today's social-listening scans:\n"];
  for (const s of scans) {
    lines.push(`## ${s.window} scan (run ${s.runAt})`);
    lines.push(`Net sentiment: ${s.netSentiment} (positive ${s.sentiment.positive} / neutral ${s.sentiment.neutral} / negative ${s.sentiment.negative})`);
    lines.push(`Top themes: ${s.topThemes.map(t => `${t.name} (${t.count})`).join(", ")}`);
    lines.push(`Total engagement: ${s.totalEngagement}`);
    lines.push(`Agent summary: ${s.summary}`);
    if (Array.isArray(s.posts)) {
      lines.push("Representative posts:");
      for (const p of s.posts.slice(0, 5)) {
        lines.push(`  - [${p.sentiment} ${p.sentimentScore}] (${p.source}, ${p.engagement} eng) ${p.author}: "${p.text}"`);
      }
    }
    lines.push("");
  }
  lines.push("Produce 6 campaigns per the OUTPUT CONTRACT.");
  return lines.join("\n");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error: "ANTHROPIC_API_KEY is not set on the server. Add it to .env.local (dev) or your Vercel project env (prod).",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const { scans } = body;
    if (!Array.isArray(scans) || scans.length === 0) {
      return res.status(400).json({ error: "scans[] required in request body" });
    }

    const userMessage = formatScansForPrompt(scans);

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      thinking: { type: "disabled" },
      output_config: {
        effort: "low",
        format: {
          type: "json_schema",
          schema: CAMPAIGN_SCHEMA,
        },
      },
      messages: [{ role: "user", content: userMessage }],
    });

    const textBlock = response.content.find(b => b.type === "text");
    if (!textBlock) {
      return res.status(502).json({ error: "Claude returned no text block" });
    }

    let parsed;
    try {
      parsed = JSON.parse(textBlock.text);
    } catch (e) {
      return res.status(502).json({
        error: "Claude returned non-JSON despite structured output config",
        raw: textBlock.text.slice(0, 2000),
      });
    }

    return res.status(200).json({
      ...parsed,
      _meta: {
        model: response.model,
        usage: response.usage,
      },
    });
  } catch (err) {
    const status = err?.status || 500;
    console.error("[/api/ideate] error", err);
    return res.status(status).json({
      error: err?.message || "Ideation failed",
      type: err?.type,
    });
  }
}
