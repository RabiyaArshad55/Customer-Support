import React from 'react';
import { ChefHat, Sparkles, MessageSquare, RefreshCw, ShieldCheck, LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  activeTab: 'chat' | 'admin' | 'database' | 'python';
  setActiveTab: (tab: 'chat' | 'admin' | 'database' | 'python') => void;
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
  users: User[];
  onOpenAuth: () => void;
  onLogout: () => void;
  onResetDb: () => void;
  isResetting: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  setCurrentUser,
  users,
  onOpenAuth,
  onLogout,
  onResetDb,
  isResetting,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Status */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-tr from-indigo-700 to-indigo-500 rounded-2xl shadow-sm text-white">
              <ChefHat className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">Customer Support Agent</h1>
                <span className="px-2.5 py-0.5 text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-indigo-500" /> AI Support
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                24/7 Intelligent AI Customer Support Portal
              </p>
            </div>
          </div>

          {/* Navigation Tabs (Only show for Admin role, or show clean Chat tab for Customer) */}
          {currentUser && currentUser.role === 'admin' ? (
            <nav className="flex items-center space-x-1 sm:space-x-1.5">
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center space-x-1.5 ${
                  activeTab === 'admin'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </button>

              <button
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center space-x-1.5 ${
                  activeTab === 'chat'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Customer Chat</span>
              </button>
            </nav>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> AI Customer Assistant
              </span>
            </div>
          )}

          {/* User Account Bar */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {currentUser ? (
              <>
                <div className="hidden lg:flex flex-col text-right">
                  <div className="flex items-center justify-end gap-1">
                    {currentUser.role === 'admin' ? (
                      <span className="px-1.5 py-0.2 bg-indigo-100 text-indigo-800 text-[9px] font-extrabold rounded uppercase">
                        Admin
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-extrabold rounded uppercase">
                        Customer
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-800 font-bold truncate max-w-[130px]">
                    {currentUser.name}
                  </span>
                </div>

                {users.length > 1 && (
                  <select
                    value={currentUser.id}
                    onChange={(e) => {
                      const selected = users.find((u) => u.id === e.target.value);
                      if (selected) setCurrentUser(selected);
                    }}
                    className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role === 'admin' ? 'Admin' : 'Customer'})
                      </option>
                    ))}
                  </select>
                )}

                <button
                  onClick={onLogout}
                  title="Sign Out of Account"
                  className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors border border-rose-200 shadow-2xs flex items-center gap-1 text-xs font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In / Sign Up</span>
              </button>
            )}

            <button
              onClick={onResetDb}
              disabled={isResetting}
              title="Reset System Database"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 shadow-2xs"
            >
              <RefreshCw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

