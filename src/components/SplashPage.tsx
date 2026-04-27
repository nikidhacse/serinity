import React from 'react';
import { motion } from 'motion/react';
import Logo from './Logo';
import { ArrowRight } from 'lucide-react';

interface SplashPageProps {
  onGetStarted: () => void;
}

export default function SplashPage({ onGetStarted }: SplashPageProps) {
  return (
    <div className="relative min-h-screen w-full bg-[#FDFDFB] overflow-hidden flex flex-col items-center justify-center px-6">
      {/* Atmospheric Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-serenity-olive/5 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-serenity-accent/5 rounded-full blur-[100px]" />
      
      <div className="relative z-10 flex flex-col items-center max-w-2xl w-full text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="mb-12"
        >
          <Logo size={280} className="animate-float" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          <h1 className="serif text-6xl md:text-8xl font-bold text-serenity-olive leading-tight mb-6 tracking-tighter">
            Find Your <br />
            <span className="italic text-serenity-accent">Inner Peace</span>
          </h1>
          
          <p className="text-serenity-accent/80 text-lg md:text-xl max-w-md mx-auto mb-12 leading-relaxed font-light">
            A sanctuary for your mind. Experience compassionate AI support and mindful reflection in a safe, private space.
          </p>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onGetStarted}
            className="group relative inline-flex items-center gap-3 px-10 py-5 bg-serenity-olive text-white rounded-full text-lg font-medium shadow-2xl shadow-serenity-olive/20 hover:bg-serenity-olive/90 transition-all"
          >
            <span>Begin Your Journey</span>
            <ArrowRight className="group-hover:translate-x-1 transition-transform" size={20} />
          </motion.button>
        </motion.div>
      </div>

      {/* Bottom Decorative Element */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 1 }}
        className="absolute bottom-12 left-0 w-full flex justify-center"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-px h-12 bg-gradient-to-b from-serenity-accent/0 to-serenity-accent/40" />
          <span className="text-[10px] uppercase tracking-[0.4em] text-serenity-accent font-bold">Scroll to Explore</span>
        </div>
      </motion.div>
    </div>
  );
}
