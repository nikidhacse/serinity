import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Sparkles, Loader2, Calendar, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, Timestamp, onSnapshot, orderBy } from 'firebase/firestore';
import { generateMemoryPage } from '../services/gemini';
import { cn } from '../lib/utils';

interface MemoryPage {
  id: string;
  title: string;
  content: string;
  imageUrl: string;
  timestamp: any;
  dateRange?: string;
}

interface MemoryBookProps {
  user: FirebaseUser;
}

export default function MemoryBook({ user }: MemoryBookProps) {
  const [memories, setMemories] = useState<MemoryPage[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'memories'),
      where('uid', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedMemories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MemoryPage[];
      setMemories(loadedMemories);
      setIsLoading(false);
    }, (err) => {
      console.error("Firestore error:", err);
      handleFirestoreError(err, OperationType.GET, 'memories');
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleGenerateMemory = async () => {
    setIsGenerating(true);
    setError(null);
    setGenerationStatus('Gathering your recent reflections...');
    
    try {
      // 1. Fetch recent context (chats and moods)
      const chatsQuery = query(collection(db, 'chats'), where('uid', '==', user.uid), orderBy('lastUpdated', 'desc'));
      const moodsQuery = query(collection(db, 'moods'), where('uid', '==', user.uid), orderBy('timestamp', 'desc'));
      
      const [chatsSnap, moodsSnap] = await Promise.all([
        getDocs(chatsQuery),
        getDocs(moodsQuery)
      ]);

      if (chatsSnap.empty && moodsSnap.empty) {
        setError("You haven't shared much with Serenity yet! Chat with me or log your mood first so I can create a memory for you.");
        setIsGenerating(false);
        return;
      }

      setGenerationStatus('Weaving your story together...');
      const recentChats = chatsSnap.docs.slice(0, 5).map(d => d.data().messages.map((m: any) => m.text).join('\n')).join('\n---\n');
      const recentMoods = moodsSnap.docs.slice(0, 10).map(d => `Mood: ${d.data().mood}, Energy: ${d.data().energy}`).join('\n');

      const context = `Recent Conversations:\n${recentChats}\n\nRecent Moods:\n${recentMoods}`;

      setGenerationStatus('Painting a visual memory for you...');
      // 2. Generate memory
      const memoryData = await generateMemoryPage(context);

      setGenerationStatus('Saving to your book...');
      // 3. Save to Firestore
      await addDoc(collection(db, 'memories'), {
        uid: user.uid,
        title: memoryData.title,
        content: memoryData.content,
        imageUrl: memoryData.imageUrl,
        imagePrompt: memoryData.imagePrompt,
        timestamp: Timestamp.now(),
        dateRange: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
      });

      setCurrentIndex(0); // Show the newest memory
    } catch (err) {
      console.error("Failed to generate memory:", err);
      setError("I had a little trouble creating your memory this time. Please try again in a moment!");
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'memories', id));
      if (currentIndex >= memories.length - 1) {
        setCurrentIndex(Math.max(0, memories.length - 2));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `memories/${id}`);
    }
  };

  const nextMemory = () => {
    if (currentIndex < memories.length - 1) setCurrentIndex(currentIndex + 1);
  };

  const prevMemory = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <Loader2 size={40} className="animate-spin text-serenity-olive" />
        <p className="text-serenity-accent italic">Opening your memory book...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto h-full flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="serif text-4xl font-bold text-serenity-olive">Your Memory Book</h1>
          <p className="text-serenity-accent mt-2">A whimsical journey through your reflections and growth.</p>
        </div>
        <button
          onClick={handleGenerateMemory}
          disabled={isGenerating}
          className="flex flex-col items-end gap-1"
        >
          <div className="flex items-center gap-2 px-6 py-3 bg-serenity-olive text-white rounded-2xl hover:bg-serenity-olive/90 transition-all shadow-md disabled:opacity-50">
            {isGenerating ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
            <span>{isGenerating ? "Creating Magic..." : "Capture Today"}</span>
          </div>
          {isGenerating && (
            <span className="text-[10px] text-serenity-accent font-bold uppercase tracking-widest animate-pulse">
              {generationStatus}
            </span>
          )}
        </button>
      </div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-amber-50 border border-amber-100 text-amber-700 text-sm rounded-2xl text-center italic"
        >
          {error}
        </motion.div>
      )}

      {memories.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-serenity-cream rounded-[3rem] border-2 border-dashed border-serenity-accent/20 p-12 text-center">
          <BookOpen size={64} className="text-serenity-accent/40 mb-6" />
          <h2 className="serif text-2xl text-serenity-olive mb-4">Your book is waiting for its first story</h2>
          <p className="text-serenity-accent max-w-md mb-8">
            As you chat with Serenity and log your moods, I'll help you weave those moments into a beautiful visual journal.
          </p>
          <button
            onClick={handleGenerateMemory}
            disabled={isGenerating}
            className="px-8 py-4 bg-serenity-olive text-white rounded-2xl hover:shadow-lg transition-all"
          >
            Start Your First Chapter
          </button>
        </div>
      ) : (
        <div className="flex-1 relative flex items-center justify-center gap-4">
          <button
            onClick={prevMemory}
            disabled={currentIndex === 0}
            className="p-4 rounded-full bg-white shadow-md text-serenity-olive disabled:opacity-30 hover:bg-serenity-bg transition-all"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="flex-1 h-full max-w-4xl bg-white rounded-[3rem] shadow-xl overflow-hidden flex flex-col md:flex-row border border-serenity-accent/10">
            <div className="w-full md:w-1/2 h-64 md:h-full relative overflow-hidden bg-serenity-bg">
              <AnimatePresence mode="wait">
                <motion.img
                  key={memories[currentIndex].id}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.8 }}
                  src={memories[currentIndex].imageUrl}
                  alt={memories[currentIndex].title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </div>

            <div className="flex-1 p-8 md:p-12 flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-serenity-accent">
                  <Calendar size={12} />
                  <span>{memories[currentIndex].dateRange || 'Chapter ' + (memories.length - currentIndex)}</span>
                </div>
                <button 
                  onClick={() => handleDeleteMemory(memories[currentIndex].id)}
                  className="p-2 text-serenity-accent hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={memories[currentIndex].id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5 }}
                  className="flex-1"
                >
                  <h2 className="serif text-3xl md:text-4xl font-bold text-serenity-olive mb-6 leading-tight">
                    {memories[currentIndex].title}
                  </h2>
                  <div className="prose prose-serenity max-w-none text-serenity-ink/80 leading-relaxed italic">
                    {memories[currentIndex].content.split('\n').map((para, i) => (
                      <p key={i} className="mb-4">{para}</p>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-auto pt-8 flex items-center justify-between border-t border-serenity-accent/10">
                <div className="flex gap-1">
                  {memories.map((_, i) => (
                    <div 
                      key={i}
                      className={cn(
                        "w-1.5 h-1.5 rounded-full transition-all",
                        i === currentIndex ? "bg-serenity-olive w-4" : "bg-serenity-accent/30"
                      )}
                    />
                  ))}
                </div>
                <p className="text-[10px] text-serenity-accent uppercase tracking-widest font-bold">
                  Page {currentIndex + 1} of {memories.length}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={nextMemory}
            disabled={currentIndex === memories.length - 1}
            className="p-4 rounded-full bg-white shadow-md text-serenity-olive disabled:opacity-30 hover:bg-serenity-bg transition-all"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}
    </div>
  );
}
