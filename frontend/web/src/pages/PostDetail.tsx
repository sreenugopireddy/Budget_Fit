import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { community, users } from '../services/api';
import type { Post, Comment, User } from '../services/api';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [author, setAuthor] = useState<User | null>(null);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadPost();
    }
  }, [id]);

  const loadPost = async () => {
    if (!id) return;
    try {
      const feed = await community.getFeed(100);
      const foundPost = feed.posts.find((p) => p.id === id);
      if (foundPost) {
        setPost(foundPost);
        const authorData = await users.getProfile(foundPost.user_id).catch(() => null);
        setAuthor(authorData);
        const commentsData = await community.getComments(id);
        setComments(commentsData);
      }
    } catch (err) {
      console.error('Failed to load post:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !userId || !id) return;
    try {
      // Comments would be added via API if available
      setNewComment('');
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <p className="text-slate mb-4">Post not found</p>
        <button
          onClick={() => navigate('/community')}
          className="bg-primary text-black px-6 py-3 rounded-xl font-bold"
        >
          Back to Community
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/community')}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ←
          </button>
          <h1 className="text-lg font-bold">Post</h1>
        </div>

        {/* Post */}
        <div className="bg-surface rounded-2xl overflow-hidden border border-white/5 mb-6">
          {/* Author */}
          <div className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-zinc-700" />
            <div>
              <p className="text-sm font-bold italic">{author?.name || 'Unknown'}</p>
              <p className="text-xs text-slate">{getTimeAgo(post.created_at)}</p>
            </div>
          </div>

          {/* Image */}
          {post.image_url && (
            <div className="h-64 bg-zinc-800">
              <img src={post.image_url} alt="Post" className="w-full h-full object-cover" />
            </div>
          )}

          {/* Content */}
          <div className="p-4">
            <p className="text-sm italic leading-relaxed mb-4">"{post.content}"</p>

            {/* Tagged weight */}
            {post.weight_tag && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-bold">
                ⚖️ {post.weight_tag} kg
              </div>
            )}

            {/* Tagged products */}
            {post.tagged_products && post.tagged_products.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {post.tagged_products.map((product) => (
                  <span
                    key={product.id}
                    className="px-3 py-1 rounded-full bg-secondary/20 text-secondary text-xs font-bold"
                  >
                    {product.name}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-4 mt-4 pt-4 border-t border-white/5">
              <button className="flex items-center gap-1 text-sm hover:text-primary transition-colors">
                <span>🔥</span>
                <span>{post.likes}</span>
              </button>
              <button className="flex items-center gap-1 text-sm hover:text-primary transition-colors">
                <span>💬</span>
                <span>{comments.length}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="mb-6">
          <h3 className="text-sm font-bold mb-4 uppercase tracking-widest text-slate">
            Comments ({comments.length})
          </h3>

          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-surface rounded-xl p-4 border border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-full bg-zinc-700" />
                  <span className="text-xs font-bold">{comment.user_id.slice(0, 8)}</span>
                  <span className="text-xs text-slate">{getTimeAgo(comment.created_at)}</span>
                </div>
                <p className="text-sm italic">{comment.content}</p>
              </div>
            ))}

            {comments.length === 0 && (
              <p className="text-center text-slate text-sm py-4">No comments yet. Be the first!</p>
            )}
          </div>
        </div>

        {/* Add Comment */}
        <div className="fixed bottom-6 left-6 right-6">
          <div className="bg-surface/90 backdrop-blur-xl rounded-2xl border border-white/10 p-3 flex gap-3">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 bg-background rounded-full px-4 py-2 text-sm border border-white/10 focus:border-primary focus:outline-none"
            />
            <button
              onClick={handleAddComment}
              disabled={!newComment.trim()}
              className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-black font-black disabled:opacity-50"
            >
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
