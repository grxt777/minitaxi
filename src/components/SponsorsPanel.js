'use client';
import { SPONSORS } from '../game/GameEngine';

/**
 * SponsorsPanel — shows all sponsor contracts, their progress, and sign/claim state.
 */
export default function SponsorsPanel({ snapshot, actions }) {
    if (!snapshot) return null;

    const { totalRides, activeSponsors, completedSponsors } = snapshot;

    return (
        <div className="flex flex-col gap-3 h-full overflow-hidden">
            <div className="glass-panel-light rounded-xl p-3 shrink-0">
                <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
                    Sponsor contracts
                </h2>
                <p className="text-[10px] text-slate-600 mt-0.5">
                    Complete rides to unlock real &amp; in-game rewards.
                </p>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-3">
                {SPONSORS.map((sp) => {
                    const isActive = activeSponsors.includes(sp.id);
                    const isDone = completedSponsors.includes(sp.id);
                    const progress = Math.min(1, totalRides / sp.reqRides);
                    const pct = Math.floor(progress * 100);

                    return (
                        <div
                            key={sp.id}
                            className={`glass-panel-light rounded-xl p-4 border transition-all duration-200
                                        ${isDone ? 'border-emerald-500/40 glow-emerald' :
                                          isActive ? 'border-blue-500/30' :
                                                     'border-white/5 hover:border-white/10'}`}
                        >
                            {/* Header row */}
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <span className="text-xs font-bold text-slate-200">{sp.name}</span>
                                    {sp.type === 'real' && (
                                        <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded-full
                                                         bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold">
                                            REAL PRIZE
                                        </span>
                                    )}
                                </div>

                                {/* Reward badge */}
                                <span className="text-[10px] font-bold shrink-0
                                                 text-amber-300 bg-amber-500/10 border border-amber-500/20
                                                 rounded-full px-2 py-0.5">
                                    {typeof sp.reward === 'number' ? `$${sp.reward.toLocaleString()}` : sp.reward}
                                </span>
                            </div>

                            {/* Description */}
                            <p className="text-[10px] text-slate-500 mt-1.5">{sp.desc}</p>

                            {/* Progress bar */}
                            <div className="mt-3">
                                <div className="flex justify-between text-[9px] text-slate-600 mb-1">
                                    <span>Progress</span>
                                    <span>{Math.min(totalRides, sp.reqRides)}/{sp.reqRides} rides ({pct}%)</span>
                                </div>
                                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500
                                                    ${isDone ? 'bg-emerald-400' :
                                                      isActive ? 'bg-blue-400' :
                                                                 'bg-slate-600'}`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </div>

                            {/* Action button */}
                            <div className="mt-3">
                                {isDone ? (
                                    <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-bold">
                                        <span>✓</span> Contract completed!
                                    </div>
                                ) : isActive ? (
                                    <div className="text-blue-400 text-[10px] font-semibold">
                                        🔵 Active — keep driving!
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => actions.signSponsor(sp.id)}
                                        className="text-[10px] px-3 py-1.5 rounded-lg font-semibold
                                                   bg-slate-700/60 text-slate-300 border border-slate-600/50
                                                   hover:bg-amber-500/20 hover:text-amber-300 hover:border-amber-500/40
                                                   transition-all duration-150 active:scale-95"
                                    >
                                        Sign contract →
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
