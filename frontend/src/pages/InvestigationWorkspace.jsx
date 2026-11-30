/**
 * InvestigationWorkspace.jsx — refined multimodal investigation workspace
 * Preserves all existing useAnalysis hook, preset cases, and ResultsReport contract.
 */
import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  Upload, Sliders, X, ChevronDown, ChevronUp,
  Zap, Download, Printer, Search, RotateCcw,
  CheckCircle2, Sparkles, ShieldCheck, Eye, FileSearch,
} from 'lucide-react';
import { SAMPLE_CASES } from '../data/sampleCases';
import { useAnalysis } from '../hooks/useAnalysis';
import { saveToHistory } from './Dashboard';
import { ErrorState, CardSkeleton } from '../components/ui';
import ResultsReport from './ResultsReport';

/* ── Preset card ─────────────────────────────────────────────── */
const TAG_COLORS = {
  red:     { bg: 'rgba(201,75,80,0.08)',   border: 'rgba(201,75,80,0.22)',   text: '#C94B50' },
  amber:   { bg: 'rgba(217,154,50,0.08)',  border: 'rgba(217,154,50,0.22)',  text: '#B67D18' },
  purple:  { bg: 'rgba(126,58,242,0.08)',  border: 'rgba(126,58,242,0.22)',  text: '#7C3AED' },
  emerald: { bg: 'rgba(22,131,106,0.08)',  border: 'rgba(22,131,106,0.22)',  text: '#16836A' },
};

const DEFAULT_WEIGHTS = { alpha_cls: 1.0, beta_cons: 0.6, gamma_evid: 0.4 };

function PresetCard({ sample, selected, onSelect }) {
  const tc = TAG_COLORS[sample.tagColor] || TAG_COLORS.amber;
  return (
    <button
      type="button"
      onClick={() => onSelect(sample)}
      style={{
        padding: '13px 15px',
        borderRadius: 10,
        border: selected ? '1.5px solid var(--color-blue)' : '1px solid var(--border-default)',
        background: selected ? 'rgba(37,99,166,0.06)' : 'var(--bg-card)',
        boxShadow: selected ? '0 0 0 3px rgba(37,99,166,0.1)' : 'none',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all 0.15s ease',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center',
          padding: '2px 8px', borderRadius: 999,
          background: tc.bg, border: `1px solid ${tc.border}`,
          fontSize: 10.5, fontWeight: 700, color: tc.text,
          letterSpacing: '0.03em',
        }}>
          {sample.tag}
        </span>
        {selected && <CheckCircle2 size={14} style={{ color: 'var(--color-blue)', flexShrink: 0 }} />}
      </div>

      <div style={{ fontSize: 13, fontWeight: 650, color: 'var(--text-primary)', lineHeight: 1.35 }}>
        {sample.title}
      </div>

      <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
        {sample.expectedVerdict}
      </div>
    </button>
  );
}

/* ── Upload zone ─────────────────────────────────────────────── */
function UploadZone({ imageSrc, imageMeta, onFile, onClear }) {
  const fileRef = useRef(null);
  const [drag, setDrag] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) onFile({ target: { files: [file] } });
  }, [onFile]);

  return (
    <div
      className={`tl-upload ${drag ? 'drag-over' : ''}`}
      style={{
        height: 204,
        borderRadius: 12,
        border: `1.5px dashed ${drag ? 'var(--color-blue)' : 'var(--border-strong)'}`,
        background: drag ? 'rgba(37,99,166,0.05)' : 'var(--bg-secondary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
      }}
      onClick={() => fileRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
    >
      {imageSrc ? (
        <>
          <img
            src={imageSrc}
            alt="Uploaded visual evidence"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to top, rgba(16,29,45,0.72) 0%, transparent 45%)',
            pointerEvents: 'none',
          }} />
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onClear(); }}
            title="Remove image"
            style={{
              position: 'absolute', top: 10, right: 10,
              background: 'rgba(16,29,45,0.82)', border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: 7, padding: '5px 7px', cursor: 'pointer', color: 'white',
              display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600,
            }}
          >
            <X size={12} /> Remove
          </button>
          <div style={{
            position: 'absolute', bottom: 10, left: 10, right: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
            pointerEvents: 'none',
          }}>
            <span style={{
              background: 'rgba(16,29,45,0.82)', border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 6, padding: '3px 8px', fontSize: 11,
              fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.92)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%',
            }}>
              {imageMeta ? `${imageMeta.name} · ${imageMeta.sizeKb} KB` : 'Image ready'}
            </span>
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', pointerEvents: 'none', padding: '0 20px' }}>
          <div style={{
            width: 42, height: 42, borderRadius: 10,
            background: 'var(--bg-card)', border: '1px solid var(--border-default)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 12px',
          }}>
            <Upload size={18} style={{ color: 'var(--color-blue)' }} />
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 650, color: 'var(--text-primary)', marginBottom: 4 }}>
            {drag ? 'Drop image to attach' : 'Attach visual evidence'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Drag &amp; drop or click · PNG, JPG, WebP
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: 'var(--color-blue)', fontWeight: 500 }}>
            Optional — presets auto-generate a forensic canvas
          </div>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
    </div>
  );
}

