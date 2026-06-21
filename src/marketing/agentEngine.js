// CRBRL.AI — Marketing Manager Agent Engine
// A self-contained, deterministic simulation of an always-on marketing agent.
// It exposes a pure data layer so the UI can render scans, sentiment, ideated
// campaigns, scheduled posts, A/B experiments, and learning metrics without
// any external services. In production these stubs map cleanly onto:
//   - listening:  X/Twitter API v2, Reddit, Discord, Telegram, Farcaster,
//                 Mirror, HackerNews, Bluesky, IG Graph, TikTok, YouTube
//   - generate:   Claude / GPT for copy, Sora / Veo / Runway for video,
//                 Imagen / Ideogram / Flux for stills
//   - schedule:   Buffer / Hootsuite / native Graph APIs
//   - experiment: in-house bandit + uplift modelling

const PLATFORMS = ["X", "Instagram", "LinkedIn", "YouTube"];

const SOURCES = [
  { id: "x",        label: "X / Twitter",       weight: 0.28 },
  { id: "reddit",   label: "Reddit",            weight: 0.16 },
  { id: "discord",  label: "Discord servers",   weight: 0.12 },
  { id: "telegram", label: "Telegram channels", weight: 0.10 },
  { id: "farcaster",label: "Farcaster",         weight: 0.07 },
  { id: "linkedin", label: "LinkedIn",          weight: 0.10 },
  { id: "youtube",  label: "YouTube comments",  weight: 0.07 },
  { id: "hn",       label: "Hacker News",       weight: 0.05 },
  { id: "tiktok",   label: "TikTok",            weight: 0.05 },
];

const AUDIENCE_THEMES = [
  "RWA tokenization",
  "AI x crypto convergence",
  "On-chain provenance",
  "Fraud rollback / consumer protection",
  "Yield-bearing collectibles",
  "Fractional luxury (watches / art)",
  "AI-native compliance & KYC",
  "Programmable royalties",
  "Cross-chain liquidity",
  "Institutional adoption of RWAs",
];

// --------- deterministic pseudo-random helpers ---------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seedFromDate(d) {
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function pickN(rng, arr, n) {
  const c = [...arr];
  const out = [];
  while (out.length < n && c.length) {
    out.push(c.splice(Math.floor(rng() * c.length), 1)[0]);
  }
  return out;
}
function range(n) { return Array.from({ length: n }, (_, i) => i); }

// --------- scan generation -----------------------------------------------
const SCAN_WINDOWS = [
  { label: "Morning",   hour: 7,  utc: "07:00" },
  { label: "Midday",    hour: 13, utc: "13:00" },
  { label: "Evening",   hour: 20, utc: "20:00" },
];

function genPost(rng, theme, source) {
  const TEMPLATES = [
    `Just saw another fraud rollback story — when will mainstream platforms catch up? ${theme}`,
    `Why is nobody talking about ${theme}? The on-chain data is screaming.`,
    `Hot take: ${theme} is the only thing that matters in Q3.`,
    `Mid-curve take incoming: ${theme} > L2 narratives.`,
    `If ${theme} actually works, every legacy custodian is cooked.`,
    `${theme} is what RWAs were supposed to be from day one.`,
    `My grandma asked me about ${theme} today. We are early-late.`,
    `The whole pitch of ${theme} only lands if the AI layer is auditable.`,
    `Anybody else watching the volume spike on ${theme}?`,
    `Spent the weekend on ${theme}. Convinced the next bull run rhymes with this.`,
  ];
  const sentimentBias = rng();
  const sent = sentimentBias > 0.78 ? "positive"
              : sentimentBias < 0.18 ? "negative"
              : "neutral";
  const engagement = Math.round(50 + rng() * 2400);
  return {
    source: source.label,
    sourceId: source.id,
    text: TEMPLATES[Math.floor(rng() * TEMPLATES.length)],
    theme,
    sentiment: sent,
    sentimentScore: Number((sentimentBias * 2 - 1).toFixed(2)), // -1..+1
    engagement,
    author: `@${pick(rng, ["onchainlee","rwa_anon","sushiwatcher","dani_eth","provenance.eth","lux_collector","gm_alpha","kibo","midcurver"])}`,
  };
}

