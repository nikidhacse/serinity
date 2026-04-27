import React, { useState, useEffect } from 'react';
import { Bell, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface CheckInSettingsProps {
  user: FirebaseUser;
}

export default function CheckInSettings({ user }: CheckInSettingsProps) {
  const [checkInTime, setCheckInTime] = useState(localStorage.getItem('serenity_checkin_time') || '09:00');
  const [isEnabled, setIsEnabled] = useState(localStorage.getItem('serenity_notifications_enabled') === 'true');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');

  useEffect(() => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    setPermissionStatus(permission);
    if (permission === 'granted') {
      setIsEnabled(true);
      localStorage.setItem('serenity_notifications_enabled', 'true');
    }
  };

  const handleToggle = () => {
    if (permissionStatus !== 'granted') {
      requestPermission();
    } else {
      const newState = !isEnabled;
      setIsEnabled(newState);
      localStorage.setItem('serenity_notifications_enabled', newState.toString());
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    setCheckInTime(newTime);
    localStorage.setItem('serenity_checkin_time', newTime);
  };

  return (
    <div className="max-w-4xl mx-auto bg-serenity-cream p-8 rounded-3xl border border-serenity-accent/20 shadow-sm">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-serenity-olive/10 flex items-center justify-center text-serenity-olive">
          <Bell size={24} />
        </div>
        <div>
          <h2 className="serif text-2xl text-serenity-olive">Daily Check-ins</h2>
          <p className="text-serenity-accent text-sm">Let Serenity reach out to see how you're doing, {user.displayName || 'friend'}.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Permission Status */}
        {permissionStatus === 'denied' && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-bold uppercase tracking-widest mb-1">Notifications Blocked</p>
              <p>Please enable notifications in your browser settings to allow Serenity to check in on you.</p>
            </div>
          </div>
        )}

        {/* Toggle */}
        <div className="flex items-center justify-between p-6 bg-serenity-bg rounded-2xl border border-serenity-accent/5">
          <div>
            <h4 className="text-sm font-bold text-serenity-olive uppercase tracking-widest">Enable Notifications</h4>
            <p className="text-xs text-serenity-accent mt-1">Receive a gentle nudge at your chosen time.</p>
          </div>
          <button 
            onClick={handleToggle}
            className={`w-14 h-8 rounded-full transition-colors relative ${isEnabled ? 'bg-serenity-olive' : 'bg-serenity-accent/30'}`}
          >
            <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${isEnabled ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        {/* Time Picker */}
        <div className={`flex items-center justify-between p-6 bg-serenity-bg rounded-2xl border border-serenity-accent/5 transition-opacity ${!isEnabled ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
          <div>
            <h4 className="text-sm font-bold text-serenity-olive uppercase tracking-widest">Check-in Time</h4>
            <p className="text-xs text-serenity-accent mt-1">When would you like to hear from Serenity?</p>
          </div>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl border border-serenity-accent/20">
            <Clock size={16} className="text-serenity-accent" />
            <input 
              type="time" 
              value={checkInTime}
              onChange={handleTimeChange}
              className="bg-transparent text-serenity-olive font-bold focus:outline-none"
            />
          </div>
        </div>

        {/* Preview */}
        <div className="mt-8 p-6 bg-serenity-olive/5 rounded-2xl border border-dashed border-serenity-olive/20">
          <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-serenity-olive mb-4 text-center">Notification Preview</h4>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-serenity-accent/10 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-serenity-olive flex items-center justify-center text-white shrink-0">
              <Bell size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-serenity-ink">Serenity Check-in</p>
              <p className="text-[11px] text-serenity-accent">"Just checking in... How are you feeling right now? I'm here if you want to talk."</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

