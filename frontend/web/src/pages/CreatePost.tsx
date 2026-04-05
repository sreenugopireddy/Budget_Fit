import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { community } from '../services/api';

export default function CreatePost() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [weightTag, setWeightTag] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !userId) return;

    setLoading(true);
    setError('');

    try {
      await community.createPost(
        userId,
        content,
        imageUrl || undefined,
        weightTag,
        []
      );
      navigate('/community');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/community')}
            className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
          >
            ✕
          </button>
          <h1 className="text-lg font-bold">New Post</h1>
          <div className="w-10" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-danger/20 border border-danger/30 text-danger text-sm p-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Content */}
          <div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your fitness journey..."
              className="w-full bg-surface rounded-2xl p-4 text-white placeholder:text-slate/50 border border-white/10 focus:border-primary focus:outline-none resize-none min-h-[150px]"
              required
            />
          </div>

          {/* Image URL */}
          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Image URL (optional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full bg-surface rounded-xl p-4 text-white placeholder:text-slate/50 border border-white/10 focus:border-primary focus:outline-none"
            />
          </div>

          {/* Weight Tag */}
          <div>
            <label className="text-xs font-bold text-slate uppercase tracking-widest block mb-2">
              Current Weight (optional)
            </label>
            <input
              type="number"
              value={weightTag || ''}
              onChange={(e) => setWeightTag(e.target.value ? parseFloat(e.target.value) : undefined)}
              placeholder="e.g., 75.5"
              step="0.1"
              className="w-full bg-surface rounded-xl p-4 text-white placeholder:text-slate/50 border border-white/10 focus:border-primary focus:outline-none"
            />
          </div>

          {/* Preview */}
          {imageUrl && (
            <div className="rounded-2xl overflow-hidden bg-surface border border-white/5">
              <img
                src={imageUrl}
                alt="Preview"
                className="w-full h-48 object-cover opacity-80"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !content.trim()}
            className="w-full bg-primary text-black py-4 rounded-xl font-black text-sm hover:scale-95 transition-transform disabled:opacity-50"
          >
            {loading ? 'Posting...' : 'Share with Community'}
          </button>
        </form>
      </div>
    </div>
  );
}
