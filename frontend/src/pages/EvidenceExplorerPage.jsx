import React, { useState } from 'react';
import { Database, ExternalLink, Shield, Globe, FileCheck, Rss } from 'lucide-react';

const SOURCES = [
  {
    id: 'cdc',
    name: 'CDC Health Library',
    org: 'Centers for Disease Control and Prevention',
    url: 'https://www.cdc.gov',
    domain: 'Public Health',
    icon: Shield,
    description: 'Official health guidelines, disease statistics, vaccine information, and public health advisories from the U.S. federal health authority.',
    entries: 142,
    color: '#2563A6',
  },
  {
    id: 'reuters',
    name: 'Reuters Fact Check',
    org: 'Reuters News Agency',
    url: 'https://www.reuters.com/fact-check',
    domain: 'News & Fact-Checking',
    icon: Rss,
    description: 'Verified news reports and dedicated fact-check articles from one of the world\'s largest international newswire agencies.',
    entries: 318,
    color: '#D99A32',
  },
  {
    id: 'ap',
    name: 'AP Fact Check',
    org: 'The Associated Press',
    url: 'https://apnews.com/hub/ap-fact-check',
    domain: 'News & Fact-Checking',
    icon: FileCheck,
    description: 'Independent, non-partisan fact-checking from the Associated Press, covering politics, science, health, and viral misinformation.',
    entries: 275,
    color: '#D99A32',
  },
  {
    id: 'nasa',
    name: 'NASA Science Portal',
    org: 'National Aeronautics and Space Administration',
    url: 'https://science.nasa.gov',
    domain: 'Science & Climate',
    icon: Globe,
    description: 'Authoritative data on climate change, space science, earth observation, and astrophysics from NASA\'s scientific research division.',
    entries: 89,
    color: '#16836A',
  },
  {
    id: 'who',
    name: 'WHO Health Bulletins',
    org: 'World Health Organization',
    url: 'https://www.who.int',
    domain: 'Public Health',
    icon: Shield,
    description: 'Global health advisories, disease outbreak alerts, and medical guidance from the United Nations specialized health agency.',
    entries: 207,
    color: '#2563A6',
  },
  {
    id: 'snopes',
    name: 'Snopes Fact Database',
    org: 'Snopes.com',
    url: 'https://www.snopes.com',
    domain: 'Fact-Checking',
    icon: FileCheck,
    description: 'One of the oldest and most comprehensive fact-checking databases, covering urban legends, viral claims, and digital misinformation.',
    entries: 512,
    color: '#C94B50',
  },
  {
    id: 'noaa',
    name: 'NOAA Climate Data',
    org: 'National Oceanic and Atmospheric Administration',
    url: 'https://www.noaa.gov',
    domain: 'Science & Climate',
    icon: Globe,
    description: 'Official atmospheric, oceanic, and climate research data from the leading U.S. agency for weather and environmental science.',
    entries: 63,
    color: '#16836A',
  },
];

const DOMAIN_COLORS = {
  'Public Health': '#2563A6',
  'News & Fact-Checking': '#D99A32',
  'Science & Climate': '#16836A',
  'Fact-Checking': '#C94B50',
};

function SourceCard({ source }) {
  const Icon = source.icon;
  return (
    <div className="tl-card animate-slide-up" style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '8px',
            background: source.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Icon size={18} style={{ color: source.color }} />
          </div>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>{source.name}</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{source.org}</p>
          </div>
        </div>
        <a href={source.url} target="_blank" rel="noopener noreferrer"
          style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center' }}>
          <ExternalLink size={14} />
        </a>
      </div>

      <div style={{
        display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: '999px',
        background: (DOMAIN_COLORS[source.domain] || '#888') + '18',
        color: DOMAIN_COLORS[source.domain] || '#888',
        fontSize: '0.72rem', fontWeight: 600, marginBottom: '0.75rem'
      }}>
        {source.domain}
      </div>

      <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '0.75rem' }}>
        {source.description}
      </p>

      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.4rem',
        fontSize: '0.78rem', color: 'var(--color-text-muted)',
        paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)'
      }}>
        <Database size={12} />
        <span>{source.entries} indexed entries</span>
      </div>
    </div>
  );
}

export default function EvidenceExplorerPage() {
  const [filter, setFilter] = useState('All');
  const domains = ['All', ...Array.from(new Set(SOURCES.map(s => s.domain)))];
  const filtered = filter === 'All' ? SOURCES : SOURCES.filter(s => s.domain === filter);
  const totalEntries = SOURCES.reduce((acc, s) => acc + s.entries, 0);

  return (
    <div className="p-6 md:p-8 animate-fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
          Evidence Explorer
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          TruthLens retrieves supporting and contradicting evidence from {SOURCES.length} authoritative sources ({totalEntries.toLocaleString()} entries).
        </p>
      </div>

      {/* Domain filter */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {domains.map(d => (
          <button
            key={d}
            onClick={() => setFilter(d)}
            className={filter === d ? 'btn-primary' : 'btn-secondary'}
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.9rem', borderRadius: '999px' }}
          >
            {d}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
        {filtered.map(s => <SourceCard key={s.id} source={s} />)}
      </div>

      <div className="tl-card" style={{ marginTop: '2rem', padding: '1.25rem 1.5rem', background: 'var(--color-blue-tint)' }}>
        <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--color-text-primary)' }}>How evidence retrieval works:</strong> When you submit a claim, TruthLens extracts key claims and queries these knowledge sources using semantic similarity search (cosine similarity over sentence embeddings). Retrieved passages are ranked by relevance and classified as supporting, contradicting, or neutral relative to each claim.
        </p>
      </div>
    </div>
  );
}
