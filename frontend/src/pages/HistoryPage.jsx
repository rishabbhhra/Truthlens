/**
 * HistoryPage.jsx — investigation history with local storage
 */
import React, { useState, useEffect } from 'react';
import { Clock, Search, Trash2, FileText, ArrowRight } from 'lucide-react';
import { getHistory } from './Dashboard';
import { VerdictBadge, ConfidenceIndicator, EmptyState } from '../components/ui';

const HISTORY_KEY = 'tl-investigation-history';

export default function HistoryPage({ onNewInvestigation }) {
  const [history, setHistory] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const filtered = query.trim()
    ? history.filter(h => h.text.toLowerCase().includes(query.toLowerCase()))
    : history;

  const clearAll = () => {
    if (!window.confirm('Clear all investigation history?')) return;
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  };

  function formatTime(iso) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  return (
    <div style={{ padding: '32px', maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
            Investigation History
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            {history.length} investigation{history.length !== 1 ? 's' : ''} stored locally
          </p>
        </div>
        {history.length > 0 && (
          <button onClick={clearAll} className="btn-secondary" style={{ fontSize: 12.5, padding: '7px 14px', color: 'var(--color-red)', gap: 6 }}>
            <Trash2 size={13} /> Clear All
          </button>
        )}
      </div>

      {/* Search */}
      {history.length > 0 && (
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <Search size={14} style={{
            position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-muted)', pointerEvents: 'none',
          }} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search investigations…"
            className="tl-input"
            style={{ paddingLeft: 36 }}
          />
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={query ? 'No matching investigations' : 'No history yet'}
          description={query ? 'Try a different search term.' : 'Your investigations will appear here after you run your first analysis.'}
          action={!query && (
            <button onClick={onNewInvestigation} className="btn-primary" style={{ fontSize: 13 }}>
              Start Investigation <ArrowRight size={14} />
            </button>
          )}
        />
      ) : (
        <div className="tl-card" style={{ overflow: 'hidden' }}>
          {filtered.map((item, i) => (
            <div
              key={item.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '16px 20px',
                borderBottom: i < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                transition: 'background 0.12s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <ConfidenceIndicator value={item.confidence} size={40} />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, color: 'var(--text-primary)', fontWeight: 500,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  marginBottom: 6,
                }}>
                  {item.text}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <VerdictBadge verdict={item.verdict} size="sm" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                    <Clock size={11} />
                    {formatTime(item.timestamp)}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', flexShrink: 0 }}>
                {(item.confidence * 100).toFixed(0)}% conf.
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
