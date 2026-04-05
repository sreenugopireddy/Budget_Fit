import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface OnboardingProps {
  onComplete: () => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const steps = [
    { title: 'What\'s your main goal?', options: ['Build Muscle', 'Lose Weight', 'Get Toned', 'Improve Endurance'] },
    { title: 'What\'s your diet preference?', options: ['Non-Veg', 'Vegetarian', 'Vegan', 'Keto'] },
    { title: 'How often do you work out?', options: ['3 days/week', '4-5 days/week', '6+ days/week', 'I\'m a beginner'] },
    { title: 'What\'s your budget per meal?', options: ['$3-5', '$5-10', '$10-15', '$15+'] },
    { title: 'What\'s your fitness level?', options: ['Beginner', 'Intermediate', 'Advanced', 'Professional'] },
  ];

  const [selections, setSelections] = useState<string[]>([]);

  const handleSelect = (option: string) => {
    const newSelections = [...selections];
    newSelections[step] = option;
    setSelections(newSelections);

    if (step < steps.length - 1) {
      setTimeout(() => setStep(step + 1), 300);
    } else {
      // Save preferences and complete onboarding
      localStorage.setItem('onboarding_data', JSON.stringify(newSelections));
      onComplete();
      navigate('/login');
    }
  };

  const currentStep = steps[step];

  return (
    <div className="min-h-screen bg-background flex flex-col justify-end p-6 relative overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent z-10" />
        <img
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80"
          alt="Fitness"
          className="w-full h-full object-cover grayscale"
        />
      </div>

      {/* Content */}
      <div className="relative z-20">
        {/* Progress */}
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={() => step > 0 && setStep(step - 1)}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ←
          </button>
          <div className="text-xs font-bold text-slate">
            {step + 1} of {steps.length}
          </div>
        </div>

        <h2 className="font-display text-3xl font-black mb-2 leading-tight">
          {currentStep.title}
        </h2>

        <div className="space-y-3 mt-8">
          {currentStep.options.map((option) => {
            const isSelected = selections[step] === option;
            return (
              <button
                key={option}
                onClick={() => handleSelect(option)}
                className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${
                  isSelected
                    ? 'bg-primary text-black border-2 border-primary'
                    : 'bg-surface border border-white/10 text-white hover:border-primary/50'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-black bg-black' : 'border-zinc-600'
                  }`}
                >
                  {isSelected && <div className="w-3 h-3 rounded-full bg-black" />}
                </div>
                <span className="font-bold">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom nav */}
      <div className="flex justify-center gap-8 mt-12 relative z-20">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`w-2 h-2 rounded-full transition-all ${
              i === step ? 'bg-primary w-6' : 'bg-white/20'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
