import React, { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
// Charts
import {
  ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  AreaChart, Area,
  PieChart, Pie, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar,
  ScatterChart, Scatter, ZAxis, Legend,
} from "recharts";
import {
  Building2,
  Palette,
  Watch,
  Gem,
  Landmark,
  ScrollText,
  BarChart3,
  Coins,
  ShieldCheck,
  CircleDollarSign,
  Database,
  Globe2,
  BadgeCheck,
  Factory,
  Drill,
  Wand2,
  ChevronRight,
  Settings,
  Zap,
  Network,
  Dock,
  Layers3,
  Activity,
  Users,
  RefreshCw,
  Scale,
  Fingerprint,
  LockKeyhole,
  HandCoins,
  FileSearch,
  History,
  Share2,
  QrCode,
  ScanFace,
  Crown,
  Send,
  Bot,
} from "lucide-react";

/**
 * ASSETIZE – Radial Dashboard
 * Minimalist dark UI with electric‑blue linework and a central radial (dial) menu that
 * drives navigation. The left panel renders contextual controls for the selected
 * category. Innovative widgets include: Provenance Graph, Risk Heatline, 
 * Rollback Assurance, AI Concierge, Fraction Flow, and Live Index Cards.
 *
 * Tailwind and framer-motion are used for styling and animation.
 */

// --- Domain data / assistant knowledge (demo) ------------------------------
const assetsDb = {
  property: [
    { name: "Manhattan Office Tower", ticker: "MAN-001", value: 1250000, roi: 15.2, yield: 6.9, owned: 0.75, fractionalized: 0.25, risk: 0.2 },
    { name: "AI Patent Portfolio", ticker: "AIP-089", value: 675000, roi: 19.7, yield: 5.2, owned: 0.85, fractionalized: 0.15, risk: 0.25 }
  ],
  art: [
    { name: "Quantum Dreams Collection", ticker: "QDC-047", value: 485000, roi: 32.8, yield: 0.0, owned: 1.0, fractionalized: 0.0, risk: 0.35 }
  ],
  watches: [
    { name: "Vintage Watch Portfolio", ticker: "VWP-012", value: 320000, roi: 28.5, yield: 2.4, owned: 0.60, fractionalized: 0.40, risk: 0.3 }
  ],
  ip: [
    { name: "AI Patent Portfolio", ticker: "AIP-089", value: 675000, roi: 19.7, yield: 4.1, owned: 0.85, fractionalized: 0.15, risk: 0.22 }
  ],
  metals: [
    { name: "Gold Reserve Lot", ticker: "GLD-771", value: 410000, roi: 7.2, yield: 0.0, owned: 1.0, fractionalized: 0.0, risk: 0.18 }
  ]
};

const kb = {
  tokenization: "Tokenization converts rights to an asset into on‑chain tokens. On ASSETIZE, tokens can represent full or fractional ownership, revenue rights, or access. Benefits: instant settlement, programmable cash‑flows, auditable provenance, and global liquidity.",
  assetize: "ASSETIZE runs on Precog Nexus PoA with Dual‑Layer AI for real‑time fraud detection plus authorized rollback. Key features: KYC/KYB, escrow guard, auto‑fraction bands, royalty splitter, provenance graph, marketplace depth, analytics, governance, and Priority One rewards. Risk baseline 0.2% vs ~7% industry.",
  rollback: "Rollback Assurance allows authorized reversal of malicious transactions after AI and compliance review, protecting holders without undermining finality for legitimate transfers."
};

function portfolioAllocation(){
  const cats = Object.keys(assetsDb);
  const totals = cats.map(k=> assetsDb[k].reduce((s,a)=> s+a.value,0));
  const sum = totals.reduce((a,b)=>a+b,0) || 1;
  return cats.map((k,i)=> ({ name: k[0].toUpperCase()+k.slice(1), value: Math.round((totals[i]/sum)*100) }));
}

function findAsset(query){
  const q = String(query || "").toLowerCase();
  for (const k of Object.keys(assetsDb)){
    for (const a of assetsDb[k]){
      if (a.ticker.toLowerCase()===q) return a;
      if (a.name.toLowerCase().includes(q)) return a;
    }
  }
  return null;
}

function simulateSale(asset, pct, targetUsd, feePct){
  const p = isFinite(pct) ? pct : 10;
  const price = isFinite(targetUsd) && targetUsd>0 ? targetUsd : (asset.value * p)/100;
  const fee = isFinite(feePct) ? feePct : 2;
  const fees = price * (fee/100);
  const net = price - fees;
  return { sellPct:p, proceeds: price, fees, net };
}

function extractPercent(text){
  const i = text.indexOf('%');
  if(i===-1) return NaN;
  let j=i-1; while(j>=0 && '0123456789.'.includes(text[j])) j--;
  return parseFloat(text.slice(j+1,i));
}
function extractDollar(text){
  const i = text.indexOf('$');
  if(i===-1) return {amount:NaN, unit:''};
  let j=i+1; let num='';
  while(j<text.length && '0123456789.'.includes(text[j])){ num+=text[j]; j++; }
  let unit='';
  if(j<text.length && (text[j]==='m' || text[j]==='k')) unit=text[j];
  let val=parseFloat(num||'0');
  if(unit==='m') val*=1000000; else if(unit==='k') val*=1000;
  return {amount:val, unit};
}
function extractTicker(text){
  const parts = text.split(/[^A-Za-z0-9-]/g);
  for(const p of parts){ if(p.includes('-') && p.split('-')[1]?.length===3) return p.toUpperCase(); }
  return '';
}

function runAssistant(query, context){
  const q = String(query||'').trim();
  const low = q.toLowerCase();

  if(low.includes('tokenization') || low.startsWith('what is token')) return kb.tokenization;
  if(low.includes('what is assetize') || low.includes('how does assetize')) return kb.assetize;
  if(low.includes('rollback') || low.includes('reverse')) return kb.rollback;

  if(low.includes('allocation') || low.includes('distribution') || low.includes('mix')){
    const alloc = portfolioAllocation();
    const parts = alloc.map(a=> `${a.name}: ${a.value}%`).join(' · ');
    return `Portfolio allocation → ${parts}`;
  }

  if(low.includes('risk') || low.includes('volatility')){
    const a = findAsset(low.replace('risk','').replace('of','').replace('for','')) || { risk: 0.2, name: 'portfolio' };
    return `Estimated risk (${a.name}): ${(a.risk*100).toFixed(1)}%. Baseline systemic risk on network: 0.2%.`;
  }
  if(low.includes('yield') || low.includes('apy') || low.includes('cashflow')){
    const a = findAsset(low) || { yield: 8.4, name: 'portfolio' };
    const y = typeof a.yield==='number' ? a.yield.toFixed(1) : '8.4';
    return `Expected yield (${a.name}): ${y}% (weighted).`;
  }

  if(low.includes('simulate') || low.includes('sell') || low.includes('fraction')){
    const pct = extractPercent(low);
    const d = extractDollar(low);
    const ticker = extractTicker(low);
    const asset = findAsset(ticker || low) || { name:'portfolio', value: 2847500 };
    const res = simulateSale(asset, pct, d.amount, extractPercent(low.split('fee').slice(-1)[0]||''));
    return `Simulation → Asset: ${asset.name} • Sell ${isFinite(pct)?pct:12}% • Proceeds $${Math.round(res.proceeds).toLocaleString()} • Fees $${Math.round(res.fees).toLocaleString()} • Net $${Math.round(res.net).toLocaleString()}`;
  }

  const a = findAsset(low);
  if(a){
    return `${a.name} (${a.ticker}) → Value $${a.value.toLocaleString()} • ROI ${a.roi}% • Yield ${a.yield}% • Owned ${(a.owned*100).toFixed(0)}% • Fractionalized ${(a.fractionalized*100).toFixed(0)}%`;
  }

  return 'I can help with tokenization, ASSETIZE features, allocation, risk/yield, simulations, and any asset stats. Try: simulate 12% of MAN-001 at $1.3m with 2% fee.';
}

// --- Mock live data ---------------------------------------------------------
const tickers = [
  { sym: "BTC/USD", price: 43250, delta: +1.8 },
  { sym: "ETH/USD", price: 2580, delta: +2.4 },
  { sym: "Real Estate Idx", price: 100.7, delta: +0.6 },
  { sym: "Watch 100", price: 214.2, delta: +1.1 },
];

const categories = [
  {
    key: "property",
    label: "Commercial Property",
    icon: Building2,
    color: "from-cyan-400 to-blue-500",
    actions: ["Tokenize", "Fraction", "Sell", "Transfer"],
  },
  {
    key: "art",
    label: "Art & Collectibles",
    icon: Palette,
    color: "from-fuchsia-400 to-indigo-500",
    actions: ["Tokenize", "Airdrop", "List", "Verify"],
  },
  {
    key: "watches",
    label: "Luxury Watches",
    icon: Watch,
    color: "from-emerald-400 to-cyan-500",
    actions: ["Tokenize", "Fraction", "List", "Insure"],
  },
  {
    key: "ip",
    label: "Intellectual Property",
    icon: ScrollText,
    color: "from-blue-400 to-violet-500",
    actions: ["Tokenize", "License", "Stake", "List"],
  },
  {
    key: "metals",
    label: "Precious Metals",
    icon: Gem,
    color: "from-amber-400 to-orange-500",
    actions: ["Tokenize", "Vault", "Settle", "Redeem"],
  },
];

const centerMenu = [
  { key: "portfolio", label: "Portfolio", icon: Layers3 },
  { key: "tokenize", label: "Tokenize", icon: Coins },
  { key: "market", label: "Marketplace", icon: StoreIcon },
  { key: "govern", label: "Governance", icon: Landmark },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "security", label: "Security", icon: ShieldCheck },
];

function StoreIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={props.className}>
      <path strokeWidth="2" d="M3 7h18l-1 3H4L3 7Z" />
      <path strokeWidth="2" d="M5 10v9h14v-9" />
    </svg>
  );
}

// --- Utility components -----------------------------------------------------
const Card = ({ children, className = "" }) => (
  <div className={`rounded-2xl bg-white/5 border border-white/10 backdrop-blur p-4 ${className}`}>{children}</div>
);

const Stat = ({ label, value, sub }) => (
  <div className="px-3 py-2">
    <div className="text-xs text-white/60">{label}</div>
    <div className="text-lg font-semibold text-white">{value}</div>
    {sub && <div className="text-[11px] text-emerald-400 mt-0.5">{sub}</div>}
  </div>
);

const Pill = ({ children }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 px-2 py-1 text-xs text-cyan-200/90">
    {children}
  </span>
);

// --- Background layers ------------------------------------------------------
const BlueprintGrid = () => (
  <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
    <defs>
      <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M48 0H0v48" className="stroke-cyan-500/10" strokeWidth="1" fill="none" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#grid)" />
  </svg>
);

const SketchOverlay = () => (
  <svg className="pointer-events-none absolute inset-0 w-full h-full" viewBox="0 0 1000 600">
    {/* Minimalist architect/wrist‑watch sketch lines */}
    <g stroke="#3BB6FF" strokeOpacity="0.18" strokeWidth="1.2" fill="none">
      <path d="M60,520 C200,470 280,440 380,430 C520,418 640,470 840,460" />
      <rect x="120" y="120" width="180" height="120" rx="6" />
      <rect x="320" y="145" width="280" height="170" rx="8" />
      <path d="M320,145 l-30,-24 M600,315 l24,18" />
      {/* Watch bezel */}
      <circle cx="830" cy="160" r="58" />
      <circle cx="830" cy="160" r="46" />
      <path d="M772,160 h-22 m160,0 h-22" />
    </g>
  </svg>
);

