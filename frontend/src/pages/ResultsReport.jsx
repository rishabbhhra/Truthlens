/**
 * ResultsReport.jsx — full forensic report with all panels
 * Verdict, Confidence, Consistency, GradCAM, Tokens, Evidence
 */
import React, { useState } from 'react';
import {
  AlertOctagon, AlertTriangle, CheckCircle2, HelpCircle,
  FileText, GitCompare, Type, Layers, Flame, Eye,
  Tag, BookOpen, ShieldAlert, MinusCircle, ExternalLink,
  ChevronDown, ChevronRight,
} from 'lucide-react';
import {
  VerdictBadge, getVerdictKey, ConfidenceIndicator, ProgressBar,
} from '../components/ui';

/* ─── Helper: verdict metadata ───────────────────────────────── */
const VERDICT_META = {
  false:   { Icon: AlertOctagon,  color: 'var(--color-red)',   cssClass: 'verdict-false'   },
  mislead: { Icon: AlertTriangle, color: 'var(--color-amber)', cssClass: 'verdict-mislead' },
  true:    { Icon: CheckCircle2,  color: 'var(--color-green)', cssClass: 'verdict-true'    },
  unknown: { Icon: HelpCircle,    color: 'var(--text-muted)',  cssClass: 'verdict-unknown' },
};

const CLASS_COLORS = {
  'True / Mostly True':   'var(--color-green)',
  'Misleading':           'var(--color-amber)',
  'False / Mostly False': 'var(--color-red)',
  'Unverifiable':         'var(--text-muted)',
};