export function generateScan(window, date = new Date()) {
  const seed = seedFromDate(date) + window.hour;
  const rng = mulberry32(seed);
  const POSTS_PER = 9;
  const themes = pickN(rng, AUDIENCE_THEMES, 5);
  const posts = range(POSTS_PER).map(() =>
    genPost(rng, pick(rng, themes), pick(rng, SOURCES))
  );

  // aggregate metrics
  const sentCounts = posts.reduce((m, p) => (m[p.sentiment] = (m[p.sentiment] || 0) + 1, m),
                                  { positive: 0, neutral: 0, negative: 0 });
  const themeCounts = posts.reduce((m, p) => (m[p.theme] = (m[p.theme] || 0) + 1, m), {});
  const topThemes = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  const totalEng = posts.reduce((s, p) => s + p.engagement, 0);
  const netSentiment = posts.reduce((s, p) => s + p.sentimentScore, 0) / posts.length;

  return {
    window: window.label,
    runAt: `${window.utc} UTC`,
    seed,
    posts,
    summary: writeScanSummary(window, topThemes, sentCounts, netSentiment),
    sentiment: sentCounts,
    netSentiment: Number(netSentiment.toFixed(2)),
    topThemes,
    totalEngagement: totalEng,
    sourceBreakdown: SOURCES.map(s => ({
      source: s.label,
      mentions: posts.filter(p => p.sourceId === s.id).length,
    })),
  };
}

function writeScanSummary(window, topThemes, sentCounts, net) {
  const tone = net > 0.15 ? "bullish"
              : net < -0.15 ? "bearish / defensive"
              : "mixed and exploratory";
  const lead = topThemes[0]?.name ?? "RWA tokenization";
  return [
    `${window.label} scan: target audience is leaning ${tone}.`,
    `Dominant conversation: "${lead}" with ${topThemes.map(t => t.name).slice(1).join(", ")} as secondaries.`,
    `Sentiment mix — ${sentCounts.positive} positive / ${sentCounts.neutral} neutral / ${sentCounts.negative} negative.`,
    `Action: lead with ${lead} angle; rebut FUD on negative threads with proof-of-reserve / rollback receipts.`,
  ].join(" ");
}

export function generateDailyScans(date = new Date()) {
  return SCAN_WINDOWS.map(w => generateScan(w, date));
}

// --------- ideation -------------------------------------------------------
const ANGLES = [
  { name: "Receipts thread",        hook: "Show, don't tell. Pull the on-chain receipts from this week." },
  { name: "Founder POV reel",       hook: "60s founder monologue answering the loudest objection from the scan." },
  { name: "Side-by-side demo",      hook: "Legacy custodian vs CRBRL.AI: same trade, two outcomes." },
  { name: "Carousel explainer",     hook: "10-slide deep dive: how rollback assurance actually works." },
  { name: "Meme + macro combo",     hook: "Meme on top, hard data underneath. Built to be screenshot-quoted." },
  { name: "Customer testimonial",   hook: "One real holder, one real fraud rollback, told in 45s." },
  { name: "Live AMA teaser",        hook: "Tease a 30-min AMA on the dominant theme; capture handles." },
  { name: "Data-viz drop",          hook: "Single chart. 0.2% baseline vs 7% industry. Captioned." },
];

function ideateCampaign(rng, theme, scan) {
  const angle = pick(rng, ANGLES);
  const negativeShare = scan.sentiment.negative / scan.posts.length;
  const stance = negativeShare > 0.33 ? "defensive (rebut FUD)"
                 : negativeShare < 0.12 ? "offensive (press advantage)"
                 : "balanced (educate + convert)";
  const platforms = pickN(rng, PLATFORMS, 2 + Math.floor(rng() * 3));
  const id = `CMP-${(scan.seed % 9000 + Math.floor(rng() * 1000)).toString(36).toUpperCase()}`;
  return {
    id,
    title: `${angle.name}: ${theme}`,
    theme,
    angle: angle.name,
    hook: angle.hook,
    stance,
    platforms,
    cta: pick(rng, [
      "Open a CRBRL.AI vault →",
      "See live rollback receipts →",
      "Join the next provenance drop →",
      "Reserve fractional access →",
      "DM \"Receipts\" for the data pack →",
    ]),
    estReach: Math.round(8000 + rng() * 92000),
    confidence: Number((0.55 + rng() * 0.4).toFixed(2)),
    rationale: `Scan flagged "${theme}" as a top-3 theme at ${stance}. ${angle.name} historically lifts CTR ${(2 + rng()*4).toFixed(1)}× on this audience.`,
  };
}

