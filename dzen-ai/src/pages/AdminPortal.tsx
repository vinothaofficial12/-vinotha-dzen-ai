import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  KeyRound, 
  Users, 
  MessageSquare, 
  Smile, 
  Sparkles, 
  Camera, 
  Award, 
  Trash2, 
  RefreshCcw, 
  PlusCircle, 
  Search, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Eye, 
  MessageCircle, 
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  Brain,
  Star,
  Zap
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  AreaChart,
  Area,
  CartesianGrid
} from 'recharts';

interface AdminLog {
  id: number;
  action: string;
  details: string;
  created_at: string;
}

interface AdminFeedback {
  id: number;
  user_id: number | null;
  name: string | null;
  email: string | null;
  category: string;
  rating: number;
  comment: string;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
}

interface AdminStats {
  summary: {
    totalUsers: number;
    totalPosts: number;
    totalReplies: number;
    totalEmotions: number;
    totalRewards: number;
    totalMoods: number;
    avgPoints: number;
    avgStreak: number;
  };
  moodBreakdown: { mood: string; count: number }[];
  dailyActiveUsers?: { date: string; users: number }[];
  users: {
    id: number;
    email: string;
    name: string;
    created_at: string;
    zen_points: number;
    streak_days: number;
    last_activity_date: string | null;
  }[];
  feedbacks?: AdminFeedback[];
  logs?: AdminLog[];
}

interface ForumPost {
  id: number;
  content: string;
  is_anonymous: number;
  created_at: string;
  author_name: string;
  author_email: string;
  author_id: number;
  likes_count: number;
  replies_count: number;
}

interface ForumReply {
  id: number;
  post_id: number;
  content: string;
  is_anonymous: number;
  created_at: string;
  author_name: string;
  author_email: string;
  author_id: number;
  parent_post_content: string;
}

