'use client';

/**
 * Header bar — balance, total rides, satisfaction meter, reset button.
 */
export default function Header({ snapshot, onReset }) {
    if (!snapshot) return null;

    const { balance, totalRides, satisfaction } = snapshot;

    const satColor =
        satisfaction >= 70 ? 'text-emerald-400' :
        satisfaction >= 40 ? 'text-amber-400' :
                              'text-rose-400';

    return (
        <header className="glass-panel flex items-center justify-between px-4 py-2 gap-4 z-10 shrink-0">
            {/* Brand */}
            <div className="flex items-center gap-2">
                <span className="text-amber-400 text-xl">🚕</span>
                <span className="font-bold text-sm tracking-wide text-slate-200 hidden sm:block">
                    Global Taxi Tycoon
                </span>
            </div>

            {/* Stats row */}
            <div className="flex items-center gap-5 text-xs font-medium">
                {/* Balance */}
                <div className="flex flex-col items-center">
                    <span className="text-slate-500 uppercase tracking-widest text-[9px]">Balance</span>
                    <span className="text-amber-300 font-bold text-sm">
                        ${balance.toLocaleString()}
                    </span>
                </div>

                {/* Rides */}
                <div className="flex flex-col items-center">
                    <span className="text-slate-500 uppercase tracking-widest text-[9px]">Rides</span>
                    <span className="text-blue-300 font-bold text-sm">
                        {totalRides.toLocaleString()}
                    </span>
                </div>

                {/* Satisfaction */}
                <div className="flex flex-col items-center">
                    <span className="text-slate-500 uppercase tracking-widest text-[9px]">Satisfaction</span>
                    <span className={`font-bold text-sm ${satColor}`}>
                        {satisfaction}%
                    </span>
                </div>
            </div>

            {/* Reset */}
            <button
                onClick={onReset}
                className="text-[10px] px-3 py-1 rounded-full border border-rose-500/40
                           text-rose-400 hover:bg-rose-500/20 hover:border-rose-500/70
                           transition-all duration-150 active:scale-95"
            >
                ⟳ Reset
            </button>
        </header>
    );
}