/* ─── Verdict Panel ──────────────────────────────────────────── */
function VerdictPanel({ result }) {
  const key = getVerdictKey(result.verdict);
  const { Icon, color, cssClass } = VERDICT_META[key];
  const pct = (result.confidence_score * 100).toFixed(1);

  return (
    <div className={`verdict-panel ${cssClass}`} style={{ padding: '24px 28px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>

        {/* Verdict */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: `color-mix(in srgb, ${color} 15%, transparent)`,
            border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Icon size={22} style={{ color }} />
          </div>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>
              Misinformation Risk Verdict
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: '-0.02em', color, lineHeight: 1.1 }}>
              {result.verdict}
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 10, lineHeight: 1.6, maxWidth: 480 }}>
              {result.forensic_summary_text}
            </p>
          </div>
        </div>

        {/* Right: Confidence + consistency */}
        <div style={{ display: 'flex', flex: 'column', gap: 16, flexShrink: 0 }}>
          <div className="tl-card" style={{ padding: '16px 20px', textAlign: 'center', minWidth: 140 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
              Model Confidence
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
              <ConfidenceIndicator value={result.confidence_score} size={56} />
            </div>
          </div>
        </div>
      </div>

      {/* Probability bars */}
      <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid color-mix(in srgb, ${color} 20%, transparent)` }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>
          Calibrated Class Probabilities
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Object.entries(result.calibrated_probabilities || {}).map(([cls, prob]) => (
            <ProgressBar
              key={cls}
              label={cls}
              value={prob}
              color={CLASS_COLORS[cls] || 'var(--text-muted)'}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Consistency Panel ──────────────────────────────────────── */
function ConsistencyPanel({ result }) {
  const score = result.consistency_score ?? 0;
  const cosine = result.cosine_similarity ?? 0;
  const pct = Math.round(score * 100);

  const status = score >= 0.70 ? 'High Cross-Modal Alignment' : score >= 0.45 ? 'Moderate Alignment' : 'Out-of-Context Mismatch';
  const color = score >= 0.70 ? 'var(--color-green)' : score >= 0.45 ? 'var(--color-amber)' : 'var(--color-red)';

  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <GitCompare size={15} style={{ color: 'var(--color-blue)' }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Cross-Modal Consistency</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          Contrastive L_cons
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <ConfidenceIndicator value={score} size={52} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color, marginBottom: 4 }}>{status}</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Cosine similarity: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{cosine.toFixed(4)}</span>
          </div>
        </div>
      </div>

      <ProgressBar value={score} color={color} />

      <p style={{ marginTop: 12, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65 }}>
        Bidirectional attention (A<sub>T→I</sub>, A<sub>I→T</sub>) measures whether visual entities and text claims mutually ground each other. Low scores indicate out-of-context or recycled media.
      </p>
    </div>
  );
}

/* ─── Visual Forensics Panel ─────────────────────────────────── */
const VIEW_MODES = [
  { id: 'overlay',  label: 'Overlay',  icon: Layers },
  { id: 'heatmap',  label: 'Grad-CAM', icon: Flame },
  { id: 'original', label: 'Original', icon: Eye },
];

function ForensicsPanel({ visual, originalSrc }) {
  const [mode, setMode] = useState('overlay');

  const src =
    mode === 'heatmap'  ? visual?.heatmap_data_uri :
    mode === 'original' ? (originalSrc || visual?.overlay_data_uri) :
    visual?.overlay_data_uri;

  return (
    <div className="tl-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Flame size={15} style={{ color: 'var(--color-red)' }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Visual Forensics</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          ViT-B/16 · 14×14 Patches
        </span>
      </div>

      {/* Mode toggle */}
      <div style={{
        display: 'flex', gap: 4,
        background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
        borderRadius: 9, padding: 4,
      }}>
        {VIEW_MODES.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setMode(id)}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              height: 30, borderRadius: 6, border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: 600, transition: 'all 0.15s',
              background: mode === id ? 'var(--bg-primary)' : 'transparent',
              color: mode === id ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: mode === id ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Icon size={12} style={{ color: mode === id ? 'var(--color-blue)' : undefined }} />
            {label}
          </button>
        ))}
      </div>

      {/* Canvas */}
      <div style={{
        borderRadius: 10, overflow: 'hidden',
        background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
        minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative',
      }}>
        {src ? (
          <>
            <img src={src} alt={`forensic-${mode}`} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', maxHeight: 300 }} />
            <div style={{
              position: 'absolute', bottom: 8, left: 8,
              display: 'flex', gap: 6,
            }}>
              {[mode.toUpperCase(), '224×224'].map(label => (
                <span key={label} style={{
                  padding: '2px 8px', borderRadius: 4,
                  background: 'rgba(16,29,45,0.75)', border: '1px solid rgba(255,255,255,0.1)',
                  fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.8)',
                }}>
                  {label}
                </span>
              ))}
            </div>
          </>
        ) : (
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Run analysis to see heatmap</span>
        )}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, fontSize: 11.5, color: 'var(--text-muted)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 20, height: 4, borderRadius: 99, background: 'linear-gradient(to right, #EF4444, #F59E0B)' }} />
          High activation — misinformation driver
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 20, height: 4, borderRadius: 99, background: 'linear-gradient(to right, #1E3A5F, #2563A6)' }} />
          Low activation — background
        </div>
      </div>
    </div>
  );
}

/* ─── Token Attribution Panel ────────────────────────────────── */
function tokenStyle(score) {
  if (score >= 0.70) return { bg: 'rgba(201,75,80,0.12)', border: 'rgba(201,75,80,0.3)', color: '#C94B50' };
  if (score >= 0.40) return { bg: 'rgba(217,154,50,0.10)', border: 'rgba(217,154,50,0.25)', color: '#B67D18' };
  return { bg: 'var(--bg-secondary)', border: 'var(--border-default)', color: 'var(--text-secondary)' };
}

function TokensPanel({ tokens }) {
  if (!tokens?.length) return null;
  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Type size={15} style={{ color: 'var(--color-blue)' }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Token Attribution</span>
        <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
          Cross-Attention Rollout
        </span>
      </div>
      <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.6 }}>
        Token influence on the final veracity classification. Colour intensity indicates contribution.
      </p>
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 5,
        padding: '14px', background: 'var(--bg-secondary)',
        border: '1px solid var(--border-default)', borderRadius: 10,
        lineHeight: 1.9,
      }}>
        {tokens.map((t, i) => {
          const s = tokenStyle(t.attribution_score);
          return (
            <span
              key={i}
              className="token-pill"
              title={`Attribution: ${(t.attribution_score * 100).toFixed(1)}%`}
              style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
            >
              {t.token}
              <sup style={{ fontSize: 9, opacity: 0.7, fontFamily: 'var(--font-mono)' }}>
                {Math.round(t.attribution_score * 100)}
              </sup>
            </span>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 11.5, color: 'var(--text-muted)' }}>
        {[
          { color: 'rgba(201,75,80,0.4)', label: '>70% — critical' },
          { color: 'rgba(217,154,50,0.4)', label: '40–70% — moderate' },
          { color: 'var(--border-default)', label: '<40% — low' },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Evidence Panel ─────────────────────────────────────────── */
const STANCE_META = {
  CONTRADICTION: { bg: 'rgba(201,75,80,0.08)', border: 'rgba(201,75,80,0.2)', color: '#C94B50' },
  ENTAILMENT:    { bg: 'rgba(22,131,106,0.08)', border: 'rgba(22,131,106,0.2)', color: '#16836A' },
  NEUTRAL:       { bg: 'rgba(100,116,139,0.08)', border: 'rgba(100,116,139,0.2)', color: 'var(--text-muted)' },
};
const STATUS_META = {
  REFUTED:    { Icon: ShieldAlert,  bg: 'rgba(201,75,80,0.08)',   border: 'rgba(201,75,80,0.2)',   color: '#C94B50' },
  SUPPORTED:  { Icon: CheckCircle2, bg: 'rgba(22,131,106,0.08)',  border: 'rgba(22,131,106,0.2)',  color: '#16836A' },
  CONTESTED:  { Icon: MinusCircle,  bg: 'rgba(217,154,50,0.08)',  border: 'rgba(217,154,50,0.2)',  color: '#B67D18' },
  UNVERIFIED: { Icon: MinusCircle,  bg: 'rgba(100,116,139,0.08)', border: 'rgba(100,116,139,0.2)', color: 'var(--text-muted)' },
};

function EvidenceCard({ ev }) {
  const stance = STANCE_META[ev.stance] || STANCE_META.NEUTRAL;
  return (
    <div style={{
      padding: '14px 16px', borderRadius: 10,
      background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
      transition: 'border-color 0.15s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-strong)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{ev.source}</span>
            <span style={{
              padding: '1px 7px', borderRadius: 99, fontSize: 10.5, fontWeight: 600,
              background: 'var(--bg-primary)', border: '1px solid var(--border-default)',
              color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
            }}>
              {ev.credibility_rating}
            </span>
            <span style={{
              padding: '1px 7px', borderRadius: 99, fontSize: 10.5, fontWeight: 700,
              background: stance.bg, border: `1px solid ${stance.border}`, color: stance.color,
            }}>
              {ev.stance}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            {(ev.similarity_score * 100).toFixed(0)}% sim
          </span>
          {ev.url && (
            <a href={ev.url} target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--color-blue)', display: 'flex', alignItems: 'center' }}>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 10 }}>
        {ev.text}
      </p>
      <div style={{
        display: 'flex', gap: 16, fontSize: 11, fontFamily: 'var(--font-mono)',
        color: 'var(--text-muted)',
        paddingTop: 8, borderTop: '1px solid var(--border-subtle)',
      }}>
        <span>Contradiction: <strong style={{ color: '#C94B50' }}>{(ev.contradiction_prob * 100).toFixed(0)}%</strong></span>
        <span>Entailment: <strong style={{ color: '#16836A' }}>{(ev.entailment_prob * 100).toFixed(0)}%</strong></span>
        <span>Neutral: <strong style={{ color: 'var(--text-muted)' }}>{(ev.neutral_prob * 100).toFixed(0)}%</strong></span>
      </div>
    </div>
  );
}

function ClaimBlock({ summary }) {
  const [open, setOpen] = useState(true);
  const meta = STATUS_META[summary.overall_status] || STATUS_META.UNVERIFIED;
  const StatusIcon = meta.Icon;

  return (
    <div style={{ border: '1px solid var(--border-default)', borderRadius: 10, overflow: 'hidden', marginBottom: 8 }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
          background: 'var(--bg-secondary)', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          padding: '3px 10px', borderRadius: 7, flexShrink: 0,
          background: meta.bg, border: `1px solid ${meta.border}`,
          fontSize: 11.5, fontWeight: 700, color: meta.color,
        }}>
          <StatusIcon size={12} />
          {summary.overall_status}
        </span>
        <span style={{ flex: 1, fontSize: 13.5, color: 'var(--text-primary)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          "{summary.claim_text}"
        </span>
        {open
          ? <ChevronDown size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
          : <ChevronRight size={14} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />}
      </button>
      {open && (
        <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--bg-primary)' }}>
          {summary.top_evidence?.map((ev, i) => <EvidenceCard key={i} ev={ev} />)}
        </div>
      )}
    </div>
  );
}

function EvidencePanel({ claims, summaries }) {
  if (!claims?.length && !summaries?.length) return null;
  return (
    <div className="tl-card" style={{ padding: '20px' }}>
      {claims?.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Tag size={15} style={{ color: 'var(--color-blue)' }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Extracted Claims</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {claims.length} extracted
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
            {claims.map(c => (
              <div key={c.claim_id} style={{
                padding: '14px 16px', borderRadius: 10,
                background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 11.5 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-blue)', fontWeight: 600 }}>
                    {c.claim_id} · {c.claim_type}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {(c.confidence * 100).toFixed(0)}% verifiable
                  </span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.55, marginBottom: 10 }}>
                  "{c.text}"
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                  {c.keywords?.map((k, i) => (
                    <span key={i} style={{
                      padding: '2px 7px', borderRadius: 5,
                      background: 'var(--bg-primary)', border: '1px solid var(--border-default)',
                      fontSize: 10.5, color: 'var(--text-muted)',
                    }}>
                      #{k}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {summaries?.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <BookOpen size={15} style={{ color: 'var(--color-green)' }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Evidence & NLI Verification</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              FAISS · Cross-Encoder NLI
            </span>
          </div>
          {summaries.map(s => <ClaimBlock key={s.claim_id} summary={s} />)}
        </div>
      )}
    </div>
  );
}

/* ─── Main Report ────────────────────────────────────────────── */
export default function ResultsReport({ result, uploadedImg }) {
  if (!result) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Verdict */}
      <VerdictPanel result={result} />

      {/* Consistency + Forensics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ConsistencyPanel result={result} />
          <TokensPanel tokens={result.token_attributions} />
        </div>
        <ForensicsPanel visual={result.visual_explainability} originalSrc={uploadedImg} />
      </div>

      {/* Evidence */}
      <EvidencePanel claims={result.extracted_claims} summaries={result.verification_summaries} />
    </div>
  );
}
