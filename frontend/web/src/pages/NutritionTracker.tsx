import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Meal3DPlate from '../components/3d/Meal3DPlate';
import { nutrition } from '../services/api';
import type { NutritionLog, DailySummary } from '../services/api';

export default function NutritionTracker() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);

  useEffect(() => {
    if (userId) {
      loadNutritionData();
    }
  }, [userId]);

  const loadNutritionData = async () => {
    try {
      const [logsData, summary] = await Promise.all([
        nutrition.getLogs(userId!, 10),
        nutrition.getDailySummary(userId!),
      ]);
      setLogs(logsData);
      setDailySummary(summary);
    } catch (err) {
      console.error('Failed to load nutrition data:', err);
    }
  };

  const proteinPct = dailySummary ? Math.min(100, (dailySummary.total_protein / 150) * 100) : 0;
  const carbsPct = dailySummary ? Math.min(100, (dailySummary.total_carbs / 200) * 100) : 0;
  const fatPct = dailySummary ? Math.min(100, (dailySummary.total_fat / 65) * 100) : 0;

  const getMealEmoji = (meal: string) => {
    const desc = meal.toLowerCase();
    if (desc.includes('breakfast') || desc.includes('egg') || desc.includes('toast')) return '🍳';
    if (desc.includes('lunch') || desc.includes('salad') || desc.includes('chicken')) return '🥗';
    if (desc.includes('dinner') || desc.includes('salmon') || desc.includes('steak')) return '🍽️';
    return '🍎';
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ←
          </button>
          <h1 className="text-lg font-bold">Nutrition Tracker</h1>
          <button
            onClick={() => navigate('/recipes')}
            className="w-10 h-10 rounded-xl bg-primary text-black flex items-center justify-center font-black"
          >
            +
          </button>
        </div>

        {/* Macro Rings */}
        <div className="flex justify-center mb-8">
          <div className="relative w-36 h-36">
            {/* Protein ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle cx="68" cy="68" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-zinc-800" />
              <circle
                cx="68" cy="68" r="60" stroke="currentColor" strokeWidth="8" fill="transparent"
                className="text-primary"
                strokeDasharray="377"
                strokeDashoffset={377 - (377 * proteinPct) / 100}
                strokeLinecap="round"
              />
            </svg>
            {/* Carbs ring */}
            <svg className="absolute inset-2 w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-zinc-800" />
              <circle
                cx="60" cy="60" r="52" stroke="currentColor" strokeWidth="8" fill="transparent"
                className="text-secondary"
                strokeDasharray="327"
                strokeDashoffset={327 - (327 * carbsPct) / 100}
                strokeLinecap="round"
              />
            </svg>
            {/* Fat ring */}
            <svg className="absolute inset-4 w-full h-full -rotate-90">
              <circle cx="52" cy="52" r="44" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-zinc-800" />
              <circle
                cx="52" cy="52" r="44" stroke="currentColor" strokeWidth="8" fill="transparent"
                className="text-accent"
                strokeDasharray="276"
                strokeDashoffset={276 - (276 * fatPct) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col leading-none">
              <p className="text-xl font-black italic">{Math.round(proteinPct)}%</p>
              <p className="text-[8px] text-slate">PROTEIN</p>
            </div>
          </div>
        </div>

        {/* Daily Totals */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-primary text-sm font-black">{dailySummary?.total_calories || 0}</p>
            <p className="text-[10px] text-slate">KCAL</p>
          </div>
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-secondary text-sm font-black">{dailySummary?.total_carbs || 0}g</p>
            <p className="text-[10px] text-slate">CARBS</p>
          </div>
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-accent text-sm font-black">{dailySummary?.total_fat || 0}g</p>
            <p className="text-[10px] text-slate">FAT</p>
          </div>
        </div>

        {/* 3D Meal Preview */}
        <div className="bg-surface rounded-2xl p-4 mb-6 border border-white/5">
          <p className="text-xs font-bold text-slate mb-3 uppercase tracking-widest">Today's Meals</p>
          <Meal3DPlate />
        </div>

        {/* Meal Log */}
        <div className="space-y-4">
          {logs.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate">No meals logged yet today</p>
              <button
                onClick={() => navigate('/recipes')}
                className="mt-4 bg-primary text-black px-6 py-2 rounded-xl font-bold text-sm"
              >
                Log Your First Meal
              </button>
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-center gap-4 p-4 rounded-2xl bg-surface border border-white/5">
                <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center text-2xl">
                  {getMealEmoji(log.meal_description)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold">{log.meal_description}</p>
                  <p className="text-xs text-slate italic">{log.calories} kcal</p>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[8px]">
                  <div className="bg-background px-2 py-1 rounded text-center">
                    <span className="text-primary font-bold">P</span> {log.protein}g
                  </div>
                  <div className="bg-background px-2 py-1 rounded text-center">
                    <span className="text-secondary font-bold">C</span> {log.carbs}g
                  </div>
                  <div className="bg-background px-2 py-1 rounded text-center">
                    <span className="text-accent font-bold">F</span> {log.fat}g
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 glass-card px-6 py-4 rounded-full border border-white/10 flex items-center gap-6 shadow-2xl z-50">
        <NavItem label="Dash" icon="🏠" onClick={() => navigate('/dashboard')} />
        <NavItem label="Plan" icon="📋" onClick={() => navigate('/plan')} />
        <NavItem label="AI" icon="🤖" onClick={() => navigate('/chat')} isCenter />
        <NavItem label="Nutrition" icon="🥗" active onClick={() => navigate('/nutrition')} />
        <NavItem label="Social" icon="👥" onClick={() => navigate('/community')} />
      </nav>
    </div>
  );
}

function NavItem({ label, icon, active, isCenter, onClick }: { label: string; icon: string; active?: boolean; isCenter?: boolean; onClick?: () => void }) {
  if (isCenter) {
    return (
      <button onClick={onClick} className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center text-2xl hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
        {icon}
      </button>
    );
  }
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${active ? 'bg-primary' : 'bg-white/20'}`} />
      <span className={`text-[10px] font-bold italic uppercase tracking-tighter ${active ? 'text-primary' : 'text-slate'}`}>{label}</span>
    </button>
  );
}
