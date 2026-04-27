import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User, Sparkles, Loader2, Heart, History, Plus, WifiOff } from 'lucide-react';
import Markdown from 'react-markdown';
import Logo from './Logo';
import { getChatResponse, analyzeMood } from '../services/gemini';
import { cn } from '../lib/utils';
import { saveChatSession, getChatSessions, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';

const MOOD_SCORE_MAP: Record<string, number> = {
  'Happy': 5,
  'Calm': 4,
  'Neutral': 3,
  'Anxious': 2,
  'Stressed': 2,
  'Sad': 1,
  'Angry': 1
};

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: any;
  mood?: string;
  isPending?: boolean;
}

interface ChatProps {
  user: FirebaseUser;
}

export default function Chat({ user }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'model',
      text: "Hello, I'm Serenity. I'm here to listen and support you. How are you feeling today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load cached messages on mount
  useEffect(() => {
    const cached = localStorage.getItem(`serenity_chat_${user.uid}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setMessages(parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        })));
      } catch (e) {
        console.error("Failed to parse cached messages", e);
      }
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user.uid]);

  // Save messages to cache
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`serenity_chat_${user.uid}`, JSON.stringify(messages));
    }
  }, [messages, user.uid]);

  // Sync pending messages when coming back online
  useEffect(() => {
    if (isOnline) {
      const syncPending = async () => {
        const pending = messages.filter(m => m.isPending);
        if (pending.length === 0) return;

        // For simplicity in this basic implementation, we'll just try to send the last user message
        // if it was pending. Real sync would be more complex.
        const lastPendingUserMsg = [...messages].reverse().find(m => m.role === 'user' && m.isPending);
        if (lastPendingUserMsg) {
          // Trigger the send logic again for the last pending message
          handleSend(lastPendingUserMsg.text);
        }
      };
      syncPending();
    }
  }, [isOnline]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    // Load history
    const unsubscribe = getChatSessions(user.uid, (loadedSessions) => {
      setSessions(loadedSessions.sort((a, b) => b.lastUpdated?.toMillis() - a.lastUpdated?.toMillis()));
    });
    return () => unsubscribe();
  }, [user.uid]);

  const startNewChat = () => {
    setChatId(null);
    setMessages([
      {
        id: '1',
        role: 'model',
        text: "Hello again! I'm here for you. What's on your mind?",
        timestamp: new Date(),
      },
    ]);
    setShowHistory(false);
  };

  const loadSession = (session: any) => {
    setChatId(session.id);
    setMessages(session.messages.map((m: any) => ({
      ...m,
      timestamp: m.timestamp?.toDate ? m.timestamp.toDate() : new Date(m.timestamp)
    })));
    setShowHistory(false);
  };

  const handleSend = async (overrideInput?: string) => {
    const textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend,
      timestamp: new Date(),
      isPending: !isOnline
    };

    // If we're overriding (syncing), we don't want to duplicate the message in the list
    const newMessages = overrideInput 
      ? messages.map(m => m.text === textToSend && m.isPending ? { ...m, isPending: false } : m)
      : [...messages, userMessage];
    
    setMessages(newMessages);
    if (!overrideInput) setInput('');

    if (!isOnline) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      // Analyze mood in parallel
      const moodPromise = analyzeMood(input);
      
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await getChatResponse(input, history);
      const mood = await moodPromise;

      // Automatically log the detected mood to the moods collection for insights
      if (mood && MOOD_SCORE_MAP[mood]) {
        const moodPath = 'moods';
        try {
          await addDoc(collection(db, moodPath), {
            uid: user.uid,
            mood: MOOD_SCORE_MAP[mood],
            energy: 3, // Default energy for auto-logs
            timestamp: Timestamp.now(),
            source: 'chat_detection'
          });
        } catch (e) {
          console.error("Failed to auto-log mood from chat", e);
        }
      }

      const modelMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date(),
        mood,
      };

      const finalMessages = [...newMessages, modelMessage];
      setMessages(finalMessages);

      // Save to Firebase
      const id = await saveChatSession(chatId, user.uid, finalMessages);
      if (id) setChatId(id);

    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto bg-serenity-cream rounded-3xl shadow-sm border border-serenity-accent/20 overflow-hidden relative">
      {/* Header */}
      <div className="p-6 border-b border-serenity-accent/10 flex items-center justify-between bg-serenity-bg/30">
        <div className="flex items-center gap-3">
          <Logo size={40} className="border-none shadow-none bg-transparent" />
          <div>
            <h2 className="serif text-xl font-semibold text-serenity-olive">Serenity</h2>
            <p className="text-xs text-serenity-accent font-medium uppercase tracking-wider">Always here for you</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <div className="flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-bold uppercase tracking-wider">
              <WifiOff size={12} />
              <span>Offline</span>
            </div>
          )}
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 text-serenity-accent hover:text-serenity-olive transition-colors"
            title="Chat History"
          >
            <History size={20} />
          </button>
          <button 
            onClick={startNewChat}
            className="p-2 text-serenity-accent hover:text-serenity-olive transition-colors"
            title="New Chat"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* History Overlay */}
      <AnimatePresence>
        {showHistory && (
          <motion.div 
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute inset-y-0 right-0 w-72 bg-white border-l border-serenity-accent/20 z-20 shadow-2xl p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="serif text-lg text-serenity-olive">History</h3>
              <button onClick={() => setShowHistory(false)} className="text-serenity-accent"><Plus size={20} className="rotate-45" /></button>
            </div>
            <div className="space-y-3">
              {sessions.length === 0 ? (
                <p className="text-xs text-serenity-accent italic">No previous chats yet.</p>
              ) : (
                sessions.map(s => (
                  <button
                    key={s.id}
                    onClick={() => loadSession(s)}
                    className={cn(
                      "w-full text-left p-3 rounded-xl border transition-all text-xs",
                      chatId === s.id ? "bg-serenity-olive text-white border-serenity-olive" : "bg-serenity-bg border-serenity-accent/10 text-serenity-ink hover:border-serenity-olive/30"
                    )}
                  >
                    <p className="font-medium truncate">{s.messages[s.messages.length - 1]?.text || 'Empty Chat'}</p>
                    <p className="text-[10px] opacity-60 mt-1">
                      {s.lastUpdated?.toDate().toLocaleDateString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={cn(
                "flex gap-4 max-w-[85%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 overflow-hidden",
                msg.role === 'user' ? "bg-serenity-accent text-white" : ""
              )}>
                {msg.role === 'user' ? <User size={16} /> : <Logo size={32} className="border-none shadow-none bg-transparent" />}
              </div>
              <div className={cn(
                "p-4 rounded-2xl text-sm leading-relaxed",
                msg.role === 'user' 
                  ? "bg-serenity-olive text-white rounded-tr-none" 
                  : "bg-serenity-bg text-serenity-ink rounded-tl-none border border-serenity-accent/10 shadow-sm"
              )}>
                <div className="prose prose-sm prose-serenity max-w-none">
                  <Markdown>{msg.text}</Markdown>
                </div>
                {msg.isPending && (
                  <div className="mt-1 text-[9px] text-white/60 italic flex items-center gap-1">
                    <Loader2 size={10} className="animate-spin" />
                    Waiting for connection...
                  </div>
                )}
                {msg.mood && msg.role === 'model' && (
                  <div className="mt-2 pt-2 border-t border-serenity-accent/20 flex items-center gap-2 italic opacity-70 text-[10px] uppercase tracking-widest">
                    <span>Detected Mood: {msg.mood}</span>
                  </div>
                )}
                <div className={cn(
                  "mt-1 text-[10px] opacity-50",
                  msg.role === 'user' ? "text-right" : "text-left"
                )}>
                  {msg.timestamp instanceof Date 
                    ? msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : msg.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4 mr-auto"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center animate-pulse overflow-hidden">
              <Logo size={32} className="border-none shadow-none bg-transparent" />
            </div>
            <div className="p-4 bg-serenity-bg rounded-2xl rounded-tl-none border border-serenity-accent/10 flex items-center gap-2">
              <Loader2 size={16} className="animate-spin text-serenity-olive" />
              <span className="text-xs italic text-serenity-accent">Serenity is reflecting...</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 bg-serenity-bg/30 border-t border-serenity-accent/10">
        <div className="relative flex items-center gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Share what's on your mind..."
            className="w-full p-4 pr-12 bg-white border border-serenity-accent/20 rounded-2xl focus:outline-none focus:ring-2 focus:ring-serenity-olive/20 resize-none text-sm min-h-[56px] max-h-32"
            rows={1}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-2 bg-serenity-olive text-white rounded-xl hover:bg-serenity-olive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="mt-3 text-[10px] text-center text-serenity-accent uppercase tracking-widest font-medium">
          Your conversation is private and secure
        </p>
      </div>
    </div>
  );
}

