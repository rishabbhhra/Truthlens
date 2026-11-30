import React from 'react';
import { Clock, ExternalLink, AlertCircle } from 'lucide-react';

export default function SourceInformationCard({ originalContext }) {
  if (!originalContext) return null;

  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Clock size={16} style={{ color: 'var(--color-blue)' }} />
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          3. Original Context &amp; Provenance
        </h3>
      </div>

      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.55 }}>
        {originalContext.evidence_note}
      </p>

      {originalContext.earliest_match_id ? (
        <div className="tl-surface" style={{ padding: '14px', borderRadius: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                {originalContext.earliest_appearance_found ? 'Earliest Identified Appearance' : 'Closest Matched Source'}
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                {originalContext.earliest_article_title || originalContext.earliest_source_website}
              </div>
            </div>
            {originalContext.earliest_article_url && (
              <a
                href={originalContext.earliest_article_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '5px 10px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                Open Article <ExternalLink size={12} />
              </a>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
            <span>Source: <strong style={{ color: 'var(--text-primary)' }}>{originalContext.earliest_source_website}</strong></span>
            <span>
              Publication Date:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {originalContext.earliest_publication_date || 'Unknown'}
              </strong>
            </span>
            {originalContext.earliest_discovery_date && (
              <span>
                Discovery Date:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {originalContext.earliest_discovery_date}
                </strong>
              </span>
            )}
          </div>

          {originalContext.associated_caption && (
            <div style={{ fontSize: 12.5, color: 'var(--text-primary)', marginBottom: 6 }}>
              <strong>Associated Caption:</strong> “{originalContext.associated_caption}”
            </div>
          )}
          {originalContext.original_article_context && (
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong>Article Context:</strong> {originalContext.original_article_context}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
          <AlertCircle size={14} />
          <span>No verified earliest appearance could be established from current evidence.</span>
        </div>
      )}
    </div>
  );
}
