import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Trash2, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { useChat } from '../../hooks/useDataPolling';
import { askChatbot } from '../../services/chatService';
import { cn } from '../../utils';
import useStore from '../../store';

// ─── Build live dashboard context string ──────────────────────────────────────
function buildContext() {
  const s = useStore.getState();
  const pos = s.issPosition;
  const crew = s.issCrew;
  const near = s.nearestPlace;
  const news = s.news;

  const lines = [
    pos
      ? [
          `Latitude: ${pos.lat?.toFixed(3)}°`,
          `Longitude: ${pos.lng?.toFixed(3)}°`,
          `Altitude: ${pos.altitude?.toFixed(1)} km`,
          `Speed: ${(pos.speedKms ?? pos.velocity / 3600)?.toFixed(3)} km/s`,
          `Visibility: ${pos.visibility}`,
          near ? `Nearest place: ${near}` : '',
        ].filter(Boolean).join('\n')
      : 'ISS position: loading...',
    `Crew count: ${crew.total} people aboard ISS`,
    crew.crew.length
      ? `Crew names: ${crew.crew.map(c => c.name).join(', ')}`
      : '',
    news.length
      ? `Latest news headlines:\n${news.slice(0, 5).map((a, i) => `${i + 1}. ${a.title} (${a.source})`).join('\n')}`
      : '',
  ].filter(Boolean);

  return lines.join('\n\n');
}

// ─── Typing dots animation ─────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
      {[0, 1, 2].map(i => (
        <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-cyan-400"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.18 }} />
      ))}
    </div>
  );
}

// ─── Single message bubble ────────────────────────────────────────────────────
function Bubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.22 }}
      className={cn('flex items-start gap-2', isUser && 'flex-row-reverse')}
    >
      <div className={cn('flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs',
        isUser ? 'bg-cyan-400/20 border border-cyan-400/30' : 'bg-violet-400/20 border border-violet-400/30'
      )}>
        {isUser ? <User className="w-3.5 h-3.5 text-cyan-400" /> : <Bot className="w-3.5 h-3.5 text-violet-400" />}
      </div>
      <div className={cn('max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed',
        isUser
          ? 'bg-cyan-400/15 border border-cyan-400/20 text-primary-var rounded-tr-sm'
          : 'bg-violet-400/10 border border-violet-400/15 text-primary-var rounded-tl-sm',
      )}>
        {msg.content}
      </div>
    </motion.div>
  );
}

// ─── Main chatbot ─────────────────────────────────────────────────────────────
export function Chatbot() {
  const { chatOpen, chatMessages, chatLoading, toggleChat, addChatMessage, clearChat, setChatLoading } = useChat();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (chatOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [chatOpen, chatMessages.length]);

  const send = useCallback(async () => {
    const msg = input.trim();
    if (!msg || chatLoading) return;
    setInput('');
    addChatMessage('user', msg);
    setChatLoading(true);

    try {
      const context = buildContext();
      const history = useStore.getState().chatMessages;
      const reply = await askChatbot(history, msg, context);
      addChatMessage('assistant', reply);
    } catch (err) {
      addChatMessage('assistant', 'Sorry, I encountered an error. Please try again.');
    } finally {
      setChatLoading(false);
    }
  }, [input, chatLoading, addChatMessage, setChatLoading]);

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <>
      {/* FAB button */}
      <motion.button
        id="chat-fab"
        onClick={toggleChat}
        className={cn(
          'fixed bottom-6 right-6 z-[8000] w-13 h-13 rounded-full flex items-center justify-center shadow-xl',
          'bg-gradient-to-br from-cyan-500 to-violet-600 border border-white/20',
          'hover:scale-110 transition-transform',
        )}
        style={{ width: 52, height: 52 }}
        whileTap={{ scale: 0.88 }}
        whileHover={{ boxShadow: '0 0 30px rgba(34,211,238,0.5)' }}
        title="AI Assistant"
      >
        <AnimatePresence mode="wait">
          {chatOpen
            ? <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <X className="w-5 h-5 text-white" />
              </motion.div>
            : <motion.div key="chat" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ duration: 0.2 }}>
                <MessageCircle className="w-5 h-5 text-white" />
              </motion.div>
          }
        </AnimatePresence>
        {/* Unread badge */}
        {!chatOpen && chatMessages.length > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
            {Math.min(chatMessages.length, 9)}
          </span>
        )}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            id="chat-panel"
            initial={{ opacity: 0, scale: 0.88, y: 20, originX: 1, originY: 1 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 20 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-[74px] right-6 z-[8000] flex flex-col glass-card rounded-2xl overflow-hidden"
            style={{ width: 340, height: 500, maxHeight: 'calc(100vh - 100px)' }}
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 px-4 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400/20 to-violet-600/20 border border-violet-400/25 flex items-center justify-center">
                <Bot className="w-4 h-4 text-violet-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-primary-var">ISS Assistant</p>
                <p className="text-xs text-muted-var flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-violet-400" />
                  Mistral-7B · Dashboard only
                </p>
              </div>
              <button onClick={clearChat} className="p-1.5 rounded-lg text-muted-var hover:text-red-400 hover:bg-red-400/10 transition-all" title="Clear chat">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {chatMessages.length === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8 space-y-2">
                  <Bot className="w-10 h-10 text-violet-400 mx-auto opacity-50" />
                  <p className="text-xs text-muted-var">Ask me about ISS position,<br/>speed, crew, or space news!</p>
                  <div className="flex flex-col gap-1.5 mt-3">
                    {["Where is the ISS now?", "How fast is the ISS?", "Who's on the ISS?"].map(q => (
                      <button key={q} onClick={() => setInput(q)}
                        className="text-xs px-3 py-1.5 rounded-lg text-cyan-400 border border-cyan-400/20 hover:bg-cyan-400/10 transition-all text-left">
                        {q}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
              {chatMessages.map((m) => <Bubble key={m.id || m.content} msg={m} />)}
              {chatLoading && (
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-violet-400/20 border border-violet-400/30 flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <div className="bg-violet-400/10 border border-violet-400/15 rounded-2xl rounded-tl-sm">
                    <TypingDots />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex gap-2">
                <textarea
                  ref={inputRef}
                  id="chat-input"
                  rows={1}
                  placeholder="Ask about ISS or space news…"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  className="dash-input resize-none text-xs py-2.5 flex-1"
                  style={{ minHeight: 38, maxHeight: 90 }}
                />
                <motion.button
                  id="chat-send"
                  onClick={send}
                  disabled={!input.trim() || chatLoading}
                  className={cn('flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all',
                    input.trim() && !chatLoading
                      ? 'bg-gradient-to-br from-cyan-500 to-violet-600 text-white hover:opacity-90'
                      : 'bg-white/5 text-muted-var cursor-not-allowed'
                  )}
                  whileTap={input.trim() && !chatLoading ? { scale: 0.88 } : {}}
                >
                  {chatLoading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Send className="w-3.5 h-3.5" />
                  }
                </motion.button>
              </div>
              <p className="text-xs text-muted-var mt-1.5 text-center">
                {import.meta.env.VITE_AI_TOKEN ? 'AI-powered · Mistral-7B' : 'Rule-based mode (add VITE_AI_TOKEN for AI)'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
