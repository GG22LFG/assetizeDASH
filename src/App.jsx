import React, { useState } from 'react';
import AssetizeRadialDashboard from './AssetizeRadialDashboard.jsx';
import CRBRLMarketingManager from './marketing/CRBRLMarketingManager.jsx';
import { Megaphone, LayoutDashboard } from 'lucide-react';

export default function App() {
  const [view, setView] = useState('marketing'); // 'marketing' | 'dashboard'

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="sticky top-0 z-30 backdrop-blur bg-slate-950/80 border-b border-slate-800/60">
        <div className="max-w-[1700px] mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-300 text-[11px] uppercase tracking-[0.3em]">
            CRBRL.AI · workspace
          </div>
          <div className="inline-flex rounded-xl border border-slate-700/60 bg-slate-900/60 p-1">
            <button
              onClick={() => setView('marketing')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs ${
                view === 'marketing'
                  ? 'bg-cyan-400/15 text-cyan-100 border border-cyan-400/30'
                  : 'text-slate-300 hover:text-cyan-200'
              }`}
            >
              <Megaphone size={13} /> Marketing Manager
            </button>
            <button
              onClick={() => setView('dashboard')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs ${
                view === 'dashboard'
                  ? 'bg-cyan-400/15 text-cyan-100 border border-cyan-400/30'
                  : 'text-slate-300 hover:text-cyan-200'
              }`}
            >
              <LayoutDashboard size={13} /> ASSETIZE Dashboard
            </button>
          </div>
        </div>
      </div>

      {view === 'marketing' ? <CRBRLMarketingManager /> : <AssetizeRadialDashboard />}
    </div>
  );
}
