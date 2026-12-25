import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readHistory, writeHistory } from './history';
import { useReplySpeech } from './useReplySpeech';
import { useSpeechRecognition } from './useSpeechRecognition';

const themes = ['Obsidian', 'Gelap', 'Terang'];
const phrases = [
  'Tolong bicara lebih pelan',
  'Boleh ketik saja?',
  'Mohon diulangi ya',
  'Terima kasih banyak',
  'Saya pakai teks bantuan',
];
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const paths = {
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6',
  reply:
    'M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-3.7A8.5 8.5 0 1 1 21 11.5ZM8 11.5h.01m4 0h.01m4 0h.01',
  moon: 'M20.7 14.3A8.7 8.7 0 0 1 9.7 3.3 8.8 8.8 0 1 0 20.7 14.3Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',
  appearance: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3v18m0-3a6 6 0 0 0 0-12',
  history: 'M3 12a9 9 0 1 0 2.7-6.4L3 8m0-5v5h5m4-1v5l3 2',
  copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM4 16H3V5a2 2 0 0 1 2-2h11v2',
  save: 'M6 4h12v17l-6-4-6 4z',
  trash: 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
  stop: 'M6 6h12v12H6z',
  down: 'M12 4v16m-6-6 6 6 6-6',
  rotate: 'M4 11a8 8 0 1 1 3 7m-3-7V5m0 6h6',
  close: 'm6 6 12 12M18 6 6 18',
  volume: 'M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  lock: 'M6 10h12v10H6zm2 0V7a4 4 0 0 1 8 0v3m-4 4v2',
  warning: 'm12 3 10 17H2L12 3Zm0 6v4m0 3h.01',
  check: 'm5 12 4 4L19 6',
};

