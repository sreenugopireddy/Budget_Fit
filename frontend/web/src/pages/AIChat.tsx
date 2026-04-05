import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { users } from '../services/api';
import type { ChatMessage } from '../services/api';

export default function AIChat() {
  const navigate = useNavigate();
  const userId = localStorage.getItem('user_id');
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'Update my recipe',
    'Check my form',
    'Adjust my protein',
    'Suggest a snack',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const handleSend = async (text?: string) => {
    const textToSend = text || message;
    if (!textToSend.trim() || !userId) return;

    const userMessage: ChatMessage = { role: 'user', content: textToSend };
    setHistory((prev) => [...prev, userMessage]);
    setMessage('');
    setLoading(true);

    try {
      const response = await users.chat(userId, textToSend, history);
      const assistantMessage: ChatMessage = { role: 'assistant', content: response.response };
      setHistory((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, I\'m having trouble connecting. Please try again.',
      };
      setHistory((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center gap-3">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-10 h-10 rounded-xl bg-surface border border-white/10 flex items-center justify-center"
        >
          ←
        </button>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/40">
            <span className="text-lg">🤖</span>
          </div>
          <div>
            <p className="text-sm font-bold">BudgetAI Expert</p>
            <p className="text-xs text-accent flex items-center gap-1">● Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {history.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <h3 className="font-bold text-lg mb-2">Welcome to BudgetAI</h3>
            <p className="text-slate text-sm">Ask me anything about your nutrition, workouts, or progress!</p>
          </div>
        )}

        {history.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-secondary text-white rounded-tr-none'
                  : 'bg-surface/50 border border-white/5 rounded-tl-none'
              }`}
            >
              <p className="text-sm leading-relaxed italic">{msg.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-surface/50 border border-white/5 p-4 rounded-2xl rounded-tl-none">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-4 pb-2">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              className="whitespace-nowrap px-4 py-2 rounded-full border border-white/10 text-xs font-bold italic hover:border-primary/50 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 bg-surface/50 border-t border-white/5">
        <div className="flex gap-3">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask BudgetAI..."
            className="flex-1 bg-background rounded-full px-6 py-3 text-sm border border-white/10 focus:border-primary focus:outline-none"
          />
          <button
            onClick={() => handleSend()}
            disabled={!message.trim() || loading}
            className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-black font-black disabled:opacity-50 hover:scale-105 transition-transform"
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
