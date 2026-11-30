import React from 'react';
import { Info, Hash, Camera } from 'lucide-react';

export default function ImageMetadataPanel({ overview }) {
  if (!overview) return null;
  const exifEntries = Object.entries(overview.exif_metadata || {});

  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <Info size={16} style={{ color: 'var(--color-blue)' }} />
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          1. Image Overview &amp; Fingerprints
        </h3>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 16, alignItems: 'start' }}>
        <img
          src={overview.preview_base64}
          alt="Investigated image"
          style={{
            width: 112,
            height: 84,
            objectFit: 'cover',
            borderRadius: 8,
            border: '1px solid var(--border-default)',
          }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
          <div className="tl-surface" style={{ padding: '8px 10px', borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Dimensions</div>
            <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
              {overview.width} × {overview.height}px
            </div>
          </div>
          <div className="tl-surface" style={{ padding: '8px 10px', borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Format / Size</div>
            <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
              {overview.file_format} · {(overview.file_size_bytes / 1024).toFixed(1)} KB
            </div>
          </div>
          <div className="tl-surface" style={{ padding: '8px 10px', borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>pHash (64-bit)</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--color-blue)' }}>
              {overview.phash}
            </div>
          </div>
          <div className="tl-surface" style={{ padding: '8px 10px', borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>dHash (64-bit)</div>
            <div style={{ fontSize: 12.5, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
              {overview.dhash}
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
        <Hash size={12} style={{ flexShrink: 0 }} />
        <span>SHA-256: {overview.sha256}</span>
      </div>

      {/* EXIF Metadata */}
      <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
          <Camera size={13} />
          <span>EXIF Metadata</span>
        </div>
        {exifEntries.length === 0 ? (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            No EXIF metadata present (common for stripped social-media or web-recompressed images).
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
            {exifEntries.map(([k, v]) => (
              <div key={k} className="tl-surface" style={{ padding: '6px 10px', borderRadius: 6 }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{k}</div>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{String(v)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
