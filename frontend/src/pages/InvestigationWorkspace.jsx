/**
 * InvestigationWorkspace.jsx — premium investigation input + results layout
 * Preserves all existing useAnalysis hook and API contract.
 */
import React, { useRef, useState, useCallback } from 'react';
import {
  Upload, Play, Sliders, X, ChevronDown, ChevronUp,
  FileImage, Zap, ArrowRight, AlertCircle, Download, Printer,
  Search, FileText,
} from 'lucide-react';
import { SAMPLE_CASES } from '../data/sampleCases';
import { useAnalysis } from '../hooks/useAnalysis';
import { saveToHistory } from './Dashboard';
import {
  VerdictBadge, ConfidenceIndicator, ErrorState,
  LoadingSkeleton, CardSkeleton, ProgressBar, EmptyState,
} from '../components/ui';
import ResultsReport from './ResultsReport';

/* ── Preset card ─────────────────────────────────────────────── */
const TAG_COLORS = {
  red:     { bg: 'rgba(201,75,80,0.08)',   border: 'rgba(201,75,80,0.2)',   text: '#C94B50' },
  amber:   { bg: 'rgba(217,154,50,0.08)',  border: 'rgba(217,154,50,0.2)',  text: '#B67D18' },
  purple:  { bg: 'rgba(126,58,242,0.08)',  border: 'rgba(126,58,242,0.2)',  text: '#7C3AED' },
  emerald: { bg: 'rgba(22,131,106,0.08)',  border: 'rgba(22,131,106,0.2)',  text: '#16836A' },
};

function PresetCard({ sample, selected, onSelect }) {
  const tc = TAG_COLORS[sample.tagColor] || TAG_COLORS.amber;
  return (
    <button
      type="button"
      onClick={() => onSelect(sample)}
      style={{
        padding: '12px 14px', borderRadius: 10, border: 'none',
        background: selected ? 'rgba(37,99,166,0.06)' : 'var(--bg-secondary)',
        outline: selected ? '1.5px solid rgba(37,99,166,0.4)' : '1px solid var(--border-default)',
        cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
      }}
      onMouseEnter={e => !selected && (e.currentTarget.style.outline = '1px solid var(--border-strong)')}
      onMouseLeave={e => !selected && (e.currentTarget.style.outline = '1px solid var(--border-default)')}
    >
      <span style={{
        display: 'inline-flex', alignItems: 'center',
        padding: '2px 8px', borderRadius: 5,
        background: tc.bg, border: `1px solid ${tc.border}`,
        fontSize: 10.5, fontWeight: 700, color: tc.text,
        marginBottom: 7, letterSpacing: '0.03em',
      }}>
        {sample.tag}
      </span>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, lineHeight: 1.3 }}>
        {sample.title}
      </div>
      <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
        Expected: {sample.expectedVerdict}
      </div>
    </button>
  );
}

/* ── Upload zone ─────────────────────────────────────────────── */
function UploadZone({ imageSrc, onFile, onClear }) {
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
      style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
      onClick={() => fileRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
    >
      {imageSrc ? (
        <>
          <img src={imageSrc} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onClear(); }}
            style={{
              position: 'absolute', top: 8, right: 8,
              background: 'rgba(16,29,45,0.75)', border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: 7, padding: '4px 6px', cursor: 'pointer', color: 'white',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <X size={12} />
          </button>
          <div style={{
            position: 'absolute', bottom: 8, left: 8,
            background: 'rgba(16,29,45,0.75)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 5, padding: '3px 8px', fontSize: 10.5,
            fontFamily: 'var(--font-mono)', color: 'rgba(255,255,255,0.85)',
          }}>
            Image ready · 224×224
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', pointerEvents: 'none', padding: '0 24px' }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'var(--bg-primary)', border: '1px solid var(--border-default)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 12px',
          }}>
            <Upload size={18} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
            {drag ? 'Drop to upload' : 'Upload visual evidence'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>PNG · JPG · WebP · drag & drop</div>
          <div style={{ marginTop: 10, fontSize: 11.5, color: 'var(--color-blue)', opacity: 0.8 }}>
            Or use a preset — forensic canvas auto-generated
          </div>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
    </div>
  );
}

/* ── Loading state ───────────────────────────────────────────── */
function AnalysisLoader() {
  const [step, setStep] = useState(0);
  const steps = [
    'Encoding text and image features…',
    'Computing cross-modal attention…',
    'Retrieving evidence from knowledge base…',
    'Running NLI verification…',
    'Generating Grad-CAM heatmap…',
    'Compiling forensic report…',
  ];

  React.useEffect(() => {
    const id = setInterval(() => setStep(s => Math.min(s + 1, steps.length - 1)), 1200);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ padding: '48px 32px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          border: '3px solid var(--border-default)',
          borderTopColor: 'var(--color-blue)',
          animation: 'spin 0.9s linear infinite',
          margin: '0 auto 24px',
        }} />
        <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
          Running Forensic Analysis
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 28, minHeight: 40, transition: 'all 0.3s' }}>
          {steps[step]}
        </div>
        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
          {steps.map((_, i) => (
            <div key={i} style={{
              width: i <= step ? 20 : 6, height: 4, borderRadius: 99,
              background: i <= step ? 'var(--color-blue)' : 'var(--border-default)',
              transition: 'all 0.3s ease',
            }} />
          ))}
        </div>
      </div>

      {/* Skeleton preview */}
      <div style={{ marginTop: 48, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <CardSkeleton height={120} />
        <CardSkeleton height={120} />
        <div style={{ gridColumn: '1/-1' }}><CardSkeleton height={80} /></div>
      </div>
    </div>
  );
}

