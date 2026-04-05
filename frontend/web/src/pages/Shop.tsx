import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { products } from '../services/api';
import type { Product } from '../services/api';

export default function Shop() {
  const navigate = useNavigate();
  const [productList, setProductList] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await products.getAll();
      setProductList(data);
    } catch (err) {
      console.error('Failed to load products:', err);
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
          <h1 className="text-lg font-bold italic underline decoration-primary decoration-4 underline-offset-4">
            Gear Up
          </h1>
          <div className="w-10" />
        </div>

        {/* Bundle Banner */}
        <div className="bg-secondary/20 p-4 rounded-2xl border border-secondary/30 flex items-center justify-between mb-6">
          <div className="flex-1">
            <p className="text-sm font-bold mb-1">Bundle & Save 20%</p>
            <p className="text-xs italic text-slate">AI Suggested stack for your goals</p>
          </div>
          <button className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-white">
            →
          </button>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : productList.length === 0 ? (
            <div className="col-span-2 text-center py-12">
              <p className="text-slate mb-2">No products available</p>
            </div>
          ) : (
            productList.map((product) => (
              <div
                key={product.id}
                className="bg-surface rounded-2xl overflow-hidden border border-white/5"
              >
                <div className="h-24 relative">
                  <img
                    src={product.image_url || 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=400&q=80'}
                    alt={product.name}
                    className="w-full h-full object-cover opacity-70"
                  />
                </div>
                <div className="p-3">
                  <p className="text-xs font-bold mb-1">{product.name}</p>
                  <p className="text-[10px] text-slate mb-2">{product.brand_name}</p>
                  <p className="text-sm font-bold text-primary">${product.price?.toFixed(2)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 glass-card px-6 py-4 rounded-full border border-white/10 flex items-center gap-8 shadow-2xl z-50">
        <NavItem label="Dash" icon="🏠" onClick={() => navigate('/dashboard')} />
        <NavItem label="Plan" icon="📋" onClick={() => navigate('/plan')} />
        <NavItem label="AI" icon="🤖" onClick={() => navigate('/chat')} isCenter />
        <NavItem label="Social" icon="👥" onClick={() => navigate('/community')} />
        <NavItem label="Shop" icon="🛒" active onClick={() => navigate('/shop')} />
      </nav>
    </div>
  );
}

function NavItem({ label, icon, active, isCenter, onClick }: { label: string; icon: string; active?: boolean; isCenter?: boolean; onClick?: () => void }) {
  if (isCenter) {
    return (
      <button onClick={onClick} className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center text-2xl hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
        {icon}
      </button>
    );
  }
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${active ? 'bg-primary' : 'bg-white/20'}`} />
      <span className={`text-[10px] font-bold italic uppercase tracking-tighter ${active ? 'text-primary' : 'text-slate'}`}>{label}</span>
    </button>
  );
}
