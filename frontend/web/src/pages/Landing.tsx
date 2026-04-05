import { useNavigate } from 'react-router-dom';
import Hero3DScene from '../components/3d/Hero3DScene';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* 3D Background */}
      <Hero3DScene />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center rotate-3">
              <span className="text-black font-black text-xl italic">B</span>
            </div>
            <span className="font-display font-extrabold text-lg tracking-tight">
              Budget<span className="text-primary">Fit</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 text-sm font-bold hover:text-primary transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-4 py-2 bg-primary text-black rounded-xl font-bold text-sm hover:scale-95 transition-transform"
            >
              Get Started
            </button>
          </div>
        </header>

        {/* Hero */}
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-6">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              AI-Powered Fitness Platform
            </div>

            <h1 className="font-display text-5xl md:text-6xl font-black mb-6 leading-none">
              Your Fitness Journey,{' '}
              <span className="text-primary">Budget-</span>
              <br />
              <span className="text-primary">Smart</span> & AI-Driven
            </h1>

            <p className="text-slate text-lg mb-8 max-w-md mx-auto leading-relaxed">
              Personalized workout plans, nutrition tracking, and AI coaching — all tailored to your budget and goals.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/register')}
                className="px-8 py-4 bg-primary text-black rounded-xl font-black text-sm hover:scale-95 transition-transform"
              >
                Start Free Trial
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-4 bg-surface border border-white/10 rounded-xl font-bold text-sm hover:border-primary/50 transition-colors"
              >
                I Have an Account
              </button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-3 gap-4 mt-16">
              <div className="bg-surface/50 backdrop-blur rounded-2xl p-4 border border-white/5">
                <div className="text-2xl mb-2">🏋️</div>
                <p className="text-xs font-bold">AI Workout Plans</p>
              </div>
              <div className="bg-surface/50 backdrop-blur rounded-2xl p-4 border border-white/5">
                <div className="text-2xl mb-2">🥗</div>
                <p className="text-xs font-bold">Smart Nutrition</p>
              </div>
              <div className="bg-surface/50 backdrop-blur rounded-2xl p-4 border border-white/5">
                <div className="text-2xl mb-2">🤖</div>
                <p className="text-xs font-bold">AI Coach</p>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="p-6 text-center">
          <p className="text-slate text-xs">
            © 2024 BudgetFit. AI-powered fitness for everyone.
          </p>
        </footer>
      </div>
    </div>
  );
}
