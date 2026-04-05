import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { progress } from '../services/api';

export default function CheckIn() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    message: string;
    ai_analysis: Record<string, unknown>;
    weight: number;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight.trim() || !userId) return;

    setLoading(true);
    setError('');

    try {
      const response = await progress.checkin(userId, parseFloat(weight), notes || undefined);
      setResult({
        message: response.message,
        ai_analysis: response.ai_analysis,
        weight: response.log.weight,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="min-h-screen bg-background">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="w-10" />
            <h1 className="text-lg font-bold">Check-in Complete</h1>
            <div className="w-10" />
          </div>

          {/* Success */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">✓</span>
            </div>
            <h2 className="text-2xl font-black mb-2">Great Job!</h2>
            <p className="text-slate">You logged {result.weight} kg</p>
          </div>

          {/* AI Feedback */}
          {result.ai_analysis && Object.keys(result.ai_analysis).length > 0 && (
            <div className="bg-surface rounded-2xl p-4 border border-white/5 mb-6">
              <p className="text-[10px] text-primary font-bold uppercase tracking-widest mb-2">
                AI Insights
              </p>
              <div className="space-y-2">
                {(result.ai_analysis.motivation_message as string) && (
                  <p className="text-sm italic">"{(result.ai_analysis.motivation_message as string)}"</p>
                )}
                {(result.ai_analysis.adjusted_plan_notes as string) && (
                  <p className="text-xs text-slate">{(result.ai_analysis.adjusted_plan_notes as string)}</p>
                )}
                {(result.ai_analysis.weight_change as string) && (
                  <div className="mt-3 pt-3 border-t border-white/5">
                    <p className="text-xs">
                      <span className="text-slate">Weight change: </span>
                      <span className={(result.ai_analysis.weight_change as string).startsWith('-') ? 'text-danger' : 'text-accent'}>
                        {String(result.ai_analysis.weight_change)} kg
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/progress')}
            className="w-full bg-primary text-black py-4 rounded-xl font-black text-sm"
          >
            View Progress
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/progress')}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ←
          </button>
          <h1 className="text-lg font-bold">Log Check-in</h1>
          <div className="w-10" />
        </div>

        {/* Weight Image */}
        <div className="mb-8">
          <div className="bg-surface rounded-2xl p-6 border border-white/5 text-center">
            <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">⚖️</span>
            </div>
            <p className="text-xs text-slate uppercase tracking-widest font-bold mb-1">
              Step on the scale
            </p>
            <p className="text-sm text-slate">Weigh yourself without clothes for best results</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-danger/20 border border-danger/30 text-danger text-sm p-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Weight Input */}
          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Current Weight (kg)
            </label>
            <input
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g., 75.5"
              step="0.1"
              className="w-full bg-surface rounded-xl p-4 text-white placeholder:text-slate/50 border border-white/10 focus:border-primary focus:outline-none text-center text-2xl font-black"
              required
            />
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How are you feeling? Any challenges?"
              className="w-full bg-surface rounded-xl p-4 text-white placeholder:text-slate/50 border border-white/10 focus:border-primary focus:outline-none resize-none min-h-[100px]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !weight.trim()}
            className="w-full bg-primary text-black py-4 rounded-xl font-black text-sm hover:scale-95 transition-transform disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Log Check-in'}
          </button>
        </form>

        {/* Info */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate">
            Check-ins are recommended every 14 days for optimal tracking
          </p>
        </div>
      </div>
    </div>
  );
}
