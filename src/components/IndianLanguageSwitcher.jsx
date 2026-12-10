import React, { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';

// 28 Languages (English + 27 Indian & regional languages)
export const INDIAN_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'ne', label: 'नेपाली (Nepali)' },
  { code: 'sa', label: 'संस्कृतम् (Sanskrit)' },
  { code: 'sd', label: 'سنڌي (Sindhi)' },
  { code: 'gom', label: 'कोंकणी (Konkani)' },
  { code: 'mai', label: 'मैथिली (Maithili)' },
  { code: 'mni-Mtei', label: 'মৈতৈলোন্ (Manipuri)' },
  { code: 'doi', label: 'डोगरी (Dogri)' },
  { code: 'brx', label: 'बड़ो (Bodo)' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'ks', label: 'कॉशुर (Kashmiri)' },
  { code: 'bho', label: 'भोजपुरी (Bhojpuri)' },
  { code: 'awa', label: 'अवधी (Awadhi)' },
  { code: 'mwr', label: 'मारवाड़ी (Marwari)' },
  { code: 'kha', label: 'Khasi' },
  { code: 'lus', label: 'Mizo' },
];

export function IndianLanguageSwitcher() {
  const [selectedLang, setSelectedLang] = useState('en');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.getElementById('google-translate-script')) return;

    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: INDIAN_LANGUAGES.map((l) => l.code).join(','),
          autoDisplay: false,
        },
        'google_translate_element'
      );
    };

    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const handleLanguageChange = (langCode) => {
    setSelectedLang(langCode);
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = langCode;
      combo.dispatchEvent(new Event('change'));
    } else {
      // Cookie fallback if Google Translate widget is still initializing
      document.cookie = `googtrans=/en/${langCode}; path=/`;
      if (langCode === 'en') {
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      }
    }
  };

  return (
    <div className="lang-switcher-wrap">
      <div id="google_translate_element" className="sr-only" aria-hidden="true" />
      <Languages size={14} style={{ color: '#91a58c', flexShrink: 0 }} aria-hidden="true" />
      <select
        className="lang-switcher-select"
        value={selectedLang}
        onChange={(e) => handleLanguageChange(e.target.value)}
        aria-label="Select Indian language (28 languages)"
        title="Translate website into 28 Indian languages"
      >
        {INDIAN_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default IndianLanguageSwitcher;