// --- Innovative widgets -----------------------------------------------------
const palette = {
  cyan: "#2DD4BF",
  blue: "#38BDF8",
  violet: "#8B5CF6",
  fuchsia: "#D946EF",
  amber: "#F59E0B",
  rose: "#FB7185",
  emerald: "#34D399",
};
const RiskHeatline = ({ points = 24 }) => {
  const values = useMemo(() => Array.from({ length: points }, () => Math.random()), [points]);
  return (
    <div className="h-10 w-full flex items-end gap-1">
      {values.map((v, i) => (
        <div
          key={i}
          className="w-2 bg-gradient-to-t from-rose-500/50 via-amber-400/70 to-emerald-400"
          style={{ height: `${Math.max(8, v * 40)}px`, opacity: 0.7 }}
        />
      ))}
    </div>
  );
};

const RollbackAssurance = () => (
  <Card>
    <div className="flex items-center gap-3">
      <BadgeCheck className="size-5 text-emerald-400" />
      <div className="text-white/90 font-medium">Rollback Assurance</div>
    </div>
    <p className="text-white/60 text-sm mt-2">
      Precog Nexus Proof‑of‑Authority + Dual‑Layer AI enables authorized rollback of fraudulent
      transfers within compliance bounds. Coverage: <span className="text-emerald-300 font-semibold">0.2% systemic risk</span>.
    </p>
  </Card>
);

