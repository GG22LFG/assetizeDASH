import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  AreaChart, Area,
  PieChart, Pie, Cell, Legend,
  BarChart, Bar,
} from "recharts";
import {
  Radar as RadarIcon, Sparkles, Megaphone, Image as ImageIcon, Video,
  CalendarClock, FlaskConical, Activity, Brain, Globe2, Twitter, Linkedin,
  Youtube, Instagram, RefreshCw, ChevronRight, Eye, ThumbsUp, ThumbsDown,
  Minus, Zap, Wand2, ArrowUpRight, ArrowDownRight, Send,
} from "lucide-react";
import {
  runFullCycle, generateScan, _internals,
  generateAssets, buildSchedule, generateExperiments,
} from "./agentEngine.js";

/**
 * CRBRL.AI — AI Marketing Manager
 * Always-on agent surface. Five pillars:
 *   1. Listening   — 3x daily scans w/ summaries + sentiment + theme rank
 *   2. Ideation    — campaign concepts auto-derived from scan deltas
 *   3. Studio      — generated stills + storyboards per platform
 *   4. Scheduler   — multi-platform queue at optimal UTC slots
 *   5. A/B Lab     — live experiments, lift, decision, learning curve
 */

const PLATFORM_ICON = {
  X: Twitter,
  Instagram: Instagram,
  LinkedIn: Linkedin,
  YouTube: Youtube,
};

const SENT_COLOR = {
  positive: "#22D3EE",
  neutral:  "#64748B",
  negative: "#F472B6",
};

