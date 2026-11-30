/**
 * ui.jsx — reusable primitive UI components
 * VerdictBadge, ConfidenceIndicator, StatCard, EmptyState,
 * LoadingSkeleton, ErrorState, Toast
 */
import React from 'react';
import {
  AlertOctagon, AlertTriangle, CheckCircle2, HelpCircle,
  TrendingUp, TrendingDown, Minus, AlertCircle, Inbox
} from 'lucide-react';

/* ─── VerdictBadge ─────────────────────────────────────── */
const VERDICT_MAP = {
  false:    { cls: 'badge-false',   Icon: AlertOctagon,  label: 'False' },
  mislead:  { cls: 'badge-mislead', Icon: AlertTriangle, label: 'Misleading' },
  true:     { cls: 'badge-true',    Icon: CheckCircle2,  label: 'Verified' },
  unknown:  { cls: 'badge-unknown', Icon: HelpCircle,    label: 'Unverifiable' },
};

export function getVerdictKey(verdict) {
  const v = (verdict || '').toLowerCase();
  if (v.includes('false') || v.includes('fabricated')) return 'false';
  if (v.includes('mislead') || v.includes('context'))  return 'mislead';
  if (v.includes('true') || v.includes('verified'))    return 'true';
  return 'unknown';
}

export function VerdictBadge({ verdict, size = 'md' }) {
  const key = getVerdictKey(verdict);
  const { cls, Icon, label } = VERDICT_MAP[key];
  const iconSize = size === 'sm' ? 11 : size === 'lg' ? 16 : 13;
  return (
    <span className={`badge ${cls}`} aria-label={`Verdict: ${label}`}>
      <Icon size={iconSize} />
      {verdict || label}
    </span>
  );
}

/* ─── ConfidenceIndicator ──────────────────────────────── */
export function ConfidenceIndicator({ value, size = 48 }) {
  const pct = Math.round((value || 0) * 100);
  const r = (size / 2) - 4;
  const circumference = 2 * Math.PI * r;
  const filled = (pct / 100) * circumference;
  const color = pct >= 70 ? 'var(--color-green)' : pct >= 45 ? 'var(--color-amber)' : 'var(--color-red)';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r}
          stroke="var(--border-default)" strokeWidth="3" fill="none" />
        <circle cx={size/2} cy={size/2} r={r}
          stroke={color} strokeWidth="3" fill="none"
          strokeDasharray={`${filled.toFixed(1)} ${circumference.toFixed(1)}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s cubic-bezier(0.22,0.68,0,1.1)' }}
        />
      </svg>
      <span style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size > 40 ? 13 : 10, fontWeight: 700,
        fontFamily: 'var(--font-mono)',
        color: 'var(--text-primary)',
      }}>
        {pct}%
      </span>
    </div>
  );
}

/* ─── StatCard ─────────────────────────────────────────── */
export function StatCard({ label, value, sub, icon: Icon, trend, color }) {
  const trendColor = trend > 0 ? 'var(--color-green)' : trend < 0 ? 'var(--color-red)' : 'var(--text-muted)';
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  return (
    <div className="tl-card" style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>{label}</span>
        {Icon && (
          <span style={{
            width: 32, height: 32, borderRadius: 8,
            background: color ? `${color}18` : 'var(--bg-secondary)',
            border: `1px solid ${color ? `${color}30` : 'var(--border-default)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: color || 'var(--text-muted)',
          }}>
            <Icon size={15} />
          </span>
        )}
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1, marginBottom: 6 }}>
        {value}
      </div>
      {(sub || trend !== undefined) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: trendColor }}>
          {trend !== undefined && <TrendIcon size={12} />}
          <span>{sub}</span>
        </div>
      )}
    </div>
  );
}

/* ─── EmptyState ───────────────────────────────────────── */
export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '64px 32px', textAlign: 'center',
      color: 'var(--text-muted)',
    }}>
      <div style={{
        width: 56, height: 56, borderRadius: 14,
        background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 20,
      }}>
        <Icon size={24} strokeWidth={1.5} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>{title}</div>
      {description && <p style={{ fontSize: 13.5, maxWidth: 320, lineHeight: 1.6, margin: '0 0 20px' }}>{description}</p>}
      {action}
    </div>
  );
}

/* ─── LoadingSkeleton ──────────────────────────────────── */
export function LoadingSkeleton({ lines = 3, width }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton"
          style={{ height: 14, width: width || `${100 - i * 15}%`, borderRadius: 6 }}
        />
      ))}
    </div>
  );
}

export function CardSkeleton({ height = 120 }) {
  return (
    <div className="tl-card skeleton" style={{ height }} />
  );
}

/* ─── ErrorState ───────────────────────────────────────── */
export function ErrorState({ message, onRetry }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 12,
      padding: '14px 18px',
      background: 'rgba(201,75,80,0.07)',
      border: '1px solid rgba(201,75,80,0.2)',
      borderRadius: 10,
      color: 'var(--color-red)',
    }}>
      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500 }}>{message || 'An error occurred.'}</div>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost" style={{ color: 'var(--color-red)', fontSize: 12, padding: '2px 8px' }}>
          Retry
        </button>
      )}
    </div>
  );
}

/* ─── SectionLabel ─────────────────────────────────────── */
export function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em',
      textTransform: 'uppercase', color: 'var(--text-muted)',
      padding: '4px 10px 6px',
    }}>
      {children}
    </div>
  );
}

/* ─── Divider ──────────────────────────────────────────── */
export function Divider({ margin = '0' }) {
  return <hr className="tl-divider" style={{ margin }} />;
}

/* ─── Progress Bar ─────────────────────────────────────── */
export function ProgressBar({ value, color, label, pct }) {
  const displayPct = pct !== undefined ? pct : Math.round((value || 0) * 100);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {label && (
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', width: 140, flexShrink: 0, truncate: true }}>
          {label}
        </span>
      )}
      <div className="tl-progress-track" style={{ flex: 1 }}>
        <div
          className="tl-progress-fill animate-bar-fill"
          style={{ width: `${displayPct}%`, background: color || 'var(--color-blue)' }}
        />
      </div>
      <span style={{
        fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600,
        color: color || 'var(--text-primary)', width: 36, textAlign: 'right', flexShrink: 0,
      }}>
        {displayPct}%
      </span>
    </div>
  );
}
