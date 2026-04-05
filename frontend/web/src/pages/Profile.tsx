import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '../services/api';
import type { User, Subscription } from '../services/api';

export default function Profile() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [profile, setProfile] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  useEffect(() => {
    if (userId) {
      loadProfile();
    }
  }, [userId]);

  const loadProfile = async () => {
    try {
      const [profileData, subData] = await Promise.all([
        users.getProfile(userId!),
        users.getSubscription(userId!),
      ]);
      setProfile(profileData);
      setSubscription(subData);
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const menuItems = [
    { icon: '⚙️', label: 'Settings', action: () => console.log('Settings') },
    { icon: '🛡️', label: 'Privacy', action: () => console.log('Privacy') },
    { icon: '💬', label: 'Help Support', action: () => console.log('Help') },
    { icon: '📊', label: 'Subscription', action: () => navigate('/subscription') },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Cover & Avatar */}
      <div className="relative h-36">
        <img
          src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80"
          alt="Cover"
          className="w-full h-full object-cover"
        />
        <div className="absolute -bottom-10 left-6 w-20 h-20 rounded-2xl border-4 border-background bg-zinc-700" />
      </div>

      {/* Profile Info */}
      <div className="pt-12 px-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold italic">{profile?.name || 'User'}</h1>
            <p className="text-sm text-primary font-bold italic capitalize">
              Level {subscription?.active ? 12 : 1} Performance Athlete
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="text-slate text-sm hover:text-danger transition-colors"
          >
            Logout
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="text-center">
            <p className="text-xl font-black italic">{profile?.tokens || 20}</p>
            <p className="text-[10px] text-slate font-bold uppercase tracking-widest">Sessions</p>
          </div>
          <div className="text-center">
            <p className="text-xl font-black italic">{Math.round((profile?.weight || 70) * 100)}kg</p>
            <p className="text-[10px] text-slate font-bold uppercase tracking-widest">Lifted</p>
          </div>
          <div className="text-center">
            <p className="text-xl font-black italic">{subscription?.days_remaining || 0}</p>
            <p className="text-[10px] text-slate font-bold uppercase tracking-widest">Day Streak</p>
          </div>
        </div>

        {/* Subscription Status */}
        {!subscription?.active && (
          <button
            onClick={() => navigate('/subscription')}
            className="w-full bg-primary text-black py-4 rounded-2xl font-black text-sm mb-6 hover:scale-95 transition-transform"
          >
            Upgrade to Premium
          </button>
        )}

        {/* Subscription Info */}
        {subscription?.active && (
          <div className="bg-secondary/20 border border-secondary/30 rounded-2xl p-4 mb-6">
            <p className="text-xs font-bold text-secondary uppercase tracking-widest mb-1">
              {subscription.plan} Plan
            </p>
            <p className="text-xs text-slate">
              {subscription.days_remaining} days remaining • {subscription.features.length} features unlocked
            </p>
          </div>
        )}

        {/* Menu */}
        <div className="space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{item.icon}</span>
                <span className="text-sm font-medium">{item.label}</span>
              </div>
              <span className="text-slate group-hover:text-primary transition-colors">→</span>
            </button>
          ))}
        </div>

        {/* Body Stats */}
        {profile && (
          <div className="mt-8">
            <h3 className="text-sm font-bold mb-4 uppercase tracking-widest text-slate">Body Stats</h3>
            <div className="bg-surface rounded-2xl p-4 border border-white/5 space-y-3">
              {profile.age && (
                <div className="flex justify-between">
                  <span className="text-sm text-slate">Age</span>
                  <span className="text-sm font-bold">{profile.age} years</span>
                </div>
              )}
              {profile.height && (
                <div className="flex justify-between">
                  <span className="text-sm text-slate">Height</span>
                  <span className="text-sm font-bold">{profile.height} cm</span>
                </div>
              )}
              {profile.weight && (
                <div className="flex justify-between">
                  <span className="text-sm text-slate">Weight</span>
                  <span className="text-sm font-bold">{profile.weight} kg</span>
                </div>
              )}
              {profile.goal && (
                <div className="flex justify-between">
                  <span className="text-sm text-slate">Goal</span>
                  <span className="text-sm font-bold capitalize">{profile.goal}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
