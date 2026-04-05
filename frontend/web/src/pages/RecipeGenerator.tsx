import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { plans } from '../services/api';
import Meal3DPlate from '../components/3d/Meal3DPlate';

export default function RecipeGenerator() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const filters = ['High Protein', 'Vegan', 'Quick', 'Low Carb'];

  const handleSearch = async () => {
    if (!searchQuery.trim() || !userId) return;
    setLoading(true);
    try {
      const response = await plans.getRecipe(userId, searchQuery);
      setSelectedRecipe(response.recipe);
    } catch (err) {
      console.error('Failed to get recipe:', err);
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-lg font-bold">Recipe Generator</h1>
          <div className="w-10" />
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search low carb, high protein..."
            className="w-full bg-surface rounded-xl p-4 pl-12 text-sm border border-white/10 focus:border-primary focus:outline-none"
          />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate">🔍</span>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {filters.map((filter) => (
            <button
              key={filter}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                searchQuery.toLowerCase().includes(filter.toLowerCase())
                  ? 'bg-primary/20 text-primary'
                  : 'bg-surface text-slate border border-white/5'
              }`}
              onClick={() => setSearchQuery(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* 3D Meal Preview */}
        <div className="bg-surface rounded-2xl p-4 mb-6 border border-white/5">
          <Meal3DPlate />
        </div>

        {/* Recipe Card */}
        {selectedRecipe && (
          <div className="bg-surface rounded-2xl overflow-hidden border border-white/5">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80"
              alt={selectedRecipe.name}
              className="w-full h-32 object-cover opacity-80"
            />
            <div className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-[10px] font-bold text-primary uppercase">BudgetAI Suggestion</p>
                  <h3 className="text-lg font-bold">{selectedRecipe.name}</h3>
                </div>
                <div className="flex gap-1">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <div className="w-3 h-3 rounded-full bg-secondary" />
                  <div className="w-3 h-3 rounded-full bg-accent" />
                </div>
              </div>

              <p className="text-xs text-slate italic mb-4">
                Rich in protein for optimal muscle recovery.
              </p>

              {/* Macros */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-background py-2 rounded text-center text-xs">
                  <span className="text-primary font-bold">P: </span>
                  {selectedRecipe.macros.protein}g
                </div>
                <div className="bg-background py-2 rounded text-center text-xs">
                  <span className="text-secondary font-bold">C: </span>
                  {selectedRecipe.macros.carbs}g
                </div>
                <div className="bg-background py-2 rounded text-center text-xs">
                  <span className="text-accent font-bold">F: </span>
                  {selectedRecipe.macros.fat}g
                </div>
              </div>

              <button
                onClick={() => navigate('/nutrition')}
                className="w-full bg-primary text-black py-3 rounded-xl font-bold text-sm"
              >
                Log This Meal
              </button>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