export function ideateFromScans(scans) {
  const seed = scans.reduce((s, sc) => s + sc.seed, 0);
  const rng = mulberry32(seed);
  // dedupe themes by frequency across all 3 scans
  const all = scans.flatMap(s => s.topThemes);
  const merged = {};
  all.forEach(t => merged[t.name] = (merged[t.name] || 0) + t.count);
  const ranked = Object.entries(merged).sort((a,b) => b[1]-a[1]).slice(0, 6).map(([n]) => n);
  return ranked.map(theme => ideateCampaign(rng, theme, scans[Math.floor(rng()*scans.length)]));
}

// --------- content / asset generation ------------------------------------
const PALETTES = [
  ["#00E5FF", "#0EA5E9", "#0B1220"],
  ["#7C3AED", "#22D3EE", "#0B1220"],
  ["#F472B6", "#22D3EE", "#0B1220"],
  ["#FACC15", "#0EA5E9", "#0B1220"],
];

const VIDEO_BEATS = [
  "0:00 Hook — surface the loudest objection from the scan",
  "0:05 Stakes — what the holder loses without rollback",
  "0:15 Reveal — CRBRL.AI rollback receipt on screen",
  "0:30 Proof — 0.2% vs 7% industry baseline overlay",
  "0:45 CTA — link in bio, vault open today",
];

export function generateAssets(campaign) {
  const rng = mulberry32(parseInt(campaign.id.replace(/[^0-9A-Z]/g, ""), 36) || 1);
  const palette = pick(rng, PALETTES);
  const variants = range(3).map(i => ({
    id: `${campaign.id}-V${i+1}`,
    palette,
    headline: pick(rng, [
      `${campaign.theme}: receipts inside.`,
      `Your custodian can't do this.`,
      `0.2% fraud baseline. Read that twice.`,
      `Rollback isn't reversal. It's protection.`,
      `${campaign.theme} — finally legible on-chain.`,
    ]),
    subline: campaign.hook,
    body: `${campaign.cta}`,
    aspectByPlatform: {
      X:          "16:9",
      Instagram:  "4:5",
      LinkedIn:   "1.91:1",
      YouTube:    "16:9",
    },
  }));
  const video = {
    id: `${campaign.id}-VID`,
    durationSec: 45,
    storyboard: VIDEO_BEATS,
    voiceover: "Confident, mid-tempo, founder-led. No music bed under VO.",
  };
  return { stills: variants, video };
}

// --------- scheduling -----------------------------------------------------
// Optimal posting heuristics by platform (UTC). Sourced from public posting-time
// research (Sprout, Hootsuite, Buffer 2024) averaged across B2C tech audiences.
const OPTIMAL_SLOTS_UTC = {
  X:         [13, 16, 21],         // 9am, 12pm, 5pm ET
  Instagram: [12, 17, 22],
  LinkedIn:  [12, 14, 18],         // weekday-skewed
  YouTube:   [16, 21],
};

export function buildSchedule(campaigns, startDate = new Date()) {
  const seed = seedFromDate(startDate) + 7;
  const rng = mulberry32(seed);
  const schedule = [];
  campaigns.forEach((c, ci) => {
    c.platforms.forEach((p) => {
      const slots = OPTIMAL_SLOTS_UTC[p] || [15];
      const dayOffset = (ci + Math.floor(rng() * 2)) % 7;
      const slot = slots[Math.floor(rng() * slots.length)];
      const when = new Date(startDate);
      when.setUTCDate(when.getUTCDate() + dayOffset);
      when.setUTCHours(slot, 0, 0, 0);
      schedule.push({
        id: `${c.id}-${p}`,
        campaignId: c.id,
        platform: p,
        when: when.toISOString(),
        slotLabel: `${when.toUTCString().slice(0, 16)} ${String(slot).padStart(2,"0")}:00 UTC`,
        status: rng() > 0.18 ? "queued" : "drafting",
        variant: `V${1 + Math.floor(rng() * 3)}`,
      });
    });
  });
  return schedule.sort((a, b) => a.when.localeCompare(b.when));
}

