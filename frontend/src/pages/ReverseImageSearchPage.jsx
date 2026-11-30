import React, { useEffect, useState } from 'react';
import { ScanSearch, History, AlertCircle } from 'lucide-react';
import { LoadingSkeleton, ErrorState } from '../components/ui';
import ImageUploadPanel from '../components/reverse-image/ImageUploadPanel';
import ContextVerificationReport from '../components/reverse-image/ContextVerificationReport';

export default function ReverseImageSearchPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [samples, setSamples] = useState([]);
  const [recentList, setRecentList] = useState([]);

  const fetchRecent = () => {
    fetch('/api/v1/reverse-image/investigations?limit=6')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setRecentList(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  };

  useEffect(() => {
    fetch('/api/v1/reverse-image/samples')
      .then((r) => (r.ok ? r.json() : { samples: [] }))
      .then((d) => setSamples(d.samples || []))
      .catch(() => {});
    fetchRecent();
  }, []);

  const handleFileSelect = (selected) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setError(null);
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
  };

  const handleSelectSample = async (sample, mode) => {
    setError(null);
    try {
      const resp = await fetch(sample.image_endpoint);
      if (!resp.ok) throw new Error('Failed to load sample image');
      const blob = await resp.blob();
      const sampleFile = new File([blob], `${sample.id}.png`, { type: 'image/png' });
      handleFileSelect(sampleFile);
      setCaption(mode === 'misleading' ? sample.suggested_misleading_caption : sample.suggested_consistent_caption);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', file);
      if (caption.trim()) {
        formData.append('caption', caption.trim());
      }
      formData.append('max_results', '5');

      const resp = await fetch('/api/v1/reverse-image/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || `Request failed (HTTP ${resp.status})`);
      }
      setReport(data);
      fetchRecent();
    } catch (err) {
      setError(err.message || 'Reverse image investigation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadInvestigation = async (investigationId) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/v1/reverse-image/investigation/${investigationId}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || 'Could not load investigation');
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 animate-fade-in" style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: 'rgba(37,99,166,0.1)', color: 'var(--color-blue)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ScanSearch size={18} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Reverse Image Search
          </h1>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
          Investigate image provenance, perceptual hashes, visual matches, and whether an image is reused out of its original context.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <ImageUploadPanel
          file={file}
          previewUrl={previewUrl}
          caption={caption}
          onCaptionChange={setCaption}
          onFileSelect={handleFileSelect}
          onClearFile={handleClearFile}
          onSubmit={handleSubmit}
          loading={loading}
          samples={samples}
          onSelectSample={handleSelectSample}
        />

        {error && <ErrorState message={error} onRetry={file ? handleSubmit : undefined} />}

        {loading && (
          <div className="tl-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
              Running Reverse Image Search &amp; Context Verification…
            </div>
            <LoadingSkeleton height={22} width="65%" />
            <LoadingSkeleton height={84} />
            <LoadingSkeleton height={84} />
          </div>
        )}

        {!loading && report && <ContextVerificationReport report={report} />}

        {/* Saved Reverse Image Investigations */}
        {recentList.length > 0 && (
          <div className="tl-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <History size={15} style={{ color: 'var(--color-blue)' }} />
              <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                Recent Reverse Image Investigations
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentList.map((item) => (
                <button
                  key={item.investigation_id}
                  type="button"
                  onClick={() => handleLoadInvestigation(item.investigation_id)}
                  className="tl-surface"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: 12, padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)',
                    cursor: 'pointer', textAlign: 'left', width: '100%',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.user_caption || 'Image-only provenance check'}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {item.investigation_id} · {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-blue)', flexShrink: 0 }}>
                    {item.final_assessment}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
