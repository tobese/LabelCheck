import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeModules} from 'react-native';

const LANG_KEY = 'app_language_v1';
const LANG_SET_KEY = 'app_language_set_v1';
const PET_FOOD_KEY = 'app_pet_food_v1';

export const SupportedLanguages: {code: string; label: string}[] = [
  {code: 'en', label: 'English'},
  {code: 'sv', label: 'Svenska'},
];

const supportedCodes = new Set(SupportedLanguages.map(l => l.code));

function detectDeviceLanguage(): string {
  try {
    const locale: string =
      NativeModules.I18nManager?.localeIdentifier ||
      NativeModules.SettingsManager?.settings?.AppleLocale ||
      NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ||
      'en';
    const code = locale.split(/[-_]/)[0].toLowerCase();
    if (supportedCodes.has(code)) {
      return code;
    }
  } catch {}
  return 'en';
}

let _cachedLang: string | null = null;

export const AppSettings = {
  async getLanguage(): Promise<string> {
    if (_cachedLang) {
      return _cachedLang;
    }
    try {
      const isSet = await AsyncStorage.getItem(LANG_SET_KEY);
      if (!isSet) {
        const detected = detectDeviceLanguage();
        await AsyncStorage.setItem(LANG_KEY, detected);
        await AsyncStorage.setItem(LANG_SET_KEY, 'true');
        _cachedLang = detected;
        return detected;
      }
      const lang = await AsyncStorage.getItem(LANG_KEY);
      _cachedLang = lang ?? 'en';
      return _cachedLang;
    } catch {}
    return 'en';
  },

  async setLanguage(lang: string): Promise<void> {
    try {
      await AsyncStorage.setItem(LANG_KEY, lang);
      await AsyncStorage.setItem(LANG_SET_KEY, 'true');
      _cachedLang = lang;
    } catch {}
  },

  invalidateCache() {
    _cachedLang = null;
  },

  async getPetFoodEnabled(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(PET_FOOD_KEY);
      return val === 'true';
    } catch {}
    return false;
  },

  async setPetFoodEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(PET_FOOD_KEY, enabled ? 'true' : 'false');
    } catch {}
  },
};
