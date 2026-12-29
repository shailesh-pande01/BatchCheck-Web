import { AppLanguage, VerificationOutcome } from '../../data/models/domain';
import { getStrings } from '../../localization/strings';

export type AudioStatus =
  | { kind: 'idle' }
  | { kind: 'speaking'; language: AppLanguage; engine: 'speech' | 'clip' }
  | { kind: 'fallback'; requested: AppLanguage; message: string }
  | { kind: 'unavailable'; message: string };

const AUDIO_CLIP_MAP: Record<VerificationOutcome, string> = {
  MATCH: '/audio/match_en.wav',
  NEAR_MATCH: '/audio/near_match_en.wav',
  NOT_LISTED: '/audio/not_listed_en.wav',
};

const TONE_CLIP_MAP: Record<VerificationOutcome, string> = {
  MATCH: '/audio/tone_match.wav',
  NEAR_MATCH: '/audio/tone_near_match.wav',
  NOT_LISTED: '/audio/tone_not_listed.wav',
};

const BCP47_MAP: Record<AppLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

const LANGUAGE_NAME_MAP: Record<AppLanguage, string> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
};

class AudioAlertService {
  private currentAudio: HTMLAudioElement | null = null;
  private listeners = new Set<(status: AudioStatus) => void>();
  private status: AudioStatus = { kind: 'idle' };

  subscribe(listener: (status: AudioStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(next: AudioStatus): void {
    this.status = next;
    this.listeners.forEach((fn) => fn(next));
  }

  stop(): void {
    try {
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
        this.currentAudio = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore stop failures
    }
    this.setStatus({ kind: 'idle' });
  }

  private findVoice(language: AppLanguage): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const targetFull = BCP47_MAP[language].toLowerCase();
    const targetPrefix = language.toLowerCase();

    return (
      voices.find((v) => v.lang.toLowerCase() === targetFull && v.localService) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix) && v.localService) ??
      voices.find((v) => v.lang.toLowerCase() === targetFull) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ??
      null
    );
  }

  private playAudioFile(
    url: string,
    onDone: () => void,
    onError: () => void
  ): void {
    try {
      const audio = new Audio(url);
      this.currentAudio = audio;
      audio.onended = () => {
        if (this.currentAudio === audio) this.currentAudio = null;
        onDone();
      };
      audio.onerror = () => {
        if (this.currentAudio === audio) this.currentAudio = null;
        onError();
      };
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.currentAudio === audio) this.currentAudio = null;
          onError();
        });
      }
    } catch {
      onError();
    }
  }

  /**
   * Plays an offline audio warning matching the verification outcome and preferred language.
   * Priority:
   * 1. For English: uses locally packaged spoken WAV clip (instant, 100% offline guaranteed),
   *    falling back to Web Speech API if clip playback fails.
   * 2. For Hindi / Marathi: uses matching local Web Speech API voice if installed.
   *    If unavailable on the browser/OS, notifies user and plays acoustic alert chime +
   *    locally packaged English spoken warning clip.
   */
  async playOutcomeAlert(outcome: VerificationOutcome, language: AppLanguage): Promise<void> {
    this.stop();
    const localized = getStrings(language);
    const text =
      outcome === 'MATCH'
        ? localized.ttsMatch
        : outcome === 'NEAR_MATCH'
          ? localized.ttsNearMatch
          : localized.ttsNotListed;

    // English: prefer locally packaged offline WAV clip so it works identically across browsers
    if (language === 'en') {
      this.setStatus({ kind: 'speaking', language: 'en', engine: 'clip' });
      this.playAudioFile(
        AUDIO_CLIP_MAP[outcome],
        () => this.setStatus({ kind: 'idle' }),
        () => {
          this.speakViaWebSpeech(text, 'en', outcome, false);
        }
      );
      return;
    }

    // Regional languages (Hindi / Marathi): check if browser has matching SpeechSynthesis voice
    const matchedVoice = this.findVoice(language);
    if (matchedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.speakViaWebSpeech(text, language, outcome, false, matchedVoice);
      return;
    }

    // Graceful offline fallback: play acoustic cue + bundled English clip with clear notice
    const fallbackMessage = `${LANGUAGE_NAME_MAP[language]} voice pack is not installed in this browser. Playing alert tone and bundled English offline audio fallback.`;
    this.setStatus({ kind: 'fallback', requested: language, message: fallbackMessage });

    this.playAudioFile(
      TONE_CLIP_MAP[outcome],
      () => {
        this.playAudioFile(
          AUDIO_CLIP_MAP[outcome],
          () => this.setStatus({ kind: 'fallback', requested: language, message: fallbackMessage }),
          () => this.speakViaWebSpeech(getStrings('en').ttsMatch, 'en', outcome, true)
        );
      },
      () => {
        this.playAudioFile(
          AUDIO_CLIP_MAP[outcome],
          () => this.setStatus({ kind: 'fallback', requested: language, message: fallbackMessage }),
          () =>
            this.setStatus({
              kind: 'unavailable',
              message: 'Audio playback is unavailable or blocked by browser autoplay settings.',
            })
        );
      }
    );
  }

  private speakViaWebSpeech(
    text: string,
    language: AppLanguage,
    outcome: VerificationOutcome,
    isFallback: boolean,
    explicitVoice?: SpeechSynthesisVoice
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setStatus({
        kind: 'unavailable',
        message: 'Voice alerts are unavailable in this browser.',
      });
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = BCP47_MAP[language];
      utterance.rate = 0.94;
      const voice = explicitVoice ?? this.findVoice(language);
      if (voice) utterance.voice = voice;

      utterance.onend = () => {
        if (!isFallback) {
          this.setStatus({ kind: 'idle' });
        }
      };
      utterance.onerror = () => {
        this.playAudioFile(
          AUDIO_CLIP_MAP[outcome],
          () => this.setStatus({ kind: 'idle' }),
          () =>
            this.setStatus({
              kind: 'unavailable',
              message: 'Unable to play voice alert. Tap Play again after interacting with the page.',
            })
        );
      };

      if (!isFallback) {
        this.setStatus({ kind: 'speaking', language, engine: 'speech' });
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      this.setStatus({
        kind: 'unavailable',
        message: 'Unable to initialize browser Text-to-Speech engine.',
      });
    }
  }
}

export const audioAlertService = new AudioAlertService();
