/**
 * AppLayout.jsx — main application shell
 * Collapsible sidebar + top bar + content area
 */
import React, { useState } from 'react';
import {
  ShieldCheck, LayoutDashboard, Plus, Clock, BookmarkCheck,
  Image, Database, BarChart2, Settings, HelpCircle,
  ChevronLeft, ChevronRight, Sun, Moon, Wifi, WifiOff,
  Menu, X, ExternalLink, ScanSearch,
} from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { SectionLabel, Divider } from './ui';

const NAV = {
  WORKSPACE: [
    { id: 'dashboard',   label: 'Overview',              icon: LayoutDashboard },
    { id: 'investigate', label: 'New Investigation',     icon: Plus },
    { id: 'history',     label: 'Investigation History', icon: Clock },
    { id: 'saved',       label: 'Saved Reports',         icon: BookmarkCheck },
  ],
  INTELLIGENCE: [
    { id: 'reverse-image', label: 'Reverse Image Search', icon: ScanSearch },
    { id: 'forensics',     label: 'Image Forensics',      icon: Image },
    { id: 'evidence',      label: 'Evidence Explorer',    icon: Database },
    { id: 'benchmarks',    label: 'Analytics',            icon: BarChart2 },
  ],
  GENERAL: [
    { id: 'settings',    label: 'Settings',              icon: Settings },
    { id: 'help',        label: 'Help & Support',         icon: HelpCircle },
  ],
};

function NavItem({ item, active, collapsed, onClick }) {
  const Icon = item.icon;
  return (
    <button
      onClick={() => onClick(item.id)}
      data-tooltip={collapsed ? item.label : undefined}
      className={`tl-nav-item ${active ? 'active' : ''}`}
      style={{
        width: '100%',
        justifyContent: collapsed ? 'center' : 'flex-start',
        padding: collapsed ? '9px' : '7px 10px',
        position: 'relative',
      }}
    >
      <Icon size={16} style={{ flexShrink: 0 }} />
      {!collapsed && <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>}
      {item.id === 'investigate' && !collapsed && (
        <span style={{
          marginLeft: 'auto',
          width: 18, height: 18, borderRadius: '50%',
          background: 'var(--color-blue)', color: 'white',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700, flexShrink: 0,
        }}>+</span>
      )}
    </button>
  );
}

export default function AppLayout({ activeView, onViewChange, apiStatus, children }) {
  const { theme, toggle } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarWidth = collapsed ? 56 : 220;

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div style={{
        height: 56, display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between',
        padding: collapsed ? '0 8px' : '0 12px 0 16px',
        borderBottom: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 7,
              background: 'var(--color-blue)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(37,99,166,0.3)',
            }}>
              <ShieldCheck size={14} color="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              TruthLens
            </span>
          </div>
        )}
        {collapsed && (
          <div style={{ width: 26, height: 26, borderRadius: 7, background: 'var(--color-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={14} color="white" />
          </div>
        )}
        {!collapsed && (
          <button onClick={() => setCollapsed(true)} className="btn-ghost" style={{ padding: 5 }}>
            <ChevronLeft size={15} />
          </button>
        )}
      </div>

      {/* Nav items */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {Object.entries(NAV).map(([section, items], si) => (
          <div key={section}>
            {si > 0 && <div style={{ margin: '6px 0' }}><Divider /></div>}
            {!collapsed && <SectionLabel>{section}</SectionLabel>}
            {collapsed && si > 0 && <div style={{ height: 8 }} />}
            {items.map(item => (
              <NavItem
                key={item.id}
                item={item}
                active={activeView === item.id}
                collapsed={collapsed}
                onClick={(id) => { onViewChange(id); setMobileOpen(false); }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Bottom: status + collapse */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
        {!collapsed && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
            borderRadius: 8, background: 'var(--bg-primary)', border: '1px solid var(--border-default)',
            marginBottom: 8,
          }}>
            <div className={`status-dot ${apiStatus === 'online' ? 'online' : 'offline'}`} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1 }}>
              API {apiStatus === 'online' ? 'Online' : 'Offline'}
            </span>
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              :8000
            </span>
          </div>
        )}
        {collapsed && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            <div className={`status-dot ${apiStatus === 'online' ? 'online' : 'offline'}`} />
          </div>
        )}
        {collapsed && (
          <button onClick={() => setCollapsed(false)} className="btn-ghost"
            style={{ width: '100%', justifyContent: 'center', padding: '8px' }}>
            <ChevronRight size={15} />
          </button>
        )}
      </div>
    </>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-primary)' }}>

      {/* Desktop Sidebar */}
      <aside
        className="tl-sidebar hide-mobile"
        style={{ width: sidebarWidth, transition: 'width 0.2s ease', overflow: 'hidden' }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex' }}
          onClick={() => setMobileOpen(false)}
        >
          <div style={{ width: 220 }} className="tl-sidebar" onClick={e => e.stopPropagation()}>
            <SidebarContent />
          </div>
          <div style={{ flex: 1, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }} />
        </div>
      )}

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Top bar */}
        <header style={{
          height: 56, flexShrink: 0,
          borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-primary)',
          display: 'flex', alignItems: 'center', padding: '0 20px', gap: 12,
        }}>
          {/* Mobile menu toggle */}
          <button
            className="btn-ghost"
            style={{ display: 'none', padding: 7 }}
            onClick={() => setMobileOpen(!mobileOpen)}
            id="mobile-menu-btn"
          >
            <Menu size={18} />
          </button>

          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              {activeView === 'dashboard'   ? 'Overview'               :
               activeView === 'investigate' ? 'New Investigation'      :
               activeView === 'history'     ? 'Investigation History'  :
               activeView === 'saved'       ? 'Saved Reports'          :
               activeView === 'forensics'   ? 'Image Forensics'        :
               activeView === 'evidence'    ? 'Evidence Explorer'      :
               activeView === 'benchmarks'  ? 'Analytics'              :
               activeView === 'settings'    ? 'Settings'               :
               'Help & Support'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={toggle} className="btn-ghost" style={{ padding: 7 }}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <a
              href="https://github.com/rishabbhhra/Truthlens"
              target="_blank" rel="noopener noreferrer"
              className="btn-ghost"
              style={{ fontSize: 12, padding: '6px 10px' }}
            >
              GitHub <ExternalLink size={12} />
            </a>

            {/* Avatar */}
            <div style={{
              width: 30, height: 30, borderRadius: '50%',
              background: 'var(--color-blue)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: 'white', letterSpacing: '-0.02em',
              cursor: 'pointer',
            }}>
              RR
            </div>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
