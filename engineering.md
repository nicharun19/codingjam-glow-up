# GlowUp — Engineering Design Doc

**Author:** Staff Engineer
**Status:** Draft v0.1
**Last updated:** 2026-06-30
**Reviewers:** TBD

---

## 1. Summary

We are building GlowUp, a single-page web application for instant, realistic AI hairstyle try-ons and sassy virtual stylist reviews. The system consists of a lightweight vanilla HTML/CSS/JS frontend served by a FastAPI backend in Python. The core engineering choice is to combine Vertex AI Imagen 3 (for high-fidelity image-to-image edit/inpainting) with Google Gemini 2.5 Flash (for fast, structured generation of the sassy stylist review card). This ensures realistic hairstyles under a strict 5-second latency budget without requiring heavy client-side processing.

## 2. Assumptions

- **Target scale:** <10k DAU in v1.
- **Latency budget:** p95 < 5s for the complete try-on and review generation loop.
- **Platform:** Mobile-responsive web application (Safari/Chrome on iOS and Android).
- **Cost ceiling:** <$0.05 per try-on generation (model calls).
- **Out of scope:** Custom prompt entry, user profiles, image saving to cloud databases, and multi-image uploads.

## 3. Goals & non-goals

**Goals (v1):**
- Enable users to upload a selfie and receive a high-quality before/after side-by-side hairstyle edit.
- Provide 4 pre-configured hairstyle edits (Bangs, Pixie Cut, Long Waves, Buzz Cut) with consistent and predictable quality.
- Generate a stylized stylist review receipt containing custom text and a 1-10 star vibe check under 5 seconds.
- Maintain client session state purely in-memory/localStorage with no backend databases.

**Non-goals (v1):**
- **No User Management:** No logins, sign-ups, or user tables.
- **No Infinite Scaling:** Single VM deployment with minimal docker containerization. Will not scale beyond 10k DAU without adding caching or queue tiers.
- **No Image hosting/storage:** Images are processed in-memory and temporary storage, then discarded immediately after serving to avoid PII storage concerns.

## 4. Architecture

```mermaid
flowchart TD
    Client[Vanilla JS SPA] -->|POST /api/glowup| API[FastAPI Server]
    API -->|Base64 Image + Mask + Preset Prompt| Imagen[Vertex AI Imagen 3 API]
    API -->|Preset selection| Gemini[Gemini 2.5 Flash API]
    Imagen -->|Transformed Image| API
    Gemini -->|Stylist Review JSON| API
    API -->|JSON with Transformed Image + Review| Client
```

**What's here:**
- **Frontend SPA** — Single index.html and modern CSS/JS serving the upload interface and the vertical slider mask.
- **FastAPI Backend** — Python web server running Uvicorn that routes requests, calls external AI APIs, and serves static files.
- **Vertex AI Imagen 3** — Handles the image editing task (inpainting/image-to-image) to overlay the selected hairstyle preset.
- **Gemini 2.5 Flash** — Generates the custom stylist commentary and vibe rating.

**What's deliberately NOT here:**
- **No Relational Database** — No PostgreSQL/MySQL. Session data is transient.
- **No Object Storage (S3/GCS)** — Images are passed as Base64/DataURIs directly to avoid the latency and cost of cloud bucket reads/writes.

## 5. Key components

### Image Processor Service
- **Responsibility:** Accepts the uploaded selfie, resizes/crops it client-side to 1024x1024 to save bandwidth, and performs basic image preparation before sending it to the backend.
- **Tech choice:** HTML Canvas API (Frontend) + Pillow library (Backend).
- **Why this choice:** Simple, standard, zero external dependency.
- **Interface:** `resizeSelfie(file: File): Promise<string>` (Base64)

### AI Orchestrator
- **Responsibility:** Coordinates parallel requests to Imagen 3 (for hairstyle edit) and Gemini 2.5 Flash (for stylist review) to minimize latency.
- **Tech choice:** Python `asyncio` + `google-genai` SDK.
- **Why this choice:** Native async support in FastAPI allows concurrent API calls without blocking threads.
- **Interface:** `async def generate_glowup(image_bytes: bytes, preset: str) -> Tuple[bytes, dict]`

---

## 6. Data model

All state is local and transient. No database schemas are required.
Data exchanged across the API utilizes the following TypeScript definition:

```typescript
type GlowUpRequest = {
  image: string;       // Base64-encoded JPEG image of user selfie
  preset: 'bangs' | 'pixie' | 'waves' | 'buzz';
};

type GlowUpResponse = {
  originalImage: string;    // Base64-encoded JPEG (echoed or cropped)
  transformedImage: string; // Base64-encoded JPEG returned from Imagen
  review: {
    stylistName: string;    // "Vivian"
    commentary: string;     // Custom sassy review
    vibeScore: number;      // Rating between 1 and 10
  };
};
```