// --------- A/B experimentation -------------------------------------------
export function generateExperiments(campaigns) {
  const seed = campaigns.reduce((s, c) => s + c.id.length, 0) + 11;
  const rng = mulberry32(seed);
  return campaigns.slice(0, 4).map((c) => {
    const a = { variant: "A", impressions: 0, clicks: 0, ctr: 0 };
    const b = { variant: "B", impressions: 0, clicks: 0, ctr: 0 };
    a.impressions = Math.round(5000 + rng() * 25000);
    b.impressions = Math.round(5000 + rng() * 25000);
    const baseCTR = 0.018 + rng() * 0.04;
    const lift = (rng() - 0.4) * 0.6; // -24% .. +36%
    a.clicks = Math.round(a.impressions * baseCTR);
    b.clicks = Math.round(b.impressions * baseCTR * (1 + lift));
    a.ctr = +(a.clicks / a.impressions * 100).toFixed(2);
    b.ctr = +(b.clicks / b.impressions * 100).toFixed(2);
    const liftPct = +(((b.ctr - a.ctr) / a.ctr) * 100).toFixed(1);
    // crude 2-proportion z for display
    const p = (a.clicks + b.clicks) / (a.impressions + b.impressions);
    const se = Math.sqrt(p * (1 - p) * (1/a.impressions + 1/b.impressions));
    const z = se === 0 ? 0 : (b.clicks/b.impressions - a.clicks/a.impressions) / se;
    const significant = Math.abs(z) >= 1.96;
    return {
      campaignId: c.id,
      title: c.title,
      hypothesis: `Variant B (${c.angle} w/ stronger hook) lifts CTR vs control on ${c.platforms.join(", ")}.`,
      a, b,
      liftPct,
      z: +z.toFixed(2),
      significant,
      decision: significant
        ? (liftPct > 0 ? "PROMOTE B → roll out as new control" : "REVERT to A → archive B")
        : "KEEP RUNNING → not yet significant",
    };
  });
}

// --------- learning timeseries (used by perf chart) ----------------------
export function generateLearningCurve(days = 30) {
  const out = [];
  const rng = mulberry32(seedFromDate(new Date()) + 99);
  let ctr = 1.6, eng = 2.1, conv = 0.7;
  for (let i = days; i >= 0; i--) {
    // monotonic-ish improvement w/ noise
    ctr += (rng() - 0.35) * 0.08;
    eng += (rng() - 0.35) * 0.12;
    conv += (rng() - 0.4) * 0.05;
    ctr = Math.max(1.4, ctr);
    eng = Math.max(1.6, eng);
    conv = Math.max(0.5, conv);
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    out.push({
      day: `${d.getUTCMonth()+1}/${d.getUTCDate()}`,
      ctr: +ctr.toFixed(2),
      engagement: +eng.toFixed(2),
      conversion: +conv.toFixed(2),
    });
  }
  return out;
}

// --------- top-level orchestration --------------------------------------
export function runFullCycle(date = new Date()) {
  const scans = generateDailyScans(date);
  const campaigns = ideateFromScans(scans);
  const assetsByCampaign = Object.fromEntries(campaigns.map(c => [c.id, generateAssets(c)]));
  const schedule = buildSchedule(campaigns, date);
  const experiments = generateExperiments(campaigns);
  const learning = generateLearningCurve(30);
  return { date: date.toISOString(), scans, campaigns, assetsByCampaign, schedule, experiments, learning };
}

export const _internals = { SCAN_WINDOWS, PLATFORMS, SOURCES, OPTIMAL_SLOTS_UTC };
