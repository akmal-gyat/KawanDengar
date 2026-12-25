# KawanDengar

A lightweight, high-contrast web app (PWA) for two-way face-to-face conversations between Deaf/hard-of-hearing users and hearing people in Indonesia.

It turns spoken Indonesian into large, readable live captions in real time, and gives Deaf/hard-of-hearing users a quick reply screen they can flip 180° across the table or read aloud with Text-to-Speech — right from a browser link, no app store install needed.

---

## Why I built this

I started by reading through local studies, papers, and user reviews on how Deaf and hard-of-hearing people handle everyday conversations in Indonesia (ordering food, talking to cashiers, asking directions, or sitting in class):

- **Scale:** WHO estimates around 466 million people worldwide live with hearing loss, and Indonesia ranks among the top 4 countries in Asia with an estimated prevalence of about 4.6% ([Alomedika / Kemenkes RI](https://www.alomedika.com/penyakit/telinga-hidung-tenggorokan/tuli/epidemiologi)).
- **Public-space friction:** A 2024 accessibility study noted that hearing people often instinctively raise their voice or shout when speaking to someone who is Deaf — which frequently makes them feel embarrassed or like they're being yelled at. The same study reports that 37.2% of Deaf respondents went a year without sign language access in services they needed ([Jurnal Al-Qalam, 2024](https://jurnal.stiq-amuntai.ac.id/index.php/al-qalam/article/download/3596/1607)).
- **Sign language gap:** BISINDO is a natural language and an important part of Deaf identity in Indonesia ([Jurnal Informasi, UNY](https://journal.uny.ac.id/index.php/informasi/article/download/17727/pdf_1)), yet most hearing people — sometimes even within the same family — don't know formal sign language and rely on gestures, expressions, and short written notes ([UAJY Thesis, 2025](https://repository.uajy.ac.id/id/eprint/34628/)).
- **Gaps in existing tools:** Google's Live Transcribe launched Android-only (no native iPhone app), requires constant internet, and initially struggled with saving conversation transcripts ([Tirto.id](https://tirto.id/live-transcribe-aplikasi-komunikasi-bagi-para-tuli-dF81)). Even newer transcription apps see accuracy drop on fast speech, regional accents, and overlapping voices, while some paid apps raise privacy concerns by processing audio in the cloud ([Transkriptor review, 2026](https://transkriptor.com/id/aplikasi-transkripsi-untuk-ponsel/)).

> **Note on research scope:** This v1 is grounded in secondary research rather than in-person interviews. No fabricated quotes. Next step after deploying is running real usability tests (including noisy-room checks) and documenting what needs fixing.

---

## Features

- **Live Indonesian Captions (`SpeechRecognition`, `id-ID`):** Streams finalized and interim words in large, readable text with auto-scroll, automatic restart after browser pauses, and clear visual listening indicators (no audio cues required).
- **Two-way `Balas Cepat` Overlay:** Fullscreen reply pad with a **Putar 180°** toggle (so you can place the phone flat across a table for the other person to read), 5 one-tap quick phrases, and **Bacain** (Indonesian Text-to-Speech via `SpeechSynthesis`, which automatically pauses the mic while speaking).
- **Accessible Themes & Font Controls:** Three themes (**Obsidian** glassmorphism with pure white text, **Gelap**, and **Terang**), plus `A-` / `A+` caption sizing (`20px–48px`), `44px+` touch targets, keyboard-friendly `<dialog>` modals, and `prefers-reduced-motion` support.
- **Local Privacy-First History:** Save, copy, or delete conversation transcripts stored strictly in `localStorage` on your device — no login, no database, no server storing audio.
- **Installable PWA:** Includes a web manifest, generated PNG icons (`192px`, `512px`, maskable), and a service worker shell so it can be added to a phone's Home Screen.

---

## How to use

### Using the web app
1. Open the deployed HTTPS link in **Google Chrome** (Android or Desktop recommended).
2. Tap **Mulai** and allow microphone permission when prompted.
3. Let the other person speak in Indonesian — live captions will appear inside the main panel. Use `A-` / `A+` to resize or switch themes (**Obsidian / Gelap / Terang**) anytime.
4. Tap **Salin** to copy text, **Simpan** to save it to **Riwayat Tersimpan**, or **Hapus** to clear the screen.
5. To reply, tap **Balas**: type your message or pick a quick phrase, then tap **Putar 180°** to show it across the table or **Bacain** to read it aloud.
6. Optional: use your browser menu → **Add to Home Screen** to install KawanDengar like an app.

### Running locally
```bash
npm install
npm run dev
```

For a production build (also generates PWA icons in `dist/icons/` and `dist/sw.js`):
```bash
npm run build
npm run preview
```

---

## Tech stack

- **Frontend:** React 19 + Vite + Tailwind CSS v4
- **Speech-to-Text:** Browser `Web Speech API` (`SpeechRecognition`, `lang: 'id-ID'`)
- **Text-to-Speech:** Browser `SpeechSynthesis` API (`lang: 'id-ID'`, `rate: 0.92`)
- **Storage:** `localStorage` (`kawandengar_history_v1`)
- **PWA:** Web App Manifest + custom Service Worker (`scripts/sw.js` & `scripts/build-pwa.mjs`)

---

## Known limitations

- **Browser support:** Continuous Indonesian `SpeechRecognition` works best on **Google Chrome (Android & Desktop)**. Safari and Chrome on iOS (WebKit) have inconsistent live caption support, though **Balas Cepat**, **Putar 180°**, **Bacain**, themes, and history work normally.
- **Internet required for speech recognition:** The app shell caches offline, but browser speech-to-text still requires an active connection.
- **Noisy environments:** Background music, overlapping voices, and strong regional accents will still affect transcription accuracy.
- **Next step:** If developed further beyond a web prototype, a native iOS app using SwiftUI and Apple's Speech framework would resolve browser limitations and unlock deeper VoiceOver, Dynamic Type, and haptic integration.

---

## References

- [Alomedika — Epidemiologi Tuli (WHO & Kemenkes RI)](https://www.alomedika.com/penyakit/telinga-hidung-tenggorokan/tuli/epidemiologi)
- [Jurnal Al-Qalam (2024) — Aksesibilitas untuk Teman Tuli di Ruang Publik](https://jurnal.stiq-amuntai.ac.id/index.php/al-qalam/article/download/3596/1607)
- [UAJY Repository (2025) — Komunikasi Teman Tuli tanpa Kompetensi Bahasa Isyarat](https://repository.uajy.ac.id/id/eprint/34628/)
- [Jurnal Informasi UNY (2018) — BISINDO sebagai Budaya Tuli](https://journal.uny.ac.id/index.php/informasi/article/download/17727/pdf_1)
- [Tirto.id — Live Transcribe, Aplikasi Komunikasi bagi Para Tuli](https://tirto.id/live-transcribe-aplikasi-komunikasi-bagi-para-tuli-dF81)
- [Transkriptor (2026) — Review Aplikasi Transkripsi Ponsel](https://transkriptor.com/id/aplikasi-transkripsi-untuk-ponsel/)