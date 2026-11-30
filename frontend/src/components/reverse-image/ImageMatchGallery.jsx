import React from 'react';
import { Images } from 'lucide-react';
import SimilarImageCard from './SimilarImageCard';

export default function ImageMatchGallery({ matches = [] }) {
  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Images size={16} style={{ color: 'var(--color-blue)' }} />
          <h3 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            2. Similar Image Matches ({matches.length})
          </h3>
        </div>
      </div>

      {matches.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          No matching or visually similar images were found in the indexed collection or configured search providers.
        </p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 12 }}>
          {matches.map((m) => (
            <SimilarImageCard key={m.image_id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
}
