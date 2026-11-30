import React from 'react';
import { ExternalLink, Globe, Calendar } from 'lucide-react';

const MATCH_BADGES = {
  exact_match: { label: 'Exact Match', color: 'var(--color-green)', bg: 'rgba(22,131,106,0.1)' },
  near_duplicate: { label: 'Near Duplicate', color: 'var(--color-blue)', bg: 'rgba(37,99,166,0.1)' },
  visually_similar: { label: 'Visually Similar', color: 'var(--color-amber)', bg: 'rgba(217,154,50,0.1)' },
};

export default function SimilarImageCard({ match }) {
  const badge = MATCH_BADGES[match.match_type] || MATCH_BADGES.visually_similar;
  const pct = Math.round((match.similarity_score || 0) * 100);

  return (
    <div className="tl-surface" style={{ padding: '14px', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {match.preview_base64 ? (
          <img
            src={match.preview_base64}
            alt={match.article_title}
            style={{ width: 88, height: 66, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-default)', flexShrink: 0 }}
          />
        ) : (
          <div style={{
            width: 88, height: 66, borderRadius: 6, border: '1px solid var(--border-default)',
            background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, color: 'var(--text-muted)', flexShrink: 0,
          }}>
            External
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
              color: badge.color, background: badge.bg,
            }}>
              {badge.label}
            </span>
            <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
              {pct}% match
            </span>
          </div>

          <h4 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', lineHeight: 1.35 }}>
            {match.article_title}
          </h4>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Globe size={11} /> {match.source_website}
            </span>
            {match.publication_date && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Calendar size={11} /> Published: {match.publication_date}
              </span>
            )}
            {!match.publication_date && match.discovery_date && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Calendar size={11} /> Discovered: {match.discovery_date}
              </span>
            )}
          </div>
        </div>
      </div>

      {match.caption && (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
          “{match.caption}”
        </p>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)', fontSize: 11, color: 'var(--text-muted)' }}>
        <span style={{ fontFamily: 'var(--font-mono)' }}>
          Cosine {(match.cosine_similarity * 100).toFixed(0)}% · pHash {(match.phash_similarity * 100).toFixed(0)}% (Δ{match.hamming_distance})
        </span>
        {match.article_url && (
          <a
            href={match.article_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--color-blue)', textDecoration: 'none', fontWeight: 600 }}
          >
            Source <ExternalLink size={11} />
          </a>
        )}
      </div>
    </div>
  );
}
