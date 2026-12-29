import { AppLanguage, AppSettings } from '../models/domain';

const KEY_LANGUAGE = 'batchcheck_language';
const KEY_AUTO_AUDIO = 'batchcheck_auto_audio_match';
const KEY_DB_SEEDED = 'batchcheck_initial_demo_seeded';

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const settingsRepository = {
  load(): AppSettings {
    const storage = getStorage();
    const rawLang = storage?.getItem(KEY_LANGUAGE) ?? 'en';
    const language: AppLanguage = rawLang === 'hi' || rawLang === 'mr' ? rawLang : 'en';
    const autoAudioAlertOnMatch = storage?.getItem(KEY_AUTO_AUDIO) === 'true';
    return { language, autoAudioAlertOnMatch };
  },

  setLanguage(language: AppLanguage): void {
    getStorage()?.setItem(KEY_LANGUAGE, language);
  },

  setAutoAudioAlertOnMatch(enabled: boolean): void {
    getStorage()?.setItem(KEY_AUTO_AUDIO, enabled ? 'true' : 'false');
  },

  isDatabaseSeeded(): boolean {
    return getStorage()?.getItem(KEY_DB_SEEDED) === 'true';
  },

  markDatabaseSeeded(): void {
    getStorage()?.setItem(KEY_DB_SEEDED, 'true');
  },
};
