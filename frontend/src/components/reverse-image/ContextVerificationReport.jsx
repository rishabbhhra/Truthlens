import React from 'react';
import { ShieldCheck, AlertTriangle, Clock, HelpCircle, Download, Printer } from 'lucide-react';
import { ConfidenceIndicator } from '../ui';
import ImageMetadataPanel from './ImageMetadataPanel';
import ImageMatchGallery from './ImageMatchGallery';
import SourceInformationCard from './SourceInformationCard';
import ContextComparison from './ContextComparison';

const OUTCOME_STYLE = {
  'Contextually Consistent': { color: 'var(--color-green)', bg: 'rgba(22,131,106,0.08)', border: 'rgba(22,131,106,0.28)', Icon: ShieldCheck },
  'Potentially Misleading Context': { color: 'var(--color-red)', bg: 'rgba(201,75,80,0.08)', border: 'rgba(201,75,80,0.28)', Icon: AlertTriangle },
  'Historical Image Reuse Detected': { color: 'var(--color-amber)', bg: 'rgba(217,154,50,0.08)', border: 'rgba(217,154,50,0.28)', Icon: Clock },
  'Inconclusive': { color: 'var(--text-muted)', bg: 'var(--bg-secondary)', border: 'var(--border-default)', Icon: HelpCircle },
};

export default function ContextVerificationReport({ report }) {
  if (!report) return null;

  const assessment = report.final_assessment || {};
  const style = OUTCOME_STYLE[assessment.outcome] || OUTCOME_STYLE['Inconclusive'];
  const Icon = style.Icon;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `truthlens-reverse-image-${report.investigation_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} className="animate-fade-in">
      {/* Final Assessment Banner */}
      <div
        className="tl-card"
        style={{
          padding: '22px 24px',
          background: style.bg,
          borderColor: style.border,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Icon size={18} style={{ color: style.color }} />
              <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: style.color }}>
                5. Final Assessment
              </span>
              <span style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginLeft: 6 }}>
                ID: {report.investigation_id}
              </span>
            </div>
            <h2 style={{ fontSize: 21, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>
              {assessment.outcome}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
              {assessment.explanation}
            </p>
            {(assessment.evidence_points || []).length > 0 && (
              <ul style={{ margin: '12px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {assessment.evidence_points.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ConfidenceIndicator value={assessment.confidence} size={52} />
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Assessment Confidence</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {Math.round((assessment.confidence || 0) * 100)}%
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={handleExportJson} style={{ fontSize: 12, padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Download size={13} /> Export JSON
              </button>
              <button type="button" className="btn-secondary" onClick={() => window.print()} style={{ fontSize: 12, padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Printer size={13} /> Print
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Discovery Providers Used */}
      {(report.provider_statuses || []).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {report.provider_statuses.map((p) => (
            <div
              key={p.provider}
              className="tl-surface"
              style={{ padding: '6px 12px', borderRadius: 999, fontSize: 11.5, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: p.status === 'ok' || p.status === 'cached' ? 'var(--color-green)' : p.status === 'unconfigured' ? 'var(--text-faint)' : 'var(--color-amber)',
              }} />
              <strong style={{ color: 'var(--text-primary)' }}>{p.provider}</strong>: {p.status} ({p.matches_found} matches)
            </div>
          ))}
        </div>
      )}

      <ImageMetadataPanel overview={report.image_overview} />
      <ImageMatchGallery matches={report.similar_matches} />
      <SourceInformationCard originalContext={report.original_context} />
      <ContextComparison
        userCaption={report.user_caption}
        originalContext={report.original_context}
        consistency={report.context_consistency}
      />
    </div>
  );
}
