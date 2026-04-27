import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { Smile, Frown, Meh, Zap, Moon, Sun, Loader2, TrendingUp, Calendar, Brain } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '../lib/utils';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, Timestamp, orderBy, limit } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';

interface MoodLog {
  mood: number;
  energy: number;
  timestamp: any;
  uid: string;
}

interface MoodTrackerProps {
  user: FirebaseUser;
}

const moodMap: Record<number, string> = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Excellent',
};

export default function MoodTracker({ user }: MoodTrackerProps) {
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [selectedEnergy, setSelectedEnergy] = useState<number>(3);

  useEffect(() => {
    const path = 'moods';
    const q = query(
      collection(db, path),
      where('uid', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => doc.data() as MoodLog);
      setMoodLogs(logs);
      setIsLoading(false);
      if (logs.length >= 3) {
        generateAiInsight(logs);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user.uid]);

  const generateAiInsight = async (logs: MoodLog[]) => {
    if (isGeneratingInsight) return;
    setIsGeneratingInsight(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const model = ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on these mood logs (1=Low, 5=Excellent), provide a short, compassionate insight (max 2 sentences) for the user.
        Logs: ${logs.slice(-10).map(l => `Mood: ${l.mood}, Energy: ${l.energy}`).join('; ')}`,
        config: {
          systemInstruction: "You are a compassionate mental health companion. Your tone is warm, supportive, and non-judgmental.",
        }
      });
      const response = await model;
      setAiInsight(response.text || "Your journey is unique, and every step matters. Keep being kind to yourself.");
    } catch (error) {
      console.error("Error generating AI insight:", error);
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  const logMood = async () => {
    if (selectedMood === null) return;
    setIsSaving(true);
    const path = 'moods';
    try {
      await addDoc(collection(db, path), {
        uid: user.uid,
        mood: selectedMood,
        energy: selectedEnergy,
        timestamp: Timestamp.now()
      });
      setSelectedMood(null);
      setSelectedEnergy(3);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsSaving(false);
    }
  };

  const chartData = [...moodLogs].reverse().map(log => ({
    day: log.timestamp?.toDate().toLocaleDateString([], { weekday: 'short' }),
    mood: log.mood,
    energy: log.energy,
    fullDate: log.timestamp?.toDate().toLocaleString()
  }));

  const moodDistribution = [1, 2, 3, 4, 5].map(level => ({
    name: moodMap[level],
    value: moodLogs.filter(log => log.mood === level).length
  })).filter(item => item.value > 0);

  const COLORS = ['#F87171', '#FB923C', '#FBBF24', '#A3E635', '#4ADE80'];

  const streak = (() => {
    if (moodLogs.length === 0) return 0;
    
    const uniqueDays = new Set(moodLogs.map(l => l.timestamp?.toDate().toDateString()));
    const daysArray = Array.from(uniqueDays);
    
    let count = 0;
    let checkDate = new Date();
    const todayStr = checkDate.toDateString();
    
    // If we haven't logged today, check if we logged yesterday to see if the streak is still "active"
    if (!daysArray.includes(todayStr)) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (!daysArray.includes(yesterday.toDateString())) {
        return 0; // Streak broken
      }
      // If logged yesterday but not today, start counting from yesterday
      checkDate = yesterday;
    }
    
    // Count backwards
    while (daysArray.includes(checkDate.toDateString())) {
      count++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
    
    return count;
  })();

  const averageMood = moodLogs.length > 0 
    ? (moodLogs.reduce((acc, curr) => acc + curr.mood, 0) / moodLogs.length).toFixed(1)
    : '0.0';

  const getMoodLabel = (val: number) => {
    const num = Math.round(val);
    return moodMap[num] || 'Neutral';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Stats Card */}
        <div className="bg-serenity-cream p-6 rounded-3xl border border-serenity-accent/20 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="serif text-lg text-serenity-olive mb-2">Weekly Average</h3>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-light text-serenity-olive">{averageMood}</span>
              <span className="text-serenity-accent text-[10px] mb-1 uppercase tracking-widest font-bold">{getMoodLabel(parseFloat(averageMood))}</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-serenity-accent/10">
            <div className="flex items-center gap-2 text-serenity-olive">
              <TrendingUp size={16} />
              <span className="text-xs font-medium">Mood is stable</span>
            </div>
          </div>
        </div>

        {/* Streak Card */}
        <div className="bg-serenity-cream p-6 rounded-3xl border border-serenity-accent/20 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="serif text-lg text-serenity-olive mb-2">Current Streak</h3>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-light text-serenity-olive">{streak}</span>
              <span className="text-serenity-accent text-[10px] mb-1 uppercase tracking-widest font-bold">Days</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-serenity-accent/10">
            <div className="flex items-center gap-2 text-serenity-olive">
              <Calendar size={16} />
              <span className="text-xs font-medium">Keep it up!</span>
            </div>
          </div>
        </div>

        {/* Quick Log */}
        <div className="md:col-span-2 bg-serenity-olive p-6 rounded-3xl text-white shadow-lg flex flex-col justify-between relative">
          {isSaving && (
            <div className="absolute inset-0 bg-serenity-olive/50 rounded-3xl flex items-center justify-center z-10 backdrop-blur-sm">
              <Loader2 className="animate-spin text-white" size={32} />
            </div>
          )}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="serif text-xl mb-1">How are you feeling?</h3>
              <p className="text-white/70 text-[10px] uppercase tracking-widest">Log your mood and energy</p>
            </div>
            {selectedMood !== null && (
              <button 
                onClick={logMood}
                disabled={isSaving}
                className="px-4 py-2 bg-white text-serenity-olive rounded-full text-[10px] uppercase tracking-widest font-bold hover:bg-serenity-bg transition-colors shadow-md"
              >
                Save Entry
              </button>
            )}
          </div>

          <div className="mt-6 space-y-6">
            {/* Mood Selection */}
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold opacity-60 mb-3">Mood</p>
              <div className="flex justify-between items-center">
                {[
                  { icon: Frown, label: 'Low', val: 1 },
                  { icon: Meh, label: 'Neutral', val: 3 },
                  { icon: Smile, label: 'Great', val: 5 },
                ].map((item) => (
                  <button 
                    key={item.label}
                    onClick={() => setSelectedMood(item.val)}
                    disabled={isSaving}
                    className={cn(
                      "flex flex-col items-center gap-2 group transition-all",
                      selectedMood === item.val ? "scale-110" : "opacity-60 hover:opacity-100"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
                      selectedMood === item.val ? "bg-white text-serenity-olive" : "bg-white/10 text-white"
                    )}>
                      <item.icon size={20} />
                    </div>
                    <span className="text-[9px] uppercase tracking-widest font-bold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Energy Selection */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <p className="text-[10px] uppercase tracking-widest font-bold opacity-60">Energy Level</p>
                <span className="text-[10px] font-bold">{selectedEnergy}/5</span>
              </div>
              <div className="flex items-center gap-4">
                <Moon size={14} className="opacity-50" />
                <input 
                  type="range" 
                  min="1" 
                  max="5" 
                  value={selectedEnergy}
                  onChange={(e) => setSelectedEnergy(parseInt(e.target.value))}
                  className="flex-1 accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                />
                <Zap size={14} className="opacity-50" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-serenity-cream p-8 rounded-3xl border border-serenity-accent/20 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="serif text-2xl text-serenity-olive">Mood & Energy Trends</h3>
            <div className="flex gap-4 text-[10px] uppercase tracking-widest font-bold">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-serenity-olive" />
                <span>Mood</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-serenity-accent" />
                <span>Energy</span>
              </div>
            </div>
          </div>
          
          <div className="h-[300px] w-full">
            {isLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="animate-spin text-serenity-olive" size={32} />
              </div>
            ) : moodLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-serenity-accent italic text-sm">
                Log your first mood to see trends.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1A4D4D" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#1A4D4D" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8E9277" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8E9277" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E6E6" />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#8E9277', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    hide 
                    domain={[0, 6]}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#FFFFFF', 
                      borderRadius: '16px', 
                      border: '1px solid rgba(142, 146, 119, 0.2)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                    }}
                    labelStyle={{ color: '#1A4D4D', fontWeight: 'bold', marginBottom: '4px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="mood" 
                    stroke="#1A4D4D" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorMood)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="energy" 
                    stroke="#8E9277" 
                    strokeWidth={3}
                    strokeDasharray="5 5"
                    fillOpacity={1} 
                    fill="url(#colorEnergy)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-serenity-cream p-8 rounded-3xl border border-serenity-accent/20 shadow-sm">
          <h3 className="serif text-xl text-serenity-olive mb-6">Mood Distribution</h3>
          <div className="h-[200px] w-full">
            {moodLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-serenity-accent italic text-xs">
                No data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {moodDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-4 space-y-2">
            {moodDistribution.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-serenity-olive">{item.name}</span>
                </div>
                <span className="text-serenity-accent">{item.value} logs</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Insights Section */}
      <div className="bg-serenity-olive/5 p-8 rounded-3xl border border-serenity-olive/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Brain size={120} className="text-serenity-olive" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-serenity-olive text-white rounded-xl">
              <Brain size={20} />
            </div>
            <h3 className="serif text-2xl text-serenity-olive">Personalized AI Insights</h3>
          </div>
          
          {isGeneratingInsight ? (
            <div className="flex items-center gap-3 text-serenity-accent italic text-sm">
              <Loader2 className="animate-spin" size={16} />
              <span>Analyzing your mood patterns...</span>
            </div>
          ) : aiInsight ? (
            <div className="space-y-4">
              <p className="text-serenity-ink leading-relaxed italic">
                "{aiInsight}"
              </p>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-serenity-accent">
                <TrendingUp size={12} />
                <span>Based on your last {moodLogs.length} logs</span>
              </div>
            </div>
          ) : (
            <p className="text-serenity-accent italic text-sm">
              Log a few more moods to unlock personalized AI insights.
            </p>
          )}
        </div>
      </div>

      {/* Daily Insights */}
      <div className="bg-serenity-bg p-6 rounded-3xl border border-serenity-accent/10">
        <h4 className="text-xs font-bold uppercase tracking-widest text-serenity-olive mb-4">Daily Insights</h4>
        <div className="space-y-4">
          <div className="flex items-start gap-4 p-4 bg-white rounded-2xl shadow-sm">
            <div className="p-2 bg-serenity-bg rounded-xl text-serenity-olive">
              <Sun size={18} />
            </div>
            <div>
              <p className="text-sm font-medium text-serenity-ink">Morning Peak</p>
              <p className="text-xs text-serenity-accent mt-1">You tend to feel most energetic around 9:00 AM. This is a great time for focused work.</p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-4 bg-white rounded-2xl shadow-sm">
            <div className="p-2 bg-serenity-bg rounded-xl text-serenity-olive">
              <Moon size={18} />
            </div>
            <div>
              <p className="text-sm font-medium text-serenity-ink">Evening Reflection</p>
              <p className="text-xs text-serenity-accent mt-1">Your mood dips slightly in the evenings. Consider a short meditation session after dinner.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

