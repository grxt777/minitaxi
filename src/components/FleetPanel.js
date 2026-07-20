'use client';
import { SPONSORS } from '../game/GameEngine';

const STATE_BADGE = {
    IDLE:     'bg-slate-700/60 text-slate-400',
    FETCHING: 'bg-blue-500/20 text-blue-400',
    DRIVING:  'bg-emerald-500/20 text-emerald-400',
};

/**
 * FleetPanel — list of drivers with their current state, rides, and a fire button.
 * Also contains the "Hire Driver" button and commission / bonus sliders.
 */
export default function FleetPanel({ snapshot, actions }) {
    if (!snapshot) return null;

    const { drivers, applicants, commission, bonusConfig, hq } = snapshot;

    return (
        <div className="flex flex-col gap-3 h-full overflow-hidden">
            {/* Top controls */}
            <div className="glass-panel-light rounded-xl p-3 flex flex-col gap-2 shrink-0">
                <h2 className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Fleet controls</h2>

                {/* Hire button */}
                <button
                    onClick={actions.hireDriver}
                    disabled={applicants === 0 || !hq}
                    className="w-full py-2 rounded-lg text-xs font-bold tracking-wide
                               bg-amber-500/20 text-amber-300 border border-amber-500/40
                               hover:bg-amber-500/35 hover:border-amber-400/70
                               disabled:opacity-30 disabled:cursor-not-allowed
                               transition-all duration-150 active:scale-95"
                >
                    + Hire Driver ({applicants} available)
                </button>

                {/* Sliders */}
                <div className="flex flex-col gap-2 mt-1">
                    <SliderRow
                        label="Commission"
                        value={commission}
                        min={5} max={50}
                        unit="%"
                        onChange={actions.updateCommission}
                        glowClass="glow-amber"
                    />
                    <SliderRow
                        label="Driver Bonus"
                        value={bonusConfig}
                        min={0} max={500}
                        unit="$"
                        onChange={actions.updateBonus}
                        glowClass="glow-emerald"
                    />
                </div>
            </div>

            {/* Driver list */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-2">
                {drivers.length === 0 && (
                    <p className="text-center text-slate-600 text-xs mt-6 italic">
                        {hq ? 'No drivers hired yet.' : 'Set an HQ first — click a building on the map.'}
                    </p>
                )}

                {drivers.map((d) => (
                    <div
                        key={d.id}
                        className="glass-panel-light rounded-xl p-3 flex items-center gap-3
                                   hover:border-white/10 border border-white/5 transition-colors"
                    >
                        {/* Taxi icon */}
                        <span className="text-xl shrink-0">🚕</span>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-slate-200 text-xs font-mono font-bold uppercase">
                                    #{d.id}
                                </span>
                                <span
                                    className={`text-[9px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider
                                                ${STATE_BADGE[d.state] ?? STATE_BADGE.IDLE}`}
                                >
                                    {d.state}
                                </span>
                            </div>
                            <p className="text-slate-500 text-[10px] mt-0.5">
                                {d.ridesCompleted}/10 rides until bonus
                            </p>
                            <div className="mt-1.5 w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-amber-400/70 rounded-full transition-all duration-300"
                                    style={{ width: `${(d.ridesCompleted / 10) * 100}%` }}
                                />
                            </div>
                        </div>

                        {/* Fire button */}
                        <button
                            onClick={() => actions.fireDriver(d.id)}
                            className="shrink-0 text-[10px] px-2 py-1 rounded-md
                                       text-rose-400 border border-rose-500/30
                                       hover:bg-rose-500/20 hover:border-rose-500/60
                                       transition-all duration-150 active:scale-95"
                            title="Fire driver"
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

function SliderRow({ label, value, min, max, unit, onChange }) {
    return (
        <div>
            <div className="flex justify-between mb-1">
                <span className="text-[10px] text-slate-400">{label}</span>
                <span className="text-[10px] font-bold text-amber-300">
                    {unit === '$' ? `${unit}${value}` : `${value}${unit}`}
                </span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="neon-range"
            />
        </div>
    );
}
