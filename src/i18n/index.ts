// Robust i18n loader: attempt to require `i18n-js`, but provide a minimal
// fallback implementation if it's unavailable at runtime (prevents crashes
// when native modules or package exports differ in the running environment).

// Try to load i18n-js (support both default and CJS exports)
let I18nRef: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('i18n-js');
  I18nRef = mod && (mod.default || mod);
} catch (e) {
  I18nRef = null;
}

import en from './locales/en.json';
import ar from './locales/ar.json';
import fr from './locales/fr.json';
import es from './locales/es.json';
import id from './locales/id.json';
import ur from './locales/ur.json';
import tr from './locales/tr.json';
import de from './locales/de.json';
import ru from './locales/ru.json';
import pt from './locales/pt.json';
import bn from './locales/bn.json';
import fa from './locales/fa.json';

// Fallback minimal implementation when i18n-js isn't available
if (!I18nRef) {
  const fallback: any = {
    translations: {},
    fallbacks: true,
    locale: 'en',
    t: (key: string, params?: Record<string, any>) => {
      const dict = fallback.translations[fallback.locale] || {};
      let str = dict[key] || key;
      if (params) {
        Object.keys(params).forEach(k => {
          str = str.replace(new RegExp('%\{' + k + '\}', 'g'), String(params[k]));
        });
      }
      return str;
    }
  };
  I18nRef = fallback;
}

// Attach translations (merge to preserve any existing translations)
I18nRef.translations = Object.assign({}, I18nRef.translations || {}, {
  en,
  ar,
  fr,
  es,
  id,
  ur,
  tr,
  de,
  ru,
  pt,
  bn,
  fa,
});
I18nRef.fallbacks = true;

// Resolve locale via expo-localization when present (guarded require)
let localeTag = 'en';
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Localization = require('expo-localization');
  if (Localization) {
    localeTag = Localization.locale || (Localization.locales && Localization.locales[0] && Localization.locales[0].languageTag) || 'en';
  }
} catch (e) {
  localeTag = 'en';
}

I18nRef.locale = (localeTag || 'en').split('-')[0];

export function t(key: string, params?: Record<string, any>) {
  try {
    if (I18nRef && typeof I18nRef.t === 'function') {
      return I18nRef.t(key, params);
    }

    // Some builds may export a callable function directly
    if (typeof I18nRef === 'function') {
      return (I18nRef as any)(key, params);
    }

    // Fallback: manual lookup from translations object
    const locale = (I18nRef && (I18nRef.locale || 'en') || 'en').toString().split('-')[0];
    const dict = (I18nRef && I18nRef.translations && I18nRef.translations[locale]) || {};
    let str = dict[key] || key;
    if (params && typeof params === 'object') {
      Object.keys(params).forEach(k => {
        str = str.replace(new RegExp('%\\{' + k + '\\}', 'g'), String((params as any)[k]));
      });
    }
    return str;
  } catch (e) {
    return key;
  }
}

export default I18nRef;
