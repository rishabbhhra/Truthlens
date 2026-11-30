import React, { useState } from 'react';
import { Moon, Sun, Sliders, User, Github, Info } from 'lucide-react';
import { useTheme } from '../ThemeContext';

const TEAM = [
  { name: 'Rishabh Raj', role: 'Lead Engineer & AI Architect', github: 'rishabbhhra' },
  { name: 'Kunal Kumar',  role: 'ML Research & Evaluation',     github: '' },
  { name: 'Deepika',      role: 'Frontend Development',          github: '' },
  { name: 'Anjali Singh', role: 'Data & Backend Engineering',    github: '' },
];

const MODEL_DEFAULTS = [
  { key: 'α (Classification)', desc: 'Weight of text classification logits in final verdict', default: 0.4 },
  { key: 'β (Consistency)',    desc: 'Weight of image–text semantic alignment score',          default: 0.3 },
  { key: 'γ (Evidence)',       desc: 'Weight of retrieved evidence support score',              default: 0.3 },
];

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
        {title}
      </h2>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="p-6 md:p-8 animate-fade-in" style={{ maxWidth: '640px' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>Settings</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>Appearance, model information, and project details.</p>
      </div>

      <Section title="Appearance">
        <div className="tl-card" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {theme === 'dark' ? <Moon size={18} style={{ color: 'var(--color-blue)' }} /> : <Sun size={18} style={{ color: 'var(--color-amber)' }} />}
            <div>
              <p style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: '0.9rem' }}>Theme</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Currently: {theme === 'dark' ? 'Dark' : 'Light'} mode</p>
            </div>
          </div>
          <button className="btn-secondary" onClick={toggleTheme} style={{ fontSize: '0.82rem' }}>
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </Section>

      <Section title="Model Weights (Read-only)">
        <div className="tl-card" style={{ padding: '1.25rem 1.5rem' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: '1rem', lineHeight: 1.5 }}>
            Default fusion weights used in the analysis pipeline. Adjustable per-investigation in the investigation workspace.
          </p>
          {MODEL_DEFAULTS.map((m, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '0.75rem 0', borderBottom: i < MODEL_DEFAULTS.length - 1 ? '1px solid var(--color-border)' : 'none'
            }}>
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--color-text-primary)' }}>{m.key}</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.1rem' }}>{m.desc}</p>
              </div>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.88rem', fontWeight: 700,
                color: 'var(--color-blue)', background: 'var(--color-blue-tint)',
                padding: '0.2rem 0.6rem', borderRadius: '6px'
              }}>{m.default}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Project">
        <div className="tl-card" style={{ padding: '1.25rem 1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Info size={16} style={{ color: 'var(--color-blue)' }} />
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>TruthLens</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.6, marginBottom: '1rem' }}>
            An evidence-grounded multimodal AI misinformation detection platform. Built as an Integrated Minor Design (IMD) project.
          </p>
          <a href="https://github.com/rishabbhhra/Truthlens" target="_blank" rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--color-blue)', textDecoration: 'none' }}>
            <Github size={14} /> View on GitHub
          </a>
        </div>
      </Section>

      <Section title="Team">
        <div className="tl-card" style={{ padding: '0.5rem 0' }}>
          {TEAM.map((member, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: '0.85rem 1.25rem',
              borderBottom: i < TEAM.length - 1 ? '1px solid var(--color-border)' : 'none'
            }}>
              <div style={{
                width: '34px', height: '34px', borderRadius: '50%',
                background: 'var(--color-blue-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <User size={16} style={{ color: 'var(--color-blue)' }} />
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--color-text-primary)' }}>{member.name}</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{member.role}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
