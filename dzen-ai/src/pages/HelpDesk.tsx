import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { 
  HelpCircle, 
  Sparkles, 
  Trophy, 
  Brain, 
  Camera, 
  Calendar, 
  Users, 
  Shield,
  ArrowRight,
  Zap,
  Star,
  Github,
  Mail,
  Linkedin,
  MessageSquare,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function HelpDesk() {
  const { user, token } = useAuth();
  
  const [fbCategory, setFbCategory] = useState('General');
  const [fbRating, setFbRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [fbComment, setFbComment] = useState('');
  const [fbName, setFbName] = useState(user?.name || '');
  const [fbEmail, setFbEmail] = useState(user?.email || '');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pointsRewarded, setPointsRewarded] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbComment.trim()) {
      setSubmitError('Please write down your feedback comments!');
      return;
    }
    
    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess(false);
    
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch('/api/feedback/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: fbName || (user ? user.name : 'Guest Student'),
          email: fbEmail || (user ? user.email : 'guest@studyzen.ai'),
          category: fbCategory,
          rating: fbRating,
          comment: fbComment
        })
      });
      
      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Feedback submission failed.');
      }
      
      setSubmitSuccess(true);
      setPointsRewarded(!!resData.rewardedPoints);
      setFbComment('');
    } catch (err: any) {
      setSubmitError(err.message || 'Verification or network failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sections = [
    {
      title: "Zen Points & Rewards",
      icon: <Trophy className="text-blue-400" />,
      content: "Zen Points are our way of rewarding your commitment to wellness and productivity. You earn points by completing study sessions, logging your mood, and participating in the peer forum. These points help you unlock exclusive Zen Zone content and track your personal growth journey.",
      points: [
        { action: "Complete Study Session", value: "+50 XP" },
        { action: "Daily Mood Log", value: "+20 XP" },
        { action: "Forum Contribution", value: "+15 XP" },
        { action: "Emotion Analysis", value: "+10 XP" }
      ]
    },
    {
      title: "AI Study Architect",
      icon: <Brain className="text-cyan-400" />,
      content: "Our AI analyzes your current stress levels and academic workload to create the perfect study schedule. It automatically builds in 'Zen Breaks' to prevent burnout and ensure you stay in the flow state longer."
    },
    {
      title: "Emotion AI Detection",
      icon: <Camera className="text-sky-400" />,
      content: "Using advanced computer vision, DZen AI can detect signs of stress, fatigue, or focus in real-time. This data is used to suggest immediate wellness activities like breathing exercises or a quick mental refresh game."
    },
    {
      title: "Zen Zone",
      icon: <Sparkles className="text-blue-500" />,
      content: "A dedicated space for mental rejuvenation. Here you'll find mindfulness exercises, focus-enhancing music, and 'Zen Games' designed to lower cognitive load and refresh your mind between study blocks."
    }
  ];

  return (
    <div className="space-y-16 pb-24">
      {/* Developer Spotlight */}
      <div className="glass-card p-16 rounded-[4rem] border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-transparent relative overflow-hidden group">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] -z-10 group-hover:bg-blue-400/20 transition-colors duration-1000 animate-pulse" />
        
        <div className="flex flex-col lg:flex-row gap-20 items-center">
          <motion.div 
            whileHover={{ rotate: -1, scale: 1.02 }}
            className="w-72 h-72 bg-white/5 rounded-[4rem] flex items-center justify-center shadow-2xl border border-white/10 relative overflow-hidden flex-shrink-0"
          >
            <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full animate-pulse" />
            <img 
              src="/developer.jpeg" 
              alt="Vinotha S" 
              className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-1000 relative z-10"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-blue-900/60 via-transparent to-transparent opacity-60 z-20" />
          </motion.div>

          <div className="flex-1 space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-blue-500/20">
                Developer Spotlight
              </div>
              <h2 className="text-6xl font-black text-white tracking-tighter leading-none">
                Vinotha S
              </h2>
              <p className="text-white/40 leading-relaxed font-medium text-xl max-w-2xl">
                If you have any queries, feel free to reach out. <br />
                Open to feedback, collaboration, and opportunities.
              </p>
            </div>

            <div className="flex gap-4">
              {/* Email Button */}
              <a 
                href="mailto:vinothaofficial12@gmail.com"
                className="w-16 h-16 bg-white/5 rounded-[1.5rem] border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-blue-600 hover:border-blue-500/50 transition-all duration-500 group/social relative overflow-hidden"
                title="Email Developer"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover/social:opacity-100 transition-opacity" />
                <Mail size={24} className="relative z-10 group-hover/social:scale-110 transition-transform" />
              </a>

              {/* LinkedIn Button */}
              <a 
                href="https://www.linkedin.com/in/vinothasenthil02125/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-16 h-16 bg-white/5 rounded-[1.5rem] border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-[#0077b5] hover:border-[#0077b5]/50 transition-all duration-500 group/social relative overflow-hidden"
                title="LinkedIn Profile"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover/social:opacity-100 transition-opacity" />
                <Linkedin size={24} className="relative z-10 group-hover/social:scale-110 transition-transform" />
              </a>

              {/* GitHub Button */}
              <a 
                href="https://github.com/vinothaofficial12"
                target="_blank"
                rel="noopener noreferrer"
                className="w-16 h-16 bg-white/5 rounded-[1.5rem] border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-[#24292e] hover:border-[#24292e]/50 transition-all duration-500 group/social relative overflow-hidden"
                title="GitHub Profile"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover/social:opacity-100 transition-opacity" />
                <Github size={24} className="relative z-10 group-hover/social:scale-110 transition-transform" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <header className="space-y-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 text-white/40 font-black uppercase tracking-[0.3em] text-[10px]"
        >
          <div className="w-8 h-[1px] bg-white/20" />
          Support Center
        </motion.div>
        <h1 className="text-7xl font-black text-white tracking-tighter leading-none">
          How It <br />
          <span className="text-white/20 italic font-serif font-light">Works</span>
        </h1>
        <p className="text-xl text-white/40 max-w-2xl leading-relaxed font-medium">
          Everything you need to know about mastering your mind and maximizing your productivity with DZen AI.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {sections.map((section, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-12 rounded-[4rem] space-y-8 group hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform">
                {section.icon}
              </div>
              <h2 className="text-3xl font-black text-white tracking-tight">{section.title}</h2>
            </div>
            
            <p className="text-white/40 text-lg leading-relaxed font-medium">
              {section.content}
            </p>

            {section.points && (
              <div className="grid grid-cols-2 gap-4 pt-4">
                {section.points.map((p, j) => (
                  <div key={j} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{p.action}</span>
                    <span className="text-xs font-black text-blue-400">{p.value}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Interactive Feedback Form Section */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="glass-card p-12 md:p-16 rounded-[4rem] border border-blue-500/10 bg-gradient-to-tr from-[#0b0f2d] to-transparent relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-[140px] -z-10" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Form Left Side Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/15 text-emerald-400 border border-emerald-500/10 rounded-full text-[9px] font-black uppercase tracking-widest leading-none">
              <Zap size={10} className="fill-emerald-400 stroke-none" />
              Contributor Bonus: +30 Zen Points
            </div>
            
            <h2 className="text-5xl font-black text-white tracking-tighter leading-none">
              Share Your <br />
              <span className="text-emerald-400">Feedback</span>
            </h2>
            
            <p className="text-white/40 leading-relaxed font-semibold text-base">
              Help us iterate and polish the StudyZen experience. Report bugs, suggest smart widgets, or tell us how the AI Companion is supporting your study routines!
            </p>

            <div className="space-y-3 pt-4">
              {[
                { label: "Community First", desc: "Every constructive rating is read directly by our active dev team." },
                { label: "Earn Rewards", desc: "Authenticated students instantly receive 30 Zen XP points." },
                { label: "Safe & Supportive", desc: "Submit authenticated as yourself, or anonymously as a guest." }
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 items-start">
                  <div className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-[10px] font-black text-blue-400 mt-1">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white leading-none">{item.label}</h4>
                    <p className="text-[11px] text-white/35 mt-0.5 font-medium">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Right Side Interactive */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {submitSuccess ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="h-full flex flex-col items-center justify-center text-center p-8 bg-emerald-400/5 border border-emerald-500/15 rounded-3xl space-y-6"
                >
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20"
                  >
                    <CheckCircle2 className="text-emerald-400" size={40} />
                  </motion.div>
                  
                  <div className="space-y-2">
                    <h3 className="text-3xl font-black text-white tracking-tight">Review Submitted!</h3>
                    <p className="text-sm text-white/50 max-w-md">
                      Thank you for sharing your experience. Your perspective is highly valuable for improving mental wellness tools.
                    </p>
                  </div>

                  {pointsRewarded && (
                    <div className="px-6 py-3 bg-emerald-500/15 border border-emerald-500/20 rounded-2xl text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                      🎁 +30 Community Zen Points Credited To Your Vault
                    </div>
                  )}

                  <button
                    onClick={() => setSubmitSuccess(false)}
                    className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-colors font-bold text-xs"
                  >
                    Submit Another Feedback
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  onSubmit={handleFeedbackSubmit}
                  className="space-y-6"
                >
                  {submitError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-2xl flex items-center gap-3 font-semibold"
                    >
                      <AlertCircle size={16} />
                      {submitError}
                    </motion.div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Display Name</label>
                      <input
                        type="text"
                        value={fbName}
                        onChange={(e) => setFbName(e.target.value)}
                        placeholder="e.g. Robin (Optional)"
                        className="w-full px-5 py-4 bg-white/5 focus:bg-white/10 outline-none border border-white/5 focus:border-blue-500/30 rounded-2xl text-xs font-semibold text-white placeholder-white/20 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Email Address</label>
                      <input
                        type="email"
                        value={fbEmail}
                        onChange={(e) => setFbEmail(e.target.value)}
                        placeholder="e.g. contact@domain.com"
                        className="w-full px-5 py-4 bg-white/5 focus:bg-white/10 outline-none border border-white/5 focus:border-blue-500/30 rounded-2xl text-xs font-semibold text-white placeholder-white/20 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-3">Feedback Category</label>
                    <div className="flex flex-wrap gap-2">
                      {["General", "Study Architect", "Emotion Detection", "Zen Zone", "Bug Report", "Feature Suggestion"].map((category) => (
                        <button
                          key={category}
                          type="button"
                          onClick={() => setFbCategory(category)}
                          className={`px-4 py-2 text-xs font-black rounded-xl border transition-all ${
                            fbCategory === category
                              ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/10"
                              : "bg-white/5 border-white/5 text-white/40 hover:text-white/70 hover:bg-white/10"
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-3">Overall Satisfaction Rating</label>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 bg-white/5 px-4 py-3 border border-white/5 rounded-2xl">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const isLit = hoverRating !== null ? star <= hoverRating : star <= fbRating;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setFbRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(null)}
                              className="focus:outline-none transition-transform active:scale-95"
                            >
                              <Star
                                size={22}
                                className={`transition-colors ${
                                  isLit
                                    ? "text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.3)]"
                                    : "text-white/10 fill-none"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs font-black uppercase tracking-wider text-white/40">
                        {fbRating === 5 && "⭐ Awesome / Perfect"}
                        {fbRating === 4 && "✨ Very Productive"}
                        {fbRating === 3 && "👌 Good Experience"}
                        {fbRating === 2 && "⚠️ Needs Polish"}
                        {fbRating === 1 && "🛑 Buggy / Refactor"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/40">Written Review & Feedback</label>
                      <span className="text-[9px] font-bold text-white/20">{fbComment.length} / 800 chars</span>
                    </div>
                    <textarea
                      value={fbComment}
                      onChange={(e) => setFbComment(e.target.value.substring(0, 800))}
                      rows={4}
                      placeholder="Share some creative thoughts, details about an issue, or items you're enjoying about StudyZen..."
                      className="w-full px-5 py-4 bg-white/5 focus:bg-white/10 outline-none border border-white/5 focus:border-blue-500/30 rounded-2xl text-xs font-semibold text-white placeholder-white/20 transition-all resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full btn-primary py-5 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <MessageSquare size={16} />
                        Transmit Anonymous/Verified Feedback
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="glass-card p-16 rounded-[4rem] text-center space-y-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] -z-10" />
        <HelpCircle className="mx-auto text-blue-400" size={64} />
        <div className="space-y-4">
          <h2 className="text-4xl font-black text-white tracking-tighter">Still have questions?</h2>
          <p className="text-white/40 max-w-xl mx-auto text-lg font-medium">
            Our support team and AI companion are always here to help you navigate your journey.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <a 
            href="mailto:vinotha2125@gmail.com"
            className="btn-primary px-12 py-6 rounded-[2rem] flex items-center gap-4"
          >
            Contact Support
            <ArrowRight size={20} />
          </a>
        </div>
      </motion.div>
    </div>
  );
}