export default function AdminPortal() {
  const [passkey, setPasskey] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [currentTab, setCurrentTab] = useState<'overview' | 'students' | 'forum' | 'feedback' | 'logs'>('overview');
  const [loading, setLoading] = useState(false);
  
  // Data State
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Actions Status
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'refut'; text: string } | null>(null);
  
  // Confirmation state
  const [deleteUserConfirm, setDeleteUserConfirm] = useState<number | null>(null);

  const verifyPasskeyDirectly = async (keyToVerify: string) => {
    setLoading(true);
    setAuthError('');
    try {
      const response = await fetch('/api/admin/stats', {
        headers: { 'x-admin-key': keyToVerify }
      });
      if (response.ok) {
        setIsAuthenticated(true);
        const data = await response.json();
        setStats(data);
        fetchForumData(keyToVerify);
      } else {
        const errData = await response.json();
        setAuthError(errData.error || 'Invalid Admin Pass-Key');
        setIsAuthenticated(false);
      }
    } catch (e) {
      setAuthError('Error communicating with admin server middleware.');
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passkey.trim()) {
      setAuthError('Please enter the admin security authorization passkey.');
      return;
    }
    verifyPasskeyDirectly(passkey.trim());
  };

  const logoutAdmin = () => {
    setIsAuthenticated(false);
    setPasskey('');
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats', {
        headers: { 'x-admin-key': passkey }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (e) {
      console.error('Failed to reload admin stats', e);
    }
  };

  const fetchForumData = async (activeKey: string = passkey) => {
    try {
      const [resPosts, resReplies] = await Promise.all([
        fetch('/api/admin/forum/posts', { headers: { 'x-admin-key': activeKey } }),
        fetch('/api/admin/forum/replies', { headers: { 'x-admin-key': activeKey } })
      ]);

      if (resPosts.ok) {
        const dataPosts = await resPosts.json();
        setPosts(dataPosts);
      }
      if (resReplies.ok) {
        const dataReplies = await resReplies.json();
        setReplies(dataReplies);
      }
    } catch (e) {
      console.error('Failed to reload forum moderation queue', e);
    }
  };

  const triggerStatus = (text: string, type: 'success' | 'refut' = 'success') => {
    setStatusMessage({ type, text });
    setTimeout(() => {
      setStatusMessage(null);
    }, 4000);
  };

  // Admin Custom Actions on Students
  const handleAddBonusPoints = async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/add-points`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-key': passkey 
        },
        body: JSON.stringify({ points: 500 })
      });
      if (res.ok) {
        triggerStatus('Credited +500 Zen points bonus to student balance');
        fetchStats();
      } else {
        triggerStatus('Failed to add points', 'refut');
      }
    } catch (e) {
      triggerStatus('Error communicating with database', 'refut');
    }
  };

  const handleResetUserStats = async (userId: number) => {
    if (!window.confirm('Reset this student\'s streak and points counter? This will sync to 0 immediately.')) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}/reset`, {
        method: 'POST',
        headers: { 'x-admin-key': passkey }
      });
      if (res.ok) {
        triggerStatus('Cleared statistics and reset streak counter successfully.');
        fetchStats();
      } else {
        triggerStatus('Reset failed', 'refut');
      }
    } catch (e) {
      triggerStatus('Error executing request', 'refut');
    }
  };

  const handleDeleteUserComplete = async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': passkey }
      });
      if (res.ok) {
        triggerStatus('Successfully deleted user profile and cascaded relational records.');
        setDeleteUserConfirm(null);
        fetchStats();
      } else {
        triggerStatus('Error deleting user record', 'refut');
      }
    } catch (e) {
      triggerStatus('Network connection error', 'refut');
    }
  };

  // Moderation Handlers
  const handleDeletePost = async (postId: number) => {
    if (!window.confirm('Are you dynamic sure you want to delete this forum post? All reply threads will be deleted.')) return;
    try {
      const res = await fetch(`/api/admin/forum/posts/${postId}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': passkey }
      });
      if (res.ok) {
        triggerStatus('Forum post was filtered and deleted from community boards.');
        fetchForumData();
        fetchStats();
      } else {
        triggerStatus('Failed to delete post', 'refut');
      }
    } catch (e) {
      triggerStatus('Network error', 'refut');
    }
  };

  const handleDeleteReply = async (replyId: number) => {
    if (!window.confirm('Are you sure you want to delete this specific response?')) return;
    try {
      const res = await fetch(`/api/admin/forum/replies/${replyId}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': passkey }
      });
      if (res.ok) {
        triggerStatus('Specific thread response has been sanitized and purged.');
        fetchForumData();
        fetchStats();
      } else {
        triggerStatus('Purge unsuccessful', 'refut');
      }
    } catch (e) {
      triggerStatus('Network connection failure', 'refut');
    }
  };

  const handleDeleteFeedback = async (feedbackId: number) => {
    if (!window.confirm('Are you sure you want to delete this student feedback entry?')) return;
    try {
      const res = await fetch(`/api/admin/feedbacks/${feedbackId}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': passkey }
      });
      if (res.ok) {
        triggerStatus('Feedback submission deleted successfully and logged.');
        fetchStats();
      } else {
        triggerStatus('Failed to delete feedback record', 'refut');
      }
    } catch (e) {
      triggerStatus('Network connection failure', 'refut');
    }
  };

  const filteredUsers = stats?.users.filter(u => {
    const nameStr = u.name || '';
    const emailStr = u.email || '';
    return nameStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
           emailStr.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  return (
    <div className="min-h-screen bg-[#020617] text-white relative overflow-y-auto px-6 md:px-12 py-10">
      <div className="atmosphere-bg" />
      <div className="atmosphere-blur" />
      
      <div className="max-w-7xl mx-auto space-y-10 relative z-10">
        {/* Dynamic Action Alerts */}
      <AnimatePresence>
        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-8 right-8 z-[100] max-w-sm "
          >
            <div className={`p-5 rounded-2xl shadow-xl flex items-center gap-4 border ${
              statusMessage.type === 'success' 
                ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-300' 
                : 'bg-red-950/90 border-red-500/30 text-red-300'
            } backdrop-blur-md`}>
              <CheckCircle2 className="shrink-0" size={24} />
              <p className="text-sm font-bold leading-snug">{statusMessage.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isAuthenticated ? (
        // Access Pass Window
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-full font-black uppercase tracking-[0.15em] text-[10px] transition-all border border-white/5 hover:border-white/10 backdrop-blur-md self-center"
          >
            <ArrowLeft size={14} className="text-white/60" />
            Back to Home
          </Link>

          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md bg-slate-950 border border-white/5 rounded-[3rem] p-10 overflow-hidden relative shadow-2xl"
          >
            <div className="absolute -top-10 -right-10 w-44 h-44 bg-blue-600/10 blur-3xl rounded-full" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-purple-600/10 blur-3xl rounded-full" />
            
            <form onSubmit={handleAuthenticate} className="space-y-8 relative z-10 text-center">
              <div className="w-16 h-16 mx-auto bg-blue-600/15 rounded-2xl flex items-center justify-center text-blue-400 border border-blue-500/20">
                <KeyRound size={32} />
              </div>
              
              <div className="space-y-2">
                <h1 className="text-3xl font-black tracking-tight text-white">Security Access</h1>
                <p className="text-xs text-white/40 uppercase tracking-[0.2em] font-bold">UnLock Console Hub</p>
                <p className="text-sm text-white/50 leading-relaxed font-semibold pt-2">
                  Please authenticate with the developers admin passkey to explore registered metrics and edit active data stores.
                </p>
              </div>

              {authError && (
                <div className="p-4 bg-red-950/40 border border-red-500/10 rounded-2xl flex items-center gap-3 text-red-400 text-xs text-left">
                  <ShieldAlert size={16} className="shrink-0" />
                  <span className="font-semibold leading-relaxed">{authError}</span>
                </div>
              )}

              <div className="space-y-4 text-left">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 block ml-2">
                  System Passkey:
                </label>
                <input
                  type="password"
                  placeholder="Enter Passkey Code..."
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/25 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-black uppercase tracking-wider text-xs rounded-2xl transition-all shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 cursor-pointer"
              >
                {loading ? 'Authenticating...' : 'Access Console'}
                <ArrowRight size={14} />
              </button>


            </form>
          </motion.div>
        </div>
      ) : (
        // Authenticated Hub View
        <div className="space-y-12">
          {/* Header Dashboard Status */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/5">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500/15 rounded-lg flex items-center justify-center text-blue-400 border border-blue-500/10">
                  <Brain size={16} />
                </div>
                <h1 className="text-3xl font-black text-white tracking-tight">System Administration</h1>
              </div>
              <p className="text-sm font-medium text-white/40 mt-1">
                Moderation analytics, real-time activity metrics and diagnostic tools.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={fetchStats}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 text-white/60 hover:text-white transition-colors flex items-center justify-center"
                title="Reload Latest Datastores"
              >
                <RefreshCcw size={18} />
              </button>
              <button
                onClick={logoutAdmin}
                className="px-5 py-3/2 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/15 hover:border-red-500 rounded-2xl transition-all text-[11px] font-black uppercase tracking-widest"
              >
                Exit Portal
              </button>
            </div>
          </div>

          {/* High Level Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass-card p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
              <div className="w-14 h-14 bg-blue-600/15 rounded-2xl flex items-center justify-center text-blue-400 border border-blue-500/15">
                <Users size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Registered Users</p>
                <p className="text-3xl font-black text-white mt-1 leading-none">{stats?.summary.totalUsers}</p>
              </div>
            </div>

            <div className="glass-card p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
              <div className="w-14 h-14 bg-emerald-600/15 rounded-2xl flex items-center justify-center text-emerald-400 border border-emerald-500/15">
                <MessageSquare size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Forum Activity</p>
                <p className="text-3xl font-black text-white mt-1 leading-none">
                  {(stats?.summary.totalPosts || 0) + (stats?.summary.totalReplies || 0)}
                </p>
              </div>
            </div>

            <div className="glass-card p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
              <div className="w-14 h-14 bg-purple-600/15 rounded-2xl flex items-center justify-center text-purple-400 border border-purple-500/15">
                <Camera size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Emotion Checks</p>
                <p className="text-3xl font-black text-white mt-1 leading-none border-b-none">{stats?.summary.totalEmotions}</p>
              </div>
            </div>

            <div className="glass-card p-8 rounded-[2rem] border border-white/5 flex items-center gap-6">
              <div className="w-14 h-14 bg-amber-600/15 rounded-2xl flex items-center justify-center text-amber-400 border border-amber-500/15">
                <Award size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Rewards Redeemed</p>
                <p className="text-3xl font-black text-white mt-1 leading-none">{stats?.summary.totalRewards}</p>
              </div>
            </div>
          </div>

          {/* Interactive Navigation Control Menu */}
          <div className="flex border-b border-white/10 pb-1">
            <button
              onClick={() => setCurrentTab('overview')}
              className={`px-6 py-4 font-black text-xs uppercase tracking-widest border-b-2 transition-all ${
                currentTab === 'overview' 
                  ? 'border-blue-500 text-white' 
                  : 'border-transparent text-white/40 hover:text-white/80'
              }`}
            >
              Overview & Diagrams
            </button>
            <button
              onClick={() => setCurrentTab('students')}
              className={`px-6 py-4 font-black text-xs uppercase tracking-widest border-b-2 transition-all ${
                currentTab === 'students' 
                  ? 'border-blue-500 text-white' 
                  : 'border-transparent text-white/40 hover:text-white/80'
              }`}
            >
              Student Directory
            </button>
            <button
              onClick={() => setCurrentTab('forum')}
              className={`px-6 py-4 font-black text-xs uppercase tracking-widest border-b-2 transition-all ${
                currentTab === 'forum' 
                  ? 'border-blue-500 text-white' 
                  : 'border-transparent text-white/40 hover:text-white/80'
              }`}
            >
              Forum Moderation Line
            </button>
            <button
              onClick={() => setCurrentTab('feedback')}
              className={`px-6 py-4 font-black text-xs uppercase tracking-widest border-b-2 transition-all ${
                currentTab === 'feedback' 
                  ? 'border-blue-500 text-white' 
                  : 'border-transparent text-white/40 hover:text-white/80'
              }`}
            >
              Student Feedbacks
            </button>
            <button
              onClick={() => setCurrentTab('logs')}
              className={`px-6 py-4 font-black text-xs uppercase tracking-widest border-b-2 transition-all ${
                currentTab === 'logs' 
                  ? 'border-blue-500 text-white' 
                  : 'border-transparent text-white/40 hover:text-white/80'
              }`}
            >
              System Audit Logs
            </button>
          </div>

          <AnimatePresence mode="wait">
            {/* OVERVIEW PANEL */}
            {currentTab === 'overview' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10"
              >
                {/* Mood Charting visualizer */}
                <div className="lg:col-span-8 glass-card p-10 rounded-[2.5rem] border border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white tracking-tight">Active Mood Metrics</h3>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Aggregate mood patterns logged by students</p>
                    </div>
                    <TrendingUp className="text-blue-400" size={20} />
                  </div>

                  <div className="h-80 w-full pt-4">
                    {stats && stats.moodBreakdown.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.moodBreakdown}>
                          <XAxis 
                            dataKey="mood" 
                            stroke="#ffffff40" 
                            fontSize={11} 
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                            stroke="#ffffff40" 
                            fontSize={11} 
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: '#090d1f', 
                              borderColor: 'rgba(255,255,255,0.1)',
                              borderRadius: '16px',
                              color: '#fff'
                            }}
                          />
                          <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                            {stats.moodBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-white/20">
                        <Smile size={48} className="mb-2" />
                        <span className="text-sm">No moods registered in database yet.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Engagement Diagnostic card */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="glass-card p-10 rounded-[2.5rem] border border-white/5 space-y-6">
                    <h3 className="text-lg font-bold text-white tracking-tight">Community Health</h3>
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Diagnostic average tracking records</p>
                    
                    <div className="space-y-6 pt-4">
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <span className="text-sm font-semibold text-white/50">Average Zen Points</span>
                        <span className="text-lg font-black text-blue-400">{stats?.summary.avgPoints || 0} pts</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <span className="text-sm font-semibold text-white/50">Average Daily Streak</span>
                        <span className="text-lg font-black text-emerald-400">{stats?.summary.avgStreak || 0} days</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <span className="text-sm font-semibold text-white/50">Mood Logs Generated</span>
                        <span className="text-lg font-black text-purple-400">{stats?.summary.totalMoods || 0} counts</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white/50">Forum Interaction Rate</span>
                        <span className="text-lg font-black text-amber-400">
                          {stats?.summary.totalUsers 
                            ? (((stats?.summary.totalPosts || 0) + (stats?.summary.totalReplies || 0)) / stats?.summary.totalUsers).toFixed(1)
                            : 0} avg
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Dev Note atmospheric disclaimer */}
                  <div className="p-8 bg-blue-500/5 rounded-3xl border border-blue-500/15 flex gap-4 text-xs leading-relaxed text-blue-300">
                    <ShieldAlert size={18} className="shrink-0 text-blue-400 mt-0.5" />
                    <p className="font-medium">
                      <strong>Moderation Notice</strong>: Actions committed inside these administrative lists write modifications straight to the production SQlite datastore.
                    </p>
                  </div>
                </div>

                {/* Daily Active Users (DAU) Over last 30 days */}
                <div className="lg:col-span-12 glass-card p-10 rounded-[2.5rem] border border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white tracking-tight">Daily Active Users (DAU)</h3>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Unique active student touches tracked across all endpoints over the last 30 days</p>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 rounded-full text-[10px] font-black uppercase tracking-wider">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live Metrics
                    </div>
                  </div>

                  <div className="h-80 w-full pt-4">
                    {stats && stats.dailyActiveUsers && stats.dailyActiveUsers.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.dailyActiveUsers} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="dauGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff03" vertical={false} />
                          <XAxis 
                            dataKey="date" 
                            stroke="#ffffff30" 
                            fontSize={9} 
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => {
                              try {
                                const parts = value.split('-');
                                if (parts.length === 3) {
                                  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                }
                              } catch (e) {}
                              return value;
                            }}
                          />
                          <YAxis 
                            stroke="#ffffff30" 
                            fontSize={10} 
                            tickLine={false}
                            axisLine={false}
                            allowDecimals={false}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: '#090d1f', 
                              borderColor: 'rgba(255,255,255,0.1)',
                              borderRadius: '16px',
                              color: '#fff'
                            }}
                            labelFormatter={(label) => {
                              try {
                                const parts = label.split('-');
                                if (parts.length === 3) {
                                  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
                                  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                                }
                              } catch (e) {}
                              return label;
                            }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="users" 
                            name="Active Users"
                            stroke="#10b981" 
                            strokeWidth={2.5}
                            fillOpacity={1} 
                            fill="url(#dauGradient)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-white/20">
                        <Users size={48} className="mb-2" />
                        <span className="text-sm">No user sessions or events tracked over the past 30 days yet.</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STUDENTS DIRECTORY PANEL */}
            {currentTab === 'students' && (
              <motion.div
                key="tab-students"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8"
              >
                {/* Search Bar config */}
                <div className="flex items-center gap-4 bg-white/5 border border-white/5 px-6 py-4 rounded-2xl max-w-md">
                  <Search className="text-white/40" size={18} />
                  <input
                    type="text"
                    placeholder="Filter students by name or email address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent border-none text-white text-sm focus:outline-none w-full placeholder-white/20"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="text-white/40 hover:text-white">
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="glass-card rounded-[2.5rem] border border-white/5 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-white/5 border-b border-white/5 text-[10px] uppercase tracking-widest text-white/40 font-bold">
                          <th className="px-8 py-5">Register ID / Student Info</th>
                          <th className="px-6 py-5">Created On</th>
                          <th className="px-6 py-5 text-center">Current Streak</th>
                          <th className="px-6 py-5 text-center">Total Zen points</th>
                          <th className="px-8 py-5 text-right">Database Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredUsers.length > 0 ? (
                          filteredUsers.map((u) => (
                            <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-8 py-5 flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold">
                                  {(u.name?.[0] || 'U').toUpperCase()}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-white">{u.name || 'Anonymous Student'}</p>
                                  <p className="text-xs text-white/40">{u.email || 'No email'}</p>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-xs text-white/60">
                                {new Date(u.created_at).toLocaleDateString(undefined, {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </td>
                              <td className="px-6 py-5 text-center">
                                <span className="text-xs font-mono font-bold text-emerald-400 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/10">
                                  🔥 {u.streak_days} days
                                </span>
                              </td>
                              <td className="px-6 py-5 text-center font-mono font-black text-blue-400 text-sm">
                                {u.zen_points} pts
                              </td>
                              <td className="px-8 py-5 text-right space-x-3 whitespace-nowrap">
                                <button
                                  onClick={() => handleAddBonusPoints(u.id)}
                                  className="px-3.5 py-2 bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all inline-flex items-center gap-1.5"
                                  title="Add +500 Zen points bonus"
                                >
                                  <PlusCircle size={13} />
                                  Bonus +500
                                </button>
                                <button
                                  onClick={() => handleResetUserStats(u.id)}
                                  className="px-3.5 py-2 bg-white/5 hover:bg-yellow-600/20 text-white/50 hover:text-yellow-400 border border-white/5 hover:border-yellow-500/30 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all"
                                  title="Reset points and streak counters to 0"
                                >
                                  Reset
                                </button>
                                <button
                                  onClick={() => setDeleteUserConfirm(u.id)}
                                  className="p-2 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 rounded-xl transition-all inline-flex items-center justify-center"
                                  title="Delete User completely"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-8 py-16 text-center text-white/20">
                              <Users size={32} className="mx-auto mb-2" />
                              <span className="text-sm">No registered student matches search filters.</span>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* FORUM MODERATION PANEL */}
            {currentTab === 'forum' && (
              <motion.div
                key="tab-forum"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10"
              >
                {/* Forum Posts Moderation Stream */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">Active Posts Queue</h3>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Toggle and audit community threads</p>
                    </div>
                    <span className="px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/10 text-[10px] font-bold rounded-lg uppercase">
                      {posts.length} Posts
                    </span>
                  </div>

                  <div className="space-y-4 max-h-[40rem] overflow-y-auto pr-2 custom-scrollbar">
                    {posts.length > 0 ? (
                      posts.map((post) => (
                        <div key={post.id} className="glass-card p-6 rounded-2xl border border-white/5 space-y-4 relative overflow-hidden group">
                          {post.is_anonymous === 1 && (
                            <div className="absolute top-0 right-0 bg-yellow-500/10 border-b border-l border-yellow-500/20 text-yellow-500 px-3 py-1 text-[8.5px] font-black uppercase tracking-wider rounded-bl-xl">
                              Anonymous Enabled
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-white">{post.author_name}</span>
                              <span className="text-[10px] text-white/30">•</span>
                              <span className="text-[10px] font-mono text-white/40">{post.author_email}</span>
                            </div>
                            <p className="text-[10px] text-white/25">
                              Post Record id: #{post.id} • Posted On: {new Date(post.created_at).toLocaleString()}
                            </p>
                          </div>

                          <p className="text-sm text-white/80 leading-relaxed font-semibold">
                            "{post.content}"
                          </p>

                          <div className="flex items-center justify-between border-t border-white/5 pt-4">
                            <span className="text-[10px] font-black text-white/40 uppercase tracking-wider">
                              👥 {post.replies_count} Responses • ❤️ {post.likes_count} Likes
                            </span>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="px-3.5 py-1.5 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all gap-1.5 flex items-center"
                            >
                              <Trash2 size={11} />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-16 text-center text-white/10 glass-card rounded-2xl border border-white/5">
                        <MessageSquare size={32} className="mx-auto mb-2" />
                        <span className="text-sm">Forum timeline is empty.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Forum Answers Stream */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">Replies & Responses Queue</h3>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Sanitize individual follow-up answers</p>
                    </div>
                    <span className="px-3 py-1 bg-purple-500/10 text-purple-400 border border-purple-500/10 text-[10px] font-bold rounded-lg uppercase">
                      {replies.length} Replies
                    </span>
                  </div>

                  <div className="space-y-4 max-h-[40rem] overflow-y-auto pr-2 custom-scrollbar">
                    {replies.length > 0 ? (
                      replies.map((reply) => (
                        <div key={reply.id} className="glass-card p-6 rounded-2xl border border-white/5 space-y-4 relative overflow-hiddenGroup">
                          {reply.is_anonymous === 1 && (
                            <div className="absolute top-0 right-0 bg-yellow-500/10 border-b border-l border-yellow-500/20 text-yellow-500 px-3 py-1 text-[8.5px] font-black uppercase tracking-wider rounded-bl-xl">
                              Anonymous Enabled
                            </div>
                          )}

                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-white">{reply.author_name}</span>
                              <span className="text-[10px] text-white/30">•</span>
                              <span className="text-[10px] font-mono text-white/40">{reply.author_email}</span>
                            </div>
                            <div className="p-3 bg-white/5 rounded-xl border border-white/5 mt-2">
                              <p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">Parent Post Reply context:</p>
                              <p className="text-xs text-white/40 truncate mt-1">"{reply.parent_post_content}"</p>
                            </div>
                          </div>

                          <div className="pl-4 border-l border-white/10 space-y-2">
                            <p className="text-[10px] text-white/25">
                              Reply ID: #{reply.id} • Date Logged: {new Date(reply.created_at).toLocaleString()}
                            </p>
                            <p className="text-sm text-white/85 leading-relaxed">
                              "{reply.content}"
                            </p>
                          </div>

                          <div className="flex justify-end pt-2 border-t border-white/5">
                            <button
                              onClick={() => handleDeleteReply(reply.id)}
                              className="px-3.5 py-1.5 bg-red-600/10 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all gap-1.5 flex items-center"
                            >
                              <Trash2 size={11} />
                              Delete Reply
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-16 text-center text-white/10 glass-card rounded-2xl border border-white/5">
                        <MessageCircle size={32} className="mx-auto mb-2" />
                        <span className="text-sm">No response replies found.</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STUDENT FEEDBACK PANEL */}
            {currentTab === 'feedback' && (
              <motion.div
                key="tab-feedback"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-8"
              >
                {/* Feedback Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="glass-card p-6 rounded-3xl border border-white/5 bg-gradient-to-br from-blue-500/5 to-transparent flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest font-black">Average System Rating</p>
                      <p className="text-3xl font-black text-white mt-1">
                        {stats?.feedbacks && stats.feedbacks.length > 0
                          ? (stats.feedbacks.reduce((sum, f) => sum + f.rating, 0) / stats.feedbacks.length).toFixed(1)
                          : '0.0'} / 5
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                      <Star className="fill-yellow-400" size={24} />
                    </div>
                  </div>

                  <div className="glass-card p-6 rounded-3xl border border-white/5 bg-gradient-to-br from-emerald-500/5 to-transparent flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest font-black">Total Submissions</p>
                      <p className="text-3xl font-black text-white mt-1">{stats?.feedbacks?.length || 0} reviews</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <MessageSquare size={24} />
                    </div>
                  </div>

                  <div className="glass-card p-6 rounded-3xl border border-white/5 bg-gradient-to-br from-purple-500/5 to-transparent flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest font-black">High Satisfaction (4-5★)</p>
                      <p className="text-3xl font-black text-white mt-1">
                        {stats?.feedbacks
                          ? stats.feedbacks.filter(f => f.rating >= 4).length
                          : 0} reviews
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                      <Zap size={24} />
                    </div>
                  </div>
                </div>

                {/* Feedback Stream Card Container */}
                <div className="glass-card p-10 rounded-[2.5rem] border border-white/5 space-y-8">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/5 pb-6 gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-white tracking-tight">Active Student Reviews & Feedback</h3>
                      <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-1">Review feedback, feature wishes, and ratings submitted by users</p>
                    </div>
                    <div className="text-[10px] uppercase font-bold text-white/40">
                      Sorted by most recent
                    </div>
                  </div>

                  <div className="space-y-4">
                    {stats?.feedbacks && stats.feedbacks.length > 0 ? (
                      stats.feedbacks.map((f) => {
                        const isVerified = !!f.user_id;
                        const ratingLabel = f.rating >= 4 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' :
                                            f.rating >= 3 ? 'bg-blue-500/10 text-blue-400 border border-blue-500/10' :
                                            'bg-amber-500/10 text-amber-400 border border-amber-500/10';

                        return (
                          <div
                            key={f.id}
                            className="p-6 rounded-3xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all flex flex-col md:flex-row md:items-start justify-between gap-6"
                          >
                            <div className="space-y-3 flex-1">
                              {/* Metadata Line */}
                              <div className="flex flex-wrap items-center gap-3">
                                <span className={`px-2.5 py-1 rounded-md text-[9px] font-bold tracking-wider uppercase inline-block ${ratingLabel}`}>
                                  {f.category}
                                </span>
                                <div className="flex items-center gap-1">
                                  {[1,2,3,4,5].map((star) => (
                                    <Star
                                      key={star}
                                      size={12}
                                      className={star <= f.rating ? "text-yellow-400 fill-yellow-400" : "text-white/10"}
                                    />
                                  ))}
                                </div>
                                <span className="text-[10px] text-white/30">•</span>
                                <span className="text-[10px] text-white/40">{new Date(f.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                              </div>

                              {/* Comment Box */}
                              <p className="text-sm text-white/80 leading-relaxed font-semibold">
                                "{f.comment}"
                              </p>

                              {/* Author Card line */}
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="text-white/40">Submitted by:</span>
                                <span className="font-extrabold text-white">{f.name || f.user_name || 'Anonymous Student'}</span>
                                <span className="text-white/20">({f.email || f.user_email || 'anonymous-session'})</span>
                                {isVerified ? (
                                  <span className="ml-1 px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded-md text-[8px] font-black uppercase tracking-widest border border-blue-500/10">
                                    Verified Student
                                  </span>
                                ) : (
                                  <span className="ml-1 px-1.5 py-0.5 bg-white/5 text-white/40 rounded-md text-[8px] font-black uppercase tracking-widest border border-white/5">
                                    Guest User
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Actions area */}
                            <button
                              onClick={() => handleDeleteFeedback(f.id)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/30 text-red-400 hover:text-red-300 rounded-xl transition-all font-bold text-xs flex items-center gap-2 self-start md:self-center"
                            >
                              Redact Feedback
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="py-20 text-center text-white/15 glass-card rounded-[2rem] border border-white/5">
                        <MessageSquare size={48} className="mx-auto mb-3 opacity-30 animate-pulse" />
                        <h4 className="text-base font-bold text-white">No custom student feedbacks found.</h4>
                        <p className="text-sm text-white/35 max-w-sm mx-auto mt-1">Your students have not submitted platform reviews via Help Desk Support page yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* AUDIT LOGS PANEL */}
            {currentTab === 'logs' && (
              <motion.div
                key="tab-logs"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="glass-card p-10 rounded-[2.5rem] border border-white/5 space-y-8"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-white/5 pb-6 gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-white tracking-tight">System Audit & Accountability Logs</h3>
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-1">Real-time ledger of administration events and operations</p>
                  </div>
                  <div className="px-4 py-2 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping" />
                    Live Audit Stream
                  </div>
                </div>

                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {stats?.logs && stats.logs.length > 0 ? (
                    stats.logs.map((log) => {
                      const isDelete = log.action.startsWith('DELETE');
                      const isReset = log.action.includes('RESET');
                      const isPoint = log.action.includes('POINTS');

                      return (
                        <div 
                          key={log.id} 
                          className="p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-4">
                            <span className={`mt-0.5 px-2.5 py-1 rounded-md text-[9px] font-bold tracking-wider uppercase inline-block ${
                              isDelete 
                                ? 'bg-red-500/10 text-red-400 border border-red-500/10' 
                                : isReset 
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10'
                                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                            }`}>
                              {log.action}
                            </span>
                            <div className="space-y-1">
                              <p className="text-sm text-white/80 leading-relaxed font-semibold">
                                {log.details}
                              </p>
                              <div className="text-[10px] text-white/30 font-mono">
                                Action ID: #{log.id}
                              </div>
                            </div>
                          </div>
                          
                          <div className="text-xs text-white/40 whitespace-nowrap bg-white/[0.01] px-3 py-1.5 rounded-xl border border-white/[0.03] text-right font-mono self-end md:self-center">
                            {new Date(log.created_at).toLocaleString()}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-24 text-center rounded-[2rem] bg-white/[0.01] border border-white/[0.03] text-white/20">
                      <ShieldAlert size={40} className="mx-auto mb-3 text-white/10" />
                      <p className="text-sm font-semibold">No audit logs recorded yet.</p>
                      <p className="text-xs text-white/40 mt-1">Actions like resetting stats or deleting users will show up here immediately.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Extreme User Deletion Warning Modal */}
      <AnimatePresence>
        {deleteUserConfirm !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteUserConfirm(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-[#020617] border border-red-500/20 rounded-[2.5rem] p-10 overflow-hidden shadow-2xl z-10 space-y-6"
            >
              <div className="flex items-center gap-4 text-red-500">
                <div className="w-12 h-12 bg-red-500/15 rounded-2xl flex items-center justify-center text-red-500 border border-red-500/20">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Deregister Student</h3>
                  <p className="text-[10px] text-red-400/80 uppercase tracking-widest font-bold">Relational Destructive purge</p>
                </div>
              </div>

              <div className="p-5 bg-white/5 rounded-2xl border border-white/5 text-sm space-y-2 text-white/70">
                <p><strong>Purge Target</strong>: User ID: #{deleteUserConfirm}</p>
                <p className="text-xs text-white/40 leading-relaxed">
                  Deleting this user has relational cascade consequences. It will purge their mood logs, study plans, points tracking history, rewards, and all discussion posts + replies. This action is irreversible.
                </p>
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <button
                  onClick={() => handleDeleteUserComplete(deleteUserConfirm)}
                  className="w-full px-6 py-4.5 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-wider text-xs rounded-2xl transition-all shadow-xl shadow-red-600/10 animate-pulse"
                >
                  Confirm Absolute Purge
                </button>
                <button
                  onClick={() => setDeleteUserConfirm(null)}
                  className="w-full px-6 py-4 bg-white/5 hover:bg-white/10 border border-white/15 text-white/50 hover:text-white font-black uppercase tracking-wider text-xs rounded-2xl transition-all"
                >
                  Cancel Action
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
