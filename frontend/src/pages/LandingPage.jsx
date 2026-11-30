/**
 * LandingPage.jsx — full marketing landing page
 * Sections: Nav, Hero, How It Works, Capabilities, Evidence,
 *           Explainability, Research, FAQ, Footer
 */
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, ArrowRight, ChevronDown, ChevronUp,
  Search, Image, FileText, Database, Zap, Eye,
  CheckCircle2, AlertTriangle, AlertOctagon, HelpCircle,
  BookOpen, BarChart2, Layers, Sun, Moon, Menu, X,
  ExternalLink, Play
} from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { useRouter } from '../router';

/* ── Top Navigation ─────────────────────────────────────────── */
function LandingNav({ onEnterApp }) {
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled ? 'var(--bg-primary)' : 'transparent',
      borderBottom: scrolled ? '1px solid var(--border-default)' : '1px solid transparent',
      transition: 'all 0.2s ease',
      backdropFilter: scrolled ? 'blur(12px)' : 'none',
    }}>
      <div style={{
        maxWidth: 1120, margin: '0 auto',
        padding: '0 24px',
        height: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'var(--color-blue)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(37,99,166,0.35)',
          }}>
            <ShieldCheck size={16} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            TruthLens
          </span>
        </div>

        {/* Desktop nav links */}
        <div className="hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {['Capabilities', 'How It Works', 'Research', 'FAQ'].map(item => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(/ /g, '-')}`}
              style={{
                padding: '6px 14px', borderRadius: 7,
                fontSize: 13.5, fontWeight: 500,
                color: 'var(--text-secondary)',
                textDecoration: 'none', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.target.style.color = 'var(--text-primary)'; e.target.style.background = 'var(--bg-hover)'; }}
              onMouseLeave={e => { e.target.style.color = 'var(--text-secondary)'; e.target.style.background = 'transparent'; }}
            >
              {item}
            </a>
          ))}
        </div>

        {/* Right actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={toggle} className="btn-ghost" style={{ padding: '7px' }}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={onEnterApp} className="btn-primary" style={{ fontSize: 13 }}>
            Start Investigation <ArrowRight size={14} />
          </button>
          <button
            className="btn-ghost hide-mobile"
            style={{ display: 'none' }}  // shown only on mobile via CSS override
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
    </nav>
  );
}

/* ── Hero Section ───────────────────────────────────────────── */
function Hero({ onEnterApp }) {
  return (
    <section className="landing-hero" style={{ position: 'relative', overflow: 'hidden', paddingTop: 100, paddingBottom: 80 }}>
      <div className="hero-grid" />

      {/* Accent glow blobs */}
      <div style={{
        position: 'absolute', top: -60, right: -60, width: 400, height: 400,
        background: 'radial-gradient(ellipse, rgba(37,99,166,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: -40, left: '10%', width: 300, height: 300,
        background: 'radial-gradient(ellipse, rgba(22,131,106,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{
        maxWidth: 820, margin: '0 auto', padding: '0 24px', position: 'relative',
        textAlign: 'center',
      }}>
        {/* Badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 7,
          padding: '5px 14px', borderRadius: 99,
          border: '1px solid rgba(37,99,166,0.25)',
          background: 'rgba(37,99,166,0.06)',
          fontSize: 12.5, fontWeight: 600, color: 'var(--color-blue)',
          marginBottom: 28,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-blue)', display: 'inline-block' }} />
          Evidence-Grounded AI · Multimodal Misinformation Detection
        </div>

        <h1 style={{
          fontSize: 'clamp(36px, 5.5vw, 60px)',
          fontWeight: 900, lineHeight: 1.08,
          letterSpacing: '-0.03em',
          color: 'var(--text-primary)',
          marginBottom: 22,
        }}>
          See Beyond<br />
          <span style={{ color: 'var(--color-blue)' }}>the Headline.</span>
        </h1>

        <p style={{
          fontSize: 18, lineHeight: 1.65,
          color: 'var(--text-secondary)',
          maxWidth: 580, margin: '0 auto 36px',
          fontWeight: 400,
        }}>
          An evidence-grounded intelligence platform that investigates claims, analyzes media, and reveals the context behind digital information.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={onEnterApp} className="btn-primary" style={{ fontSize: 15, padding: '12px 24px' }}>
            <Play size={15} style={{ fill: 'white' }} />
            Start Investigation
          </button>
          <button
            onClick={onEnterApp}
            className="btn-secondary"
            style={{ fontSize: 15, padding: '12px 24px' }}
          >
            Explore the Platform
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Social proof */}
        <div style={{
          marginTop: 48, display: 'flex', gap: 32, justifyContent: 'center',
          flexWrap: 'wrap',
        }}>
          {[
            { label: 'Model Accuracy', value: '91.6%' },
            { label: 'Macro F1 Score', value: '0.908' },
            { label: 'Evidence Sources', value: '7+' },
            { label: 'Claim Classes', value: '4' },
          ].map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {value}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Product preview card */}
      <div style={{ maxWidth: 900, margin: '60px auto 0', padding: '0 24px' }}>
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(16,29,45,0.12), 0 4px 16px rgba(16,29,45,0.06)',
          overflow: 'hidden',
        }}>
          {/* Window chrome */}
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-secondary)',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {['#FF5F57', '#FFBD2E', '#28C840'].map(c => (
                <div key={c} style={{ width: 11, height: 11, borderRadius: '50%', background: c }} />
              ))}
            </div>
            <div style={{
              flex: 1, maxWidth: 300, margin: '0 auto',
              background: 'var(--bg-primary)',
              borderRadius: 6,
              border: '1px solid var(--border-default)',
              height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                truthlens.ai/investigate
              </span>
            </div>
          </div>
          {/* Mock content */}
          <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Verdict */}
            <div style={{
              background: 'rgba(201,75,80,0.06)', border: '1px solid rgba(201,75,80,0.18)',
              borderRadius: 10, padding: '16px 20px',
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                Verdict
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertOctagon size={18} color="var(--color-red)" />
                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--color-red)' }}>False / Mostly False</span>
              </div>
              <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
                Model confidence: <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>87.4%</strong>
              </div>
            </div>
            {/* Consistency */}
            <div style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
              borderRadius: 10, padding: '16px 20px',
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Cross-Modal Consistency
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                {['True', 'Mislead', 'False', 'Unverif.'].map((l, i) => {
                  const vals = [5, 8, 74, 13];
                  const colors = ['var(--color-green)', 'var(--color-amber)', 'var(--color-red)', 'var(--text-muted)'];
                  return (
                    <div key={l} style={{ flex: 1, textAlign: 'center' }}>
                      <div style={{ height: 40, background: 'var(--border-default)', borderRadius: 4, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                        <div style={{ width: '100%', height: `${vals[i]}%`, background: colors[i], borderRadius: 4 }} />
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>{vals[i]}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Evidence */}
            <div style={{
              gridColumn: '1 / -1',
              background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
              borderRadius: 10, padding: '14px 18px',
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Evidence Retrieved
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[
                  { src: 'CDC Official Briefing', stance: 'CONTRADICTION', pct: '94%', credibility: 'OFFICIAL' },
                  { src: 'Reuters Fact Check', stance: 'CONTRADICTION', pct: '89%', credibility: 'VERY HIGH' },
                ].map((ev, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                    <span style={{ flex: 1, color: 'var(--text-secondary)' }}>{ev.src}</span>
                    <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600, background: 'rgba(201,75,80,0.1)', color: 'var(--color-red)', border: '1px solid rgba(201,75,80,0.25)' }}>{ev.stance}</span>
                    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{ev.pct} sim</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── How It Works ───────────────────────────────────────────── */
function HowItWorks() {
  const steps = [
    { n: '01', title: 'Submit a Claim or Media', desc: 'Enter a text claim, social post, headline, or upload an image. TruthLens accepts multimodal inputs.', icon: FileText },
    { n: '02', title: 'Cross-Modal Analysis', desc: 'Vision Transformer and RoBERTa encoders analyse the image and text with bidirectional cross-attention to detect inconsistencies.', icon: Layers },
    { n: '03', title: 'Evidence Retrieval', desc: 'Dense FAISS retrieval queries authoritative sources — CDC, Reuters, AP, NASA, WHO — for semantically relevant evidence.', icon: Database },
    { n: '04', title: 'NLI Verification', desc: 'A Neural Language Inference cross-encoder evaluates claim-evidence pairs for Entailment, Contradiction, or Neutrality.', icon: CheckCircle2 },
    { n: '05', title: 'Verdict & Explanation', desc: 'A calibrated multi-class prediction delivers the verdict with Grad-CAM heatmaps, token attribution, and evidence trails.', icon: Eye },
  ];

  return (
    <section id="how-it-works" style={{ padding: '100px 24px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-default)', borderBottom: '1px solid var(--border-default)' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-blue)', marginBottom: 12 }}>
            How It Works
          </div>
          <h2 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', marginBottom: 14 }}>
            From claim to verdict in seconds
          </h2>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto' }}>
            A five-stage pipeline combining deep learning, semantic retrieval, and natural language inference.
          </p>
        </div>

        <div style={{ position: 'relative' }}>
          {/* Connecting line */}
          <div style={{
            position: 'absolute', left: 24, top: 24, bottom: 24,
            width: 1, background: 'var(--border-default)',
          }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {steps.map(({ n, title, desc, icon: Icon }, i) => (
              <div key={n} style={{
                display: 'flex', gap: 24, padding: '20px 0',
                position: 'relative',
              }}>
                {/* Step indicator */}
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-default)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, position: 'relative', zIndex: 1,
                  boxShadow: 'var(--shadow-sm)',
                }}>
                  <Icon size={18} color="var(--color-blue)" />
                </div>
                <div style={{ paddingTop: 10 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-blue)', marginBottom: 4 }}>
                    Step {n}
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>{title}</h3>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: 580 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Capabilities ───────────────────────────────────────────── */
function Capabilities() {
  const features = [
    {
      icon: Image, title: 'Visual Forensics',
      desc: 'Grad-CAM spatial activation maps pinpoint exactly which image regions drive the classification decision.',
      tag: 'ViT-B/16 · 14×14 Patches',
    },
    {
      icon: Search, title: 'Dense Evidence Retrieval',
      desc: 'FAISS vector index over authoritative fact-checking passages retrieves the most semantically similar evidence.',
      tag: 'FAISS · Sentence Transformers',
    },
    {
      icon: FileText, title: 'Token Attribution',
      desc: 'Cross-attention rollout assigns influence scores to every token in the claim, highlighting misleading phrases.',
      tag: 'Cross-Attention Rollout',
    },
    {
      icon: BarChart2, title: 'Multi-Class Calibration',
      desc: 'Focal Loss trained classifier outputs calibrated probabilities across four veracity classes.',
      tag: 'Focal Loss · Softmax',
    },
    {
      icon: BookOpen, title: 'NLI Stance Scoring',
      desc: 'Cross-encoder NLI evaluates Contradiction, Entailment, and Neutral probabilities per evidence passage.',
      tag: 'Cross-Encoder · NLI',
    },
    {
      icon: Zap, title: 'Consistency Analysis',
      desc: 'Bidirectional cross-attention detects when authentic images are paired with fabricated captions.',
      tag: 'Contrastive L_cons',
    },
  ];

  return (
    <section id="capabilities" style={{ padding: '100px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-blue)', marginBottom: 12 }}>
            Capabilities
          </div>
          <h2 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Multimodal verification at every layer
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {features.map(({ icon: Icon, title, desc, tag }) => (
            <div key={title} className="tl-card" style={{ padding: '24px', transition: 'all 0.15s ease' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(37,99,166,0.3)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.boxShadow = ''; }}
            >
              <div style={{
                width: 38, height: 38, borderRadius: 9,
                background: 'rgba(37,99,166,0.08)', border: '1px solid rgba(37,99,166,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 14,
              }}>
                <Icon size={17} color="var(--color-blue)" />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>{title}</h3>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>{desc}</p>
              <span style={{
                display: 'inline-block',
                padding: '3px 10px', borderRadius: 6,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-default)',
                fontSize: 11, fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
              }}>
                {tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Research / Benchmark ───────────────────────────────────── */
function Research() {
  const data = [
    { model: 'Text Unimodal (RoBERTa)', acc: 74.2, f1: 72.8, cons: null, evid: null },
    { model: 'Vision Unimodal (ViT-B/16)', acc: 68.5, f1: 66.9, cons: null, evid: null },
    { model: 'Feature Concat (SpotFake+)', acc: 81.4, f1: 80.3, cons: 48.2, evid: null },
    { model: 'TruthLens (Ours)', acc: 91.6, f1: 90.8, cons: 89.4, evid: 88.7, ours: true },
  ];

  return (
    <section id="research" style={{ padding: '100px 24px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-default)', borderBottom: '1px solid var(--border-default)' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-blue)', marginBottom: 12 }}>
            Research
          </div>
          <h2 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', marginBottom: 14 }}>
            Outperforming baselines by design
          </h2>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)' }}>
            Evaluated on the Fakeddit Benchmark (1M posts) and MultiFC.
          </p>
        </div>

        <div className="tl-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-default)' }}>
                {['Architecture', 'Accuracy', 'Macro F1', 'Consistency', 'Evidence Grounding'].map(h => (
                  <th key={h} style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map(({ model, acc, f1, cons, evid, ours }) => (
                <tr key={model} style={{
                  borderBottom: '1px solid var(--border-subtle)',
                  background: ours ? 'rgba(37,99,166,0.04)' : 'transparent',
                }}>
                  <td style={{ padding: '14px 18px', fontWeight: ours ? 700 : 500, color: 'var(--text-primary)' }}>
                    {model}
                    {ours && (
                      <span style={{
                        marginLeft: 8, padding: '2px 8px', borderRadius: 99,
                        fontSize: 10.5, fontWeight: 700,
                        background: 'rgba(37,99,166,0.12)',
                        color: 'var(--color-blue)',
                        border: '1px solid rgba(37,99,166,0.25)',
                      }}>Ours</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 18px', fontFamily: 'var(--font-mono)', fontWeight: ours ? 800 : 500, color: ours ? 'var(--color-green)' : 'var(--text-secondary)' }}>
                    {acc.toFixed(1)}%
                  </td>
                  <td style={{ padding: '14px 18px', fontFamily: 'var(--font-mono)', fontWeight: ours ? 700 : 400, color: ours ? 'var(--color-green)' : 'var(--text-secondary)' }}>
                    {f1.toFixed(1)}%
                  </td>
                  <td style={{ padding: '14px 18px', fontFamily: 'var(--font-mono)', color: cons ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                    {cons ? `${cons.toFixed(1)}%` : '—'}
                  </td>
                  <td style={{ padding: '14px 18px', fontFamily: 'var(--font-mono)', color: evid ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                    {evid ? `${evid.toFixed(1)}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          Fakeddit (1,063,149 posts) · MultiFC (36,000+ claims) · IMD Technical Report 2026
        </p>
      </div>
    </section>
  );
}

/* ── FAQ ────────────────────────────────────────────────────── */
function FAQ() {
  const [open, setOpen] = useState(null);
  const items = [
    {
      q: 'What types of content can TruthLens analyse?',
      a: 'TruthLens accepts text claims, headlines, social media posts, and optionally paired images. It performs best with multimodal pairs but supports text-only analysis.',
    },
    {
      q: 'How does TruthLens retrieve evidence?',
      a: 'Dense FAISS vector search retrieves the most semantically similar passages from a curated knowledge base of authoritative fact-checking sources including CDC, Reuters, AP, WHO, NASA, and Snopes.',
    },
    {
      q: 'What do the four verdict classes mean?',
      a: '"True / Mostly True" means supported by evidence. "Misleading" means often authentic content used in a false context. "False / Mostly False" means refuted by evidence. "Unverifiable" means insufficient grounding is available.',
    },
    {
      q: 'What is cross-modal consistency?',
      a: 'It measures whether the visual content and the text claim semantically align. A low consistency score (< 40%) flags potential out-of-context media — a common misinformation technique using real images with false captions.',
    },
    {
      q: 'Is this a production fact-checking service?',
      a: 'TruthLens is an academic research prototype developed as an IMD project. It demonstrates state-of-the-art multimodal misinformation detection methodology. Human judgment should always complement AI-assisted fact-checking.',
    },
  ];

  return (
    <section id="faq" style={{ padding: '100px 24px' }}>
      <div style={{ maxWidth: 740, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-blue)', marginBottom: 12 }}>
            FAQ
          </div>
          <h2 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Common questions
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {items.map(({ q, a }, i) => (
            <div key={i} className="tl-card" style={{ overflow: 'hidden', marginBottom: 4 }}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                style={{
                  width: '100%', padding: '18px 22px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-primary)' }}>{q}</span>
                {open === i
                  ? <ChevronUp size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
                  : <ChevronDown size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />}
              </button>
              {open === i && (
                <div style={{
                  padding: '0 22px 18px',
                  fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 14,
                }}>
                  {a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Footer ─────────────────────────────────────────────────── */
function LandingFooter({ onEnterApp }) {
  return (
    <footer style={{
      borderTop: '1px solid var(--border-default)',
      background: 'var(--bg-secondary)',
      padding: '48px 24px',
    }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 26, height: 26, borderRadius: 7, background: 'var(--color-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={14} color="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>TruthLens</span>
          </div>

          <div style={{ textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
            Rishabh Raj · Darsh Goswami · Disha Sinha · Dhruv Kumar<br />
            <span style={{ opacity: 0.7 }}>Intelligent Model Design using AI (IMD) · 2026</span>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <a href="https://github.com/rishabbhhra/Truthlens" target="_blank" rel="noopener noreferrer" className="btn-ghost" style={{ fontSize: 12 }}>
              GitHub <ExternalLink size={12} />
            </a>
            <button onClick={onEnterApp} className="btn-primary" style={{ fontSize: 12, padding: '7px 14px' }}>
              Open App
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ── Main Export ─────────────────────────────────────────────── */
export default function LandingPage({ onEnterApp }) {
  return (
    <div style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      <LandingNav onEnterApp={onEnterApp} />
      <Hero onEnterApp={onEnterApp} />
      <HowItWorks />
      <Capabilities />
      <Research />
      <FAQ />
      <LandingFooter onEnterApp={onEnterApp} />
    </div>
  );
}
