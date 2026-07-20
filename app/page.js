'use client';
import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useSimulation } from '../src/hooks/useSimulation';
import Header from '../src/components/Header';
import FleetPanel from '../src/components/FleetPanel';
import SponsorsPanel from '../src/components/SponsorsPanel';

// Leaflet must not be SSR-rendered — load the map dynamically.
const MapView = dynamic(() => import('../src/components/MapView'), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full flex items-center justify-center bg-slate-950">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-2 border-amber-500/40 border-t-amber-400
                                rounded-full animate-spin" />
                <p className="text-slate-600 text-xs tracking-wide">Loading map…</p>
            </div>
        </div>
    ),
});

const TABS = ['Fleet', 'Sponsors'];

export default function Home() {
    const { snapshot, initialized, actions } = useSimulation();
    const [activeTab, setActiveTab] = useState('Fleet');

    // Stable callback so MapView's useEffect deps don't re-run every render.
    const handleSetHQ = useCallback(
        (buildingId, lat, lng) => {
            actions.setHQ(buildingId, lat, lng);
        },
        [actions]
    );

    return (
        <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950">
            {/* ── Top header bar ── */}
            <Header snapshot={snapshot} onReset={actions.resetGame} />

            {/* ── Main content: map + sidebar ── */}
            <div className="flex flex-1 overflow-hidden relative">

                {/* ── MAP ── */}
                <div className="flex-1 relative overflow-hidden">
                    {initialized && (
                        <MapView snapshot={snapshot} onSetHQ={handleSetHQ} />
                    )}

                    {/* HQ overlay — shown until user picks a building */}
                    {snapshot && !snapshot.hq && (
                        <div
                            className="absolute inset-0 z-10 flex items-center justify-center
                                       bg-slate-950/60 backdrop-blur-sm pointer-events-none"
                        >
                            <div className="glass-panel rounded-2xl px-8 py-6 text-center max-w-xs glow-amber">
                                <p className="text-amber-400 text-3xl mb-3">🏙️</p>
                                <h1 className="text-slate-100 font-bold text-base mb-2">
                                    Choose your HQ
                                </h1>
                                <p className="text-slate-500 text-xs leading-relaxed">
                                    Click any building on the map to set your company headquarters.
                                    Drivers will spawn here.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── SIDEBAR ── */}
                <aside
                    className="w-72 glass-panel flex flex-col overflow-hidden shrink-0 border-l border-white/5"
                >
                    {/* Tab switcher */}
                    <div className="flex border-b border-white/5 shrink-0">
                        {TABS.map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 py-2.5 text-xs font-semibold tracking-wide transition-all duration-150
                                            ${activeTab === tab
                                                ? 'text-amber-300 border-b-2 border-amber-400'
                                                : 'text-slate-500 hover:text-slate-300 border-b-2 border-transparent'
                                            }`}
                            >
                                {tab === 'Fleet' ? '🚕 ' : '📋 '}
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Panel content */}
                    <div className="flex-1 overflow-hidden p-3">
                        {activeTab === 'Fleet' ? (
                            <FleetPanel snapshot={snapshot} actions={actions} />
                        ) : (
                            <SponsorsPanel snapshot={snapshot} actions={actions} />
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
