import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'kawandengar_history_v1';

const QUICK_PHRASES = [
  'Tolong bicara lebih pelan',
  'Boleh ketik saja?',
  'Mohon diulangi ya',
  'Terima kasih banyak',
  'Saya pakai teks bantuan',
];

const THEMES = {
  contrast: {
    id: 'contrast',
    label: 'Kontras',
    bg: 'bg-[#090909]',
    surface: 'bg-[#141414]',
    border: 'border-[#FFE600]/35',
    text: 'text-[#FFE600]',
    subtext: 'text-[#FFE600]/70',
    primaryBtn: 'bg-[#FFE600] text-[#090909] hover:bg-[#ffed4a]',
    secondaryBtn: 'bg-[#1C1C1C] text-[#FFE600] border border-[#FFE600]/45 hover:bg-[#262626]',
    activeMic: 'bg-[#FF3B30] text-white ring-4 ring-[#FF3B30]/40',
    chip: 'bg-[#1A1A1A] text-[#FFE600] border border-[#FFE600]/40 hover:bg-[#FFE600] hover:text-[#090909]',
    badgeListening: 'bg-[#FF3B30]/20 text-[#FF6B63] border border-[#FF3B30]/50',
    badgeIdle: 'bg-[#1A1A1A] text-[#FFE600]/80 border border-[#FFE600]/30',
  },
  dark: {
    id: 'dark',
    label: 'Gelap',
    bg: 'bg-[#0D1117]',
    surface: 'bg-[#161B22]',
    border: 'border-white/15',
    text: 'text-[#F0F6FC]',
    subtext: 'text-[#8B949E]',
    primaryBtn: 'bg-[#F0F6FC] text-[#0D1117] hover:bg-white',
    secondaryBtn: 'bg-[#21262D] text-[#F0F6FC] border border-white/15 hover:bg-[#30363D]',
    activeMic: 'bg-[#EF4444] text-white ring-4 ring-[#EF4444]/35',
    chip: 'bg-[#21262D] text-[#F0F6FC] border border-white/15 hover:bg-[#30363D]',
    badgeListening: 'bg-[#EF4444]/15 text-[#FCA5A5] border border-[#EF4444]/40',
    badgeIdle: 'bg-[#21262D] text-[#8B949E] border border-white/10',
  },
  light: {
    id: 'light',
    label: 'Terang',
    bg: 'bg-[#F8F9FA]',
    surface: 'bg-white',
    border: 'border-black/15',
    text: 'text-[#111827]',
    subtext: 'text-[#4B5563]',
    primaryBtn: 'bg-[#111827] text-white hover:bg-black',
    secondaryBtn: 'bg-white text-[#111827] border border-black/20 hover:bg-gray-100',
    activeMic: 'bg-[#DC2626] text-white ring-4 ring-[#DC2626]/30',
    chip: 'bg-white text-[#111827] border border-black/20 hover:bg-gray-100',
    badgeListening: 'bg-[#FEE2E2] text-[#B91C1C] border border-[#EF4444]/40',
    badgeIdle: 'bg-gray-100 text-[#4B5563] border border-black/10',
  },
};

const THEME_ORDER = ['contrast', 'dark', 'light'];

function getSpeechRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function vibrate(pattern = 40) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

