# TeksBantu

A lightweight, high-contrast web app (PWA) for two-way face-to-face conversations between Deaf/hard-of-hearing users and hearing people in Indonesia.

Built as a 1-month portfolio project ahead of Apple Developer Academy Indonesia applications. Focuses on real-time Indonesian captions, quick replies you can flip toward the person across the table, and zero setup (just open a link in the browser).

---

## Why I built this

I started by reading through local studies, papers, and user reviews on how Deaf and hard-of-hearing people actually navigate everyday conversations in Indonesia — ordering food, asking directions, talking to a cashier, or sitting in class.

A few things kept coming up:

- **Scale:** WHO estimates around 466 million people worldwide live with hearing loss, and Indonesia ranks among the top 4 countries in Asia with an estimated prevalence of about 4.6% ([Alomedika / Kemenkes RI](https://www.alomedika.com/penyakit/telinga-hidung-tenggorokan/tuli/epidemiologi)).
- **The awkward reality in public spaces:** A 2024 accessibility study found that hearing people often instinctively raise their voice or shout when talking to someone who is Deaf — which frequently ends up making them feel embarrassed or like they're being yelled at. The same study notes that 37.2% of Deaf respondents went a year without sign language access in services they needed ([Jurnal Al-Qalam, 2024](https://jurnal.stiq-amuntai.ac.id/index.php/al-qalam/article/download/3596/1607)).
- **Sign language gap:** BISINDO is a natural language and a core part of Deaf identity in Indonesia ([Jurnal Informasi, UNY](https://journal.uny.ac.id/index.php/informasi/article/download/17727/pdf_1)), yet most hearing people — sometimes even inside the same family — don't know formal sign language and fall back on gestures, expressions, and short written notes ([UAJY Thesis, 2025](https://repository.uajy.ac.id/id/eprint/34628/)).
- **Gaps in existing apps:** Tools like Google's Live Transcribe launched Android-only (no native iPhone app), need constant internet, and initially struggled with saving conversation transcripts ([Tirto.id](https://tirto.id/live-transcribe-aplikasi-komunikasi-bagi-para-tuli-dF81)). Even newer transcription apps still see accuracy drop on fast speech, regional accents, and overlapping voices, while some paid apps raise privacy concerns by processing audio in the cloud ([Transkriptor review, 2026](https://transkriptor.com/id/aplikasi-transkripsi-untuk-ponsel/)).

> **Honest note on research:** This initial spec is grounded in secondary research rather than in-person interviews. I'm not making up user quotes. Once the first working build is live, I'll run quick usability checks (including noisy-room earplug tests and gathering feedback from real users if possible) and document what broke and what I changed.

---

## What's in v1 (MVP Scope / PRD)

The goal is simple: two people should be able to talk across a table without passing the phone back and forth awkwardly or relying on audio cues.

| Problem from research | Decision in TeksBantu v1 |
| --- | --- |
| Hearing people shouting or not knowing how to respond | **Quick phrase chips** (*"Tolong bicara pelan"*, *"Boleh ketik saja?"*, *"Terima kasih"*) + **180° flip screen** so the other person reads directly across the table |
| Most hearing people don't know BISINDO | Visual-first, high-contrast UI (WCAG AA/AAA options) with pulsing mic status and optional haptic feedback (`navigator.vibrate`) instead of audio beeps |
| Live Transcribe is Android-only & transcripts aren't always convenient | Cross-device **PWA** (runs in the browser, installable to Home Screen) with local transcript history saved in `localStorage` (no account or backend required) |
| Accuracy drops on fast speech or noisy rooms | Keep transcript editing/clearing one tap away, and be upfront about Web Speech API limits in the UI and docs |

### Core screens
1. **Main Conversation Screen**
   - Top area: large, scrollable real-time Indonesian captions (`28px–44px`, adjustable with `A-` / `A+`).
   - Bottom bar: big Start/Stop Mic button with visual listening animation, Reply button, and Save button.
2. **Reply Overlay (Two-way communication)**
   - Fullscreen text input showing typed replies in huge text.
   - **Flip 180°** button so you can set the phone flat on a table and let the other person read.
   - **Speak** button using browser Text-to-Speech (`SpeechSynthesis`).
   - Row of customizable quick phrase chips for common situations.
3. **History & Accessibility Settings**
   - List of saved local transcripts (copy or delete anytime).
   - High-contrast theme switcher (Black/Yellow, Dark, Light) and font scale controls.

### Intentional non-goals (for v1)
To actually finish this in 30 days, I'm **not** building:
- User accounts, login, or cloud sync
- OCR / medicine label scanning
- BISINDO gesture recognition via camera
- Custom backend or paid speech-to-text API integration

---

## Tech stack

Kept intentionally lightweight so it runs fast on mid-range laptops/phones and deploys easily as a static site:

- **UI:** React + Vite + Tailwind CSS
- **Speech-to-Text:** Browser `Web Speech API` (`SpeechRecognition`, `lang: 'id-ID'`)
- **Text-to-Speech:** Browser `SpeechSynthesis` API
- **Feedback:** CSS visual indicators + `navigator.vibrate()` (when supported)
- **Storage:** `localStorage` (transcripts stay on device)
- **Hosting:** Vercel (HTTPS required for microphone permissions)

---

## Known limitations & trade-offs

- **Browser support:** `Web Speech API` works best in **Google Chrome (Android & Desktop)**. Safari on iOS has weaker/inconsistent support for continuous Indonesian recognition.
- **Requires internet:** Browser speech recognition relies on the browser vendor's speech service, so it won't transcribe offline.
- **Noisy environments:** Background music, overlapping voices, and strong regional accents will still cause transcription errors.
- **Long-term direction:** If this grows beyond a web prototype, moving to a native iOS app using Apple's Speech framework and SwiftUI would solve browser inconsistencies and improve accessibility integration (VoiceOver, Dynamic Type, haptics).

---

## 4-week roadmap

- [x] Secondary research & initial PRD
- [ ] **Week 1:** Wireframes in Figma (3 core screens) + contrast/typography check
- [ ] **Week 2:** Core Live Caption flow + mic visual feedback + Vercel deploy
- [ ] **Week 3:** Reply overlay (180° flip, TTS, quick phrases) + `localStorage` history
- [ ] **Week 4:** Usability test, bug fixes, short demo video, and portfolio case study

---

## Running locally

```bash
npm install
npm run dev
```

Note: microphone access requires `localhost` or `https://`. Test speech recognition in Chrome for the most reliable Indonesian (`id-ID`) output.

---

## References

- [Alomedika — Epidemiologi Tuli (WHO & Kemenkes RI)](https://www.alomedika.com/penyakit/telinga-hidung-tenggorokan/tuli/epidemiologi)
- [Jurnal Al-Qalam (2024) — Aksesibilitas untuk Teman Tuli di Ruang Publik](https://jurnal.stiq-amuntai.ac.id/index.php/al-qalam/article/download/3596/1607)
- [UAJY Repository (2025) — Komunikasi Teman Tuli tanpa Kompetensi Bahasa Isyarat](https://repository.uajy.ac.id/id/eprint/34628/)
- [Jurnal Informasi UNY (2018) — BISINDO sebagai Budaya Tuli](https://journal.uny.ac.id/index.php/informasi/article/download/17727/pdf_1)
- [Tirto.id — Live Transcribe, Aplikasi Komunikasi bagi Para Tuli](https://tirto.id/live-transcribe-aplikasi-komunikasi-bagi-para-tuli-dF81)
- [Transkriptor (2026) — Review Aplikasi Transkripsi Ponsel](https://transkriptor.com/id/aplikasi-transkripsi-untuk-ponsel/)
