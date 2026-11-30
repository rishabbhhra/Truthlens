import React, { useState } from 'react';
import { Bookmark, Download, Trash2, Search, FileText } from 'lucide-react';
import { EmptyState } from '../components/ui';

export default function SavedReportsPage() {
  const [query, setQuery] = useState('');

  return (
    <div className="p-6 md:p-8 animate-fade-in">
      <div className="mb-6">
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
          Saved Reports
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Bookmark and export investigation reports for future reference.
        </p>
      </div>

      {/* Search bar */}
      <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
        <Search size={16} style={{
          position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
          color: 'var(--color-text-muted)'
        }} />
        <input
          className="tl-input"
          style={{ paddingLeft: '2.25rem', width: '100%', maxWidth: '400px' }}
          placeholder="Search saved reports…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      <EmptyState
        icon={Bookmark}
        title="No saved reports yet"
        description="After running an investigation, use the Save Report button in the results panel to bookmark it here for quick access."
        action={{ label: 'Start an Investigation', href: '#investigate' }}
      />
    </div>
  );
}
