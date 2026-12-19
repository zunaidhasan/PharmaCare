import React, { useState } from "react";
import { LogOut, Menu, X, Home } from "lucide-react";
import { AuthUser } from "../types";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

interface WorkspaceShellProps {
  user: AuthUser;
  workspaceLabel: string;
  navItems: NavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  onSignOut: () => void;
  onBackHome: () => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export default function WorkspaceShell({
  user,
  workspaceLabel,
  navItems,
  activeNav,
  onSelectNav,
  onSignOut,
  onBackHome,
  headerAction,
  children,
}: WorkspaceShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const currentItem = navItems.find((n) => n.id === activeNav);

  const renderSidebarContent = (onAfterSelect?: () => void) => (
    <div className="h-full flex flex-col bg-white border-r border-[#DCE4E8]">
      {/* Brand mark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#DCE4E8] shrink-0">
        <button
          type="button"
          onClick={onBackHome}
          className="text-left cursor-pointer group"
        >
          <span className="text-base font-bold tracking-tight text-[#0F1F24] block leading-none font-[var(--font-display)] group-hover:text-[#0D6E64] transition-colors">
            PharmaCare
          </span>
          <span className="text-[11px] text-[#5C7077] block mt-1">
            by ZH Labs
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#5C7077] hover:bg-[#F1F5F7] cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation links */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 pb-2 text-[11px] font-medium text-[#5C7077]">
          {workspaceLabel}
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeNav;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                onAfterSelect?.();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                active
                  ? "bg-[#EDF6F5] text-[#0D6E64]"
                  : "text-[#33474E] hover:bg-[#F4F7F8] hover:text-[#0F1F24]"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === "number" && item.count > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    active ? "text-[#0D6E64]" : "text-[#5C7077]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Account & Sign Out footer */}
      <div className="p-4 border-t border-[#DCE4E8] space-y-3 shrink-0">
        <div className="px-2">
          <p className="text-sm font-semibold text-[#0F1F24] truncate">{user.name}</p>
          <p className="text-xs text-[#5C7077] truncate">
            {user.role} · {user.email}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onBackHome}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#33474E] hover:bg-[#F4F7F8] hover:text-[#0F1F24] rounded-lg transition-colors cursor-pointer"
          >
            <Home className="h-3.5 w-3.5" />
            <span>View landing page</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FA] text-[#0F1F24] flex">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-62 shrink-0 sticky top-0 h-screen print:hidden">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-[#091315]/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {renderSidebarContent(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual top header bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE4E8] px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#33474E] hover:bg-[#F1F5F7] cursor-pointer shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#5C7077] hidden sm:inline whitespace-nowrap">
                {workspaceLabel}
              </span>
              <span className="text-[#9AAAB4] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0F1F24] truncate">
                {currentItem?.label || "Overview"}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-[#DCE4E8] bg-white/60 text-xs text-[#5C7077] flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:hidden">
          <span>PharmaCare Pharmacy Management System</span>
          <span>A product of ZH Labs</span>
        </footer>
      </div>
    </div>
  );
}
