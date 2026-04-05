import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { progress } from '../services/api';
import type { ProgressLog } from '../services/api';

export default function Progress() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [logs, setLogs] = useState<ProgressLog[]>([]);

  useEffect(() => {
    if (userId) {
      loadProgress();
    }
  }, [userId]);

  const loadProgress = async () => {
    try {
      const history = await progress.getHistory(userId!);
      setLogs(history.logs);
    } catch (err) {
      console.error('Failed to load progress:', err);
    }
  };

  const achievements = [
    { icon: '🔥', label: '30 DAY STREAK', unlocked: true },
    { icon: '🏆', label: 'IRON MAN', unlocked: false },
    { icon: '⚡', label: 'FAST MOVER', unlocked: false },
  ];

  const maxWeight = Math.max(...logs.map((l) => l.weight), 80);
  const minWeight = Math.min(...logs.map((l) => l.weight), 60);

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
          <h1 className="text-lg font-bold">Performance</h1>
          <div className="w-10" />
        </div>

        {/* Weight Chart */}
        <div className="bg-surface rounded-2xl p-4 mb-6 border border-white/5">
          <p className="text-[10px] text-slate uppercase font-bold mb-4 italic tracking-widest">
            Weight Log (KG)
          </p>
          <div className="h-28 flex items-end gap-1">
            {logs.slice(-7).map((log, i) => {
              const heightPct = ((log.weight - minWeight + 10) / (maxWeight - minWeight + 20)) * 100;
              return (
                <div
                  key={log.id}
                  className={`flex-1 rounded-t-sm transition-all ${
                    i === logs.slice(-7).length - 1 ? 'bg-primary' : 'bg-zinc-800'
                  }`}
                  style={{ height: `${heightPct}%` }}
                >
                  {i === logs.slice(-7).length - 1 && (
                    <div className="absolute -top-6 text-[8px] font-black italic text-primary">
                      {log.weight}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest Stats */}
        {logs.length > 0 && (
          <div className="bg-surface rounded-2xl p-4 mb-6 border border-white/5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-[10px] text-slate uppercase font-bold">Current Weight</p>
                <p className="text-3xl font-black">{logs[logs.length - 1].weight} kg</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate uppercase font-bold">Change</p>
                <p className="text-xl font-black text-accent">
                  {(logs[logs.length - 1].weight - logs[0].weight).toFixed(1)} kg
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Achievements */}
        <p className="text-[10px] text-slate uppercase font-bold mb-4 italic tracking-widest">
          Achievements
        </p>
        <div className="grid grid-cols-3 gap-3 mb-6">
          {achievements.map((a) => (
            <div
              key={a.label}
              className={`aspect-square rounded-2xl flex flex-col items-center justify-center p-2 border ${
                a.unlocked
                  ? 'bg-surface border-primary/20'
                  : 'bg-surface border-white/5 grayscale'
              }`}
            >
              <span className="text-2xl">{a.icon}</span>
              <p className="text-[7px] font-bold text-center mt-2 leading-none">{a.label}</p>
            </div>
          ))}
        </div>

        {/* Check-in Button */}
        <button
          onClick={() => navigate('/checkin')}
          className="w-full bg-primary text-black py-4 rounded-xl font-black text-sm"
        >
          Log Check-in
        </button>

        {/* History */}
        {logs.length > 0 && (
          <div className="mt-8">
            <h3 className="text-sm font-bold mb-4 uppercase tracking-widest text-slate">
              History
            </h3>
            <div className="space-y-2">
              {logs.slice(-5).reverse().map((log) => (
                <div
                  key={log.id}
                  className="flex justify-between items-center p-3 bg-surface rounded-xl border border-white/5"
                >
                  <span className="text-sm font-bold">{log.weight} kg</span>
                  <span className="text-xs text-slate">{log.check_in_date}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
