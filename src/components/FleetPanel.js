'use client';

export default function FleetPanel({ snapshot, actions }) {
    if (!snapshot) return null;

    const { drivers, commission, bonusConfig, applicants, satisfaction, hq } = snapshot;

    // Determine market status
    let marketColor = '#10B981'; // Emerald
    let marketText = 'Отлично';
    let marketBg = '#ECFDF5';
    if (satisfaction < 35) {
        marketColor = '#EF4444'; // Red
        marketText = 'Забастовка';
        marketBg = '#FEF2F2';
    } else if (satisfaction < 60) {
        marketColor = '#D97706'; // Amber/Orange
        marketText = 'Нейтрально';
        marketBg = '#FFFBEB';
    }

    // Helper for driver state badges
    const getStatusInfo = (state) => {
        switch (state) {
            case 'FETCHING':
                return { text: 'ЕДЕТ К КЛИЕНТУ', className: 'bg-emerald-50 text-emerald-600 border-emerald-100 font-bold' };
            case 'DRIVING':
                return { text: 'В ПУТИ', className: 'bg-emerald-100 text-emerald-700 border-emerald-200 font-bold' };
            case 'IDLE':
            default:
                return { text: 'СВОБОДЕН', className: 'bg-slate-100 text-slate-500 border-slate-200' };
        }
    };

    return (
        <div className="flex flex-col gap-4 h-full overflow-hidden">
            {/* --- Controls Section --- */}
            <div className="flex flex-col gap-3 shrink-0">
                
                {/* Market Status block */}
                <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                    <span className="font-extrabold text-sm text-slate-800">Рынок</span>
                    <span
                        className="text-xs font-black px-3 py-1 rounded-full border"
                        style={{
                            backgroundColor: marketBg,
                            color: marketColor,
                            borderColor: marketColor + '30',
                        }}
                    >
                        {marketText}
                    </span>
                </div>

                {/* Sliders Container (Light theme matching original style) */}
                <div className="flex flex-col gap-4 p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                    {/* Commission Slider */}
                    <div>
                        <div className="flex justify-between text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">
                            <span>Доля таксопарка:</span>
                            <span className="text-[#10B981] font-extrabold">{commission}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="80"
                            value={commission}
                            onChange={(e) => actions.updateCommission(e.target.value)}
                            className="neon-range w-full cursor-pointer accent-[#10B981]"
                        />
                    </div>

                    {/* Bonus Config Slider */}
                    <div>
                        <div className="flex justify-between text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">
                            <span>Премия водителю:</span>
                            <span className="text-[#10B981] font-extrabold">${bonusConfig}</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="1000"
                            step="50"
                            value={bonusConfig}
                            onChange={(e) => actions.updateBonus(e.target.value)}
                            className="neon-range w-full cursor-pointer accent-[#10B981]"
                        />
                    </div>
                </div>

                {/* Driver Stats */}
                <div className="flex flex-col gap-2 p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                    <div className="flex justify-between text-xs text-slate-600">
                        <span>Настроение водителей:</span>
                        <b className="font-extrabold" style={{ color: marketColor }}>
                            {satisfaction || 80}%
                        </b>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                        <span>Заявок на сотрудничество:</span>
                        <b className="text-slate-800 font-extrabold">
                            {applicants} чел.
                        </b>
                    </div>
                </div>

                {/* Hire Button */}
                <button
                    onClick={() => actions.hireDriver()}
                    disabled={applicants === 0 || !hq}
                    className={`w-full py-3.5 rounded-2xl font-extrabold text-sm transition-all duration-150 active:scale-98 shadow-sm cursor-pointer
                                ${applicants > 0 && hq
                                    ? 'bg-[#0f172a] hover:bg-slate-800 text-white shadow-slate-200'
                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                >
                    Подписать договор ({applicants})
                </button>
            </div>

            {/* --- Drivers List --- */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Активные договоры ({drivers.length})
                </h4>

                {drivers.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs bg-white border border-dashed border-slate-200 rounded-2xl">
                        Нет водителей в штате. Подпишите договор выше.
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {drivers.map((driver) => {
                            const status = getStatusInfo(driver.state);
                            const rides = driver.ridesCompleted || 0;
                            const pct = Math.min(100, Math.floor((rides / 10) * 100));

                            return (
                                <div
                                    key={driver.id}
                                    className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col gap-2.5 shadow-sm"
                                >
                                    {/* Header Row */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-extrabold text-slate-900">
                                            Водитель #{driver.id}
                                        </span>
                                        <span className={`text-[10px] px-2.5 py-1 rounded-full border tracking-wide uppercase ${status.className}`}>
                                            {status.text}
                                        </span>
                                    </div>

                                    {/* Progress to Bonus */}
                                    <div>
                                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                                            <span>До бонуса:</span>
                                            <span className="font-semibold text-slate-600">{rides}/10 поездок</span>
                                        </div>
                                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-[#10B981] rounded-full transition-all duration-300"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Action Row */}
                                    <div className="flex justify-end">
                                        <button
                                            onClick={() => actions.fireDriver(driver.id)}
                                            className="px-3 py-1 text-red-500 hover:bg-red-50 text-[11px] font-extrabold rounded-lg border border-red-150 transition-colors cursor-pointer"
                                        >
                                            Уволить
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
