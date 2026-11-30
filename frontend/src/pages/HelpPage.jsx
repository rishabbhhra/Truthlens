import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Github, Mail, BookOpen, Zap } from 'lucide-react';

const FAQS = [
  {
    q: 'How does TruthLens determine if content is misleading?',
    a: 'TruthLens uses a three-pronged fusion approach: (1) a fine-tuned RoBERTa text classifier evaluates claim-level language patterns, (2) a CLIP-based image–text consistency module checks whether the visual content aligns with the text, and (3) a semantic evidence retrieval system searches authoritative sources and scores claim support. The three signals are fused via configurable weights (α, β, γ) to produce a final verdict.'
  },
  {
    q: 'Does TruthLens use any real datasets?',
    a: 'Yes. The system is evaluated on FakeNewsNet (PolitiFact + GossipCop), LIAR benchmark, and a custom curated multimodal dataset. The evidence retrieval layer indexes passages from CDC, WHO, Reuters, AP, NASA, Snopes, and NOAA.'
  },
  {
    q: 'What do the confidence scores mean?',
    a: 'Confidence scores represent the model\'s calibrated probability across verdict classes (True, Misleading, False, Unverifiable). A high confidence does not mean the verdict is correct — it means the model\'s internal signals are strongly aligned. Always review the supporting evidence alongside the confidence score.'
  },
  {
    q: 'What is Grad-CAM and why is it shown?',
    a: 'Gradient-weighted Class Activation Mapping (Grad-CAM) highlights the regions of an uploaded image that most influenced the classification decision. It is shown as a heatmap overlay to make the model\'s reasoning interpretable and auditable.'
  },
  {
    q: 'What does the token attribution view show?',
    a: 'Token attribution uses gradient-based saliency to highlight which words in the input text most strongly influenced the final verdict. Tokens highlighted in green support the detected verdict; red tokens push against it.'
  },
  {
    q: 'Can TruthLens analyze URLs or full articles?',
    a: 'The current version supports plain text and image inputs. URL-based article fetching is under development. You can copy-paste article text and upload accompanying images for now.'
  },
  {
    q: 'Is TruthLens production-ready?',
    a: 'TruthLens is an academic research project. While it uses production-quality engineering practices, it should not be used as the sole decision-making tool for critical fact-checking. Always cross-reference verdicts with primary sources.'
  },
  {
    q: 'Where can I find the source code?',
    a: 'The full source code is available at github.com/rishabbhhra/Truthlens under an open academic license.'
  }
];

function FAQItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid var(--color-border)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1rem 0', background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--color-text-primary)', textAlign: 'left', gap: '1rem'
        }}
      >
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{faq.q}</span>
        <ChevronDown size={16} style={{
          color: 'var(--color-text-muted)', flexShrink: 0,
          transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s'
        }} />
      </button>
      {open && (
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', lineHeight: 1.65, paddingBottom: '1rem' }}>
          {faq.a}
        </p>
      )}
    </div>
  );
}

export default function HelpPage() {
  return (
    <div className="p-6 md:p-8 animate-fade-in" style={{ maxWidth: '720px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>Help &amp; Support</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>Frequently asked questions and resources.</p>
      </div>

      {/* Quick links */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { icon: Github, label: 'Source Code', href: 'https://github.com/rishabbhhra/Truthlens', desc: 'View on GitHub' },
          { icon: BookOpen, label: 'Documentation', href: 'https://github.com/rishabbhhra/Truthlens/blob/main/README.md', desc: 'README & setup guide' },
          { icon: Zap, label: 'API Reference', href: '/api/v1/docs', desc: 'FastAPI Swagger UI' },
        ].map((link, i) => (
          <a key={i} href={link.href} target="_blank" rel="noopener noreferrer" className="tl-card"
            style={{ padding: '1rem 1.25rem', textDecoration: 'none', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '8px', background: 'var(--color-blue-tint)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <link.icon size={16} style={{ color: 'var(--color-blue)' }} />
            </div>
            <div>
              <p style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--color-text-primary)' }}>{link.label}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.1rem' }}>{link.desc}</p>
            </div>
          </a>
        ))}
      </div>

      {/* FAQ */}
      <div className="tl-card" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
          Frequently Asked Questions
        </h2>
        <div style={{ marginTop: '0.75rem' }}>
          {FAQS.map((faq, i) => <FAQItem key={i} faq={faq} />)}
        </div>
      </div>
    </div>
  );
}
