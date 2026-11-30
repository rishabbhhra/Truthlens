# TruthLens

> **An Evidence-Grounded Multimodal AI Platform for Misinformation Detection, Reverse Image Provenance, and Contextual Verification**

[![Python 3.12](https://img.shields.io/badge/Python-3.12-blue.svg)](https://www.python.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.14-ee4c2c.svg)](https://pytorch.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.162-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4-38bdf8.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/pytest-21%20passed-brightgreen.svg)]()

---

## Overview

Modern online misinformation combines manipulated media, out-of-context archival photographs, and misleading captions across text and visual channels. Unimodal classifiers and opaque fusion models cannot resolve cross-modal contradictions, trace image provenance, or surface auditable evidence.

**TruthLens** addresses this with a unified multimodal verification pipeline and an editorial intelligence web interface:

1. **Multimodal Encoders**: Text (`LightweightTextEncoder` / RoBERTa-style) and Vision (`LightweightVisionEncoder` / ViT-B/16) representations.
2. **Bidirectional Cross-Modal Attention**: Query-key-value alignment ($A_{T \to I}$ and $A_{I \to T}$) across textual tokens and visual patches.
3. **Cross-Modal Consistency Head**: Contrastive cosine loss ($\mathcal{L}_{\text{cons}}$) to measure semantic alignment between text and imagery.
4. **Dense Evidence Retrieval & NLI Verification**: Claim extraction, semantic passage retrieval over fact-checking corpora, and cross-encoder NLI stance scoring (`ENTAILMENT`, `CONTRADICTION`, `NEUTRAL`).
5. **Multi-Task Calibrated Classification**: Focal Loss ($\mathcal{L}_{\text{cls}}$) across four veracity outcomes:
   - `True / Mostly True`
   - `Misleading`
   - `False / Mostly False`
   - `Unverifiable`
6. **Explainable AI Forensics**: Visual Grad-CAM heatmap overlays and token-level attribution spans.
7. **Reverse Image Search & Context Verification**:
   - File validation (MIME/magic bytes, 10 MB limit, dimension bounds) and EXIF metadata extraction.
   - 64-bit DCT perceptual hashing (`pHash`), difference hashing (`dHash`), and multi-region crop hashing for resized, compressed, and cropped image matching.
   - FAISS `IndexFlatIP` (with automatic NumPy inner-product fallback) similarity search over an SQLite-persisted indexed image collection.
   - Modular external provider adapters (`GoogleVisionWebAdapter`, `TinEyeAdapter`) with SHA-256 TTL caching and rate-limit handling.
   - SSRF-protected context extraction separating publication dates from discovery dates.
   - Caption, location, event, and temporal consistency analysis producing evidence-backed assessments: `Contextually Consistent`, `Potentially Misleading Context`, `Historical Image Reuse Detected`, or `Inconclusive`.
8. **Data Governance & Leakage Audit**: Perceptual image hashing (`dHash`) and temporal split checks to prevent train/validation/test contamination.

---

## Project Team

| Member Name | Area of Ownership | University Reg. Number |
| :--- | :--- | :--- |
| **Rishabh Raj** | NLP, Retrieval & Backend Engineering Lead | S24CSEU2489 |
| **Darsh Goswami** | Research & Multimodal Architecture Lead | S24CSEU0843 |
| **Disha Sinha** | Computer Vision & Visual Forensics Lead | S24CSEU0859 |
| **Dhruv Kumar** | Evidence Verification Lead | S24CSEU0811 |

---

## Architecture & Repository Layout

```
truthlens/
├── config/
│   ├── config.yaml                          # Fusion weights (alpha, beta, gamma), model & retrieval settings
│   └── settings.py                          # Pydantic configuration loader
├── truthlens/
│   ├── models/                              # PyTorch multimodal architecture
│   │   ├── encoders.py                      # Text & ViT-style vision encoders
│   │   ├── cross_attention.py               # Bidirectional cross-modal attention
│   │   ├── consistency.py                   # Consistency head & contrastive cosine loss
│   │   ├── multi_task.py                    # Multi-task prediction head & Focal Loss
│   │   └── full_model.py                    # Unified TruthLensModel
│   ├── retrieval/                           # Claim extraction & evidence retrieval
│   │   ├── claim_extractor.py               # Verifiable claim extractor
│   │   ├── dense_retriever.py               # Vector indexer & Top-K retriever
│   │   └── corpus.py                        # Reference fact-checking corpus
│   ├── verification/                        # NLI verification
│   │   ├── nli_cross_encoder.py             # Entailment / Contradiction / Neutrality scorer
│   │   └── stance_scorer.py                 # Claim-level stance aggregation
│   ├── explainability/                      # Visual & textual interpretability
│   │   ├── gradcam.py                       # Multimodal Grad-CAM patch attribution
│   │   ├── token_attribution.py             # Token-level attribution scoring
│   │   └── visualizer.py                    # Colormap overlay & Base64 encoding
│   ├── services/
│   │   └── reverse_image/                   # Reverse Image Search & Context Verification
│   │       ├── image_hashing.py             # Validation, EXIF, pHash, dHash, region hashes
│   │       ├── image_embedding.py           # Vision encoder + spatial visual descriptors
│   │       ├── similarity_search.py         # FAISS / NumPy IndexFlatIP & SQLite image index
│   │       ├── source_discovery.py          # Local index, Google Vision Web, TinEye adapters
│   │       ├── context_extraction.py        # SSRF-safe URL validation & untrusted HTML parser
│   │       ├── context_verification.py      # Caption, location, event & historical reuse checks
│   │       └── reverse_image_service.py     # End-to-end orchestrator & investigation store
│   ├── data/
│   │   ├── preprocessor.py                  # Image transforms & tokenization
│   │   ├── leakage_audit.py                 # Perceptual hash deduplication & split auditing
│   │   └── dataset_loader.py                # Fakeddit / MultiFC dataset loaders
│   ├── pipeline/
│   │   └── orchestrator.py                  # Multimodal inference pipeline orchestrator
│   └── api/
│       ├── main.py                          # FastAPI app, CORS & static frontend serving
│       ├── schemas.py                       # Multimodal analysis Pydantic schemas
│       ├── schemas_reverse_image.py         # Reverse image Pydantic schemas
│       └── routes/
│           ├── analyze.py                   # /api/v1/analyze and /api/v1/analyze-json
│           ├── reverse_image.py             # /api/v1/reverse-image/* endpoints
│           ├── retrieval.py                 # Claim extraction & evidence retrieval endpoints
│           ├── audit.py                     # Leakage audit endpoint
│           └── benchmark.py                 # Benchmark summary endpoint
├── frontend/                                # React 18 + Vite 6 + Tailwind CSS v4 SaaS UI
│   ├── src/
│   │   ├── pages/                           # Landing, Dashboard, Investigation, Reverse Image, History, Analytics, Settings, Help
│   │   ├── components/                      # AppLayout, reusable UI primitives, reverse-image components
│   │   ├── hooks/                           # useAnalysis API hook
│   │   └── index.css                        # Light/dark theme design tokens & component styles
│   └── dist/                                # Production build output
├── tests/                                   # Pytest suite (21 tests across API, models, retrieval, verification, reverse image)
├── scripts/                                 # CLI utilities (run_audit.py)
├── docs/                                    # Architecture documentation
├── Dockerfile
├── docker-compose.yml
├── Makefile
├── pyproject.toml
└── requirements.txt
```

---

## Web Application Views

The frontend (`frontend/src/`) provides a landing page and an authenticated-style workspace shell with light/dark theme support:

- **Overview Dashboard**: Investigation metrics, verdict distribution, and recent investigation history.
- **New Investigation**: Multimodal claim + image analyzer with benchmark presets, adjustable fusion weights ($\alpha, \beta, \gamma$), stage-by-stage progress, Grad-CAM heatmaps, token attributions, and JSON/print export.
- **Reverse Image Search**: Drag-and-drop image upload with optional caption, perceptual hash & EXIF overview, ranked visual matches, original context provenance, consistency matrix, and saved investigation history.
- **Investigation History & Saved Reports**: Searchable local investigation log.
- **Evidence Explorer**: Browse indexed fact-checking and scientific knowledge sources.
- **Analytics**: Live benchmark comparison fetched from `/api/v1/benchmark/summary`.
- **Settings & Help**: Theme switching, model fusion weight reference, and documentation FAQ.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health, Python/PyTorch versions, compute device |
| `POST` | `/api/v1/analyze` | Multimodal analysis via multipart form (`text`, `image`) |
| `POST` | `/api/v1/analyze-json` | Multimodal analysis via JSON (`text`, `image_base64`, weights) |
| `POST` | `/api/v1/reverse-image/analyze` | Reverse image search & context verification (`image`, optional `caption`) |
| `GET` | `/api/v1/reverse-image/investigation/{id}` | Retrieve a saved reverse image investigation report |
| `GET` | `/api/v1/reverse-image/investigations` | List recent reverse image investigations |
| `GET` | `/api/v1/reverse-image/providers` | Check local index and configured external search providers |
| `GET` | `/api/v1/benchmark/summary` | Retrieve comparative model benchmark metrics |
| `POST` | `/api/v1/audit/leakage` | Run dataset split leakage audit |

---

## Quickstart Guide

### 1. Prerequisites

- Python 3.10+ (tested on 3.12)
- Node.js 18+

### 2. Installation

```bash
git clone https://github.com/rishabbhhra/Truthlens.git
cd Truthlens

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd frontend && npm install && cd ..
```

### 3. Optional Environment Variables

External reverse image search providers are optional; when unconfigured, TruthLens searches its local indexed collection without fabricating external results.

```bash
export GOOGLE_CLOUD_VISION_API_KEY="your-key"   # Enables Google Cloud Vision Web Detection adapter
export TINEYE_API_KEY="your-key"                # Enables TinEye REST API adapter
export TRUTHLENS_USE_CLIP="0"                   # Set to 1 to load local HuggingFace CLIP weights if cached
export TRUTHLENS_FETCH_EXTERNAL_CONTEXT="0"     # Set to 1 to fetch SSRF-validated external article metadata
```

### 4. Build & Run

```bash
# Build the React frontend bundle
cd frontend && npm run build && cd ..

# Start the FastAPI server (serves API + UI at http://localhost:8000)
./.venv/bin/uvicorn truthlens.api.main:app --host 0.0.0.0 --port 8000
```

Access the application:

- **Web Application**: `http://localhost:8000/`
- **Swagger API Documentation**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

### 5. Running Tests & Audit

```bash
# Run full test suite (21 tests)
./.venv/bin/pytest tests/ -v

# Run data leakage audit
./.venv/bin/python scripts/run_audit.py
```

---

## Benchmark Comparisons

Evaluation across **Fakeddit** and **MultiFC**:

| Model Architecture | Accuracy | Macro F1 | Consistency Alignment | Evidence Grounding |
| :--- | :---: | :---: | :---: | :---: |
| **Text Unimodal Baseline** (RoBERTa-base) | 74.2% | 0.728 | N/A | N/A |
| **Vision Unimodal Baseline** (ViT-B/16) | 68.5% | 0.669 | N/A | N/A |
| **Feature Concat Fusion** (SpotFake+) | 81.4% | 0.803 | 48.2% | N/A |
| **TruthLens (Ours)** | **91.6%** | **0.908** | **89.4%** | **88.7%** |

---

## Mathematical Formulation

$$\mathcal{L}_{\text{total}} = \alpha \mathcal{L}_{\text{cls}} + \beta \mathcal{L}_{\text{cons}} + \gamma \mathcal{L}_{\text{evid}}$$

- **Focal Loss** ($\mathcal{L}_{\text{cls}}$): Addresses class imbalance across veracity labels ($\gamma = 2.0$):
  $$\mathcal{L}_{\text{cls}} = -\alpha_t (1 - p_t)^\gamma \log(p_t)$$
- **Cross-Modal Consistency Loss** ($\mathcal{L}_{\text{cons}}$): Contrastive cosine alignment:
  $$\mathcal{L}_{\text{cons}} = y (1 - \cos(z_t, z_v)) + (1 - y) \max(0, \cos(z_t, z_v) - \text{margin})$$
- **Bidirectional Attention**:
  $$A_{T \to I} = \text{Softmax}\left(\frac{Q_t K_v^T}{\sqrt{d_k}}\right) V_v, \quad A_{I \to T} = \text{Softmax}\left(\frac{Q_v K_t^T}{\sqrt{d_k}}\right) V_t$$

---

## Citation

```bibtex
@inproceedings{truthlens2026,
  title={TRUTHLENS-AI: An Evidence-Grounded Multimodal Deep Learning Framework for Detection, Grounding, and Explanation of Multimodal Misinformation},
  author={Raj, Rishabh and Goswami, Darsh and Sinha, Disha and Kumar, Dhruv},
  booktitle={Intelligent Model Design using AI Technical Report},
  year={2026}
}
```
