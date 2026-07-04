import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Shield, Mail, Lock, User, Eye, EyeOff, AlertTriangle, ShieldCheck } from 'lucide-react';

export const Register: React.FC = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'community_member' | 'researcher'>('community_member');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const { register, error, loading, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!username || !email || !password || !confirmPassword) return;

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    try {
      await register({ username, email, password, role });
      navigate('/');
    } catch (err) {
      // Handled in store
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/10 via-slate-950 to-slate-950 pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="relative glass border border-slate-800 bg-slate-900/80 rounded-3xl max-w-md w-full p-8 shadow-2xl shadow-black/80 space-y-5">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
            <ShieldCheck size={24} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-2">Initialize Terminal</h2>
          <p className="text-xs text-slate-400">Join the community-powered threat intelligence platform</p>
        </div>

        {/* Error Alert */}
        {(error || localError) && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl border border-red-500/20 bg-red-500/5 text-red-400 text-xs text-left">
            <AlertTriangle size={16} className="shrink-0" />
            <div>
              <p className="font-semibold">Terminal Creation Failed</p>
              <p className="opacity-90 mt-0.5">{error || localError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
          {/* Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Operator Call Sign</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <User size={16} />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="Agent_Sentinel_01"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-sm text-slate-200"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Node</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Mail size={16} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="sentinel@gmail.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-sm text-slate-200"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Terminal Access PIN</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Lock size={16} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-sm text-slate-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Confirm Access PIN</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Lock size={16} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setLocalError(null);
                  clearError();
                }}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 text-sm text-slate-200"
              />
            </div>
          </div>

          {/* Role selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Terminal Class</label>
            <div className="grid grid-cols-2 gap-3">
              <label 
                className={`flex flex-col items-center gap-2 p-3 rounded-xl border cursor-pointer text-center select-none transition-all duration-300
                  ${role === 'community_member' 
                    ? 'border-purple-500 bg-purple-500/5 text-purple-200' 
                    : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900 text-slate-400'}
                `}
              >
                <input
                  type="radio"
                  name="role"
                  value="community_member"
                  checked={role === 'community_member'}
                  onChange={() => setRole('community_member')}
                  className="hidden"
                />
                <span className="text-xs font-bold">Community Member</span>
                <span className="text-[10px] opacity-75">Reports incident data</span>
              </label>

              <label 
                className={`flex flex-col items-center gap-2 p-3 rounded-xl border cursor-pointer text-center select-none transition-all duration-300
                  ${role === 'researcher' 
                    ? 'border-purple-500 bg-purple-500/5 text-purple-200' 
                    : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900 text-slate-400'}
                `}
              >
                <input
                  type="radio"
                  name="role"
                  value="researcher"
                  checked={role === 'researcher'}
                  onChange={() => setRole('researcher')}
                  className="hidden"
                />
                <span className="text-xs font-bold">Cyber Researcher</span>
                <span className="text-[10px] opacity-75">Detailed analysis logs</span>
              </label>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl font-semibold text-xs tracking-wider uppercase bg-gradient-to-r from-purple-600 to-indigo-500 text-white shadow-lg shadow-purple-500/10 hover:opacity-95 disabled:opacity-50 transition-all duration-300 cursor-pointer text-center mt-2"
          >
            {loading ? 'Initializing Interface...' : 'Provision Node'}
          </button>
        </form>

        <p className="text-xs text-slate-500 text-center">
          Already registered?{' '}
          <Link to="/login" className="text-purple-400 hover:text-purple-300 font-semibold">
            Authorize terminal
          </Link>
        </p>
      </div>
    </div>
  );
};
