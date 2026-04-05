import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Hero3DScene from '../components/3d/Hero3DScene';
import { nutrition, progress } from '../services/api';
import type { DailySummary, ProgressLog } from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const userName = localStorage.getItem('user_name') || 'Champ';
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [latestCheckin, setLatestCheckin] = useState<ProgressLog | null>(null);

  useEffect(() => {
    if (userId) {
      loadDashboardData();
    }
  }, [userId]);

  const loadDashboardData = async () => {
    try {
      const [summary, checkin] = await Promise.all([
        nutrition.getDailySummary(userId!),
        progress.getLatest(userId!).catch(() => null),
      ]);
      setDailySummary(summary);
      setLatestCheckin(checkin);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  };

  const caloriesLeft = dailySummary ? Math.max(0, 2000 - dailySummary.total_calories) : 1840;
  const protein = dailySummary?.total_protein || 0;
  const steps = 8432;
  const water = '2.1L';
  const active = '45m';

  return (
    <div className="min-h-screen bg-background pb-24 relative overflow-hidden">
      {/* 3D Background */}
      <Hero3DScene />

      {/* Content */}
      <div className="relative z-10 p-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface border border-white/10" />
            <div>
              <p className="text-xs text-slate uppercase tracking-widest font-bold">Hello</p>
              <p className="text-sm font-bold">{userName}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/profile')}
            className="w-10 h-10 rounded-full bg-surface border border-white/10 flex items-center justify-center"
          >
            🔔
          </button>
        </header>

        {/* Calorie Ring */}
        <div className="flex justify-center mb-8">
          <div className="relative w-40 h-40">
            <svg className="w-full h-full -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                className="text-surface"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                className="text-primary"
                strokeDasharray="440"
                strokeDashoffset="110"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-3xl font-black">{caloriesLeft}</p>
              <p className="text-[8px] text-slate font-bold uppercase tracking-widest">Kcal Left</p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-primary text-sm font-black">{steps.toLocaleString()}</p>
            <p className="text-[10px] text-slate">STEPS</p>
          </div>
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-primary text-sm font-black">{water}</p>
            <p className="text-[10px] text-slate">WATER</p>
          </div>
          <div className="bg-surface p-3 rounded-xl text-center border border-white/5">
            <p className="text-primary text-sm font-black">{active}</p>
            <p className="text-[10px] text-slate">ACTIVE</p>
          </div>
        </div>

        {/* Today's Session */}
        <div className="bg-secondary/20 border border-secondary/30 rounded-2xl p-4 mb-6">
          <p className="text-[10px] text-secondary font-bold mb-1 uppercase tracking-widest italic">
            Today's Session
          </p>
          <h5 className="text-sm font-bold mb-2">Upper Body Power</h5>
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate">45 min • 320 kcal</span>
            <button
              onClick={() => navigate('/workout')}
              className="bg-primary text-black px-4 py-1 rounded-full text-xs font-black italic"
            >
              START
            </button>
          </div>
        </div>

        {/* Protein Progress */}
        <div className="bg-surface rounded-2xl p-4 border border-white/5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold">Daily Protein</span>
            <span className="text-primary text-xs font-black">{protein}g / 150g</span>
          </div>
          <div className="h-2 bg-background rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${Math.min(100, (protein / 150) * 100)}%` }}
            />
          </div>
        </div>

        {/* Recent Check-in */}
        {latestCheckin && (
          <div className="bg-surface rounded-2xl p-4 border border-white/5">
            <p className="text-[10px] text-slate font-bold mb-2 uppercase tracking-widest">Last Weigh-in</p>
            <div className="flex justify-between items-center">
              <span className="text-2xl font-black">{latestCheckin.weight} kg</span>
              <span className="text-xs text-slate">{latestCheckin.check_in_date}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 glass-card px-6 py-4 rounded-full border border-white/10 flex items-center gap-8 shadow-2xl z-50">
        <NavItem label="Dash" icon="🏠" active onClick={() => navigate('/dashboard')} />
        <NavItem label="Plan" icon="📋" onClick={() => navigate('/plan')} />
        <NavItem label="AI" icon="🤖" onClick={() => navigate('/chat')} isCenter />
        <NavItem label="Social" icon="👥" onClick={() => navigate('/community')} />
        <NavItem label="Shop" icon="🛒" onClick={() => navigate('/shop')} />
      </nav>
    </div>
  );
}

function NavItem({
  label,
  icon,
  active,
  isCenter,
  onClick,
}: {
  label: string;
  icon: string;
  active?: boolean;
  isCenter?: boolean;
  onClick?: () => void;
}) {
  if (isCenter) {
    return (
      <button
        onClick={onClick}
        className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center text-2xl hover:rotate-12 transition-transform shadow-lg shadow-primary/20"
      >
        {icon}
      </button>
    );
  }

  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${active ? 'bg-primary' : 'bg-white/20'}`} />
      <span className={`text-[10px] font-bold italic uppercase tracking-tighter ${active ? 'text-primary' : 'text-slate'}`}>
        {label}
      </span>
    </button>
  );
}