export default function App() {
  const [themeKey, setThemeKey] = useState('contrast');
  const [fontSize, setFontSize] = useState(30);
  const [isListening, setIsListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState('');

  // Reply overlay state
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // History drawer state
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const captionEndRef = useRef(null);

  const theme = THEMES[themeKey];
  const speechSupported = Boolean(getSpeechRecognition());

  // Persist history
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  // Auto scroll caption box
  useEffect(() => {
    captionEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [finalText, interimText]);

  // Auto clear toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const showNotice = (msg) => setToast(msg);

  const startListening = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setErrorMsg(
        'Browser ini belum mendukung transkripsi suara langsung. Gunakan Google Chrome di Android atau Desktop untuk hasil terbaik.'
      );
      return;
    }

    setErrorMsg('');
    shouldListenRef.current = true;

    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let addedFinal = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          addedFinal += transcript.trim() + ' ';
        } else {
          interim += transcript;
        }
      }

      if (addedFinal) {
        setFinalText((prev) => (prev ? `${prev.trim()} ${addedFinal.trim()}` : addedFinal.trim()));
      }
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMsg('Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser lalu coba lagi.');
        shouldListenRef.current = false;
        setIsListening(false);
      } else if (event.error === 'network') {
        setErrorMsg('Koneksi internet dibutuhkan oleh browser untuk mengenali suara.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setErrorMsg(`Terjadi kendala suara (${event.error}). Coba ketuk Mulai lagi.`);
      }
    };

    recognition.onend = () => {
      setInterimText('');
      // Chrome stops recognition periodically; restart smoothly if user didn't tap Stop
      if (shouldListenRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      vibrate(40);
    } catch {
      setErrorMsg('Gagal menyalakan mikrofon. Pastikan tab lain tidak sedang mengunci mikrofon.');
    }
  };

  const stopListening = () => {
    shouldListenRef.current = false;
    setIsListening(false);
    setInterimText('');
    recognitionRef.current?.stop();
    vibrate([25, 30, 25]);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const cycleTheme = () => {
    const nextIdx = (THEME_ORDER.indexOf(themeKey) + 1) % THEME_ORDER.length;
    setThemeKey(THEME_ORDER[nextIdx]);
    vibrate(20);
  };

  const adjustFont = (delta) => {
    setFontSize((prev) => Math.min(48, Math.max(20, prev + delta)));
  };

  const handleSaveTranscript = () => {
    const clean = `${finalText} ${interimText}`.trim();
    if (!clean) {
      showNotice('Belum ada teks untuk disimpan');
      return;
    }

    const entry = {
      id: Date.now().toString(),
      text: clean,
      timestamp: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setHistory((prev) => [entry, ...prev]);
    vibrate(35);
    showNotice('Transkrip disimpan di perangkat');
  };

  const handleCopyText = async (text) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      showNotice('Teks berhasil disalin');
    } catch {
      showNotice('Gagal menyalin teks');
    }
  };

  const handleClearCurrent = () => {
    setFinalText('');
    setInterimText('');
    showNotice('Layar dibersihkan');
  };

  const handleSpeak = (textToSpeak) => {
    const clean = textToSpeak.trim();
    if (!clean) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showNotice('Fitur baca suara tidak didukung di browser ini');
      return;
    }

    window.speechSynthesis.cancel();
    if (isSpeaking) {
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'id-ID';
    utterance.rate = 0.92;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    vibrate(30);
    window.speechSynthesis.speak(utterance);
  };

  const deleteHistoryItem = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const hasContent = Boolean(finalText || interimText);

  return (
    <div className={`min-h-dvh flex flex-col transition-colors duration-200 ${theme.bg} ${theme.text}`}>
      {/* Header */}
      <header className={`sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 border-b ${theme.surface} ${theme.border}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`inline-block w-3 h-3 rounded-full shrink-0 ${
              isListening ? 'bg-[#FF3B30] animate-ping' : 'bg-current opacity-50'
            }`}
          />
          <h1 className="font-bold text-lg tracking-tight truncate">KawanDengar</h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => adjustFont(-4)}
            aria-label="Perkecil ukuran teks"
            className={`min-w-[44px] min-h-[44px] rounded-xl font-bold text-sm transition ${theme.secondaryBtn}`}
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => adjustFont(4)}
            aria-label="Perbesar ukuran teks"
            className={`min-w-[44px] min-h-[44px] rounded-xl font-bold text-sm transition ${theme.secondaryBtn}`}
          >
            A+
          </button>
          <button
            type="button"
            onClick={cycleTheme}
            aria-label="Ganti tema kontras"
            className={`min-h-[44px] px-3 rounded-xl font-semibold text-xs transition ${theme.secondaryBtn}`}
          >
            {theme.label}
          </button>
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            aria-label="Buka riwayat transkrip"
            className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center relative transition ${theme.secondaryBtn}`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {history.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF3B30] text-white text-[10px] font-bold flex items-center justify-center">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Status Row */}
      <div className="px-4 pt-3 flex items-center justify-between gap-2">
        <div
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide ${
            isListening ? theme.badgeListening : theme.badgeIdle
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isListening ? 'bg-[#FF3B30] animate-pulse' : 'bg-current opacity-60'
            }`}
          />
          {isListening ? 'Sedang mendengarkan (ID)' : 'Siap mendengarkan'}
        </div>

        {hasContent && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopyText(`${finalText} ${interimText}`)}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${theme.secondaryBtn}`}
            >
              Salin
            </button>
            <button
              type="button"
              onClick={handleSaveTranscript}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${theme.secondaryBtn}`}
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={handleClearCurrent}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-semibold ${theme.secondaryBtn}`}
            >
              Hapus
            </button>
          </div>
        )}
      </div>

      {/* Error or Unsupported Warning */}
      {(errorMsg || !speechSupported) && (
        <div className="mx-4 mt-3 p-3.5 rounded-xl bg-[#FF3B30]/15 border border-[#FF3B30]/50 text-sm leading-snug">
          {errorMsg ||
            'Browser ini belum mendukung Web Speech API. Buka di Google Chrome (Android / Desktop) agar Live Caption Bahasa Indonesia berjalan lancar.'}
        </div>
      )}

      {/* Caption Display */}
      <main className="flex-1 overflow-y-auto px-4 py-5">
        {!hasContent ? (
          <div className="h-full min-h-[45vh] flex flex-col items-center justify-center text-center px-4">
            <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center mb-4 ${theme.surface} ${theme.border}`}>
              <svg className="w-8 h-8 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
              </svg>
            </div>
            <p className="text-xl font-bold mb-1.5">Ketuk &ldquo;Mulai&rdquo; untuk menangkap suara</p>
            <p className={`text-sm max-w-xs leading-relaxed ${theme.subtext}`}>
              Teks percakapan akan tampil besar secara langsung. Gunakan tombol Balas untuk menampilkan atau membacakan balasanmu ke lawan bicara.
            </p>
          </div>
        ) : (
          <div
            style={{ fontSize: `${fontSize}px` }}
            className="leading-[1.35] font-semibold tracking-tight break-words max-w-3xl mx-auto pb-8"
          >
            {finalText && <span>{finalText} </span>}
            {interimText && <span className="opacity-65 italic">{interimText}</span>}
            <div ref={captionEndRef} />
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full text-sm font-bold shadow-lg bg-black text-white border border-white/25"
        >
          {toast}
        </div>
      )}

      {/* Bottom Controls */}
      <footer className={`sticky bottom-0 z-10 px-4 pt-3 pb-5 border-t ${theme.surface} ${theme.border}`}>
        <div className="max-w-xl mx-auto grid grid-cols-5 gap-3">
          <button
            type="button"
            onClick={toggleListening}
            className={`col-span-3 min-h-[64px] rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2.5 transition active:scale-[0.98] ${
              isListening ? theme.activeMic : theme.primaryBtn
            }`}
          >
            {isListening ? (
              <>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
                Stop
              </>
            ) : (
              <>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                </svg>
                Mulai
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowReply(true)}
            className={`col-span-2 min-h-[64px] rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition active:scale-[0.98] ${theme.secondaryBtn}`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
            Balas
          </button>
        </div>
      </footer>

      {/* Reply Overlay (Two-way + 180° Flip + TTS) */}
      {showReply && (
        <div className={`fixed inset-0 z-40 flex flex-col ${theme.bg} ${theme.text}`}>
          <div className={`flex items-center justify-between px-4 py-3 border-b ${theme.surface} ${theme.border}`}>
            <h2 className="font-bold text-lg">Balas Cepat</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
                className={`min-h-[44px] px-3 rounded-xl font-bold text-sm flex items-center gap-1.5 ${
                  isFlipped ? theme.primaryBtn : theme.secondaryBtn
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" />
                </svg>
                Putar 180°
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReply(false);
                  setIsFlipped(false);
                  window.speechSynthesis?.cancel();
                  setIsSpeaking(false);
                }}
                className={`min-h-[44px] px-4 rounded-xl font-bold text-sm ${theme.secondaryBtn}`}
              >
                Tutup
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col p-4 gap-4 overflow-y-auto">
            <div
              className={`flex-1 min-h-[200px] rounded-2xl border p-5 flex items-center justify-center text-center transition-transform duration-300 ${theme.surface} ${theme.border} ${
                isFlipped ? 'rotate-180' : ''
              }`}
            >
              <p className="text-3xl sm:text-5xl font-extrabold leading-tight break-words max-w-2xl">
                {replyText.trim() || 'Ketik pesan atau pilih frasa cepat di bawah'}
              </p>
            </div>

            <textarea
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Ketik balasanmu di sini..."
              className={`w-full rounded-2xl border p-4 text-lg font-medium focus:outline-none focus:ring-2 focus:ring-current ${theme.surface} ${theme.border} ${theme.text}`}
            />

            <div className="flex flex-wrap gap-2">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setReplyText(phrase)}
                  className={`min-h-[44px] px-3.5 rounded-full text-sm font-semibold transition ${theme.chip}`}
                >
                  {phrase}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1 pb-2">
              <button
                type="button"
                onClick={() => handleSpeak(replyText)}
                disabled={!replyText.trim()}
                className={`col-span-2 min-h-[56px] rounded-2xl font-extrabold text-base disabled:opacity-40 transition ${theme.primaryBtn}`}
              >
                {isSpeaking ? 'Stop Suara' : 'Bacain'}
              </button>
              <button
                type="button"
                onClick={() => setReplyText('')}
                className={`min-h-[56px] rounded-2xl font-bold text-base transition ${theme.secondaryBtn}`}
              >
                Kosongkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Drawer */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setShowHistory(false)}>
          <aside
            className={`w-full max-w-md h-full flex flex-col border-l ${theme.bg} ${theme.border}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between px-4 py-3 border-b ${theme.surface} ${theme.border}`}>
              <h2 className="font-bold text-lg">Riwayat Tersimpan</h2>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className={`min-h-[44px] px-4 rounded-xl font-bold text-sm ${theme.secondaryBtn}`}
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {history.length === 0 ? (
                <p className={`text-sm text-center py-12 ${theme.subtext}`}>
                  Belum ada percakapan tersimpan. Semua riwayat hanya disimpan lokal di perangkat ini.
                </p>
              ) : (
                history.map((item) => (
                  <div key={item.id} className={`rounded-2xl border p-4 space-y-3 ${theme.surface} ${theme.border}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold ${theme.subtext}`}>{item.timestamp}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyText(item.text)}
                          className={`px-2.5 min-h-[32px] rounded-lg text-xs font-semibold ${theme.secondaryBtn}`}
                        >
                          Salin
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHistoryItem(item.id)}
                          className={`px-2.5 min-h-[32px] rounded-lg text-xs font-semibold ${theme.secondaryBtn}`}
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                    <p className="text-base font-medium leading-relaxed break-words">{item.text}</p>
                  </div>
                ))
              )}
            </div>

            {history.length > 0 && (
              <div className={`p-4 border-t ${theme.surface} ${theme.border}`}>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className={`w-full min-h-[48px] rounded-xl font-bold text-sm ${theme.secondaryBtn}`}
                >
                  Hapus Semua Riwayat
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}