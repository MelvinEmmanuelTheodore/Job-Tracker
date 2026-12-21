import React, { useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Globe2,
  LayoutDashboard,
  Menu,
  Plus,
  Radar,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type { CollectionMetadata, PageId } from '../types/index.ts';
import { formatDateTime } from '../utils/format.ts';

interface AppLayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  metadata: CollectionMetadata | null;
  counts: {
    discover: number;
    saved: number;
    applications: number;
    followUpsDue: number;
  };
  onOpenManualJob: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Jobs', icon: Search },
  { id: 'saved', label: 'Saved Jobs', icon: Bookmark },
  { id: 'applications', label: 'Applications', icon: Briefcase },
  { id: 'countries', label: 'Country Intelligence', icon: Globe2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppLayout({
  currentPage,
  onNavigate,
  metadata,
  counts,
  onOpenManualJob,
  children,
}: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderBadge = (id: PageId) => {
    if (id === 'discover' && counts.discover > 0) {
      return <span className="ml-auto rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">{counts.discover}</span>;
    }
    if (id === 'saved' && counts.saved > 0) {
      return <span className="ml-auto rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">{counts.saved}</span>;
    }
    if (id === 'applications' && counts.applications > 0) {
      return (
        <span className={`ml-auto rounded px-1.5 py-0.5 font-mono text-[11px] ${counts.followUpsDue > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300'}`}>
          {counts.applications}
        </span>
      );
    }
    return null;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-4 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
          <Radar className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold tracking-tight text-slate-50">
            Job Radar
          </div>
          <div className="truncate text-[11px] text-slate-400">Global Engineering</div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-surface-800 hover:text-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'border border-sky-500/30 bg-sky-500/10 text-sky-300'
                  : 'border border-transparent text-slate-300 hover:bg-surface-850 hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {renderBadge(item.id)}
            </button>
          );
        })}
      </nav>

      {/* Collection status footer */}
      <div className="border-t border-slate-800/80 p-3.5 text-xs">
        <div className="rounded-lg border border-slate-800 bg-surface-950/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-300">Feed Status</span>
            <span
              className={`h-2 w-2 rounded-full ${
                metadata?.lastSuccessfulAt
                  ? metadata.failedSourcesCount > 0
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                  : 'bg-slate-500'
              }`}
            />
          </div>
          <div className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            {metadata?.lastSuccessfulAt ? (
              <>
                Updated: <span className="text-slate-200">{formatDateTime(metadata.lastSuccessfulAt)}</span>
                {metadata.failedSourcesCount > 0 && (
                  <div className="mt-1 text-amber-300">
                    {metadata.failedSourcesCount} source{metadata.failedSourcesCount > 1 ? 's' : ''} had errors
                  </div>
                )}
              </>
            ) : (
              'No successful automated collection recorded yet.'
            )}
          </div>
        </div>
        <div className="mt-2.5 px-1 text-[10px] text-slate-500">
          Tracking data stored in this browser (localStorage). Export regularly.
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-surface-900 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] border-r border-slate-800 bg-surface-900 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-800/80 bg-surface-950/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 bg-surface-900 p-2 text-slate-300 hover:bg-surface-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-50 sm:text-lg">
                {NAV_ITEMS.find((n) => n.id === currentPage)?.label ?? 'Global Engineering Job Radar'}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {metadata?.containsSampleData && (
              <span className="hidden rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-300 sm:inline-flex">
                Contains sample data
              </span>
            )}
            <button type="button" onClick={onOpenManualJob} className="btn-primary text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Manual Job</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

