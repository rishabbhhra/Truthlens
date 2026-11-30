import React from 'react';
import { GitCompare, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';

function StatusChip({ label, value }) {
  const v = (value || 'unknown').toLowerCase();
  const cfg =
    v === 'consistent'
      ? { color: 'var(--color-green)', bg: 'rgba(22,131,106,0.1)', Icon: CheckCircle2, text: 'Consistent' }
      : v === 'inconsistent'
      ? { color: 'var(--color-red)', bg: 'rgba(201,75,80,0.1)', Icon: AlertTriangle, text: 'Inconsistent' }
      : { color: 'var(--text-muted)', bg: 'var(--bg-secondary)', Icon: HelpCircle, text: 'Unknown' };

  const Icon = cfg.Icon;
  return (
    <div className="tl-surface" style={{ padding: '10px 12px', borderRadius: 8 }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: cfg.color, background: cfg.bg, padding: '2px 8px', borderRadius: 999 }}>
        <Icon size={12} />
        {cfg.text}
      </div>
    </div>
  );
}

export default function ContextComparison({ userCaption, originalContext, consistency }) {
  if (!consistency) return null;

  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GitCompare size={16} style={{ color: 'var(--color-blue)' }} />
          <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            4. Context Consistency Analysis
          </h3>
        </div>
        {consistency.historical_reuse_detected && (
          <span style={{
            fontSize: 11.5, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
            background: 'rgba(217,154,50,0.12)', color: 'var(--color-amber)',
          }}>
            Historical Image Reuse Detected
          </span>
        )}
      </div>

      {/* Consistency Matrix */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10, marginBottom: 16 }}>
        <StatusChip label="Caption–Image" value={consistency.caption_image_consistency} />
        <StatusChip label="Location" value={consistency.location_consistency} />
        <StatusChip label="Event" value={consistency.event_consistency} />
        <StatusChip label="Date / Timeline" value={consistency.date_consistency} />
      </div>

      {/* Side-by-side Caption Comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
        <div className="tl-surface" style={{ padding: '12px 14px', borderRadius: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
            Submitted Caption
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>
            {userCaption || <span style={{ color: 'var(--text-muted)' }}>No caption provided.</span>}
          </p>
        </div>
        <div className="tl-surface" style={{ padding: '12px 14px', borderRadius: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
            Retrieved Original Caption
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>
            {originalContext?.associated_caption || <span style={{ color: 'var(--text-muted)' }}>No original caption available.</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
