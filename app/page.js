'use client';
import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useSimulation } from '../src/hooks/useSimulation';
import FleetPanel from '../src/components/FleetPanel';
import SponsorsPanel from '../src/components/SponsorsPanel';

// Leaflet must not be SSR-rendered — load the map dynamically.
const MapView = dynamic(() => import('../src/components/MapView'), {
    ssr: false,
    loading: () => (
        <div className="w-full h-full flex items-center justify-center bg-slate-100">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-2 border-slate-300 border-t-emerald-500
                                rounded-full animate-spin" />
                <p className="text-slate-500 text-xs tracking-wide">Загрузка карты…</p>
            </div>
        </div>
    ),
});

const TABS = [
    { id: 'fleet', name: 'Автопарк' },
    { id: 'sponsors', name: 'Контракты' }
];

export default function Home() {
    const { snapshot, initialized, actions } = useSimulation();
    const [activeTab, setActiveTab] = useState('fleet');

    // Stable callback so MapView's useEffect deps don't re-run every render.
    const handleSetHQ = useCallback(
        (buildingId, lat, lng) => {
            actions.setHQ(buildingId, lat, lng);
        },
        [actions]
    );

    return (
        <div className="flex h-screen w-screen overflow-hidden bg-[#e5e7eb] relative select-none">
            {/* ── MAP CONTAINER ── */}
            <div className="flex-1 h-full relative overflow-hidden">
                {initialized && (
                    <MapView snapshot={snapshot} onSetHQ={handleSetHQ} />
                )}

                {/* HQ overlay instruction — shown until user picks a building */}
                {snapshot && !snapshot.hq && (
                    <div
                        className="absolute inset-0 z-[1000] flex items-center justify-center
                                   bg-slate-900/10 backdrop-blur-xs pointer-events-none"
                    >
                        <div className="bg-white/95 border border-white/80 rounded-[24px] px-8 py-5 text-center max-w-xs shadow-xl pointer-events-auto">
                            <p className="text-3xl mb-2">🏙️</p>
                            <h1 className="text-slate-900 font-extrabold text-sm mb-1 uppercase tracking-wide">
                                Создайте Штаб-квартиру
                            </h1>
                            <p className="text-slate-500 text-xs leading-relaxed">
                                Тапните на любое здание на карте, чтобы сделать его Штабом.
                            </p>
                        </div>
                    </div>
                )}

                {/* Danger zone / Reset button in bottom left of the map */}
                {snapshot && snapshot.hq && (
                    <div className="absolute bottom-5 left-5 z-[1000]">
                        <button
                            onClick={actions.resetGame}
                            className="bg-[#ef4444] text-white font-extrabold text-[12px] uppercase tracking-wider
                                       px-5 py-3 rounded-full border border-red-500/10 shadow-lg cursor-pointer
                                       hover:bg-red-600 transition-all duration-150 active:scale-95 hover:shadow-red-200"
                        >
                            Сброс
                        </button>
                    </div>
                )}
            </div>

            {/* ── SIDEBAR PANEL (Original #ui-panel) ── */}
            <aside
                className="w-[420px] h-[calc(100%-40px)] m-5 glass-panel flex flex-col overflow-hidden shrink-0 
                           rounded-[32px] z-[1001] absolute right-0 top-0 bottom-0 shadow-2xl"
            >
                {/* Panel Header */}
                <div className="p-6 pb-4 border-b border-slate-100 shrink-0">
                    <p className="text-[13px] text-slate-400 font-bold uppercase tracking-wider mb-1">
                        Счет Компании
                    </p>
                    <h1 className="text-[38px] font-extrabold text-slate-900 leading-tight">
                        ${snapshot ? Math.floor(snapshot.balance).toLocaleString() : '5,000'}
                    </h1>

                    {/* Tabs switch */}
                    <div className="flex gap-2 mt-5">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 py-3 text-xs font-black tracking-wide rounded-xl transition-all duration-150 cursor-pointer
                                            ${activeTab === tab.id
                                                ? 'bg-[#10B981] text-white shadow-md shadow-emerald-100'
                                                : 'bg-slate-50 text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                                            }`}
                            >
                                {tab.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Panel Content (Scrollable) */}
                <div className="flex-1 overflow-hidden p-6 pt-4">
                    {activeTab === 'fleet' ? (
                        <FleetPanel snapshot={snapshot} actions={actions} />
                    ) : (
                        <SponsorsPanel snapshot={snapshot} actions={actions} />
                    )}
                </div>
            </aside>
        </div>
    );
}
