import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useUiStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { 
  LayoutDashboard, ShieldAlert, ListFilter, BarChart3, 
  Cpu, Settings, BookOpen, ChevronLeft, ChevronRight, LogOut 
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { sidebarOpen, toggleSidebar, theme } = useUiStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['admin', 'moderator', 'researcher', 'community_member'] },
    { name: 'Report Threat', path: '/report', icon: ShieldAlert, roles: ['admin', 'moderator', 'researcher', 'community_member'] },
    { name: 'Threat Feed', path: '/feed', icon: ListFilter, roles: ['admin', 'moderator', 'researcher', 'community_member'] },
    { name: 'Analytics', path: '/analytics', icon: BarChart3, roles: ['admin', 'moderator', 'researcher', 'community_member'] },
    { name: 'ML Sandbox', path: '/ml', icon: Cpu, roles: ['admin', 'moderator', 'researcher', 'community_member'] },
    { name: 'Knowledge Center', path: '/knowledge', icon: BookOpen, roles: ['admin', 'moderator', 'researcher', 'community_member', 'guest'] },
    { name: 'Admin Panel', path: '/admin', icon: Settings, roles: ['admin', 'moderator'] },
  ];

  // Filter links by user role
  const allowedNavItems = navItems.filter(item => {
    if (!user) return item.name === 'Knowledge Center';
    return item.roles.includes(user.role);
  });

  return (
    <aside 
      className={`glass h-screen fixed left-0 top-0 z-40 border-r border-slate-800/40 text-slate-100 transition-all duration-300 flex flex-col justify-between
        ${sidebarOpen ? 'w-64' : 'w-20'}
      `}
    >
      {/* Header Logotype */}
      <div>
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/40">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20 shrink-0">
              <span className="font-extrabold text-white text-lg">CS</span>
            </div>
            {sidebarOpen && (
              <span className="font-bold tracking-wider bg-gradient-to-r from-white via-slate-200 to-purple-400 bg-clip-text text-transparent truncate text-base">
                CyberSentinel
              </span>
            )}
          </div>
          <button 
            onClick={toggleSidebar} 
            className="p-1.5 rounded-lg hover:bg-slate-800/40 text-slate-400 hover:text-white transition-colors"
          >
            {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="mt-6 px-3 space-y-1.5 flex-1">
          {allowedNavItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group
                ${isActive 
                  ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/10 border-l-4 border-purple-500 text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20 border-l-4 border-transparent'
                }
              `}
            >
              <item.icon 
                size={20} 
                className="shrink-0 transition-transform duration-200 group-hover:scale-105" 
              />
              {sidebarOpen && <span className="truncate">{item.name}</span>}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer Profile & Logout */}
      {user && (
        <div className="p-4 border-t border-slate-800/40 space-y-3">
          {sidebarOpen && (
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-semibold text-purple-400 border border-slate-700/60 shadow-inner">
                {user.username.substring(0, 2).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold truncate text-slate-100">{user.username}</p>
                <p className="text-xs text-purple-400 capitalize truncate tracking-wide">{user.role.replace('_', ' ')}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-all duration-200
              ${sidebarOpen ? 'justify-start' : 'justify-center'}
            `}
            title="Log Out"
          >
            <LogOut size={20} className="shrink-0" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      )}
    </aside>
  );
};
