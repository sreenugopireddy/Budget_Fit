import { useNavigate } from 'react-router-dom';

export default function Paywall() {
  const navigate = useNavigate();

  const features = [
    '✓ Unlimited BudgetAI Chat',
    '✓ Pro Macro Dashboard',
    '✓ Advanced Video Coaching',
    '✓ Ad-Free Marketplace',
    '✓ AI Recipe Generation',
    '✓ Priority Support',
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Logo */}
      <div className="w-16 h-16 bg-primary rounded-2xl rotate-12 flex items-center justify-center text-3xl mb-8 lime-glow italic font-black">
        B
      </div>

      <h2 className="font-display text-3xl font-black text-center mb-4 italic">
        Unlock Pure <span className="text-primary">Performance</span>
      </h2>

      <p className="text-slate text-center mb-8 text-sm">
        Get unlimited access to all premium features
      </p>

      {/* Features */}
      <div className="w-full max-w-sm space-y-3 mb-8">
        {features.map((feature) => (
          <div key={feature} className="flex items-center gap-3 text-sm">
            <span className="text-primary">{feature[0]}</span>
            <span>{feature.slice(1)}</span>
          </div>
        ))}
      </div>

      {/* CTA Buttons */}
      <div className="w-full max-w-sm space-y-3">
        <button className="w-full bg-primary text-black py-4 rounded-2xl font-black text-sm animate-pulse">
          7-DAY FREE TRIAL
        </button>
        <button className="w-full bg-surface border border-white/10 py-3 rounded-xl font-bold text-sm">
          $9.99/mo • Cancel anytime
        </button>
      </div>

      {/* Skip */}
      <button
        onClick={() => navigate('/dashboard')}
        className="mt-6 text-slate text-sm hover:text-white transition-colors"
      >
        Maybe later
      </button>
    </div>
  );
}
