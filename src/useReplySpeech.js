import { useEffect, useRef, useState } from 'react';

export function useReplySpeech(pause, resume, onError) {
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const [speaking, setSpeaking] = useState(false);
  const task = useRef(null);

  function stop() {
    if (!task.current) return;
    window.clearTimeout(task.current.timeout);
    task.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    resume();
  }

  function speak(text) {
    if (!supported || !text.trim() || task.current) return;
    const token = {};
    task.current = token;
    setSpeaking(true);
    pause(() => {
      if (task.current !== token) return;
      const finish = (error = false) => {
        if (task.current !== token) return;
        stop();
        if (error) onError();
      };
      try {
        const utterance = new SpeechSynthesisUtterance(text.trim());
        token.utterance = utterance;
        utterance.lang = 'id-ID';
        utterance.rate = 0.92;
        const voice = window.speechSynthesis
          .getVoices()
          .find((item) => /^id(?:[-_]|$)/i.test(item.lang));
        if (voice) utterance.voice = voice;
        utterance.onend = () => finish();
        utterance.onerror = () => finish(true);
        utterance.onstart = () => window.clearTimeout(token.timeout);
        token.timeout = window.setTimeout(() => finish(true), 8000);
        window.speechSynthesis.speak(utterance);
      } catch {
        finish(true);
      }
    });
  }

  useEffect(
    () => () => {
      if (!task.current) return;
      window.clearTimeout(task.current.timeout);
      task.current = null;
      window.speechSynthesis.cancel();
    },
    []
  );

  return { supported, speaking, speak, stop };
}