---

## 7. API surface

### `POST /api/glowup`

- **Input:** `GlowUpRequest` (JSON payload with Base64 image and selected preset).
- **Output:** `GlowUpResponse` (JSON payload containing original image, modified image, and structured review data).
- **Errors:**
  - `400 Bad Request` (Invalid image format or missing parameters).
  - `422 Unprocessable Entity` (Face detection failed in selfie).
  - `504 Gateway Timeout` (Vertex AI or Gemini failed to respond under the latency limit).
- **Latency budget:** p95 < 4.5 seconds end-to-end.

---

## 8. Key trade-offs (with rejected alternatives)

### Decision: Parallel Model Calls (Imagen + Gemini)
- **Chose:** Calling Imagen 3 and Gemini 2.5 Flash concurrently using `asyncio.gather`.
- **Considered:** Sequential calls (e.g. Call Imagen 3 first, then pass the output image to Gemini to write a comment based on the actual result).
- **Why we picked this:** Latency budget. Calling them sequentially would add up to 7-8 seconds of total wait time, violating the p95 < 5s limit. By generating the review based on the preset + random seed concurrently with the image generation, we reduce latency to the max of either call (~3.5s).

### Decision: Base64 Payloads vs. Signed URL Uploads
- **Chose:** Directly posting Base64 strings.
- **Considered:** Uploading files to Google Cloud Storage (GCS) and passing GCS URIs to Imagen.
- **Why we picked this:** Simple setup, zero cloud storage costs, and lower overall latency for v1 scale. GCS operations add overhead that isn't justified for transient session-based images.

---

## 9. Risks & unknowns

- **Imagen Latency Spike** — Likelihood: Medium. Mitigation: Implement a strict 4.5s timeout on model calls and return a placeholder/fallback hairstyle visual or error message gracefully.
- **Inpainting Mask Quality** — Likelihood: High (varying face shapes/existing hair). Mitigation: Use a preset-defined bounding box mask centered around the top/front of the detected head area rather than manual client-side masking.

---

## 10. Testing strategy

### Unit tests (must have):
- `tests/test_image_processing.py` — Test that the server-side image preprocessing crops and scales input images correctly without corruption.
- `tests/test_prompts.py` — Validate that the stylist system prompt correctly requests and receives structured JSON from Gemini 2.5 Flash containing the fields: `stylistName`, `commentary`, and `vibeScore`.
- `tests/test_api_validation.py` — Ensure that requests with invalid inputs (e.g. empty image strings, unsupported presets) return a `400` status code.

### Integration tests (one per happy path):
- **Core Transformation Flow Integration Test** — Mock the external API calls to Vertex AI and Gemini. Assert that sending a valid image and the `bangs` preset to `/api/glowup` returns a valid `200` status code containing `originalImage`, `transformedImage`, and the structured `review` object.

### Deliberately not tested (and why):
- **AI Output Realism** — We do not test the aesthetic quality of the returned AI images automatically since it is highly subjective and easily checked during manual QA.
- **Slider UI Physics** — The touch/drag responsiveness of the vertical slider is purely client-side/visual and will be verified manually.

---

## 11. Rollout & monitoring

- **Rollout:** Deploy backend via Render or Cloud Run. Distribute URL to internal QA and a small test group.
- **Monitoring:** Track `POST /api/glowup` latency and HTTP 5xx error rates.
- **Rollback plan:** Redeploy the previous stable build hash immediately.

## 12. Cost & capacity

- **Per-user cost:**
  - Imagen 3 generation: ~$0.03 / image.
  - Gemini 2.5 Flash: ~$0.0001 / call.
  - Total per try-on: ~$0.0301.
- **Monthly budget at v1 scale (1,000 DAU, 3 try-ons/user/day):**
  - 3,000 requests/day = 90,000 requests/month.
  - Total Monthly Cost: 90,000 × $0.0301 ≈ $2,709.
- **What breaks at 10× scale:** Vertex AI rate limits (TPM/RPM limits on free/starter tiers). We would need to request quota increases and implement a queue system to handle rate limiting.

## 13. Open questions

- [ ] Does the standard Vertex AI sandbox account include sufficient quota for Imagen 3 editing, or do we need to set up a billing profile? (Owner: Tech Lead)

## 14. Out of scope (will not do)

- **No image download button** — users must screenshot their results.
- **No background replacement** — only the hair region is modified.
