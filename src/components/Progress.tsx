import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User as FirebaseUser } from 'firebase/auth';
import { getMoodHistory, getMeditationHistory } from '../firebase';
import { format, subDays, startOfDay, isSameDay, eachDayOfInterval } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { TrendingUp, Calendar, Clock, Award } from 'lucide-react';

interface ProgressProps {
  user: FirebaseUser;
}

export default function Progress({ user }: ProgressProps) {
  const [moodHistory, setMoodHistory] = useState<any[]>([]);
  const [meditationHistory, setMeditationHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubMood = getMoodHistory(user.uid, (history) => {
      setMoodHistory(history);
    });

    const unsubMeditation = getMeditationHistory(user.uid, (history) => {
      setMeditationHistory(history);
      setLoading(false);
    });

    return () => {
      unsubMood();
      unsubMeditation();
    };
  }, [user.uid]);

  // Process Mood Data for Chart
  const last7Days = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date(),
  });

  const moodChartData = last7Days.map(day => {
    const dayMoods = moodHistory.filter(m => isSameDay(m.timestamp.toDate(), day));
    const avgMood = dayMoods.length > 0 
      ? dayMoods.reduce((acc, curr) => acc + curr.mood, 0) / dayMoods.length 
      : null;
    
    return {
      date: format(day, 'MMM dd'),
      mood: avgMood ? Number(avgMood.toFixed(1)) : null,
    };
  });

  // Process Meditation Data for Chart
  const meditationChartData = last7Days.map(day => {
    const dayMeditation = meditationHistory.filter(m => isSameDay(m.timestamp.toDate(), day));
    const totalDuration = dayMeditation.reduce((acc, curr) => acc + curr.duration, 0);
    
    return {
      date: format(day, 'MMM dd'),
      duration: totalDuration,
    };
  });

  // Calculate Stats
  const totalMeditationMinutes = meditationHistory.reduce((acc, curr) => acc + curr.duration, 0);
  const meditationSessions = meditationHistory.length;
  const avgMoodValue = moodHistory.length > 0 
    ? (moodHistory.reduce((acc, curr) => acc + curr.mood, 0) / moodHistory.length).toFixed(1)
    : 'N/A';

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-serenity-olive/30 border-t-serenity-olive rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header className="mb-12">
        <h1 className="serif text-4xl font-bold text-serenity-olive mb-2">Your Journey</h1>
        <p className="text-serenity-accent">Tracking your growth and mindfulness over time.</p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Avg Mood', value: avgMoodValue, icon: TrendingUp, color: 'bg-blue-50 text-blue-600' },
          { label: 'Total Minutes', value: totalMeditationMinutes, icon: Clock, color: 'bg-green-50 text-green-600' },
          { label: 'Sessions', value: meditationSessions, icon: Calendar, color: 'bg-purple-50 text-purple-600' },
          { label: 'Current Streak', value: '3 Days', icon: Award, color: 'bg-orange-50 text-orange-600' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-serenity-cream p-6 rounded-3xl border border-serenity-accent/10 shadow-sm"
          >
            <div className={`w-10 h-10 ${stat.color} rounded-2xl flex items-center justify-center mb-4`}>
              <stat.icon size={20} />
            </div>
            <p className="text-[10px] uppercase tracking-widest font-bold text-serenity-accent mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-serenity-olive">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Mood Trends */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-serenity-cream p-8 rounded-[2.5rem] border border-serenity-accent/10 shadow-sm"
        >
          <h2 className="serif text-2xl font-bold text-serenity-olive mb-8 flex items-center gap-3">
            <TrendingUp size={24} />
            Mood Trends
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={moodChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  dy={10}
                />
                <YAxis 
                  domain={[1, 5]} 
                  ticks={[1, 2, 3, 4, 5]}
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#FFF', 
                    borderRadius: '1rem', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' 
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="mood" 
                  stroke="#5A5A40" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#5A5A40', strokeWidth: 2, stroke: '#FFF' }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Meditation Activity */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-serenity-cream p-8 rounded-[2.5rem] border border-serenity-accent/10 shadow-sm"
        >
          <h2 className="serif text-2xl font-bold text-serenity-olive mb-8 flex items-center gap-3">
            <Clock size={24} />
            Meditation Minutes
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={meditationChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#FFF', 
                    borderRadius: '1rem', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' 
                  }}
                />
                <Bar dataKey="duration" radius={[4, 4, 0, 0]}>
                  {meditationChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.duration > 0 ? '#5A5A40' : '#E2E8F0'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Recent Activity List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-serenity-cream p-8 rounded-[2.5rem] border border-serenity-accent/10 shadow-sm"
      >
        <h2 className="serif text-2xl font-bold text-serenity-olive mb-6">Recent Insights</h2>
        <div className="space-y-4">
          {moodHistory.slice(0, 3).map((m, i) => (
            <div key={m.id} className="flex items-center justify-between p-4 bg-serenity-bg rounded-2xl border border-serenity-accent/5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-serenity-olive/10 rounded-full flex items-center justify-center text-serenity-olive font-bold">
                  {m.mood}
                </div>
                <div>
                  <p className="text-sm font-bold text-serenity-olive">Mood Logged</p>
                  <p className="text-xs text-serenity-accent">{format(m.timestamp.toDate(), 'PPP p')}</p>
                </div>
              </div>
              <div className="text-xs font-bold text-serenity-accent uppercase tracking-widest">
                {m.mood >= 4 ? 'Positive' : m.mood <= 2 ? 'Low' : 'Neutral'}
              </div>
            </div>
          ))}
          {moodHistory.length === 0 && (
            <p className="text-center py-8 text-serenity-accent italic">No activity logged yet. Start your journey today.</p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