const ProvenanceGraph = () => (
  <Card>
    <div className="flex items-center gap-2 mb-2"><History className="size-4 text-cyan-300"/><div className="font-semibold">Provenance</div></div>
    <svg viewBox="0 0 420 120" className="w-full h-28">
      <g stroke="#59D0FF" strokeOpacity="0.6" fill="none">
        <path d="M20 90 C 80 20, 160 20, 220 90 S 360 160, 400 60" />
        {[40,120,220,320,390].map((x,i)=> (
          <g key={i}>
            <circle cx={x} cy={i%2?60:90} r="6" />
            <text x={x+10} y={(i%2?60:90)+4} className="fill-white/70 text-[10px]">{i===0?"Mint":i===4?"You":"Txn"+i}</text>
          </g>
        ))}
      </g>
    </svg>
    <div className="flex flex-wrap gap-2 mt-1">
      <Pill><QrCode className="size-3"/> Verifiable</Pill>
      <Pill><Share2 className="size-3"/> Share Trace</Pill>
      <Pill><FileSearch className="size-3"/> Audit</Pill>
    </div>
  </Card>
);

function ConciergeChat({ categoryKey }){
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Hi! I'm your AI Concierge. Ask me anything about tokenization, ASSETIZE, or any asset (e.g., MAN‑001)."}
  ]);
  const [input, setInput] = useState("");

  const ask = (q) => {
    if(!q) return;
    const reply = runAssistant(q, { categoryKey });
    setMessages((m)=>[...m, {role:'user', text:q}, {role:'assistant', text: reply}]);
    setInput("");
  };

  const Quick = ({q}) => (
    <button onClick={()=>ask(q)} className="text-[11px] rounded-lg border border-white/10 px-2 py-1 hover:border-cyan-400/50">{q}</button>
  );

  return (
    <Card>
      <div className="flex items-center gap-2 mb-2"><Wand2 className="size-4 text-cyan-300"/><div className="font-semibold">AI Concierge</div></div>
      <div className="max-h-56 overflow-auto space-y-2 pr-1">
        {messages.map((m,i)=> (
          <div key={i} className={`text-sm leading-snug ${m.role==='assistant'?'text-cyan-100':'text-white/90'}`}>
            <div className="flex items-start gap-2">
              {m.role==='assistant'? <Bot className="size-4 mt-0.5 text-cyan-300"/> : <Users className="size-4 mt-0.5 text-white/60"/>}
              <div className="whitespace-pre-wrap">{m.text}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={(e)=> e.key==='Enter' && ask(input)} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm" placeholder="Ask about MAN‑001 yield, rollback assurance, simulate sale…"/>
        <button onClick={()=>ask(input)} className="rounded-xl border border-cyan-400/50 px-3 py-2"><Send className="size-4"/></button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {['What is tokenization?','Explain ASSETIZE','Show allocation','Risk for Watches','Simulate 12% of MAN-001 at $1.3m with 2% fee'].map((q,i)=>(<Quick key={i} q={q}/>))}
      </div>
    </Card>
  );
}

const LiveFeed = () => (
  <Card>
    <div className="flex items-center gap-2 mb-2"><Activity className="size-4 text-cyan-300"/><div className="font-semibold">Live Index</div></div>
    <div className="grid grid-cols-2 gap-2">
      {tickers.map((t, i) => (
        <div key={i} className="flex items-center justify-between text-sm">
          <span className="text-white/70">{t.sym}</span>
          <span className="font-semibold">${t.price.toLocaleString()}</span>
          <span className={t.delta >= 0 ? "text-emerald-400" : "text-rose-400"}>{t.delta >= 0 ? "+" : ""}{t.delta}%</span>
        </div>
      ))}
    </div>
  </Card>
);

// --- Left panel content per category ---------------------------------------
function CategoryPanel({ categoryKey }) {
  const cat = categories.find((c) => c.key === categoryKey) ?? categories[0];
  const Icon = cat.icon;
  return (
    <div className="flex flex-col gap-3">
      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Icon className="size-6 text-cyan-300" />
            <div className="font-semibold text-white">{cat.label}</div>
          </div>
          <div className="flex gap-2">
            {cat.actions.map((a) => (
              <button key={a} className="text-xs rounded-lg border border-cyan-400/30 px-2 py-1 hover:border-cyan-400/70">
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4">
          <Stat label="Total Value" value="$2.84M" sub="↗ 18.2% this month" />
          <Stat label="Systemic Risk" value="0.2%" sub="vs 7% industry" />
          <Stat label="Yield" value="8.4%" sub="weighted" />
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-3"><Network className="size-4 text-cyan-300"/><div className="font-semibold">Smart Controls</div></div>
        <div className="grid sm:grid-cols-2 gap-2">
          <Toggle label="KYC / KYB Required" icon={<Fingerprint className="size-4"/>} />
          <Toggle label="Escrow Guard" icon={<LockKeyhole className="size-4"/>} />
          <Toggle label="Auto‑fraction Bands" icon={<Scale className="size-4"/>} />
          <Toggle label="Royalty Splitter" icon={<HandCoins className="size-4"/>} />
        </div>
      </Card>

      <RollbackAssurance />
      <ProvenanceGraph />
      <LiveFeed />
      <ConciergeChat categoryKey={categoryKey} />

      <Card>
        <div className="text-xs text-white/60">Risk Heatline</div>
        <RiskHeatline />
      </Card>
    </div>
  );
}

const Toggle = ({ label, icon }) => {
  const [on, setOn] = useState(true);
  return (
    <button onClick={() => setOn(!on)} className={`group flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${on ? "border-cyan-400/50" : "border-white/10"}`}>
      <span className="flex items-center gap-2 text-white/80">{icon}{label}</span>
      <span className={`size-5 rounded-full ${on ? "bg-emerald-400" : "bg-white/20"}`} />
    </button>
  );
};

// --- Central radial dial ----------------------------------------------------
function RadialMenu({ items, active, onSelect }) {
  const radius = 140;
  const center = { x: 0, y: 0 };
  const nextKey = useMemo(() => {
    const idx = items.findIndex((m) => m.key === active);
    return items[(idx + 1) % items.length].key;
  }, [items, active]);
  return (
    <div className="relative h-[380px] w-[380px] flex items-center justify-center">
      {/* Outer glow */}
      <div className="absolute inset-0 rounded-full pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,247,255,0.18),transparent_60%)]" />

      {items.map((item, i) => {
        const angle = (i / items.length) * Math.PI * 2 - Math.PI / 2;
        const x = center.x + radius * Math.cos(angle);
        const y = center.y + radius * Math.sin(angle);
        const Icon = item.icon;
        const selected = active === item.key;
        return (
          <motion.button
            key={item.key}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(item.key)}
            className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3 py-2 backdrop-blur ${
              selected ? "border-cyan-400/70 bg-cyan-400/10" : "border-white/10 bg-white/5"
            }`}
            style={{ left: x + 190, top: y + 190 }}
          >
            <div className="flex items-center gap-2 text-white/90">
              <Icon className="size-4" />
              <span className="text-sm">{item.label}</span>
            </div>
          </motion.button>
        );
      })}

      {/* Center button */}
      <motion.div layout role="button" tabIndex={0} title="Click to cycle modules" onClick={() => onSelect(nextKey)} onKeyDown={(e)=> (e.key==='Enter'||e.key===' ') && onSelect(nextKey)} className="relative z-10 flex flex-col items-center justify-center rounded-full size-40 border border-cyan-400/60 bg-white/[0.03] backdrop-blur cursor-pointer hover:border-cyan-300/80">
        <Zap className="size-6 text-cyan-300" />
        <div className="text-sm text-white/80">ASSETIZE</div>
        <div className="text-[10px] text-white/50">Internet of Value</div>
      </motion.div>

      {/* Decorative concentric rings */}
      {[110, 160, 210].map((r, i) => (
        <div key={i} className="absolute pointer-events-none z-0 rounded-full border border-cyan-400/20" style={{ width: r * 2, height: r * 2 }} />
      ))}
    </div>
  );
}

// --- Right quick actions ----------------------------------------------------
const QuickDock = ({ onMint, onScan, onStress, onInvite, onConnectWallet, walletConnected, kycVerified }) => (
  <div className="flex flex-col gap-3">
    <Card>
      <div className="flex items-center gap-2 mb-2"><Dock className="size-4 text-cyan-300"/><div className="font-semibold">Quick Actions</div></div>
      <div className="grid grid-cols-2 gap-2">
        {[{ t: "Mint Asset", i: Coins, fn:onMint },{ t: "Scan ID", i: ScanFace, fn:onScan },{ t: "Stress Test", i: RefreshCw, fn:onStress },{ t: "Invite Co‑owner", i: Users, fn:onInvite }].map(({ t, i: I, fn }, idx) => (
          <button key={idx} onClick={fn} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 hover:border-cyan-400/60">
            <I className="size-4" /> <span className="text-sm">{t}</span>
          </button>
        ))}
      </div>
    </Card>

    <Card>
      <div className="flex items-center gap-2 mb-2"><Settings className="size-4 text-cyan-300"/><div className="font-semibold">Preferences</div></div>
      <div className="flex items-center gap-2 text-sm">
        <Pill><CircleDollarSign className="size-3"/> USD</Pill>
        <Pill><Database className="size-3"/> PoA</Pill>
        <Pill><Globe2 className="size-3"/> Global</Pill>
      </div>
      <div className="mt-3">
        <button onClick={onConnectWallet} className={`text-xs rounded-lg px-3 py-1 border ${walletConnected?"border-emerald-400/70 text-emerald-300":"border-cyan-400/40"}`}>
          {walletConnected?"Wallet Connected":"Connect Wallet"}
        </button>
        <div className="text-[11px] text-white/60 mt-1">KYC: <span className={kycVerified?"text-emerald-400":"text-rose-400"}>{kycVerified?"Verified":"Required"}</span></div>
      </div>
    </Card>

    <Card>
      <div className="flex items-center gap-2"><Crown className="size-4 text-cyan-300"/><div className="font-semibold">Priority One</div></div>
      <p className="text-xs text-white/70 mt-1">Members‑only perks: gas rebates, velocity boost, exclusive drops, concierge onboarding.</p>
    </Card>
  </div>
);

// --- Module content (center) ------------------------------------------------
function ModuleContent({ dial, categoryKey, kycVerified, walletConnected }) {
  const commonKpis = (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <Card><Stat label="Total ROI" value="24.7%" sub="vs 7% industry risk"/></Card>
      <Card><Stat label="Systemic Risk" value="0.2%" sub="Dual‑AI"/></Card>
      <Card><Stat label="Annual Yield" value="8.4%" sub="weighted"/></Card>
      <Card><Stat label="Active Assets" value="12"/></Card>
    </div>
  );

  const lineData = Array.from({length:12},(_,i)=>({m:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i], nav: 2.0+i*0.12 + Math.sin(i/2)*0.2, yield: 6+Math.sin(i)*1.2 }));
  const alloc = [
    {name:"Property", value: 48, color: "#38BDF8"},
    {name:"Art", value: 18, color: "#D946EF"},
    {name:"Watches", value: 12, color: "#34D399"},
    {name:"IP", value: 10, color: "#8B5CF6"},
    {name:"Metals", value: 12, color: "#F59E0B"},
  ];

  switch(dial){
    case "portfolio":
      return (
        <div className="flex flex-col gap-3">
          {commonKpis}
          <div className="grid lg:grid-cols-3 gap-3">
            <Card className="lg:col-span-2 h-64">
              <div className="text-sm text-white/80 mb-1">NAV & Yield</div>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={lineData} margin={{top:10,right:10,left:0,bottom:0}}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity="0.6"/>
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity="0"/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(56,189,248,0.1)" />
                  <XAxis dataKey="m" stroke="rgba(255,255,255,0.4)"/>
                  <YAxis stroke="rgba(255,255,255,0.4)"/>
                  <Tooltip />
                  <Area type="monotone" dataKey="nav" stroke="#38BDF8" fillOpacity={1} fill="url(#g1)" />
                  <Line type="monotone" dataKey="yield" stroke="#34D399" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
            <Card className="h-64">
              <div className="text-sm text-white/80 mb-1">Allocation</div>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={alloc} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70}> 
                    {alloc.map((a,i)=> <Cell key={i} fill={a.color} />)}
                  </Pie>
                  <Legend />
                  <Tooltip/>
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      );
    case "tokenize":
      return (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card className="lg:col-span-2">
            <div className="font-semibold mb-2">Mint Wizard</div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <input className="bg-white/5 border border-white/10 rounded-xl px-3 py-2" placeholder="Asset name (e.g., Manhattan Office Tower)"/>
              <input className="bg-white/5 border border-white/10 rounded-xl px-3 py-2" placeholder="Ticker (e.g., MAN‑001)"/>
              <input className="bg-white/5 border border-white/10 rounded-xl px-3 py-2" placeholder="Valuation (USD)"/>
              <input className="bg-white/5 border border-white/10 rounded-xl px-3 py-2" placeholder="Fractions (e.g., 1,000,000)"/>
              <button className="rounded-xl border border-cyan-400/50 px-3 py-2">Preview Terms</button>
              <button className="rounded-xl border border-emerald-400/50 px-3 py-2">Mint on‑chain</button>
            </div>
            <div className="mt-3 text-xs text-white/60">KYC: <span className={kycVerified?"text-emerald-400":"text-rose-400"}>{kycVerified?"Verified":"Required"}</span> • Wallet: <span className={walletConnected?"text-emerald-400":"text-rose-400"}>{walletConnected?"Connected":"Connect to continue"}</span></div>
          </Card>
          <Card>
            <div className="text-sm text-white/80 mb-1">Fraction Designer</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={[{b:"Seed",v:20},{b:"Public",v:30},{b:"Treasury",v:15},{b:"Team",v:10},{b:"Reserve",v:25}]}> 
                <CartesianGrid stroke="rgba(56,189,248,0.1)"/>
                <XAxis dataKey="b" stroke="rgba(255,255,255,0.5)"/>
                <YAxis stroke="rgba(255,255,255,0.5)"/>
                <Bar dataKey="v" fill="#38BDF8"/>
                <Tooltip/>
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 text-xs text-white/60">Drag to adjust splits (hook up to state later).</div>
          </Card>
        </div>
      );
    case "market":
      return (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card className="lg:col-span-2 h-64">
            <div className="text-sm text-white/80 mb-1">Price Depth</div>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={Array.from({length:30},(_,i)=>({x:i, bid: Math.sin(i/5)*3+20, ask: Math.cos(i/6)*3+21}))}>
                <CartesianGrid stroke="rgba(56,189,248,0.1)"/>
                <XAxis dataKey="x" stroke="rgba(255,255,255,0.5)"/>
                <YAxis stroke="rgba(255,255,255,0.5)"/>
                <Tooltip/>
                <Line type="monotone" dataKey="bid" stroke="#34D399" dot={false}/>
                <Line type="monotone" dataKey="ask" stroke="#FB7185" dot={false}/>
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <div className="font-semibold mb-2">Order Book</div>
            <div className="grid grid-cols-3 text-xs gap-1 text-white/70">
              <div>Price</div><div>Qty</div><div>Side</div>
              {Array.from({length:10},(_,i)=>({p:(1.298+i*0.001).toFixed(3),q: (100+i*7), s: i%2?"Ask":"Bid"})).map((r,i)=>(
                <React.Fragment key={i}>
                  <div>${r.p}</div><div>{r.q}</div><div className={r.s==="Bid"?"text-emerald-400":"text-rose-400"}>{r.s}</div>
                </React.Fragment>
              ))}
            </div>
          </Card>
        </div>
      );
    case "govern":
      return (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card className="lg:col-span-2">
            <div className="font-semibold mb-2">Active Proposals</div>
            <div className="grid sm:grid-cols-2 gap-2 text-sm">
              {[1,2,3,4].map((i)=> (
                <Card key={i} className="border-white/10">
                  <div className="font-medium">P‑{100+i}: Adjust royalty split</div>
                  <div className="text-xs text-white/70">Quorum 12% • Ends in {3+i}d</div>
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <Pill>For 62%</Pill><Pill>Against 30%</Pill><Pill>Abstain 8%</Pill>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
          <Card>
            <div className="text-sm text-white/80 mb-1">Vote Distribution</div>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={[{k:"For",v:62},{k:"Against",v:30},{k:"Abstain",v:8}]}> 
                <PolarGrid />
                <PolarAngleAxis dataKey="k" stroke="rgba(255,255,255,0.7)"/>
                <PolarRadiusAxis angle={30} domain={[0,100]} stroke="rgba(255,255,255,0.4)"/>
                <Radar dataKey="v" stroke="#38BDF8" fill="#38BDF8" fillOpacity={0.35} />
                <Tooltip/>
              </RadarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      );
    case "analytics":
      return (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card className="lg:col-span-2 h-64">
            <div className="text-sm text-white/80 mb-1">Risk vs Return</div>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid stroke="rgba(56,189,248,0.1)"/>
                <XAxis type="number" dataKey="x" name="Risk" stroke="rgba(255,255,255,0.6)"/>
                <YAxis type="number" dataKey="y" name="Return" stroke="rgba(255,255,255,0.6)"/>
                <ZAxis type="number" dataKey="z" range={[60,160]} />
                <Tooltip cursor={{strokeDasharray:"3 3"}}/>
                <Scatter data={Array.from({length:24},(_,i)=>({x: Math.random()*20+5, y: Math.random()*15+2, z: Math.random()*40+10}))} fill="#34D399" />
              </ScatterChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <div className="text-sm text-white/80 mb-1">Heatmap (Correlation)</div>
            <div className="grid grid-cols-5 gap-1">
              {Array.from({length:25},(_,i)=> (
                <div key={i} className="h-8 rounded" style={{background:`rgba(59,182,255,${0.2+Math.random()*0.7})`}} />
              ))}
            </div>
          </Card>
        </div>
      );
    case "security":
      return (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card>
            <div className="font-semibold mb-1">KYC / KYB</div>
            <p className="text-xs text-white/70 mb-2">Attach your provider here (Trulioo, Sumsub, etc.).</p>
            <button className="rounded-xl border border-cyan-400/50 px-3 py-2 mb-2">Start Verification</button>
            <div className="text-xs">Status: <span className={kycVerified? "text-emerald-400" : "text-rose-400"}>{kycVerified?"Verified":"Pending"}</span></div>
          </Card>
          <Card>
            <div className="font-semibold mb-1">Wallet</div>
            <div className="text-xs text-white/70 mb-2">Hook WalletConnect / Ledger / MetaMask.</div>
            <button className="rounded-xl border border-cyan-400/50 px-3 py-2">{walletConnected?"Disconnect Wallet":"Connect Wallet"}</button>
            <div className="mt-2 text-xs">Network: PoA • ChainID 777 • Finality ~2s</div>
          </Card>
          <Card className="lg:col-span-1">
            <div className="text-sm text-white/80 mb-1">AI Sentinel</div>
            <div className="space-y-1 text-xs">
              {["Address flagged high‑velocity","Anomalous login pattern","Large OTC transfer"].map((t,i)=>(<div key={i} className="rounded bg-white/5 border border-white/10 px-2 py-1">{t}</div>))}
            </div>
          </Card>
        </div>
      );
    default:
      return null;
  }
}

// --- Main page --------------------------------------------------------------
export default function AssetizeRadialDashboard() {
  const [activeCategory, setActiveCategory] = useState(categories[0].key);
  const [activeDial, setActiveDial] = useState(centerMenu[0].key);
  const [walletConnected, setWalletConnected] = useState(false);
  const [kycVerified, setKycVerified] = useState(false);

  useEffect(() => {
    // Example: rotate dial selection every 12s (gentle motion)
    const id = setInterval(() => {
      setActiveDial((p) => {
        const idx = centerMenu.findIndex((m) => m.key === p);
        return centerMenu[(idx + 1) % centerMenu.length].key;
      });
    }, 12000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#0A0D12] via-[#0A0F17] to-[#07090C] text-white">
      <BlueprintGrid />
      <SketchOverlay />

      {/* top bar */}
      <header className="relative z-20 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="text-xl font-bold tracking-tight"><span className="text-cyan-300">ASSETIZE</span></div>
          <span className="text-[11px] text-emerald-400/90 rounded-full border border-emerald-400/40 px-2 py-0.5">Live</span>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="opacity-80">Portfolio: <span className="font-semibold">$2.84M</span></div>
          <div className="opacity-80">Risk: <span className="text-emerald-400 font-semibold">0.2%</span></div>
        </div>
      </header>

      {/* content */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 px-6 pb-12">
        {/* Left contextual panel */}
        <section className="lg:col-span-4">
          <CategoryPanel categoryKey={activeCategory} />
        </section>

        {/* Center radial controller */}
        <section className="lg:col-span-5 flex flex-col items-center">
          <div className="mb-4 flex items-center gap-2">
            {categories.map((c) => (
              <button key={c.key} onClick={() => setActiveCategory(c.key)} className={`text-xs rounded-full px-3 py-1 border ${activeCategory===c.key?"border-cyan-400/70":"border-white/10 hover:border-cyan-400/40"}`}>
                {c.label}
              </button>
            ))}
          </div>
          <RadialMenu items={centerMenu} active={activeDial} onSelect={setActiveDial} />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeDial+activeCategory}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4 w-full"
            >
              <ModuleContent dial={activeDial} categoryKey={activeCategory} kycVerified={kycVerified} walletConnected={walletConnected} />
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Right quick dock */}
        <aside className="lg:col-span-3">
          <QuickDock
            onMint={() => setActiveDial("tokenize")}
            onScan={() => { setActiveDial("security"); setKycVerified(true); }}
            onStress={() => setActiveDial("analytics")}
            onInvite={() => setActiveDial("govern")}
            onConnectWallet={() => setWalletConnected((v)=>!v)}
            walletConnected={walletConnected}
            kycVerified={kycVerified}
          />
        </aside>
      </main>

      {/* footer ribbon */}
      <footer className="relative z-10 border-t border-white/5 px-6 py-4 text-xs text-white/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span>Dual‑Layer AI • Quantum‑resilient • PoA</span>
          <span className="hidden sm:inline">• First authorized rollback of malicious txns</span>
        </div>
        <div className="flex items-center gap-2"><ChevronRight className="size-3"/> Built for enterprises, loved by people.</div>
      </footer>

      {/* subtle vignette */}
      <div className="pointer-events-none absolute inset-0 [box-shadow:inset_0_0_160px_rgba(0,0,0,0.55)]" />
    </div>
  );
}
