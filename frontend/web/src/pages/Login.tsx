import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../services/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await auth.login(email, password);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('user_id', response.user_id);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-12 justify-center">
          <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center rotate-3">
            <span className="text-black font-black text-2xl italic">B</span>
          </div>
          <div>
            <h1 className="font-display font-extrabold text-2xl tracking-tight leading-none">
              BudgetFit <span className="text-primary">UI</span>
            </h1>
          </div>
        </div>

        <h2 className="font-display text-3xl font-black mb-2 text-center">Welcome Back</h2>
        <p className="text-slate text-center mb-8">Sign in to continue your fitness journey</p>

        {error && (
          <div className="bg-danger/20 border border-danger/30 text-danger text-sm p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-surface border border-white/10 rounded-xl p-4 text-white placeholder:text-slate/50 focus:border-primary focus:outline-none transition-colors"
              placeholder="your@email.com"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface border border-white/10 rounded-xl p-4 text-white placeholder:text-slate/50 focus:border-primary focus:outline-none transition-colors"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-black font-black py-4 rounded-xl hover:scale-95 transition-transform disabled:opacity-50 mt-6"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-6">
          <span className="text-slate text-sm">Don't have an account? </span>
          <button
            onClick={() => navigate('/register')}
            className="text-primary font-bold text-sm hover:underline"
          >
            Sign Up
          </button>
        </div>
      </div>
    </div>
  );
}