function Icon({ name, size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const baseButton =
  'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:bg-(--disabled-bg) disabled:text-(--disabled-ink)';
const quiet = `${baseButton} border border-(--line) bg-(--card) text-(--ink) enabled:hover:bg-(--raised) aria-pressed:bg-(--raised) aria-pressed:border-(--line-strong)`;
const pillButton = `${quiet} rounded-full!`;
const primarySurface = `${baseButton} border border-white/20 text-white [box-shadow:var(--edge)] enabled:hover:brightness-110 disabled:border-(--line) disabled:[background-image:none]`;
const primary = `${primarySurface} enabled:[background-image:var(--accent-gradient)]`;
const glass =
  'border border-(--line) bg-(--card) [box-shadow:var(--edge),var(--elevation)] backdrop-blur-[28px] backdrop-saturate-[1.4]';
const panel = 'rounded-[24px] border border-(--line) bg-(--card) [box-shadow:var(--edge)]';
const idleDot = 'bg-(--idle-dot)';
const activeDot = 'bg-(--recording) motion-safe:animate-[signal_1.8s_ease-out_infinite]';

function Header({ theme, cycle, active, size, setSize, count, open }) {
  const themeIcon = { Obsidian: 'appearance', Gelap: 'moon', Terang: 'sun' };
  return (
    <header
      className={`${glass} flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 rounded-[18px] p-1.5 pl-3 sm:gap-x-4 sm:p-2 sm:pl-4`}
    >
      <h1 className="flex min-h-11 items-center gap-2 text-[15px] font-semibold tracking-[-0.025em] sm:gap-2.5 sm:text-[17px]">
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${active ? activeDot : idleDot}`} />{' '}
        KawanDengar
      </h1>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" role="group" aria-label="Pengaturan tampilan">
        <div
          role="group"
          aria-label="Ukuran teks"
          className="flex divide-x divide-(--line) rounded-xl border border-(--line) bg-(--well)"
        >
          <button
            type="button"
            className={`${baseButton} rounded-r-none px-2 enabled:hover:bg-(--raised)`}
            disabled={size <= 20}
            aria-label={`Perkecil teks, saat ini ${size} piksel`}
            onClick={() => setSize(size - 2)}
          >
            A-
          </button>
          <button
            type="button"
            className={`${baseButton} rounded-l-none px-2 enabled:hover:bg-(--raised)`}
            disabled={size >= 48}
            aria-label={`Perbesar teks, saat ini ${size} piksel`}
            onClick={() => setSize(size + 2)}
          >
            A+
          </button>
        </div>
        <button
          type="button"
          className={`${quiet} px-2.5`}
          onClick={cycle}
          title={`Tema: ${theme}`}
          aria-label={`Tema: ${theme}. Ketuk untuk mengganti tema.`}
        >
          <Icon name={themeIcon[theme]} size={18} />
          <span aria-hidden="true" className="hidden sm:inline">
            {theme}
          </span>
        </button>
        <button
          type="button"
          className={`${quiet} gap-1.5 px-2.5`}
          onClick={open}
          aria-haspopup="dialog"
          aria-label={`Riwayat tersimpan, ${count} transkrip`}
          title="Riwayat tersimpan"
        >
          <Icon name="history" size={18} />
          <span
            aria-hidden="true"
            className="min-w-[19px] rounded-full bg-(--accent) px-1 text-center text-xs leading-[19px] font-semibold text-white"
          >
            {count > 99 ? '99+' : count}
          </span>
        </button>
      </div>
    </header>
  );
}

function CaptionPanel({ finalText, interim, size, active }) {
  const scroller = useRef(null);
  const follow = useRef(true);
  const [away, setAway] = useState(false);
  const hasText = Boolean(finalText || interim);

  function toBottom() {
    const node = scroller.current;
    if (node) {
      node.scrollTo({
        top: node.scrollHeight,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
  }

  useLayoutEffect(() => {
    if (!hasText) {
      follow.current = true;
      setAway(false);
    } else if (follow.current) {
      toBottom();
    }
  }, [finalText, interim, size, hasText]);

  return (
    <section
      aria-labelledby="caption-title"
      className={`${glass} relative isolate flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-[26px]`}
    >
      <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-(--line) px-5 sm:px-7">
        <h2 id="caption-title" className="text-sm font-semibold">
          Teks langsung
        </h2>
        <span
          className="rounded-md border border-(--line) bg-(--well) px-2 py-1 text-xs leading-none font-semibold text-(--muted)"
          title="Bahasa Indonesia"
        >
          ID
        </span>
      </div>
      {hasText ? (
        <div className="relative min-h-[230px] flex-1">
          <div
            ref={scroller}
            tabIndex={0}
            aria-label="Isi transkrip"
            className="absolute inset-1 overflow-y-auto overscroll-contain rounded-xl p-5 focus-visible:outline-offset-[-3px] sm:p-9"
            onWheel={(event) => {
              if (event.deltaY < 0) {
                follow.current = false;
                setAway(true);
              }
            }}
            onScroll={(event) => {
              const el = event.currentTarget;
              const atEnd = el.scrollHeight - el.clientHeight - el.scrollTop < 28;
              if (atEnd || el.scrollTop < Number(el.dataset.top ?? 0)) {
                follow.current = atEnd;
                setAway(!atEnd);
              }
              el.dataset.top = String(el.scrollTop);
            }}
          >
            <p
              style={{ fontSize: size }}
              className="leading-[1.5] font-medium whitespace-pre-wrap [overflow-wrap:anywhere]"
            >
              {finalText}
              {finalText && interim ? ' ' : ''}
              <span className="text-(--muted) italic">{interim}</span>
            </p>
          </div>
          {away && (
            <button
              type="button"
              className={`${quiet} absolute right-4 bottom-3 bg-(--notice) shadow-lg`}
              onClick={() => {
                follow.current = true;
                setAway(false);
                toBottom();
              }}
            >
              <Icon name="down" size={16} /> Ke teks terbaru
            </button>
          )}
        </div>
      ) : (
        <div className="grid flex-1 place-items-center p-6 sm:p-10">
          <div className="max-w-[500px] text-center">
            <div className="relative mx-auto mb-5 grid size-[68px] place-items-center rounded-full border border-(--line) bg-(--glass) [box-shadow:var(--edge)] sm:size-[76px]">
              <Icon name="mic" size={28} />
              {active && (
                <span aria-hidden="true" className={`absolute top-3.5 right-3.5 size-2 rounded-full ${activeDot}`} />
              )}
            </div>
            <h3 className="text-lg leading-snug font-semibold tracking-[-0.025em] sm:text-[22px]">
              {active ? 'Mendengarkan percakapan…' : "Ketuk 'Mulai' untuk menangkap suara"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-(--muted) sm:text-[15px]">
              Ucapan dalam Bahasa Indonesia akan muncul di sini.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function NoticeBox({ notice }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="relative z-20">
      {notice && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-(--line) bg-(--notice) px-3.5 py-3 text-sm font-medium [box-shadow:var(--edge),var(--elevation)]">
          <Icon name={notice.error ? 'warning' : 'check'} size={18} />
          <div className="min-w-0">
            {notice.text}
            {notice.selectable && (
              <p
                tabIndex={0}
                className="mt-2 max-h-32 overflow-auto font-normal whitespace-pre-wrap [overflow-wrap:anywhere] select-text"
              >
                {notice.selectable}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Modal({ title, close, drawer, right, children }) {
  const dialog = useRef(null);
  const closeButton = useRef(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    el?.showModal();
    closeButton.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      el?.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="surface-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-none overflow-y-auto overscroll-contain border-(--line) bg-(--modal) px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-(--ink) backdrop-blur-[28px] backdrop-saturate-[1.4] backdrop:bg-black/35 sm:px-6 ${
        drawer
          ? 'w-full border-l [box-shadow:var(--elevation)] sm:w-[440px] motion-safe:animate-[slide-in_.24s_ease-out]'
          : 'w-full'
      }`}
    >
      <div className={drawer ? '' : 'mx-auto max-w-[720px] sm:pt-6'}>
        <header
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 ${
            drawer ? 'border-b border-(--line) pb-4' : `${glass} rounded-[18px] p-2 pl-4`
          }`}
        >
          <h2 id="surface-title" className="py-1 text-[19px] leading-tight font-semibold tracking-[-0.025em] sm:text-[21px]">
            {title}
          </h2>
          <div className="flex flex-wrap gap-2">
            {right}
            <button ref={closeButton} type="button" className={quiet} onClick={close}>
              <Icon name="close" size={17} /> Tutup
            </button>
          </div>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function ReplyDialog({ draft, setDraft, close, synthesis, notice }) {
  const [turned, setTurned] = useState(false);
  return (
    <Modal
      title="Balas Cepat"
      close={close}
      right={
        <button type="button" className={quiet} aria-pressed={turned} onClick={() => setTurned(!turned)}>
          <Icon name="rotate" size={17} /> Putar 180°
        </button>
      }
    >
      <NoticeBox notice={notice} />
      <section
        aria-label="Pratinjau balasan"
        className={`${glass} ${notice ? 'mt-3' : ''} ${
          turned ? 'rotate-180' : ''
        } grid min-h-[168px] place-items-center rounded-[26px] px-6 py-8 text-center transition-transform duration-300 sm:min-h-[232px] sm:p-10`}
      >
        <p
          className={`${
            draft.trim() ? 'text-(--ink) text-[clamp(1.4rem,5.5vw,2.5rem)] font-semibold' : 'text-base text-(--muted)'
          } w-full leading-snug tracking-[-0.02em] whitespace-pre-wrap [overflow-wrap:anywhere]`}
        >
          {draft.trim() ? draft : 'Balasanmu akan tampil di sini.'}
        </p>
      </section>
      <label htmlFor="reply-draft" className="mt-5 mb-2 block text-sm font-semibold">
        Balasanmu
      </label>
      <textarea
        id="reply-draft"
        rows={3}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Ketik balasanmu di sini..."
        className="block w-full resize-y rounded-[16px] border border-(--line) bg-(--card) px-4 py-3 text-base [box-shadow:var(--edge)] placeholder:text-(--muted)"
      />
      <p className="mt-5 mb-2 text-sm font-semibold">Pilih frasa cepat</p>
      <div className="flex flex-wrap gap-2">
        {phrases.map((phrase) => (
          <button key={phrase} type="button" className={`${pillButton} px-3.5`} onClick={() => setDraft(phrase)}>
            {phrase}
          </button>
        ))}
      </div>
      {!synthesis.supported && (
        <p className="mt-3 text-sm text-(--muted)">
          Pembacaan suara tidak tersedia di browser ini. Kamu tetap bisa menunjukkan teks balasan.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2 border-t border-(--line) pt-4">
        <button
          type="button"
          className={`${primary} min-h-12 flex-1 sm:flex-none sm:px-5`}
          disabled={!synthesis.speaking && (!draft.trim() || !synthesis.supported)}
          onClick={() => (synthesis.speaking ? synthesis.stop() : synthesis.speak(draft))}
        >
          <Icon name={synthesis.speaking ? 'stop' : 'volume'} size={18} />
          {synthesis.speaking ? 'Stop Suara' : 'Bacain'}
        </button>
        <button
          type="button"
          className={`${quiet} min-h-12`}
          disabled={!draft && !synthesis.speaking}
          onClick={() => {
            synthesis.stop();
            setDraft('');
          }}
        >
          <Icon name="trash" size={17} /> Kosongkan
        </button>
      </div>
    </Modal>
  );
}

function HistoryDrawer({ records, close, copy, remove, removeAll, notice }) {
  const [confirm, setConfirm] = useState(false);
  const cancel = useRef(null);
  const deleteAll = useRef(null);
  const empty = useRef(null);

  useEffect(() => {
    if (confirm) cancel.current?.focus();
  }, [confirm]);

  return (
    <Modal title="Riwayat Tersimpan" close={close} drawer>
      {notice && (
        <div className="mb-3">
          <NoticeBox notice={notice} />
        </div>
      )}
      <p className="mb-4 flex items-start gap-2 text-sm leading-relaxed text-(--muted)">
        <Icon name="lock" size={18} /> Transkrip tersimpan hanya di browser pada perangkat ini.
      </p>
      {!records.length ? (
        <div className={`${panel} p-6 text-center`}>
          <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full border border-(--line) bg-(--glass)">
            <Icon name="history" />
          </span>
          <h3 ref={empty} tabIndex={-1} className="text-base font-semibold">
            Belum ada riwayat
          </h3>
          <p className="mt-1 text-sm text-(--muted)">Ketuk “Simpan” saat teks percakapan muncul.</p>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {records.map((record) => (
              <li key={record.id} className={`${panel} p-4`}>
                <time dateTime={record.createdAt} className="text-sm font-medium text-(--muted)">
                  {dateFormat.format(new Date(record.createdAt))}
                </time>
                <p className="my-3 text-base leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {record.text}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={quiet} onClick={() => copy(record.text)}>
                    <Icon name="copy" size={16} /> Salin
                  </button>
                  <button
                    type="button"
                    className={quiet}
                    onClick={(event) => {
                      const row = event.currentTarget.closest('li');
                      const target =
                        (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector('button') ??
                        deleteAll.current;
                      remove(record.id);
                      requestAnimationFrame(() => {
                        if (target instanceof HTMLElement && target.isConnected) target.focus();
                        else empty.current?.focus();
                      });
                    }}
                  >
                    <Icon name="trash" size={16} /> Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            {confirm ? (
              <div className={`${panel} p-4`}>
                <p className="mb-3 text-sm font-bold">
                  Hapus semua transkrip? Tindakan ini tidak bisa dibatalkan.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    ref={cancel}
                    type="button"
                    className={quiet}
                    onClick={() => {
                      setConfirm(false);
                      requestAnimationFrame(() => deleteAll.current?.focus());
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    className={primary}
                    onClick={() => {
                      if (removeAll()) {
                        setConfirm(false);
                        requestAnimationFrame(() => empty.current?.focus());
                      }
                    }}
                  >
                    Ya, hapus semua
                  </button>
                </div>
              </div>
            ) : (
              <button ref={deleteAll} type="button" className={`${quiet} w-full`} onClick={() => setConfirm(true)}>
                <Icon name="trash" size={17} /> Hapus Semua Riwayat
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

export default function App() {
  const [theme, setTheme] = useState('Obsidian');
  const [size, setSize] = useState(30);
  const [surface, setSurface] = useState(null);
  const [draft, setDraft] = useState('');
  const [historyState, setHistoryState] = useState(readHistory);
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(undefined);
  const speech = useSpeechRecognition();
  const synthesis = useReplySpeech(speech.pauseForReply, speech.resumeAfterReply, () =>
    announce('Balasan tidak bisa dibacakan. Coba lagi atau tunjukkan teksnya.', true)
  );
  const visibleText = [speech.finalText, speech.interim].filter(Boolean).join(' ').trim();
  const active = speech.phase === 'listening';
  const status = {
    idle: 'Siap mendengarkan',
    starting: 'Menyiapkan mikrofon…',
    listening: 'Sedang mendengarkan (ID)',
    stopping: 'Menghentikan mikrofon…',
    paused: 'Mikrofon dijeda sementara',
  }[speech.phase];

  function announce(text, error = false, selectable) {
    window.clearTimeout(noticeTimer.current);
    setNotice({ text, error, selectable });
    if (!selectable) noticeTimer.current = window.setTimeout(() => setNotice(null), error ? 6500 : 3200);
  }

  function open(next) {
    window.clearTimeout(noticeTimer.current);
    setNotice(null);
    setSurface(next);
    if (next === 'history' && historyState.failed) {
      announce('Riwayat sebelumnya tidak bisa dibaca dari penyimpanan browser.', true);
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      announce('Teks berhasil disalin.');
    } catch {
      announce('Tidak bisa menyalin otomatis. Pilih teks berikut untuk menyalinnya.', true, text);
    }
  }

  function persist(records, success) {
    if (!writeHistory(records)) {
      announce('Perubahan tidak tersimpan. Periksa penyimpanan browser.', true);
      return false;
    }
    setHistoryState({ records, failed: false });
    announce(success);
    return true;
  }

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  return (
    <div
      data-theme={theme}
      className="min-h-dvh bg-(--page) text-(--ink) [background-image:var(--ambient)] [color-scheme:var(--scheme)]"
    >
      <div className="mx-auto flex min-h-dvh max-w-[1120px] flex-col gap-3 pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:gap-4 sm:px-8 sm:pt-[max(1.5rem,env(safe-area-inset-top))] sm:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Header
          theme={theme}
          cycle={() => setTheme(themes[(themes.indexOf(theme) + 1) % themes.length])}
          active={active}
          size={size}
          setSize={setSize}
          count={historyState.records.length}
          open={() => open('history')}
        />
        <main className="flex flex-1 flex-col gap-3 sm:gap-4">
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
            <p
              aria-live="polite"
              aria-atomic="true"
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-(--line) bg-(--card) px-3 py-1 text-sm font-medium [box-shadow:var(--edge)] backdrop-blur-[28px]"
            >
              <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${active ? activeDot : idleDot}`} />
              {status}
            </p>
            {visibleText && (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={pillButton} onClick={() => void copy(visibleText)}>
                  <Icon name="copy" size={16} /> Salin
                </button>
                <button
                  type="button"
                  className={pillButton}
                  onClick={() =>
                    persist(
                      [
                        {
                          id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                          text: visibleText,
                          createdAt: new Date().toISOString(),
                        },
                        ...historyState.records,
                      ],
                      'Transkrip disimpan di perangkat ini.'
                    )
                  }
                >
                  <Icon name="save" size={16} /> Simpan
                </button>
                <button
                  type="button"
                  className={pillButton}
                  onClick={() => {
                    speech.clear();
                    announce('Teks percakapan dihapus dari layar.');
                  }}
                >
                  <Icon name="trash" size={16} /> Hapus
                </button>
              </div>
            )}
          </div>
          {speech.warning && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-(--warning-line) bg-(--warning) px-3.5 py-3 text-sm leading-relaxed font-semibold"
            >
              <Icon name="warning" size={19} />
              {speech.warning}
            </div>
          )}
          <CaptionPanel finalText={speech.finalText} interim={speech.interim} size={size} active={active} />
          <div className="relative mx-auto w-full max-w-[416px]">
            <div className="absolute inset-x-0 bottom-full mb-2">
              <NoticeBox notice={surface ? null : notice} />
            </div>
            <div
              aria-label="Kontrol percakapan"
              role="group"
              className={`${glass} grid grid-cols-[1.18fr_1fr] gap-2 rounded-[24px] p-2`}
            >
              <button
                type="button"
                disabled={!speech.supported}
                onClick={speech.toggle}
                className={`${
                  speech.requested
                    ? `${primarySurface} enabled:[background-image:var(--stop-gradient)]`
                    : primary
                } min-h-14 rounded-[16px]! text-base! sm:min-h-[60px]`}
              >
                <Icon name={speech.requested ? 'stop' : 'mic'} size={19} />
                <span>{speech.requested ? 'Stop' : 'Mulai'}</span>
              </button>
              <button
                type="button"
                className={`${quiet} min-h-14 rounded-[16px]! text-base! [box-shadow:var(--edge)] sm:min-h-[60px]`}
                onClick={() => open('reply')}
                aria-haspopup="dialog"
              >
                <Icon name="reply" size={19} />
                <span>Balas</span>
              </button>
            </div>
          </div>
        </main>
        <footer className="mx-auto flex max-w-full items-start gap-2 text-sm leading-snug text-(--muted)">
          <Icon name="lock" size={15} />
          <p>Riwayat disimpan di perangkat ini. Pengenalan suara mungkin memerlukan internet.</p>
        </footer>
      </div>
      {surface === 'reply' && (
        <ReplyDialog
          draft={draft}
          setDraft={setDraft}
          notice={notice}
          synthesis={synthesis}
          close={() => {
            synthesis.stop();
            open(null);
          }}
        />
      )}
      {surface === 'history' && (
        <HistoryDrawer
          records={historyState.records}
          notice={notice}
          close={() => open(null)}
          copy={(text) => void copy(text)}
          remove={(id) => {
            persist(
              historyState.records.filter((item) => item.id !== id),
              'Transkrip dihapus dari riwayat.'
            );
          }}
          removeAll={() => persist([], 'Semua riwayat dihapus.')}
        />
      )}
    </div>
  );
}