/* ── Loading state ───────────────────────────────────────────── */
const PIPELINE_STEPS = [
  'Encoding text & visual patch representations',
  'Computing bidirectional cross-modal attention',
  'Retrieving authoritative evidence passages',
  'Running NLI claim-evidence verification',
  'Generating Grad-CAM & token attributions',
  'Compiling calibrated forensic report',
];

function AnalysisLoader() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep(s => Math.min(s + 1, PIPELINE_STEPS.length - 1)), 1100);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ padding: '36px 28px' }}>
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            border: '2.5px solid var(--border-default)',
            borderTopColor: 'var(--color-blue)',
            animation: 'spin 0.85s linear infinite',
            flexShrink: 0,
          }} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              Running Multimodal Forensic Pipeline
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Stage {step + 1} of {PIPELINE_STEPS.length}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {PIPELINE_STEPS.map((label, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <div
                key={label}
                className="tl-surface"
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 12px', borderRadius: 8,
                  borderColor: active ? 'rgba(37,99,166,0.35)' : 'var(--border-subtle)',
                  opacity: i > step ? 0.45 : 1,
                  transition: 'all 0.2s ease',
                }}
              >
                <span style={{
                  width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                  background: done ? 'var(--color-green)' : active ? 'var(--color-blue)' : 'var(--border-strong)',
                }} />
                <span style={{
                  fontSize: 12.5,
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        <CardSkeleton height={110} />
        <CardSkeleton height={110} />
      </div>
    </div>
  );
}

/* ── Main workspace ──────────────────────────────────────────── */
export default function InvestigationWorkspace() {
  const [selectedId, setSelectedId] = useState('sample-1');
  const [text, setText] = useState(SAMPLE_CASES[0].headline);
  const [imageSrc, setImageSrc] = useState(null);
  const [imageB64, setImageB64] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [showWeights, setShowWeights] = useState(false);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [uploadedImg, setUploadedImg] = useState(null);

  const { result, loading, error, run } = useAnalysis();

  const handlePreset = (sample) => {
    setSelectedId(sample.id);
    setText(sample.headline);
    setImageSrc(null);
    setImageB64(null);
    setImageMeta(null);
    setWeights(sample.defaultWeights || DEFAULT_WEIGHTS);
  };

  const handleClearAll = () => {
    setSelectedId(null);
    setText('');
    setImageSrc(null);
    setImageB64(null);
    setImageMeta(null);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMeta({ name: file.name, sizeKb: (file.size / 1024).toFixed(1) });
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageSrc(ev.target.result);
      setImageB64(ev.target.result);
      setSelectedId(null);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageSrc(null);
    setImageB64(null);
    setImageMeta(null);
  };

  const triggerAnalysis = () => {
    if (!text.trim() || loading) return;
    setUploadedImg(imageB64);
    run({
      text,
      image_base64: imageB64,
      sample_id: selectedId,
      weights,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    triggerAnalysis();
  };

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerAnalysis();
    }
  };

  useEffect(() => {
    if (result) {
      saveToHistory({ text, verdict: result.verdict, confidence_score: result.confidence_score });
    }
  }, [result]);

  const handleExport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), {
      href: url,
      download: `truthlens_report_${Date.now()}.json`,
    }).click();
    URL.revokeObjectURL(url);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="p-6 md:p-8 animate-fade-in" style={{ maxWidth: 1180, margin: '0 auto' }}>

      {/* Page Header */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        gap: 16, flexWrap: 'wrap', marginBottom: 22,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 9,
              background: 'rgba(37,99,166,0.1)', color: 'var(--color-blue)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Sparkles size={17} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              New Investigation
            </h1>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
            Verify claims with multimodal cross-attention, NLI evidence retrieval, and visual explainability.
          </p>
        </div>

        {(text || imageSrc) && (
          <button
            type="button"
            onClick={handleClearAll}
            className="btn-ghost"
            style={{ fontSize: 12.5, padding: '6px 12px', border: '1px solid var(--border-default)' }}
          >
            <RotateCcw size={13} /> Clear Workspace
          </button>
        )}
      </div>

      {/* Main Composer Card */}
      <div className="tl-card" style={{ marginBottom: 24, overflow: 'hidden' }}>

        {/* Benchmark Presets Strip */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-secondary)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Zap size={13} style={{ color: 'var(--color-blue)' }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Quick Benchmark Presets
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              Fakeddit · MultiFC · Synthetic Forensics
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            {SAMPLE_CASES.map(s => (
              <PresetCard key={s.id} sample={s} selected={selectedId === s.id} onSelect={handlePreset} />
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} style={{ padding: '22px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
            gap: 22,
            alignItems: 'start',
          }}>
            {/* Left: Visual Evidence Upload */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Visual Evidence
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
                  Optional
                </span>
              </div>
              <UploadZone imageSrc={imageSrc} imageMeta={imageMeta} onFile={handleFile} onClear={clearImage} />
            </div>

            {/* Right: Claim / Headline Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label
                  htmlFor="investigation-claim-input"
                  style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}
                >
                  Claim, Headline, or Social Post
                </label>
                <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {wordCount} words · {text.length} chars
                </span>
              </div>

              <textarea
                id="investigation-claim-input"
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Paste a news headline, social media claim, or caption to investigate…"
                rows={7}
                required
                className="tl-input"
                style={{ resize: 'vertical', minHeight: 162, lineHeight: 1.55, fontSize: 14 }}
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowWeights(!showWeights)}
                    className="btn-secondary"
                    style={{ fontSize: 12.5, padding: '7px 12px', gap: 6 }}
                  >
                    <Sliders size={13} />
                    Fusion Weights (α β γ)
                    {showWeights ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                  <span className="hide-mobile" style={{ fontSize: 11.5, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
                    ⌘ + Enter to run
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading || !text.trim()}
                  className="btn-primary"
                  style={{ padding: '10px 22px', fontSize: 13.5, fontWeight: 650 }}
                >
                  {loading
                    ? <><div className="spinner" /> Analysing…</>
                    : <><Search size={15} /> Run Forensic Analysis</>}
                </button>
              </div>
            </div>
          </div>

          {/* Collapsible Fusion Weights Drawer */}
          {showWeights && (
            <div
              className="animate-slide-up"
              style={{
                marginTop: 18,
                padding: '16px 20px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-default)',
                borderRadius: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Adjust multi-task fusion weights for classification, cross-modal consistency, and NLI evidence.
                </span>
                <button
                  type="button"
                  onClick={() => setWeights(DEFAULT_WEIGHTS)}
                  className="btn-ghost"
                  style={{ fontSize: 11.5, padding: '3px 8px' }}
                >
                  Reset defaults
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 18 }}>
                {[
                  { key: 'alpha_cls',  label: 'α · Classification', color: 'var(--color-blue)' },
                  { key: 'beta_cons',  label: 'β · Consistency',    color: '#0891B2' },
                  { key: 'gamma_evid', label: 'γ · Evidence NLI',   color: 'var(--color-green)' },
                ].map(({ key, label, color }) => (
                  <div key={key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                      <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{label}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {weights[key].toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range" min="0.1" max="2.0" step="0.1"
                      value={weights[key]}
                      onChange={e => setWeights(p => ({ ...p, [key]: parseFloat(e.target.value) }))}
                      style={{ accentColor: color, width: '100%' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Error State */}
      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorState message={error} onRetry={triggerAnalysis} />
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="tl-card animate-fade-in">
          <AnalysisLoader />
        </div>
      )}

      {/* Forensic Report Results */}
      {result && !loading && (
        <div className="animate-slide-up">
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 16, flexWrap: 'wrap', gap: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="status-dot online" />
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Forensic Report Ready
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={handleExport} className="btn-secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>
                <Download size={13} /> Export JSON
              </button>
              <button onClick={() => window.print()} className="btn-secondary" style={{ fontSize: 12.5, padding: '6px 12px' }}>
                <Printer size={13} /> Print
              </button>
            </div>
          </div>

          <ResultsReport result={result} uploadedImg={uploadedImg} />
        </div>
      )}

      {/* Informative Empty State */}
      {!result && !loading && !error && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 14,
          marginTop: 8,
        }}>
          {[
            {
              icon: ShieldCheck,
              title: 'Claim & NLI Verification',
              desc: 'Extracts atomic claims and scores supporting or contradicting evidence from trusted sources.',
            },
            {
              icon: FileSearch,
              title: 'Cross-Modal Alignment',
              desc: 'Measures semantic consistency between attached visual evidence and textual claims.',
            },
            {
              icon: Eye,
              title: 'Explainable Forensics',
              desc: 'Produces Grad-CAM visual heatmaps and token-level attribution for every verdict.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="tl-card" style={{ padding: '18px 20px' }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'rgba(37,99,166,0.08)', color: 'var(--color-blue)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 10,
                }}>
                  <Icon size={16} />
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {item.desc}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
