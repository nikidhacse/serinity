import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, Wind, BarChart3, Info, Sparkles, Menu, X, Bell, LogIn, LogOut, User as UserIcon, BookOpen, TrendingUp } from 'lucide-react';
import Chat from './components/Chat';
import Meditation from './components/Meditation';
import MoodTracker from './components/MoodTracker';
import Progress from './components/Progress';
import Resources from './components/Resources';
import CheckInSettings from './components/CheckInSettings';
import MemoryBook from './components/MemoryBook';
import ErrorBoundary from './components/ErrorBoundary';
import Logo from './components/Logo';
import SplashPage from './components/SplashPage';
import { cn } from './lib/utils';
import { auth, signInWithGoogle, signInGuest, logout, saveUserProfile, getUserProfile } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

type Tab = 'chat' | 'meditation' | 'mood' | 'progress' | 'memory' | 'resources' | 'settings';

const QUOTES = [
  { text: "The only way out is through.", author: "Robert Frost" },
  { text: "You are enough just as you are.", author: "Meghan Markle" },
  { text: "Happiness is not something ready made. It comes from your own actions.", author: "Dalai Lama" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "Your present circumstances don't determine where you can go; they merely determine where you start.", author: "Nido Qubein" },
  { text: "Every day is a new beginning. Take a deep breath and start again.", author: "Unknown" },
  { text: "Self-care is how you take your power back.", author: "Lalah Delia" },
  { text: "Breathe. Let go. And remind yourself that this very moment is the only one you know you have for sure.", author: "Oprah Winfrey" },
  { text: "You don't have to see the whole staircase, just take the first step.", author: "Martin Luther King Jr." },
  { text: "Healing takes time, and asking for help is a courageous step.", author: "Mariska Hargitay" },
  { text: "The most beautiful people we have known are those who have known defeat, known suffering, known struggle, known loss, and have found their way out of the depths.", author: "Elisabeth Kübler-Ross" },
  { text: "You are braver than you believe, stronger than you seem, and smarter than you think.", author: "A.A. Milne" },
  { text: "Rest is not idleness, and to lie sometimes on the grass under trees on a summer's day, listening to the murmur of the water, or watching the clouds float across the sky, is by no means a waste of time.", author: "John Lubbock" },
  { text: "Sometimes the most productive thing you can do is relax.", author: "Mark Black" },
  { text: "It's okay to not be okay, as long as you are not giving up.", author: "Unknown" },
  { text: "Your mental health is a priority. Your happiness is an essential. Your self-care is a necessity.", author: "Unknown" },
  { text: "Be gentle with yourself. You are doing the best you can.", author: "Unknown" },
  { text: "The sun will rise and we will try again.", author: "Twenty One Pilots" },
  { text: "Small progress is still progress.", author: "Unknown" },
  { text: "You carry so much love in your heart. Give some to yourself.", author: "R.Z." },
  { text: "Peace comes from within. Do not seek it without.", author: "Buddha" },
  { text: "To love oneself is the beginning of a lifelong romance.", author: "Oscar Wilde" },
  { text: "Mental health is not a destination, but a process. It's about how you drive, not where you're going.", author: "Noam Shpancer" },
  { text: "You are the sky. Everything else – it's just the weather.", author: "Pema Chödrön" },
  { text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.", author: "Ralph Waldo Emerson" },
  { text: "Courage does not always roar. Sometimes courage is the quiet voice at the end of the day saying, 'I will try again tomorrow.'", author: "Mary Anne Radmacher" },
  { text: "You don't have to be positive all the time. It's perfectly okay to feel sad, angry, annoyed, frustrated, scared and anxious. Having feelings doesn't make you a negative person. It makes you human.", author: "Lori Deschene" },
  { text: "One small crack does not mean that you are broken, it means that you were put to the test and you didn't fall apart.", author: "Linda Poindexter" },
  { text: "There is a crack in everything, that's how the light gets in.", author: "Leonard Cohen" },
  { text: "Everything will be okay in the end. If it's not okay, it's not the end.", author: "John Lennon" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [dailyQuote, setDailyQuote] = useState(QUOTES[0]);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'error'>('checking');

  useEffect(() => {
    // Set a random quote for the day
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    setDailyQuote(QUOTES[dayOfYear % QUOTES.length]);

    // Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthReady(true);
      
      if (firebaseUser) {
        setShowSplash(false);
        setDbStatus('connected'); // If auth works, we're likely connected
        try {
          // Check if user profile exists to avoid overwriting createdAt
          const profile = await getUserProfile(firebaseUser.uid);
          const updateData: any = {
            displayName: firebaseUser.displayName || (firebaseUser.isAnonymous ? 'Guest User' : 'User'),
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            lastLogin: new Date().toISOString(),
            isAnonymous: firebaseUser.isAnonymous
          };
          
          if (!profile) {
            updateData.createdAt = new Date().toISOString();
            updateData.role = 'user';
            updateData.stressLevel = 0;
          }
          
          await saveUserProfile(firebaseUser.uid, updateData);
        } catch (error) {
          console.error("Error saving user profile:", error);
          setDbStatus('error');
          setAuthError("Failed to save profile. Please check your connection.");
        }
      } else {
        setDbStatus('connected'); // Auth is ready but no user
      }
    });

    // Notification Check Loop
    const checkInterval = setInterval(() => {
      const isEnabled = localStorage.getItem('serenity_notifications_enabled') === 'true';
      const checkInTime = localStorage.getItem('serenity_checkin_time');
      
      if (isEnabled && checkInTime && Notification.permission === 'granted') {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        
        // Only notify once per minute
        const lastNotified = localStorage.getItem('serenity_last_notified');
        if (currentTime === checkInTime && lastNotified !== currentTime) {
          new Notification("Serenity Check-in", {
            body: "Just checking in... How are you feeling right now? I'm here if you want to talk.",
            icon: "/favicon.ico" // Fallback icon
          });
          localStorage.setItem('serenity_last_notified', currentTime);
        }
      }
    }, 30000); // Check every 30 seconds

    return () => {
      unsubscribe();
      clearInterval(checkInterval);
    };
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (error: any) {
      console.error("Sign in error:", error);
      if (error.code === 'auth/popup-blocked') {
        setAuthError("Sign-in popup was blocked. Please allow popups for this site.");
      } else if (error.code === 'auth/unauthorized-domain') {
        setAuthError("This domain is not authorized for sign-in. Please contact support.");
      } else {
        setAuthError(error.message || "An unexpected error occurred during sign-in.");
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInGuest();
    } catch (error: any) {
      console.error("Guest sign in error:", error);
      setAuthError(error.message || "An unexpected error occurred during guest sign-in.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInGuest();
    } catch (error: any) {
      console.error("Guest sign in error:", error);
      setAuthError(error.message || "An unexpected error occurred during guest sign-in.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const tabs = [
    { id: 'chat', label: 'Companion', icon: MessageCircle },
    { id: 'meditation', label: 'Breathe', icon: Wind },
    { id: 'mood', label: 'Check-in', icon: BarChart3 },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'memory', label: 'Memory Book', icon: BookOpen },
    { id: 'resources', label: 'Support', icon: Info },
    { id: 'settings', label: 'Settings', icon: Bell },
  ];

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-serenity-bg">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <Logo size={180} />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    if (showSplash) {
      return <SplashPage onGetStarted={() => setShowSplash(false)} />;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-serenity-bg p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-serenity-cream p-12 rounded-[3rem] shadow-xl border border-serenity-accent/20 text-center"
        >
          <Logo size={220} className="mx-auto mb-8 animate-float" />
          <h1 className="serif text-4xl font-bold text-serenity-olive mb-4">Welcome to Serenity</h1>
          <p className="text-serenity-accent mb-12 leading-relaxed">
            Your safe space for emotional support, reflection, and growth. Sign in to begin your journey.
          </p>
          
          {authError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl">
              {authError}
            </div>
          )}

          <button
            onClick={handleSignIn}
            disabled={isSigningIn}
            className={cn(
              "w-full flex items-center justify-center gap-4 px-8 py-4 bg-serenity-olive text-white rounded-2xl transition-all shadow-md font-medium",
              isSigningIn ? "opacity-70 cursor-not-allowed" : "hover:bg-serenity-olive/90 hover:shadow-lg"
            )}
          >
            {isSigningIn ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <LogIn size={20} />
            )}
            <span>{isSigningIn ? "Signing in..." : "Sign in with Google"}</span>
          </button>

          <button
            onClick={handleGuestSignIn}
            disabled={isSigningIn}
            className={cn(
              "w-full flex items-center justify-center gap-4 px-8 py-4 bg-transparent text-serenity-olive border-2 border-serenity-olive/20 rounded-2xl transition-all font-medium mt-4",
              isSigningIn ? "opacity-70 cursor-not-allowed" : "hover:bg-serenity-olive/5 hover:border-serenity-olive/40"
            )}
          >
            {isSigningIn ? (
              <div className="w-5 h-5 border-2 border-serenity-olive/30 border-t-serenity-olive rounded-full animate-spin" />
            ) : (
              <UserIcon size={20} />
            )}
            <span>{isSigningIn ? "Signing in..." : "Continue as Guest"}</span>
          </button>

          <p className="mt-8 text-[10px] text-serenity-accent uppercase tracking-[0.2em] font-bold">
            Private • Secure • Compassionate
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col md:flex-row bg-serenity-bg text-serenity-ink selection:bg-serenity-olive/20">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 bg-serenity-cream border-b border-serenity-accent/10 sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <Logo size={48} />
          </div>
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-serenity-olive"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Sidebar (Desktop) / Fullscreen Menu (Mobile) */}
        <aside className={cn(
          "fixed inset-0 z-40 md:relative md:z-0 md:flex flex-col w-full md:w-72 bg-serenity-cream border-r border-serenity-accent/10 transition-transform duration-300 ease-in-out md:translate-x-0",
          isMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="hidden md:flex flex-col items-center gap-2 p-8">
            <Logo size={140} className="animate-float" />
          </div>

          <nav className="flex-1 px-4 py-8 md:py-0 space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as Tab);
                  setIsMenuOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-200 group",
                  activeTab === tab.id 
                    ? "bg-serenity-olive text-white shadow-md" 
                    : "text-serenity-accent hover:bg-serenity-accent/10 hover:text-serenity-olive"
                )}
              >
                <tab.icon size={20} className={cn(
                  "transition-transform",
                  activeTab === tab.id ? "scale-110" : "group-hover:scale-110"
                )} />
                <span className="font-medium tracking-wide uppercase text-xs">{tab.label}</span>
                {activeTab === tab.id && (
                  <motion.div 
                    layoutId="active-pill"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-white"
                  />
                )}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-serenity-accent/10">
            <div className="flex items-center justify-between mb-3 px-2">
              <span className="text-[10px] uppercase tracking-widest font-bold text-serenity-accent">System Status</span>
              <div className="flex items-center gap-1.5">
                <div className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  dbStatus === 'connected' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : 
                  dbStatus === 'error' ? "bg-red-500" : "bg-yellow-500 animate-pulse"
                )} />
                <span className="text-[10px] text-serenity-accent font-medium">
                  {dbStatus === 'connected' ? 'Firebase Connected' : 
                   dbStatus === 'error' ? 'Connection Error' : 'Checking...'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-serenity-bg rounded-2xl">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || ''} className="w-10 h-10 rounded-full border border-serenity-accent/20" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-serenity-accent/20 flex items-center justify-center text-serenity-olive">
                  <UserIcon size={20} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-serenity-olive truncate">{user.displayName || 'User'}</p>
                <button 
                  onClick={logout}
                  className="text-[10px] text-serenity-accent hover:text-red-500 flex items-center gap-1 transition-colors uppercase tracking-widest font-bold mt-1"
                >
                  <LogOut size={10} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-8 hidden md:block">
            <motion.div 
              key={dailyQuote.text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-serenity-bg rounded-3xl border border-serenity-accent/10"
            >
              <p className="text-[10px] uppercase tracking-widest font-bold text-serenity-accent mb-2">Daily Quote</p>
              <p className="serif italic text-sm text-serenity-olive leading-relaxed">
                "{dailyQuote.text}"
              </p>
              <p className="text-[10px] text-serenity-accent mt-2">— {dailyQuote.author}</p>
            </motion.div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col h-[calc(100vh-65px)] md:h-screen overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full"
              >
                {activeTab === 'chat' && <Chat user={user} />}
                {activeTab === 'meditation' && <Meditation user={user} />}
                {activeTab === 'mood' && <MoodTracker user={user} />}
                {activeTab === 'progress' && <Progress user={user} />}
                {activeTab === 'memory' && <MemoryBook user={user} />}
                {activeTab === 'resources' && <Resources user={user} />}
                {activeTab === 'settings' && <CheckInSettings user={user} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}

