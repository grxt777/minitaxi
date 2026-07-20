'use client';
import { SPONSORS } from '../game/GameEngine';

/**
 * SponsorsPanel — показывает список спонсорских контрактов, их прогресс и статус.
 */
export default function SponsorsPanel({ snapshot, actions }) {
    if (!snapshot) return null;

    const { totalRides, activeSponsors, completedSponsors } = snapshot;

    // Russian descriptions for sponsors to match original HTML
    const RU_SPONSORS = {
        sp1: {
            name: 'Cola-Cola Ad',
            desc: 'Брендирование автомобилей. Требуется выполнить 20 поездок.',
            reward: '$5,000'
        },
        sp2: {
            name: 'TechCorp Delivery',
            desc: 'Корпоративные развозки сотрудников ИТ-гиганта. Нужно 100 поездок.',
            reward: '$25,000'
        },
        sp3: {
            name: 'Apple Promo',
            desc: 'Глобальная промо-кампания. Выполните 500 поездок для получения реального приза.',
            reward: 'iPhone 15 Pro'
        }
    };

    return (
        <div className="flex flex-col gap-3 h-full overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-4">
                {SPONSORS.map((sp) => {
                    const ru = RU_SPONSORS[sp.id] || { name: sp.name, desc: sp.desc, reward: sp.reward };
                    const isActive = activeSponsors.includes(sp.id);
                    const isDone = completedSponsors.includes(sp.id);
                    const progress = Math.min(1, totalRides / sp.reqRides);
                    const pct = Math.floor(progress * 100);

                    return (
                        <div
                            key={sp.id}
                            className={`p-5 rounded-2xl border transition-all duration-200 bg-white
                                        ${isDone ? 'border-emerald-500 bg-emerald-50/20' :
                                          isActive ? 'border-violet-500 bg-violet-50/20' :
                                                     'border-slate-200 hover:border-slate-300'}`}
                        >
                            {/* Header row */}
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <span className="text-base font-bold text-slate-900">{ru.name}</span>
                                    {sp.type === 'real' && (
                                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full
                                                         bg-rose-100 text-rose-600 border border-rose-200 font-bold">
                                            РЕАЛЬНЫЙ ПРИЗ
                                        </span>
                                    )}
                                </div>

                                {/* Reward badge */}
                                <span className={`text-xs font-extrabold shrink-0 rounded-full px-3 py-1
                                                 ${sp.type === 'real' 
                                                     ? 'text-rose-600 bg-rose-50 border border-rose-100' 
                                                     : 'text-violet-700 bg-violet-50 border border-violet-100'}`}>
                                    {ru.reward}
                                </span>
                            </div>

                            {/* Description */}
                            <p className="text-sm text-slate-500 mt-2 leading-relaxed">{ru.desc}</p>

                            {/* Progress bar */}
                            <div className="mt-4">
                                <div className="flex justify-between text-xs text-slate-400 mb-1">
                                    <span>Прогресс</span>
                                    <span className="font-semibold text-slate-600">
                                        {Math.min(totalRides, sp.reqRides)}/{sp.reqRides} поездок ({pct}%)
                                    </span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500
                                                    ${isDone ? 'bg-emerald-500' :
                                                      isActive ? 'bg-violet-500' :
                                                                 'bg-slate-300'}`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </div>

                            {/* Action button */}
                            <div className="mt-4">
                                {isDone ? (
                                    <div className="flex items-center gap-1.5 text-emerald-600 text-sm font-bold">
                                        <span>✓</span> Контракт выполнен!
                                    </div>
                                ) : isActive ? (
                                    <div className="text-violet-600 text-sm font-semibold flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse" />
                                        Активен — выполняйте поездки
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => actions.signSponsor(sp.id)}
                                        className="w-full text-center py-2.5 rounded-xl font-bold text-sm
                                                   bg-violet-600 text-white hover:bg-violet-700
                                                   transition-all duration-150 active:scale-95 cursor-pointer shadow-sm"
                                    >
                                        Подписать контракт →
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