// ---------- tiny atoms ----------
const Chip = ({ children, tone = "default" }) => {
  const tones = {
    default: "border-cyan-400/30 text-cyan-200 bg-cyan-400/5",
    warn:    "border-pink-400/40 text-pink-200 bg-pink-400/5",
    ok:      "border-emerald-400/40 text-emerald-200 bg-emerald-400/5",
    muted:   "border-slate-500/40 text-slate-300 bg-slate-500/5",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] uppercase tracking-wider ${tones[tone]}`}>
      {children}
    </span>
  );
};

const Card = ({ title, icon: Icon, right, children, accent = "cyan" }) => {
  const ring = accent === "pink"   ? "ring-pink-400/20"
              : accent === "violet" ? "ring-violet-400/20"
              : accent === "emerald" ? "ring-emerald-400/20"
              : "ring-cyan-400/20";
  return (
    <div className={`relative rounded-2xl bg-slate-950/70 ring-1 ${ring} backdrop-blur p-4 overflow-hidden`}>
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-cyan-200">
          {Icon && <Icon size={16} />}
          <h3 className="text-sm font-semibold tracking-wide">{title}</h3>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
};

const Stat = ({ label, value, delta, trend = "up" }) => (
  <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-3">
    <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
    <div className="mt-1 text-xl font-semibold text-cyan-100 tabular-nums">{value}</div>
    {delta != null && (
      <div className={`mt-1 inline-flex items-center gap-1 text-[11px] ${trend === "up" ? "text-emerald-300" : "text-pink-300"}`}>
        {trend === "up" ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        {delta}
      </div>
    )}
  </div>
);

// ---------- sentiment summary block ----------
function SentimentBar({ counts }) {
  const total = counts.positive + counts.neutral + counts.negative || 1;
  const pct = k => (counts[k] / total) * 100;
  return (
    <div className="w-full h-2 rounded-full overflow-hidden bg-slate-800/60 flex">
      <div style={{ width: `${pct("positive")}%`, background: SENT_COLOR.positive }} />
      <div style={{ width: `${pct("neutral")}%`,  background: SENT_COLOR.neutral }} />
      <div style={{ width: `${pct("negative")}%`, background: SENT_COLOR.negative }} />
    </div>
  );
}

// ---------- listening panel ----------
function ListeningPanel({ scans, selectedScanIdx, setScanIdx }) {
  const scan = scans[selectedScanIdx];
  return (
    <Card
      title={`Listening — 3× Daily Scans`}
      icon={RadarIcon}
      right={
        <div className="flex gap-1">
          {scans.map((s, i) => (
            <button
              key={s.window}
              onClick={() => setScanIdx(i)}
              className={`px-2 py-1 rounded-md text-[10px] uppercase tracking-wider border ${
                i === selectedScanIdx
                  ? "border-cyan-400/60 bg-cyan-400/10 text-cyan-100"
                  : "border-slate-700/60 text-slate-300 hover:text-cyan-200"
              }`}
            >
              {s.window} · {s.runAt}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-12 lg:col-span-7 space-y-3">
          <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.03] p-3">
            <div className="text-[10px] uppercase tracking-wider text-cyan-300 mb-1 flex items-center gap-1">
              <Brain size={11} /> Agent summary
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{scan.summary}</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Stat label="Posts scanned" value={scan.posts.length * 14 /* extrapolated */} delta="+8% wow" />
            <Stat label="Net sentiment" value={scan.netSentiment} delta={scan.netSentiment > 0 ? "bullish" : "soft"} trend={scan.netSentiment > 0 ? "up" : "down"} />
            <Stat label="Total engagement" value={scan.totalEngagement.toLocaleString()} delta="+12% vs prev scan" />
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Sentiment mix</div>
            <SentimentBar counts={scan.sentiment} />
            <div className="mt-2 flex gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1"><ThumbsUp size={11} className="text-cyan-300" /> {scan.sentiment.positive} positive</span>
              <span className="inline-flex items-center gap-1"><Minus size={11} className="text-slate-400" /> {scan.sentiment.neutral} neutral</span>
              <span className="inline-flex items-center gap-1"><ThumbsDown size={11} className="text-pink-300" /> {scan.sentiment.negative} negative</span>
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Source breakdown</div>
            <div className="h-40">
              <ResponsiveContainer>
                <BarChart data={scan.sourceBreakdown} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="source" tick={{ fill: "#94a3b8", fontSize: 10 }} angle={-25} dy={6} interval={0} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "#020617", border: "1px solid #334155", fontSize: 12 }} />
                  <Bar dataKey="mentions" fill="#22d3ee" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5 space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Top themes (this scan)</div>
          {scan.topThemes.map((t, i) => (
            <div key={t.name} className="flex items-center justify-between rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-cyan-400 tabular-nums text-xs">#{i+1}</span>
                <span className="text-sm text-slate-100">{t.name}</span>
              </div>
              <Chip>{t.count} mentions</Chip>
            </div>
          ))}

          <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-3">Live post stream</div>
          <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
            {scan.posts.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-300">{p.author}</span>
                  <div className="flex items-center gap-2">
                    <Chip tone="muted">{p.source}</Chip>
                    <Chip tone={p.sentiment === "positive" ? "ok" : p.sentiment === "negative" ? "warn" : "muted"}>
                      {p.sentiment} {p.sentimentScore >= 0 ? "+" : ""}{p.sentimentScore}
                    </Chip>
                  </div>
                </div>
                <p className="text-slate-200 leading-snug">{p.text}</p>
                <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1"><Eye size={10} />{p.engagement.toLocaleString()}</span>
                  <span>· theme: <span className="text-cyan-300">{p.theme}</span></span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ---------- ideation panel ----------
function IdeationPanel({ campaigns, selectedId, setSelectedId }) {
  return (
    <Card
      title="Ideation — Auto-derived Campaign Concepts"
      icon={Sparkles}
      accent="violet"
      right={<Chip>seeded by today's scans</Chip>}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {campaigns.map((c) => {
          const active = selectedId === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`text-left rounded-xl border p-3 transition ${
                active
                  ? "border-cyan-400/60 bg-cyan-400/[0.04] ring-1 ring-cyan-400/30"
                  : "border-slate-700/50 bg-slate-900/40 hover:border-cyan-400/40"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase tracking-wider text-cyan-300">{c.id}</span>
                <Chip tone={c.stance.startsWith("offensive") ? "ok" : c.stance.startsWith("defensive") ? "warn" : "default"}>
                  {c.stance}
                </Chip>
              </div>
              <div className="text-sm font-semibold text-slate-100 leading-snug">{c.title}</div>
              <div className="mt-1 text-xs text-slate-300 leading-snug">{c.hook}</div>
              <div className="mt-2 flex flex-wrap gap-1">
                {c.platforms.map(p => {
                  const Icon = PLATFORM_ICON[p];
                  return (
                    <span key={p} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-700/60 text-[10px] text-slate-300">
                      {Icon && <Icon size={10} />} {p}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>est. reach <span className="text-cyan-200">{c.estReach.toLocaleString()}</span></span>
                <span>confidence <span className="text-cyan-200">{(c.confidence*100).toFixed(0)}%</span></span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

// ---------- studio (generated assets) ----------
function StudioPanel({ campaign, assets }) {
  if (!campaign || !assets) return null;
  return (
    <Card
      title="Content Studio — Generated Assets"
      icon={Wand2}
      accent="emerald"
      right={<Chip tone="ok">3 still variants · 1 storyboard</Chip>}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {assets.stills.map((s) => (
          <PreviewTile key={s.id} variant={s} campaign={campaign} />
        ))}
      </div>
      <div className="mt-3 rounded-xl border border-slate-700/50 bg-slate-900/40 p-3">
        <div className="flex items-center gap-2 mb-2 text-cyan-200 text-sm">
          <Video size={14} /> Storyboard · {assets.video.durationSec}s
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-5 gap-2 text-[11px]">
          {assets.video.storyboard.map((beat, i) => (
            <li key={i} className="rounded-md border border-slate-700/40 bg-slate-950/60 p-2 text-slate-200 leading-snug">
              {beat}
            </li>
          ))}
        </ol>
        <div className="mt-2 text-[11px] text-slate-400">VO direction · {assets.video.voiceover}</div>
      </div>
    </Card>
  );
}

function PreviewTile({ variant, campaign }) {
  const [p1, p2, bg] = variant.palette;
  return (
    <div className="rounded-xl overflow-hidden border border-slate-700/50">
      <div
        className="relative aspect-[4/5] p-4 flex flex-col justify-between"
        style={{
          background: `radial-gradient(120% 80% at 20% 10%, ${p1}33 0%, transparent 60%), radial-gradient(120% 80% at 80% 90%, ${p2}33 0%, transparent 60%), ${bg}`,
        }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: `linear-gradient(120deg, transparent 0%, ${p1}11 50%, transparent 100%)` }} />
        <div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest" style={{ color: p1 }}>
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: p1 }} />
            CRBRL.AI · {variant.id}
          </div>
          <h4 className="mt-3 text-xl font-bold leading-tight text-white">{variant.headline}</h4>
          <p className="mt-1 text-xs text-slate-200/80 leading-snug">{variant.subline}</p>
        </div>
        <div>
          <div className="text-[10px] text-slate-300/70 mb-1">CTA</div>
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 backdrop-blur text-xs text-white">
            {variant.body} <ChevronRight size={12} />
          </div>
        </div>
      </div>
      <div className="bg-slate-950/70 px-3 py-2 text-[10px] text-slate-300 flex items-center gap-3 flex-wrap">
        {Object.entries(variant.aspectByPlatform).map(([p, a]) => {
          const Icon = PLATFORM_ICON[p];
          return (
            <span key={p} className="inline-flex items-center gap-1">
              {Icon && <Icon size={10} />} {p} · {a}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scheduler ----------
function SchedulerPanel({ schedule }) {
  const byDay = useMemo(() => {
    const m = {};
    schedule.forEach(s => {
      const d = s.when.slice(0, 10);
      (m[d] = m[d] || []).push(s);
    });
    return m;
  }, [schedule]);

  return (
    <Card
      title="Scheduler — 7-Day Multi-platform Queue"
      icon={CalendarClock}
      right={<Chip>posting times in UTC · auto-optimized per platform</Chip>}
    >
      <div className="grid grid-cols-7 gap-2">
        {Object.entries(byDay).slice(0, 7).map(([day, posts]) => (
          <div key={day} className="rounded-lg border border-slate-700/50 bg-slate-900/40 p-2 min-h-[180px]">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">{day}</div>
            <div className="space-y-1.5">
              {posts.map(p => {
                const Icon = PLATFORM_ICON[p.platform];
                return (
                  <div key={p.id} className="rounded-md border border-slate-700/40 bg-slate-950/60 p-1.5 text-[10px]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-flex items-center gap-1 text-cyan-200">
                        {Icon && <Icon size={10} />} {p.platform}
                      </span>
                      <span className="text-slate-400">{p.when.slice(11, 16)} UTC</span>
                    </div>
                    <div className="text-slate-300 leading-tight">{p.campaignId} · {p.variant}</div>
                    <Chip tone={p.status === "queued" ? "ok" : "muted"}>{p.status}</Chip>
                  </div>
                );
              })}
              {!posts.length && <div className="text-[10px] text-slate-500">—</div>}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ---------- A/B lab + learning ----------
function ABLab({ experiments, learning }) {
  return (
    <Card
      title="A/B Lab — Live Experiments & Learning"
      icon={FlaskConical}
      accent="pink"
      right={<Chip tone="warn">2-prop z-test · α=0.05</Chip>}
    >
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-12 lg:col-span-7 space-y-2">
          {experiments.map(e => (
            <div key={e.campaignId} className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-3">
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm text-slate-100 font-medium">{e.title}</div>
                <Chip tone={e.significant ? "ok" : "muted"}>
                  z={e.z} {e.significant ? "· significant" : "· not yet"}
                </Chip>
              </div>
              <div className="text-[11px] text-slate-400 mb-2">{e.hypothesis}</div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <VariantBlock v={e.a} />
                <VariantBlock v={e.b} highlight={e.liftPct > 0} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className={`${e.liftPct >= 0 ? "text-emerald-300" : "text-pink-300"} inline-flex items-center gap-1`}>
                  {e.liftPct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  Lift {e.liftPct >= 0 ? "+" : ""}{e.liftPct}%
                </span>
                <span className="text-cyan-200">Decision · {e.decision}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="col-span-12 lg:col-span-5">
          <div className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-3 h-full">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">30-day learning curve</div>
            <div className="h-64">
              <ResponsiveContainer>
                <AreaChart data={learning} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"  stopColor="#22d3ee" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"  stopColor="#a78bfa" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"  stopColor="#f472b6" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#020617", border: "1px solid #334155", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="ctr"        stroke="#22d3ee" fill="url(#g1)" name="CTR %" />
                  <Area type="monotone" dataKey="engagement" stroke="#a78bfa" fill="url(#g2)" name="Eng %" />
                  <Area type="monotone" dataKey="conversion" stroke="#f472b6" fill="url(#g3)" name="Conv %" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              Agent retrains the bandit nightly. Winning variants are promoted to control;
              losers are archived with their feature vector for future ideation.
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function VariantBlock({ v, highlight }) {
  return (
    <div className={`rounded-lg border p-2 ${highlight ? "border-cyan-400/40 bg-cyan-400/[0.04]" : "border-slate-700/50 bg-slate-950/40"}`}>
      <div className="text-[10px] uppercase tracking-wider text-slate-400">Variant {v.variant}</div>
      <div className="grid grid-cols-3 gap-1 mt-1">
        <div><div className="text-[9px] text-slate-500">IMPR</div><div className="text-slate-100 tabular-nums">{v.impressions.toLocaleString()}</div></div>
        <div><div className="text-[9px] text-slate-500">CLICKS</div><div className="text-slate-100 tabular-nums">{v.clicks.toLocaleString()}</div></div>
        <div><div className="text-[9px] text-slate-500">CTR</div><div className="text-slate-100 tabular-nums">{v.ctr}%</div></div>
      </div>
    </div>
  );
}

// ---------- agent header ----------
function AgentHeader({ cycle, onRescan, scanning, runTimestamps, onLiveIdeate, ideating, liveMeta }) {
  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900 p-4 mb-4 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="relative flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-[10px] uppercase tracking-[0.3em]">
            <Megaphone size={12} /> CRBRL.AI · Marketing Manager
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Always-on agent. Listening, ideating, shipping &mdash; every day, three times.
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Scans 9 social surfaces, summarizes with sentiment, ideates campaigns aligned to
            today's themes, generates per-platform creative, schedules at optimal slots and
            split-tests every variant. The agent keeps the post that wins.
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {runTimestamps.map(t => (
              <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-cyan-400/20 text-cyan-200 bg-cyan-400/5">
                <Activity size={10} /> last scan · {t}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <button
              onClick={onLiveIdeate}
              disabled={ideating}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-violet-400/40 bg-violet-400/10 hover:bg-violet-400/15 text-violet-100 text-sm disabled:opacity-50"
              title="Send today's scans to Claude Sonnet 4.6 and replace ideated campaigns with the live response."
            >
              <Brain size={14} className={ideating ? "animate-pulse" : ""} />
              {ideating ? "Ideating with Claude…" : "Ideate via Claude"}
            </button>
            <button
              onClick={onRescan}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 hover:bg-cyan-400/15 text-cyan-100 text-sm disabled:opacity-50"
            >
              <RefreshCw size={14} className={scanning ? "animate-spin" : ""} />
              {scanning ? "Running cycle…" : "Run full cycle"}
            </button>
          </div>
          {liveMeta && (
            <div className="text-[10px] text-violet-200 text-right">
              live · {liveMeta.model} · in {liveMeta.usage?.input_tokens?.toLocaleString() ?? "?"} tok
              {liveMeta.usage?.cache_read_input_tokens
                ? ` (${liveMeta.usage.cache_read_input_tokens.toLocaleString()} cached)`
                : ""}
              {" "}/ out {liveMeta.usage?.output_tokens?.toLocaleString() ?? "?"} tok
            </div>
          )}
          <div className="text-[10px] text-slate-400 text-right">
            <div>Targets · IG · X · LinkedIn · YouTube</div>
            <div>Sources · X · Reddit · Discord · TG · FC · LI · YT · HN · TikTok</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- root ----------
export default function CRBRLMarketingManager() {
  const [cycle, setCycle] = useState(() => runFullCycle(new Date()));
  const [scanIdx, setScanIdx] = useState(0);
  const [selectedCampaign, setSelectedCampaign] = useState(cycle.campaigns[0]?.id);
  const [scanning, setScanning] = useState(false);
  const [ideating, setIdeating] = useState(false);
  const [liveMeta, setLiveMeta] = useState(null);

  // simulate agent ticking: a soft re-roll every 60s of the active scan posts
  useEffect(() => {
    const t = setInterval(() => {
      setCycle(prev => {
        const win = _internals.SCAN_WINDOWS[scanIdx];
        if (!win) return prev;
        const d = new Date();
        d.setUTCMinutes(d.getUTCMinutes() + Math.floor(Math.random() * 30));
        const fresh = generateScan(win, d);
        const scans = prev.scans.map((s, i) => (i === scanIdx ? fresh : s));
        return { ...prev, scans };
      });
    }, 60_000);
    return () => clearInterval(t);
  }, [scanIdx]);

  const onRescan = () => {
    setScanning(true);
    setTimeout(() => {
      const next = runFullCycle(new Date(Date.now() + Math.random() * 86400000));
      setCycle(next);
      setSelectedCampaign(next.campaigns[0]?.id);
      setScanIdx(0);
      setScanning(false);
      setLiveMeta(null);
    }, 900);
  };

  const onLiveIdeate = async () => {
    setIdeating(true);
    try {
      const r = await fetch("/api/ideate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scans: cycle.scans }),
      });
      const j = await r.json();
      if (!r.ok) {
        alert(`Live ideation failed: ${j.error || r.statusText}`);
        return;
      }
      const liveCampaigns = j.campaigns;
      const assetsByCampaign = Object.fromEntries(
        liveCampaigns.map(c => [c.id, generateAssets(c)])
      );
      const schedule = buildSchedule(liveCampaigns, new Date());
      const experiments = generateExperiments(liveCampaigns);
      setCycle(prev => ({
        ...prev,
        campaigns: liveCampaigns,
        assetsByCampaign,
        schedule,
        experiments,
      }));
      setSelectedCampaign(liveCampaigns[0]?.id);
      setLiveMeta(j._meta);
    } catch (err) {
      alert(`Live ideation failed: ${err.message}`);
    } finally {
      setIdeating(false);
    }
  };

  const campaign = cycle.campaigns.find(c => c.id === selectedCampaign) || cycle.campaigns[0];
  const assets = cycle.assetsByCampaign[campaign?.id];

  const headerTimestamps = cycle.scans.map(s => `${s.window} ${s.runAt}`);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#0b1220_0%,_#020617_60%)] text-slate-200 p-4 md:p-6">
      <AgentHeader
        cycle={cycle}
        onRescan={onRescan}
        scanning={scanning}
        runTimestamps={headerTimestamps}
        onLiveIdeate={onLiveIdeate}
        ideating={ideating}
        liveMeta={liveMeta}
      />

      <div className="grid grid-cols-1 gap-4">
        <ListeningPanel scans={cycle.scans} selectedScanIdx={scanIdx} setScanIdx={setScanIdx} />
        <IdeationPanel campaigns={cycle.campaigns} selectedId={campaign?.id} setSelectedId={setSelectedCampaign} />
        <StudioPanel campaign={campaign} assets={assets} />
        <SchedulerPanel schedule={cycle.schedule} />
        <ABLab experiments={cycle.experiments} learning={cycle.learning} />
      </div>

      <footer className="mt-6 text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
        <Zap size={11} className="text-cyan-400" />
        Engine notes · listening stub maps to X v2 + Reddit + Discord + LI + YT APIs;
        ideation stub maps to Claude / GPT;
        creative stub maps to Flux + Sora;
        scheduler stub maps to Buffer / native Graph APIs;
        experiments stub maps to an in-house contextual bandit.
      </footer>
    </div>
  );
}
