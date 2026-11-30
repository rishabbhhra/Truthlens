import React, { useRef, useState } from 'react';
import { Upload, X, Search, FileImage, AlertCircle, Sparkles } from 'lucide-react';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/tiff'];

export default function ImageUploadPanel({
  file,
  previewUrl,
  caption,
  onCaptionChange,
  onFileSelect,
  onClearFile,
  onSubmit,
  loading,
  samples = [],
  onSelectSample,
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const validateAndSet = (selected) => {
    setValidationError(null);
    if (!selected) return;
    if (selected.type && !ACCEPTED_TYPES.includes(selected.type.toLowerCase())) {
      setValidationError('Unsupported file format. Please upload JPEG, PNG, WebP, GIF, BMP, or TIFF.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setValidationError('File exceeds the 10 MB maximum upload limit.');
      return;
    }
    onFileSelect(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) validateAndSet(dropped);
  };

  return (
    <div className="tl-card" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Upload Image for Provenance Investigation
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
            Upload an image and optional caption to search visual matches and verify contextual consistency.
          </p>
        </div>
      </div>

      {/* Sample Scenarios */}
      {samples.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            <Sparkles size={12} style={{ color: 'var(--color-blue)' }} />
            Quick Test Cases
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {samples.map((s) => (
              <div key={s.id} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '6px 11px' }}
                  onClick={() => onSelectSample(s, 'misleading')}
                  disabled={loading}
                >
                  Test Misleading Reuse: {s.scene_key.replace('_', ' ')}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 12, padding: '6px 10px', border: '1px solid var(--border-default)' }}
                  onClick={() => onSelectSample(s, 'consistent')}
                  disabled={loading}
                >
                  Test Historical Consistent
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drag and Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !previewUrl && inputRef.current?.click()}
        className={`tl-upload ${dragOver ? 'dragover' : ''}`}
        style={{
          padding: previewUrl ? '16px' : '32px 20px',
          borderRadius: 12,
          border: `1.5px dashed ${dragOver ? 'var(--color-blue)' : 'var(--border-strong)'}`,
          background: dragOver ? 'rgba(37,99,166,0.05)' : 'var(--bg-secondary)',
          cursor: previewUrl ? 'default' : 'pointer',
          transition: 'all 0.15s ease',
          marginBottom: 16,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          style={{ display: 'none' }}
          onChange={(e) => validateAndSet(e.target.files?.[0])}
        />

        {previewUrl ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <img
              src={previewUrl}
              alt="Uploaded preview"
              style={{
                width: 120,
                height: 90,
                objectFit: 'cover',
                borderRadius: 8,
                border: '1px solid var(--border-default)',
                background: 'var(--bg-primary)',
              }}
            />
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                <FileImage size={15} style={{ color: 'var(--color-blue)' }} />
                <span>{file?.name || 'Selected image'}</span>
              </div>
              {file?.size && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 10px', fontFamily: 'var(--font-mono)' }}>
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={() => inputRef.current?.click()}
                  disabled={loading}
                >
                  Replace Image
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 12, padding: '5px 10px', color: 'var(--color-red)' }}
                  onClick={onClearFile}
                  disabled={loading}
                >
                  <X size={13} style={{ marginRight: 4 }} /> Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 10,
              background: 'rgba(37,99,166,0.1)', color: 'var(--color-blue)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 10px',
            }}>
              <Upload size={19} />
            </div>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
              Drag &amp; drop an image here, or click to browse
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
              Supports JPEG, PNG, WebP, GIF, BMP, TIFF up to 10 MB
            </p>
          </div>
        )}
      </div>

      {validationError && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 12px', borderRadius: 8, marginBottom: 14,
          background: 'rgba(201,75,80,0.08)', border: '1px solid rgba(201,75,80,0.25)',
          color: 'var(--color-red)', fontSize: 12.5,
        }}>
          <AlertCircle size={15} />
          <span>{validationError}</span>
        </div>
      )}

      {/* Optional Caption / Claim */}
      <div style={{ marginBottom: 16 }}>
        <label
          htmlFor="reverse-image-caption"
          style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}
        >
          Associated Caption or Claim <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional — used for context verification)</span>
        </label>
        <textarea
          id="reverse-image-caption"
          className="tl-input"
          rows={2}
          placeholder='e.g. "Severe flooding occurred in Delhi today."'
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          style={{ width: '100%', resize: 'vertical', fontSize: 13.5 }}
          disabled={loading}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn-primary"
          disabled={!file || loading}
          onClick={onSubmit}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, padding: '10px 18px' }}
        >
          <Search size={15} />
          {loading ? 'Investigating Image…' : 'Start Reverse Image Investigation'}
        </button>
      </div>
    </div>
  );
}
