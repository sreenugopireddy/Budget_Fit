import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { community, users } from '../services/api';
import type { Post, User } from '../services/api';

export default function Community() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [posts, setPosts] = useState<Post[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, User>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeed();
  }, []);

  const loadFeed = async () => {
    try {
      const feed = await community.getFeed(20);
      setPosts(feed.posts);

      // Load user data for each post
      const userIds = [...new Set(feed.posts.map((p) => p.user_id))];
      const usersPromises = userIds.map((id) => users.getProfile(id).catch(() => null));
      const usersData = await Promise.all(usersPromises);
      const map: Record<string, User> = {};
      usersData.forEach((u) => {
        if (u) map[u.id] = u;
      });
      setUsersMap(map);
    } catch (err) {
      console.error('Failed to load feed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!userId) return;
    try {
      await community.likePost(postId, userId);
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likes: p.likes + 1 } : p))
      );
    } catch (err) {
      console.error('Failed to like post:', err);
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff} min ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="p-6 pb-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold italic">Fitness Circle</h1>
          <button
            onClick={() => navigate('/create-post')}
            className="w-10 h-10 rounded-xl bg-primary text-black flex items-center justify-center font-black text-lg"
          >
            +
          </button>
        </div>
      </div>

      {/* Feed */}
      <div className="px-6 space-y-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate mb-4">No posts yet. Be the first to share!</p>
            <button
              onClick={() => navigate('/create-post')}
              className="bg-primary text-black px-6 py-3 rounded-xl font-bold"
            >
              Create Post
            </button>
          </div>
        ) : (
          posts.map((post) => {
            const author = usersMap[post.user_id];
            return (
              <div key={post.id} className="bg-surface rounded-2xl overflow-hidden border border-white/5">
                {/* Author */}
                <div className="p-4 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-700" />
                  <div>
                    <p className="text-xs font-bold italic">{author?.name || 'Unknown'}</p>
                    <p className="text-[10px] text-slate">{getTimeAgo(post.created_at)}</p>
                  </div>
                </div>

                {/* Image */}
                {post.image_url && (
                  <div className="h-48 bg-zinc-800">
                    <img src={post.image_url} alt="Post" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* Content */}
                <div className="p-4">
                  <p className="text-sm italic leading-relaxed mb-3">"{post.content}"</p>

                  {/* Tagged products */}
                  {post.tagged_products && post.tagged_products.length > 0 && (
                    <div className="flex gap-2 mb-3">
                      {post.tagged_products.map((product) => (
                        <span key={product.id} className="px-3 py-1 rounded-full bg-secondary/20 text-secondary text-xs font-bold">
                          {product.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex justify-between items-center">
                    <div className="flex gap-4">
                      <button
                        onClick={() => handleLike(post.id)}
                        className="flex items-center gap-1 text-sm hover:text-primary transition-colors"
                      >
                        <span>🔥</span>
                        <span>{post.likes}</span>
                      </button>
                      <button
                        onClick={() => navigate(`/post/${post.id}`)}
                        className="flex items-center gap-1 text-sm hover:text-primary transition-colors"
                      >
                        <span>💬</span>
                        <span>Comment</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 glass-card px-6 py-4 rounded-full border border-white/10 flex items-center gap-8 shadow-2xl z-50">
        <NavItem label="Dash" icon="🏠" onClick={() => navigate('/dashboard')} />
        <NavItem label="Plan" icon="📋" onClick={() => navigate('/plan')} />
        <NavItem label="AI" icon="🤖" onClick={() => navigate('/chat')} isCenter />
        <NavItem label="Social" icon="👥" active onClick={() => navigate('/community')} />
        <NavItem label="Shop" icon="🛒" onClick={() => navigate('/shop')} />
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
