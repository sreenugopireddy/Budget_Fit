import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Exercise3D from '../components/3d/Exercise3D';
import { plans } from '../services/api';
import type { Plan } from '../services/api';

export default function WorkoutPlan() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState('monday');

  useEffect(() => {
    if (userId) {
      loadPlan();
    }
  }, [userId]);

  const loadPlan = async () => {
    try {
      const plan = await plans.getLatest(userId!);
      setCurrentPlan(plan);
    } catch (err) {
      console.error('Failed to load plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateWorkout = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const response = await plans.generateWorkout(userId);
      setCurrentPlan(response.plan);
    } catch (err) {
      console.error('Failed to generate workout:', err);
    } finally {
      setLoading(false);
    }
  };

  const workoutPlan = currentPlan?.workout_plan as Record<string, { exercises?: string[]; duration_minutes?: number }> | null;

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const dayDates = [12, 13, 14, 15, 16, 17, 18];

  const todaysWorkout = workoutPlan?.[selectedDay]?.exercises || [
    'Barbell Bench Press',
    'Incline DB Fly',
    'Cable Crossover',
    'Tricep Pushdown',
    'Overhead Press',
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ←
          </button>
          <h1 className="text-lg font-bold">Workout Plan</h1>
          <div className="w-10" />
        </div>

        {/* Day Selector */}
        <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar">
          {days.map((day, i) => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`min-w-[44px] p-2 rounded-xl flex flex-col items-center transition-all ${
                selectedDay === day
                  ? 'bg-primary text-black'
                  : 'bg-surface border border-white/5'
              }`}
            >
              <span className="text-[10px] font-bold">{dayLabels[i]}</span>
              <span className="text-sm font-black">{dayDates[i]}</span>
            </button>
          ))}
        </div>

        {/* Workout Title */}
        <div className="mb-6">
          <h2 className="text-xl font-black capitalize">{selectedDay}</h2>
          <p className="text-xs text-slate italic">
            {workoutPlan?.[selectedDay]?.duration_minutes || 45} min •{' '}
            {todaysWorkout.length} exercises
          </p>
        </div>

        {/* 3D Exercise Preview */}
        <div className="mb-6 rounded-2xl overflow-hidden bg-surface border border-white/5">
          <Exercise3D exerciseName={todaysWorkout[0]} />
        </div>

        {/* Exercise List */}
        <div className="space-y-4">
          {todaysWorkout.map((exercise, i) => (
            <div
              key={i}
              className={`flex gap-4 items-center p-4 rounded-2xl bg-surface border border-white/5 ${
                i === 0 ? 'border-l-4 border-l-primary' : ''
              }`}
            >
              <div className="w-16 h-16 rounded-xl bg-zinc-800 overflow-hidden relative border border-white/5">
                <img
                  src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200&q=80"
                  alt={exercise}
                  className="w-full h-full object-cover opacity-60"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  ▶
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">{exercise}</p>
                <p className="text-xs text-primary">
                  {i === 0 ? '3 Sets x 12 Reps' : '3 Sets x 15 Reps'}
                </p>
              </div>
              <div className="w-6 h-6 rounded-full border border-zinc-700 flex items-center justify-center">
                {i === 0 && <div className="w-3 h-3 rounded-full bg-primary" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Button */}
      {!currentPlan && (
        <div className="fixed bottom-24 left-6 right-6">
          <button
            onClick={handleGenerateWorkout}
            disabled={loading}
            className="w-full bg-primary text-black font-black py-4 rounded-xl hover:scale-95 transition-transform disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Generate AI Workout Plan'}
          </button>
        </div>
      )}

      {/* Community Footer */}
      <div className="fixed bottom-6 left-6 right-6 p-4 bg-surface/80 backdrop-blur-xl rounded-2xl border border-white/10 flex justify-between items-center">
        <div className="flex -space-x-2">
          <div className="w-7 h-7 rounded-full border-2 border-background bg-zinc-600" />
          <div className="w-7 h-7 rounded-full border-2 border-background bg-zinc-500" />
          <div className="w-7 h-7 rounded-full border-2 border-background bg-zinc-400" />
        </div>
        <span className="text-[10px] text-slate font-bold uppercase">Community Log: 1.2k today</span>
      </div>
    </div>
  );
}
