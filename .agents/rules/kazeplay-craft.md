---
trigger: always_on
---
# KazePlay Engineering & Visual Craft Rules
# Synthesized from Anti-Slop (miqdadbadjuber/anti-slop), AGY-Fast (INK-Q/agy-fast),
# Conductor Spec-Driven Planning, and AI-For-UI (Emil Kowalski / aiforui.dev).

## 1. Anti-Slop Visual & Copywriting Gate
- Never use generic AI gradients, neon purple/cyan glassmorphism, floating clutter pills over photography, or repetitive template layouts.
- Every visual component must serve a clear functional or conceptual rationale (Swiss grid precision, archival paper `#faf9f6`, obsidian `#0e0e10`, restrained antique bronze `#9a7640` / `#d4b886`).
- Zero hollow AI buzzwords, fake testimonials, or code artifacts (`PACK_*`, HTML tags, backticks) in user-facing UI or social copy.
- Always keep catalog previews and live Studio Editor renders 1-to-1 visually faithful.

## 2. Emil Kowalski / AI-For-UI Motion & Micro-Interaction Rules
- Purposeful motion only: guide attention, communicate state transitions, or provide tactile physical confirmation (e.g., 3D printed receipt upon payment approval).
- Easing: default to `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-out`) for entrances, `ease-in-out` for positional glides; never raw `ease-in` for standard UI.
- 300ms Rule: standard UI transitions stay within `120ms–280ms`; micro-interactions (`button:active { transform: scale(0.97); }`) within `100ms–150ms`.
- Never animate modals/popovers from `scale(0)` — start from `scale(0.95)` or `scale(0.96)`.

## 3. AGY-Fast & Spec-Driven Execution
- Batch all independent file reads, edits, searches, and syntax/unit verifications in parallel turns.
- Verify every modified JS file with `node --check`, every Python module with `unittest`, and every live route after deployment.
- Security gate: all paid entitlements, Admin QA codes, and live `/u` & `/m` URLs must verify cryptographically server-side via HKDF/HMAC-SHA256 + `timingSafeEqual`.
