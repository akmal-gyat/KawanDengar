import { useEffect, useRef, useState } from 'react';

const unsupported =
  'Pengenalan suara tidak tersedia di browser ini. Coba buka KawanDengar di Google Chrome.';
const errors = {
  'not-allowed':
    'Akses mikrofon ditolak. Izinkan mikrofon di pengaturan situs, atau buka KawanDengar di tab Google Chrome.',
  'service-not-allowed':
    'Layanan mikrofon diblokir. Coba buka KawanDengar langsung di tab Google Chrome.',
  'audio-capture': 'Mikrofon tidak ditemukan. Hubungkan mikrofon, lalu ketuk Mulai lagi.',
  network: 'Layanan pengenalan suara tidak terhubung. Periksa internet, lalu ketuk Mulai lagi.',
  'language-not-supported':
    'Pengenalan suara Bahasa Indonesia tidak tersedia di browser ini. Coba gunakan Google Chrome.',
};

export function useSpeechRecognition() {
  const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [phase, setPhase] = useState('idle');
  const [requested, setRequested] = useState(false);
  const [finalText, setFinal] = useState('');
  const [interim, setInterim] = useState('');
  const [warning, setWarning] = useState(Constructor ? '' : unsupported);
  const intent = useRef(false);
  const paused = useRef(false);
  const current = useRef(null);
  const retry = useRef(undefined);
  const waitForEnd = useRef(undefined);
  const early = useRef(0);
  const afterEnd = useRef(null);

  function detach(run) {
    run.onstart = run.onresult = run.onerror = run.onend = null;
  }

  function cancelTimers() {
    window.clearTimeout(retry.current);
    window.clearTimeout(waitForEnd.current);
    retry.current = waitForEnd.current = undefined;
  }

  function setIntent(next) {
    intent.current = next;
    setRequested(next);
  }

  function settle(run) {
    if (current.current !== run) return false;
    detach(run);
    current.current = null;
    window.clearTimeout(waitForEnd.current);
    setInterim('');
    return true;
  }

  function fail(message) {
    const run = current.current;
    if (run && settle(run)) {
      try {
        run.abort();
      } catch {
        // already ended
      }
    }
    cancelTimers();
    setIntent(false);
    setPhase('idle');
    setWarning(message);
  }

  function schedule(count) {
    if (!intent.current || paused.current) return;
    if (count > 5) {
      fail('Pengenalan suara terhenti. Periksa mikrofon dan koneksi, lalu ketuk Mulai lagi.');
      return;
    }
    setPhase('starting');
    window.clearTimeout(retry.current);
    retry.current = window.setTimeout(begin, Math.min(180 * 2 ** count, 2800));
  }

  function begin() {
    if (!intent.current || paused.current || current.current) return;
    if (!Constructor) {
      fail(unsupported);
      return;
    }
    setPhase('starting');
    let run;
    try {
      run = new Constructor();
    } catch {
      fail(unsupported);
      return;
    }
    current.current = run;
    run.lang = 'id-ID';
    run.continuous = true;
    run.interimResults = true;
    const committed = new Set();
    let started = Date.now();

    run.onstart = () => {
      if (current.current !== run || !intent.current || paused.current) return;
      started = Date.now();
      setPhase('listening');
    };

    run.onresult = ({ resultIndex, results }) => {
      if (current.current !== run || paused.current) return;
      const finals = [];
      const partials = [];
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        const text = result[0]?.transcript.trim();
        if (!text) continue;
        if (!result.isFinal && intent.current) partials.push(text);
        if (result.isFinal && i >= resultIndex && !committed.has(i)) {
          committed.add(i);
          finals.push(text);
        }
      }
      if (finals.length) setFinal((previous) => [previous, ...finals].filter(Boolean).join(' '));
      setInterim(partials.join(' '));
    };

    run.onerror = ({ error }) => {
      if (
        current.current !== run ||
        paused.current ||
        !intent.current ||
        error === 'no-speech' ||
        error === 'aborted'
      ) {
        return;
      }
      fail(errors[error] ?? 'Terjadi gangguan saat menangkap suara. Ketuk Mulai untuk mencoba lagi.');
    };

    run.onend = () => {
      if (!settle(run)) return;
      const next = afterEnd.current;
      afterEnd.current = null;
      if (next) {
        next();
        return;
      }
      if (!intent.current || paused.current) {
        setPhase(paused.current && intent.current ? 'paused' : 'idle');
        return;
      }
      early.current = Date.now() - started < 1000 ? early.current + 1 : 0;
      schedule(early.current);
    };

    try {
      run.start();
    } catch (error) {
      settle(run);
      if (
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      ) {
        fail(errors['not-allowed']);
      } else {
        schedule(++early.current);
      }
    }
  }

  function interrupt(next, acceptFinal = false) {
    cancelTimers();
    const run = current.current;
    if (!run) {
      next();
      return;
    }
    if (!acceptFinal) run.onresult = null;
    afterEnd.current = next;
    const finish = () => {
      if (!settle(run)) return;
      const pending = afterEnd.current;
      afterEnd.current = null;
      pending?.();
    };
    waitForEnd.current = window.setTimeout(() => {
      try {
        run.abort();
      } catch {
        // already ended
      }
      finish();
    }, 1200);
    try {
      if (acceptFinal) run.stop();
      else run.abort();
    } catch {
      finish();
    }
  }

  function toggle() {
    try {
      navigator.vibrate?.(22);
    } catch {
      // optional
    }
    if (intent.current) {
      setIntent(false);
      setPhase(current.current ? 'stopping' : 'idle');
      interrupt(
        () => {
          setPhase('idle');
          if (intent.current) begin();
        },
        true
      );
    } else {
      setWarning('');
      early.current = 0;
      setIntent(true);
      if (paused.current) setPhase('paused');
      else if (current.current) setPhase('starting');
      else begin();
    }
  }

  function clear() {
    setFinal('');
    setInterim('');
    if (paused.current) return;
    setPhase(intent.current ? 'starting' : 'idle');
    interrupt(() => {
      if (intent.current) begin();
      else setPhase('idle');
    });
  }

  function pauseForReply(next) {
    paused.current = true;
    setInterim('');
    if (intent.current) setPhase('paused');
    interrupt(() => {
      if (paused.current) next();
      else if (intent.current) begin();
    });
  }

  function resumeAfterReply() {
    if (!paused.current) return;
    paused.current = false;
    if (intent.current && !current.current) begin();
    else if (!intent.current) setPhase('idle');
  }

  useEffect(
    () => () => {
      intent.current = paused.current = false;
      afterEnd.current = null;
      cancelTimers();
      const run = current.current;
      current.current = null;
      if (run) {
        detach(run);
        try {
          run.abort();
        } catch {
          // already ended
        }
      }
    },
    []
  );

  return {
    supported: Boolean(Constructor),
    phase,
    requested,
    finalText,
    interim,
    warning,
    toggle,
    clear,
    pauseForReply,
    resumeAfterReply,
  };
}