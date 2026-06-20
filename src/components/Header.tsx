import React from "react";
import { motion } from "motion/react";
import { Shield, User, ClipboardList, Activity, RefreshCw } from "lucide-react";
import { Role } from "../types";

interface HeaderProps {
  currentRole: Role;
  setRole: (role: Role) => void;
  onReset: () => void;
  isSyncing: boolean;
}

export default function Header({ currentRole, setRole, onReset, isSyncing }: HeaderProps) {
  const roles = [
    { id: Role.Admin, label: "Admin Console", icon: Shield, color: "text-rose-500 bg-rose-50 border-rose-200" },
    { id: Role.Staff, label: "Staff Portal", icon: ClipboardList, color: "text-amber-600 bg-amber-50 border-amber-200" },
    { id: Role.Customer, label: "Customer Shop", icon: User, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0f172a]/50 backdrop-blur-xl border-b border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.3)] px-4 py-3 md:px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Branding */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-blue-500 to-purple-500 text-white rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center">
              <Activity className="h-6 w-6 stroke-[2.5]" id="brand-logo" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                PharmaCare Central
              </h1>
              <p className="text-xs text-slate-400 font-medium">Smart Rx &amp; Inventory Control</p>
            </div>
          </div>
          
          <button 
            type="button"
            onClick={onReset}
            disabled={isSyncing}
            className="md:hidden p-2 text-slate-400 hover:text-rose-400 hover:bg-white/5 rounded-lg transition-colors flex items-center gap-1 text-xs"
            title="Reset Database to Seed"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Roles Selector & Quick Controls */}
        <div className="flex items-center flex-wrap gap-3">
          
          {/* Label */}
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase hidden lg:inline">
            Active Workspace:
          </span>

          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 grow md:grow-0">
            {roles.map((r) => {
              const Icon = r.icon;
              const isActive = currentRole === r.id;
              
              return (
                <button
                  key={r.id}
                  id={`role-btn-${r.id.toLowerCase()}`}
                  onClick={() => setRole(r.id)}
                  className={`relative flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer grow select-none z-10 ${
                    isActive 
                      ? "text-white" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-role"
                      className="absolute inset-0 bg-white/10 rounded-lg -z-10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] border border-white/15 backdrop-blur-md"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                  <Icon className="h-3.5 w-3.5 stroke-[2]" />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sync Trigger */}
          <button
            type="button"
            id="reset-db-btn"
            onClick={onReset}
            disabled={isSyncing}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-rose-500/20 hover:text-rose-250 border border-white/10 hover:border-rose-500/20 rounded-xl transition-all duration-200 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Seed DB</span>
          </button>
        </div>

      </div>
    </header>
  );
}
