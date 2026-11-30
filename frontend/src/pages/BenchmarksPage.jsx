import React, { useEffect, useState } from 'react';
import { BarChart2, CheckCircle, AlertTriangle, HelpCircle, RefreshCw } from 'lucide-react';
import { StatCard, EmptyState, LoadingSkeleton } from '../components/ui';

const BENCH_API = '/api/v1/benchmark/summary';

function MetricRow({ label, value, max = 1 }) {
  const pct = Math.round((value ?? 0) * 100);
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>{label}</span>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>{pct}%</span>
      </div>
      <div style={{ height: '6px', borderRadius: '3px', background: 'var(--color-border)', overflow: 'hidden' }}>
        <div className="animate-bar-fill" style={{
          height: '100%', borderRadius: '3px',
          width: `${pct}%`,
          background: pct >= 70 ? 'var(--color-green)' : pct >= 50 ? 'var(--color-amber)' : 'var(--color-red)'
        }} />
      </div>
    </div>
  );
}

function ComparisonTable({ data }) {
  if (!data?.model_comparison) return null;
  const rows = data.model_comparison;
  return (
    <div className="tl-card" style={{ padding: '1.5rem', marginTop: '1.5rem', overflowX: 'auto' }}>
      <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--color-text-primary)' }}>
        Model Comparison
      </h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
            {['Model', 'Accuracy', 'F1', 'AUC', 'Params'].map(h => (
              <th key={h} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', color: 'var(--color-text-muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--color-border)', background: r.is_ours ? 'var(--color-blue-tint)' : 'transparent' }}>
              <td style={{ padding: '0.6rem 0.75rem', color: 'var(--color-text-primary)', fontWeight: r.is_ours ? 700 : 400 }}>
                {r.name}{r.is_ours && <span style={{ marginLeft: '0.4rem', fontSize: '0.7rem', color: 'var(--color-blue)', fontWeight: 700 }}>OUR MODEL</span>}
              </td>
              <td style={{ padding: '0.6rem 0.75rem', color: 'var(--color-text-primary)' }}>{r.accuracy != null ? (r.accuracy * 100).toFixed(1) + '%' : '—'}</td>
              <td style={{ padding: '0.6rem 0.75rem', color: 'var(--color-text-primary)' }}>{r.f1 != null ? (r.f1 * 100).toFixed(1) + '%' : '—'}</td>
              <td style={{ padding: '0.6rem 0.75rem', color: 'var(--color-text-primary)' }}>{r.auc != null ? r.auc.toFixed(3) : '—'}</td>
              <td style={{ padding: '0.6rem 0.75rem', color: 'var(--color-text-secondary)' }}>{r.params ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BenchmarksPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true); setError(null);
    fetch(BENCH_API)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  };

  useEffect(load, []);

  return (
    <div className="p-6 md:p-8 animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
            Analytics &amp; Benchmarks
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Model performance metrics and comparative evaluation.
          </p>
        </div>
        <button className="btn-secondary" onClick={load} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {[1,2,3,4].map(i => <LoadingSkeleton key={i} height={80} />)}
        </div>
      )}

      {error && (
        <div className="tl-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-red)' }}>
          <AlertTriangle size={32} style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ fontWeight: 600 }}>Could not load benchmark data</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>{error}</p>
          <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={load}>Retry</button>
        </div>
      )}

      {data && !loading && (
        <>
          {/* KPI cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <StatCard icon={CheckCircle} label="Overall Accuracy" value={data.accuracy != null ? (data.accuracy * 100).toFixed(1) + '%' : '—'} color="var(--color-green)" />
            <StatCard icon={BarChart2} label="F1 Score" value={data.f1 != null ? (data.f1 * 100).toFixed(1) + '%' : '—'} color="var(--color-blue)" />
            <StatCard icon={BarChart2} label="AUC-ROC" value={data.auc != null ? data.auc.toFixed(3) : '—'} color="var(--color-blue)" />
            <StatCard icon={HelpCircle} label="Avg Confidence" value={data.avg_confidence != null ? (data.avg_confidence * 100).toFixed(1) + '%' : '—'} color="var(--color-amber)" />
          </div>

          {/* Per-class metrics */}
          {data.per_class_metrics && (
            <div className="tl-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--color-text-primary)' }}>
                Per-Class Performance
              </h3>
              {Object.entries(data.per_class_metrics).map(([cls, metrics]) => (
                <div key={cls} style={{ marginBottom: '1.25rem' }}>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>{cls}</p>
                  <MetricRow label="Precision" value={metrics.precision} />
                  <MetricRow label="Recall" value={metrics.recall} />
                  <MetricRow label="F1" value={metrics.f1} />
                </div>
              ))}
            </div>
          )}

          <ComparisonTable data={data} />

          {/* Dataset info */}
          {data.dataset_info && (
            <div className="tl-card" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--color-text-primary)' }}>Dataset Information</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem' }}>
                {Object.entries(data.dataset_info).map(([k, v]) => (
                  <div key={k} style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</p>
                    <p style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '0.2rem' }}>{String(v)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