/* ── Main workspace ──────────────────────────────────────────── */
export default function InvestigationWorkspace() {
  const fileRef = useRef(null);
  const [selectedId, setSelectedId] = useState('sample-1');
  const [text, setText] = useState(SAMPLE_CASES[0].headline);
  const [imageSrc, setImageSrc] = useState(null);
  const [imageB64, setImageB64] = useState(null);
  const [showWeights, setShowWeights] = useState(false);
  const [weights, setWeights] = useState({ alpha_cls: 1.0, beta_cons: 0.6, gamma_evid: 0.4 });
  const [uploadedImg, setUploadedImg] = useState(null);

  const { result, loading, error, run } = useAnalysis();

  const handlePreset = (sample) => {
    setSelectedId(sample.id);
    setText(sample.headline);
    setImageSrc(null);
    setImageB64(null);
    setWeights(sample.defaultWeights);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || loading) return;
    setUploadedImg(imageB64);
    run({
      text, image_base64: imageB64,
      sample_id: selectedId, weights,
    }).then?.(() => {});
  };

  // Save to history when result arrives
  React.useEffect(() => {
    if (result) {
      saveToHistory({ text, verdict: result.verdict, confidence_score: result.confidence_score });
    }
  }, [result]);

  const handleExport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), {
      href: url, download: `truthlens_report_${Date.now()}.json`,
    }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '32px', maxWidth: 1200, margin: '0 auto' }}>

      {/* Input panel */}
      <div className="tl-card" style={{ marginBottom: 24, overflow: 'hidden' }}>

        {/* Presets header */}
        <div style={{
          padding: '14px 20px', borderBottom: '1px solid var(--border-default)',
          background: 'var(--bg-secondary)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={13} style={{ color: 'var(--color-blue)' }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Benchmark Presets
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              Fakeddit · MultiFC
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            {SAMPLE_CASES.map(s => (
              <PresetCard key={s.id} sample={s} selected={selectedId === s.id} onSelect={handlePreset} />
            ))}
          </div>
        </div>

        {/* Input form */}
        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 20, alignItems: 'start' }}>

            {/* Image upload */}
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                Visual Evidence
              </div>
              <UploadZone imageSrc={imageSrc} onFile={handleFile} onClear={clearImage} />
            </div>

            {/* Text + controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Claim / Headline / Post Text
                </div>
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Enter a social media post, headline, or verifiable claim to investigate…"
                  rows={6}
                  required
                  className="tl-input"
                  style={{ resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowWeights(!showWeights)}
                  className="btn-secondary"
                  style={{ fontSize: 12.5, padding: '7px 12px', gap: 6 }}
                >
                  <Sliders size={13} />
                  Loss Weights (α β γ)
                  {showWeights ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                <button
                  type="submit"
                  disabled={loading || !text.trim()}
                  className="btn-primary"
                  style={{ padding: '10px 22px', fontSize: 14 }}
                >
                  {loading
                    ? <><div className="spinner" /> Analysing…</>
                    : <><Search size={15} /> Run Forensic Analysis</>}
                </button>
              </div>
            </div>
          </div>

          {/* Weights panel */}
          {showWeights && (
            <div style={{
              marginTop: 16, padding: '16px 20px',
              background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
              borderRadius: 10,
              display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20,
            }}
              className="animate-slide-up"
            >
              {[
                { key: 'alpha_cls',  label: 'α — Classification Loss', color: 'var(--color-blue)' },
                { key: 'beta_cons',  label: 'β — Consistency Loss',    color: '#0891B2' },
                { key: 'gamma_evid', label: 'γ — Evidence NLI Loss',   color: 'var(--color-green)' },
              ].map(({ key, label, color }) => (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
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
          )}
        </form>
      </div>

      {/* Error */}
      {error && <div style={{ marginBottom: 20 }}><ErrorState message={error} /></div>}

      {/* Loading */}
      {loading && (
        <div className="tl-card animate-fade-in">
          <AnalysisLoader />
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="animate-slide-up">
          {/* Results header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="status-dot online" />
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Forensic Report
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

      {/* Empty state */}
      {!result && !loading && !error && (
        <div style={{ marginTop: 20 }}>
          <EmptyState
            icon={Search}
            title="No investigation yet"
            description="Select a benchmark preset or enter your own claim, then click Run Forensic Analysis."
          />
        </div>
      )}
    </div>
  );
}
