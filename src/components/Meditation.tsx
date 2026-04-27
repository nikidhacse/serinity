import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wind, Play, Pause, RotateCcw, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';

interface MeditationProps {
  user: FirebaseUser;
}

export default function Meditation({ user }: MeditationProps) {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Pause'>('Inhale');
  const [timer, setTimer] = useState(4);
  const [isMuted, setIsMuted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isActive) {
      if (!sessionStartTime) setSessionStartTime(Date.now());
      
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            // Switch phases
            switch (phase) {
              case 'Inhale':
                setPhase('Hold');
                return 7;
              case 'Hold':
                setPhase('Exhale');
                return 8;
              case 'Exhale':
                setPhase('Inhale');
                return 4;
              default:
                return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, phase, sessionStartTime]);

  const logSession = async () => {
    if (!sessionStartTime) return;
    
    const durationMs = Date.now() - sessionStartTime;
    const durationMin = Math.round(durationMs / 60000);
    
    if (durationMin < 1) return; // Don't log sessions shorter than a minute

    setIsSaving(true);
    const path = 'meditations';
    try {
      await addDoc(collection(db, path), {
        uid: user.uid,
        meditationId: '4-7-8-breathing',
        duration: durationMin,
        timestamp: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsSaving(false);
      setSessionStartTime(null);
    }
  };

  const reset = () => {
    if (isActive) logSession();
    setIsActive(false);
    setPhase('Inhale');
    setTimer(4);
  };

  const toggleActive = () => {
    if (isActive) {
      logSession();
    }
    setIsActive(!isActive);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full max-w-4xl mx-auto p-8 bg-serenity-cream rounded-3xl shadow-sm border border-serenity-accent/20 overflow-hidden relative">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-serenity-accent rounded-full blur-[100px] animate-pulse" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <h2 className="serif text-4xl font-light text-serenity-olive mb-2">4-7-8 Breathing</h2>
        <p className="text-serenity-accent text-sm mb-12 max-w-md">
          A simple technique to reduce anxiety and help you sleep.
        </p>

        {/* Breathing Circle */}
        <div className="relative w-64 h-64 flex items-center justify-center mb-12">
          {/* Outer Ring */}
          <motion.div 
            className="absolute inset-0 border-2 border-serenity-olive/20 rounded-full"
            animate={{
              scale: phase === 'Inhale' ? 1.2 : phase === 'Exhale' ? 0.8 : 1,
            }}
            transition={{ duration: phase === 'Inhale' ? 4 : phase === 'Exhale' ? 8 : 7, ease: "easeInOut" }}
          />
          
          {/* Inner Circle */}
          <motion.div 
            className="w-48 h-48 bg-serenity-olive rounded-full flex flex-col items-center justify-center text-white shadow-2xl"
            animate={{
              scale: phase === 'Inhale' ? 1.1 : phase === 'Exhale' ? 0.9 : 1,
              backgroundColor: phase === 'Inhale' ? '#5A5A40' : phase === 'Exhale' ? '#8E9277' : '#717150',
            }}
            transition={{ duration: phase === 'Inhale' ? 4 : phase === 'Exhale' ? 8 : 7, ease: "easeInOut" }}
          >
            <Wind size={32} className="mb-2 opacity-50" />
            <span className="text-2xl font-medium tracking-widest uppercase">{phase}</span>
            <span className="text-4xl font-light mt-1">{timer}</span>
          </motion.div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="p-3 rounded-full bg-serenity-bg text-serenity-olive hover:bg-serenity-accent/10 transition-colors"
          >
            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>

          <button 
            onClick={toggleActive}
            disabled={isSaving}
            className="w-16 h-16 rounded-full bg-serenity-olive text-white flex items-center justify-center hover:scale-105 transition-transform shadow-lg disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={24} className="animate-spin" /> : isActive ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
          </button>

          <button 
            onClick={reset}
            className="p-3 rounded-full bg-serenity-bg text-serenity-olive hover:bg-serenity-accent/10 transition-colors"
          >
            <RotateCcw size={20} />
          </button>
        </div>

        {/* Instructions */}
        <div className="mt-12 grid grid-cols-3 gap-8 text-left">
          <div className={cn("transition-opacity", phase === 'Inhale' ? "opacity-100" : "opacity-30")}>
            <h4 className="text-xs font-bold uppercase tracking-widest text-serenity-olive mb-1">Inhale</h4>
            <p className="text-[10px] text-serenity-accent leading-relaxed">Quietly through your nose for 4 seconds.</p>
          </div>
          <div className={cn("transition-opacity", phase === 'Hold' ? "opacity-100" : "opacity-30")}>
            <h4 className="text-xs font-bold uppercase tracking-widest text-serenity-olive mb-1">Hold</h4>
            <p className="text-[10px] text-serenity-accent leading-relaxed">Keep your breath for 7 seconds.</p>
          </div>
          <div className={cn("transition-opacity", phase === 'Exhale' ? "opacity-100" : "opacity-30")}>
            <h4 className="text-xs font-bold uppercase tracking-widest text-serenity-olive mb-1">Exhale</h4>
            <p className="text-[10px] text-serenity-accent leading-relaxed">Forcefully through your mouth for 8 seconds.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

