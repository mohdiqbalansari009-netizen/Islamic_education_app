import { useCallback, useEffect, useState } from 'react';

export function useSpeech() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [supported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (id: string, text: string, langCode: 'hi' | 'ur' | 'ar') => {
      if (!supported) return;

      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      const targetLang =
        langCode === 'ar' ? 'ar-SA' : langCode === 'ur' ? 'ur-PK' : 'hi-IN';
      utterance.lang = targetLang;
      utterance.rate = langCode === 'ar' ? 0.88 : 0.94;

      const voices = window.speechSynthesis.getVoices();
      const prefix = langCode;
      const matchingVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
        (langCode === 'ur'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('hi'))
          : undefined);

      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [supported, speakingId, stop]
  );

  return {
    supported,
    speakingId,
    speak,
    stop,
  };
}
