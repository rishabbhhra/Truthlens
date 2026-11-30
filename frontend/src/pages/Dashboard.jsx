/**
 * Dashboard.jsx — overview dashboard with stats and recent activity
 */
import React, { useEffect, useState } from 'react';
import {
  Plus, Search, TrendingUp, AlertOctagon, AlertTriangle,
  CheckCircle2, HelpCircle, ArrowRight, Clock, FileText,
  BarChart2, Shield,
} from 'lucide-react';
import { StatCard, EmptyState, VerdictBadge, ConfidenceIndicator, ProgressBar } from '../components/ui';

// Local storage key for investigation history
const HISTORY_KEY = 'tl-investigation-history';

export function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
  catch { return []; }
}

export function saveToHistory(item) {
  const history = getHistory();
  const entry = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    text: item.text?.slice(0, 120) + (item.text?.length > 120 ? '…' : ''),
    verdict: item.verdict,
    confidence: item.confidence_score,
  };
  history.unshift(entry);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
  return entry;
}

export default function Dashboard({ onNewInvestigation }) {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const h = getHistory();
    setHistory(h);

    // Compute stats from history
    if (h.length > 0) {
      const verdictCounts = h.reduce((acc, item) => {
        const v = (item.verdict || '').toLowerCase();
        const key = v.includes('false') ? 'false' : v.includes('mislead') ? 'mislead' : v.includes('true') ? 'true' : 'unknown';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});
      setStats({
        total: h.length,
        verified: verdictCounts.true || 0,
        misleading: verdictCounts.mislead || 0,
        falseCount: verdictCounts.false || 0,
        unverifiable: verdictCounts.unknown || 0,
      });
    }
  }, []);

  const verdictDistribution = stats ? [
    { label: 'False / Mostly False', count: stats.falseCount, color: 'var(--color-red)', pct: Math.round((stats.falseCount / stats.total) * 100) },
    { label: 'Misleading', count: stats.misleading, color: 'var(--color-amber)', pct: Math.round((stats.misleading / stats.total) * 100) },
    { label: 'True / Mostly True', count: stats.verified, color: 'var(--color-green)', pct: Math.round((stats.verified / stats.total) * 100) },
    { label: 'Unverifiable', count: stats.unverifiable, color: 'var(--text-muted)', pct: Math.round((stats.unverifiable / stats.total) * 100) },
  ] : [];

  function formatTime(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = Math.floor((now - d) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
    return d.toLocaleDateString();
  }

  return (
    <div style={{ padding: '32px', maxWidth: 1200, margin: '0 auto' }}>

      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
          Welcome back, Rishabh
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
          Here's an overview of your investigation activity.
        </p>
      </div>

      {/* New Investigation CTA */}
      <div style={{
        background: 'var(--color-blue)', borderRadius: 14,
        padding: '24px 28px', marginBottom: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        boxShadow: '0 4px 20px rgba(37,99,166,0.3)',
      }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'white', marginBottom: 4 }}>
            Start a New Investigation
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
            Enter a claim, headline, or upload media to begin forensic analysis.
          </div>
        </div>
        <button
          onClick={onNewInvestigation}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 20px', borderRadius: 10,
            background: 'white', color: 'var(--color-blue)',
            fontWeight: 700, fontSize: 13.5, border: 'none', cursor: 'pointer',
            flexShrink: 0, whiteSpace: 'nowrap',
            transition: 'all 0.15s',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          }}
        >
          <Plus size={15} />
          New Investigation
        </button>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard
          label="Total Investigations"
          value={stats?.total ?? 0}
          icon={Shield}
          color="var(--color-blue)"
          sub={stats?.total ? `${stats.total} session${stats.total !== 1 ? 's' : ''}` : 'No activity yet'}
        />
        <StatCard
          label="Verified Claims"
          value={stats?.verified ?? 0}
          icon={CheckCircle2}
          color="var(--color-green)"
          sub={stats?.total ? `${Math.round(((stats.verified||0) / stats.total) * 100)}% of total` : '—'}
        />
        <StatCard
          label="Misleading"
          value={stats?.misleading ?? 0}
          icon={AlertTriangle}
          color="var(--color-amber)"
          sub={stats?.total ? `${Math.round(((stats.misleading||0) / stats.total) * 100)}% of total` : '—'}
        />
        <StatCard
          label="False Claims"
          value={stats?.falseCount ?? 0}
          icon={AlertOctagon}
          color="var(--color-red)"
          sub={stats?.total ? `${Math.round(((stats.falseCount||0) / stats.total) * 100)}% of total` : '—'}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20, alignItems: 'start' }}>

        {/* Recent investigations */}
        <div className="tl-card">
          <div style={{
            padding: '16px 20px', borderBottom: '1px solid var(--border-default)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={15} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Recent Investigations</span>
            </div>
            {history.length > 0 && (
              <button className="btn-ghost" style={{ fontSize: 12, padding: '4px 8px' }} onClick={onNewInvestigation}>
                View all <ArrowRight size={12} />
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No investigations yet"
              description="Run your first forensic investigation to see results here."
              action={
                <button onClick={onNewInvestigation} className="btn-primary" style={{ fontSize: 13 }}>
                  <Plus size={14} /> Start Now
                </button>
              }
            />
          ) : (
            <div>
              {history.slice(0, 8).map((item, i) => (
                <div key={item.id} style={{
                  padding: '14px 20px',
                  borderBottom: i < Math.min(history.length, 8) - 1 ? '1px solid var(--border-subtle)' : 'none',
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                }}>
                  <ConfidenceIndicator value={item.confidence} size={36} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, color: 'var(--text-primary)', fontWeight: 500, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.text}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <VerdictBadge verdict={item.verdict} size="sm" />
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{formatTime(item.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Verdict distribution */}
        <div>
          <div className="tl-card" style={{ padding: '20px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <BarChart2 size={15} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Verdict Distribution</span>
            </div>
            {stats ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {verdictDistribution.map(({ label, color, pct, count }) => (
                  <div key={label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <ProgressBar value={pct / 100} pct={pct} color={color} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={BarChart2} title="No data yet" description="Run investigations to see your verdict distribution." />
            )}
          </div>

          {/* Model info card */}
          <div className="tl-card" style={{ padding: '20px' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 14 }}>
              Model Info
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {[
                ['Architecture', 'ViT + RoBERTa'],
                ['Retrieval', 'FAISS Dense'],
                ['Inference', 'CPU (MPS off)'],
                ['Evidence Sources', '7 authoritative'],
                ['Accuracy', '91.6% (Fakeddit)'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
