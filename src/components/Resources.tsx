import React from 'react';
import { Phone, ExternalLink, ShieldAlert, Heart, BookOpen, Users } from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface ResourcesProps {
  user: FirebaseUser;
}

const resources = [
  {
    title: "Crisis Support",
    icon: ShieldAlert,
    color: "bg-red-50 text-red-600",
    items: [
      { name: "National Suicide Prevention Lifeline", contact: "988", type: "call" },
      { name: "Crisis Text Line", contact: "Text HOME to 741741", type: "text" },
      { name: "International Resources", contact: "befrienders.org", type: "link" },
    ]
  },
  {
    title: "Professional Help",
    icon: Users,
    color: "bg-blue-50 text-blue-600",
    items: [
      { name: "Psychology Today Directory", contact: "Find a Therapist", type: "link" },
      { name: "BetterHelp Online Therapy", contact: "betterhelp.com", type: "link" },
      { name: "Talkspace", contact: "talkspace.com", type: "link" },
    ]
  },
  {
    title: "Learning & Growth",
    icon: BookOpen,
    color: "bg-green-50 text-green-600",
    items: [
      { name: "Mindfulness for Beginners", contact: "Read Guide", type: "link" },
      { name: "Understanding Anxiety", contact: "Learn More", type: "link" },
      { name: "Coping with Depression", contact: "Resources", type: "link" },
    ]
  }
];

export default function Resources({ user }: ResourcesProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center mb-12">
        <h2 className="serif text-4xl text-serenity-olive mb-4">Support & Resources</h2>
        <p className="text-serenity-accent max-w-xl mx-auto">
          You are never alone, {user.displayName?.split(' ')[0] || 'friend'}. Whether you need immediate help or want to learn more about mental well-being, we've gathered these resources for you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {resources.map((section) => (
          <div key={section.title} className="bg-serenity-cream p-6 rounded-3xl border border-serenity-accent/20 shadow-sm flex flex-col">
            <div className={`w-12 h-12 rounded-2xl ${section.color} flex items-center justify-center mb-6`}>
              <section.icon size={24} />
            </div>
            <h3 className="serif text-xl text-serenity-olive mb-6">{section.title}</h3>
            <div className="space-y-4 flex-1">
              {section.items.map((item) => (
                <div key={item.name} className="group cursor-pointer">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-serenity-accent mb-1">{item.name}</p>
                  <div className="flex items-center justify-between p-3 bg-serenity-bg rounded-xl group-hover:bg-serenity-accent/10 transition-colors">
                    <span className="text-sm font-medium text-serenity-ink">{item.contact}</span>
                    {item.type === 'call' ? <Phone size={14} /> : <ExternalLink size={14} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-serenity-olive p-8 rounded-3xl text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-md">
            <h3 className="serif text-2xl mb-4">Emergency?</h3>
            <p className="text-white/80 text-sm leading-relaxed">
              If you or someone else is in immediate danger, please call your local emergency services (like 911 in the US) or go to the nearest emergency room.
            </p>
          </div>
          <button className="px-8 py-4 bg-white text-serenity-olive rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/90 transition-colors shadow-xl">
            Get Immediate Help
          </button>
        </div>
        {/* Decorative Circle */}
        <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
      </div>

      <div className="flex items-center justify-center gap-2 text-serenity-accent py-8">
        <Heart size={16} className="fill-current" />
        <span className="text-xs font-medium uppercase tracking-widest italic">Take care of yourself</span>
      </div>
    </div>
  );
}

