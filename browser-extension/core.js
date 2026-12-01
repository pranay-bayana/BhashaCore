/* Shared, dependency-free translation helpers. Exposed for content script and Node tests. */
(function (root) {
  const EXCLUDED_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'KBD', 'SAMP', 'TEXTAREA',
    'INPUT', 'SELECT', 'OPTION', 'SVG', 'CANVAS', 'TEMPLATE'
  ]);

  // Fast-path client dictionary for high-frequency web navigation, actions, and status across all 6 languages
  const DICTIONARY = {
    'home': { hi: 'होम', te: 'ముఖ్యాంశాలు', ta: 'முகப்பு', kn: 'ಮುಖಪುಟ', ml: 'ഹോം', en: 'Home' },
    'about': { hi: 'हमारे बारे में', te: 'మా గురించి', ta: 'எங்களைப் பற்றி', kn: 'ನಮ್ಮ ಬಗ್ಗೆ', ml: 'ഞങ്ങളെക്കുറിച്ച്', en: 'About' },
    'about us': { hi: 'हमारे बारे में', te: 'మా గురించి', ta: 'எங்களைப் பற்றி', kn: 'ನಮ್ಮ ಬಗ್ಗೆ', ml: 'ഞങ്ങളെക്കുറിച്ച്', en: 'About Us' },
    'contact': { hi: 'संपर्क करें', te: 'సంప్రదించండి', ta: 'தொடர்பு கொள்ள', kn: 'ಸಂಪರ್ಕಿಸಿ', ml: 'ബന്ധപ്പെടുക', en: 'Contact' },
    'contact us': { hi: 'हमसे संपर्क करें', te: 'మమ్మల్ని సంప్రదించండి', ta: 'எங்களைத் தொடர்பு கொள்ளவும்', kn: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ', ml: 'ഞങ്ങളെ ബന്ധപ്പെടുക', en: 'Contact Us' },
    'services': { hi: 'सेवाएं', te: 'సేవలు', ta: 'சேவைகள்', kn: 'ಸೇವೆಗಳು', ml: 'സേവനങ്ങൾ', en: 'Services' },
    'government services': { hi: 'सरकारी सेवाएं', te: 'ప్రభుత్వ సేవలు', ta: 'அரசு சேவைகள்', kn: 'ಸರ್ಕಾರಿ ಸೇವೆಗಳು', ml: 'സർക്കാർ സേവനങ്ങൾ', en: 'Government Services' },
    'search': { hi: 'खोजें', te: 'శోధించండి', ta: 'தேடு', kn: 'ಹುಡುಕಿ', ml: 'തിരയുക', en: 'Search' },
    'menu': { hi: 'मेनू', te: 'మెనూ', ta: 'பட்டியல்', kn: 'ಮೆನು', ml: 'മെനു', en: 'Menu' },
    'login': { hi: 'लॉग इन', te: 'లాగిన్', ta: 'உள்நுழைக', kn: 'ಲಾಗಿನ್', ml: 'ലോഗിൻ', en: 'Login' },
    'sign in': { hi: 'साइन इन', te: 'సైన్ ఇన్', ta: 'உள்நுழைக', kn: 'ಸೈನ್ ಇನ್', ml: 'സൈൻ ഇൻ', en: 'Sign In' },
    'sign up': { hi: 'साइन अप', te: 'సైన్ అప్', ta: 'பதிவு செய்க', kn: 'ಸೈನ್ ಅಪ್', ml: 'സൈನ್ അപ്പ്', en: 'Sign Up' },
    'register': { hi: 'पंजीकरण करें', te: 'నమోదు చేసుకోండి', ta: 'பதிவு செய்க', kn: 'ನೋಂದಾಯಿಸಿ', ml: 'രജിസ്റ്റർ ചെയ്യുക', en: 'Register' },
    'logout': { hi: 'लॉग आउट', te: 'లాగ్ అవుట్', ta: 'வெளியேறு', kn: 'ಲಾಗ್ ಔಟ್', ml: 'ലോഗ് ഔಟ್', en: 'Logout' },
    'download': { hi: 'डाउनलोड', te: 'డౌన్‌లోడ్', ta: 'பதிவிறக்கு', kn: 'ಡೌನ್‌ಲೋಡ್', ml: 'ഡൗൺലോഡ്', en: 'Download' },
    'upload': { hi: 'अपलोड', te: 'అప్‌లోడ్', ta: 'பதிவேற்று', kn: 'ಅಪ್‌ಲೋಡ್', ml: 'അപ്‌ಲೋഡ്', en: 'Upload' },
    'submit': { hi: 'जमा करें', te: 'సమర్పించండి', ta: 'சமர்ப்பிக்கவும்', kn: 'ಸಲ್ಲಿಸಿ', ml: 'സമർപ്പിക്കുക', en: 'Submit' },
    'cancel': { hi: 'रद्द करें', te: 'రద్దు చేయండి', ta: 'ரத்துசெய்', kn: 'ರದ್ದುಮಾಡಿ', ml: 'റദ്ദാക്കുക', en: 'Cancel' },
    'save': { hi: 'सहेजें', te: 'భద్రపరచండి', ta: 'சேமி', kn: 'ಉಳಿಸಿ', ml: 'സേവ് ചെയ്യുക', en: 'Save' },
    'edit': { hi: 'संपादित करें', te: 'సవరించండి', ta: 'திருத்து', kn: 'ತಿದ್ದು', ml: 'എഡിറ്റ് ചെയ്യുക', en: 'Edit' },
    'delete': { hi: 'हटाएं', te: 'తొలగించండి', ta: 'நீக்கு', kn: 'ಅಳಿಸಿ', ml: 'ഡിലീറ്റ് ചെയ്യുക', en: 'Delete' },
    'close': { hi: 'बंद करें', te: 'మూసివేయండి', ta: 'மூடு', kn: 'ಮುಚ್ಚಿ', ml: 'അടയ്ക്കുക', en: 'Close' },
    'back': { hi: 'वापस', te: 'వెనుకకు', ta: 'பின்செல்', kn: 'ಹಿಂದೆ', ml: 'തിരികെ', en: 'Back' },
    'next': { hi: 'आगे', te: 'తరువాత', ta: 'அடுத்து', kn: 'ಮುಂದೆ', ml: 'അടുത്തത്', en: 'Next' },
    'previous': { hi: 'पिछला', te: 'మునుపటి', ta: 'முந்தைய', kn: 'ಹಿಂದಿನ', ml: 'ಮುമ്പത്തേത്', en: 'Previous' },
    'read more': { hi: 'और पढ़ें', te: 'మరింత చదవండి', ta: 'மேலும் படிக்க', kn: 'ಇನ್ನಷ್ಟು ಓದಿ', ml: 'കൂടുതൽ വായിക്കുക', en: 'Read More' },
    'learn more': { hi: 'अधिक जानें', te: 'మరింత తెలుసుకోండి', ta: 'மேலும் அறிக', kn: 'ಇನ್ನಷ್ಟು ತಿಳಿಯಿರಿ', ml: 'കൂടുതൽ അറിയുക', en: 'Learn More' },
    'view all': { hi: 'सभी देखें', te: 'అన్నీ చూడండి', ta: 'அனைத்தையும் காண்க', kn: 'ಎಲ್ಲವನ್ನೂ ವೀಕ್ಷಿಸಿ', ml: 'ಎല്ലാം കാണുക', en: 'View All' },
    'privacy policy': { hi: 'गोपनीयता नीति', te: 'గోప్యతా విధానం', ta: 'தனியுரிமைக் கொள்கை', kn: 'ಗೌಪ್ಯತೆ ನೀತಿ', ml: 'സ്വകാര്യതാ നയം', en: 'Privacy Policy' },
    'terms of service': { hi: 'सेवा की शर्तें', te: 'సేవా నిబంధనలు', ta: 'சேவை விதிமுறைகள்', kn: 'ಸೇವಾ ನಿಯಮಗಳು', ml: 'സേവന നിబంధനകൾ', en: 'Terms of Service' },
    'terms and conditions': { hi: 'नियम और शर्तें', te: 'నిబంధనలు మరియు షరతులు', ta: 'விதிமுறைகள் மற்றும் நிபந்தனைகள்', kn: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು', ml: 'വ്യവസ്ഥകളും നിബന്ധനകളും', en: 'Terms and Conditions' },
    'faq': { hi: 'अक्सर पूछे जाने वाले प्रश्न', te: 'తరచుగా అడిగే ప్రశ్నలు', ta: 'அடிக்கடி கேட்கப்படும் கேள்விகள்', kn: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು', ml: 'പതിവായി ചോദിക്കുന്ന ചോദ്യങ്ങൾ', en: 'FAQ' },
    'help': { hi: 'सहायता', te: 'సహాయం', ta: 'உதவி', kn: 'ಸಹಾಯ', ml: 'സഹായം', en: 'Help' },
    'settings': { hi: 'सेटिंग्स', te: 'సెట్టింగ్‌లు', ta: 'அமைப்புகள்', kn: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', ml: 'ക്രമീകരണങ്ങൾ', en: 'Settings' },
    'profile': { hi: 'प्रोफ़ाइल', te: 'ప్రొఫైల్', ta: 'சுயவிவரம்', kn: 'ಪ್ರೊಫೈಲ್', ml: 'പ്രൊഫൈൽ', en: 'Profile' },
    'language': { hi: 'भाषा', te: 'భాష', ta: 'மொழி', kn: 'ಭಾಷೆ', ml: 'ഭാഷ', en: 'Language' },
    'news': { hi: 'समाचार', te: 'వార్తలు', ta: 'செய்திகள்', kn: 'ಸುದ್ದಿ', ml: 'വാർത്തകൾ', en: 'News' },
    'emergency': { hi: 'आपातकालीन', te: 'అత్యవసర', ta: 'அவசரம்', kn: 'ತುರ್ತು', ml: 'അടിയന്തിരം', en: 'Emergency' },
    'emergency services': { hi: 'आपातकालीन सेवाएं', te: 'అత్యవసర సేవలు', ta: 'அவசர சேவைகள்', kn: 'ತುರ್ತು ಸೇವೆಗಳು', ml: 'അടിയന്തര സേവനങ്ങൾ', en: 'Emergency Services' },
    'apply now': { hi: 'अभी आवेदन करें', te: 'ఇప్పుడే దరఖాస్తు చేసుకోండి', ta: 'இப்போது விண்ணப்பிக்கவும்', kn: 'ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ', ml: 'ഇപ്പോൾ അപേക്ഷിക്കുക', en: 'Apply Now' },
    'citizen services': { hi: 'नागरिक सेवाएं', te: 'పౌర సేవలు', ta: 'குடிமக்கள் சேவைகள்', kn: 'ನಾಗರಿಕ ಸೇವೆಗಳು', ml: 'പൗര സേവനങ്ങൾ', en: 'Citizen Services' },
    'quick links': { hi: 'त्वरित लिंक', te: 'త్వరిత లింకులు', ta: 'விரைவு இணைப்புகள்', kn: 'ತ್ವರಿತ ಲಿಂಕ್‌ಗಳು', ml: 'ദ്രുത ലിങ്കുകൾ', en: 'Quick Links' },
    'need assistance?': { hi: 'सहायता चाहिए?', te: 'సహాయం కావాలా?', ta: 'உதவி தேவையா?', kn: 'ಸಹಾಯ ಬೇಕೇ?', ml: 'സഹായം ആവശ്യമുണ്ടോ?', en: 'Need Assistance?' },
    'call toll free': { hi: 'टोल फ्री कॉल करें', te: 'టోల్ ఫ్రీకి కాల్ చేయండి', ta: 'கட்டணமில்லா அழைப்பு', kn: 'ಟೋಲ್ ಫ್ರೀ ಕರೆ ಮಾಡಿ', ml: 'ടോൾ ഫ്രീ വിളിക്കുക', en: 'Call Toll Free' },
    'welcome': { hi: 'स्वागत है', te: 'స్వాగతం', ta: 'வரவேற்கிறோம்', kn: 'ಸ್ವಾಗತ', ml: 'സ്വാഗതം', en: 'Welcome' },
    'status': { hi: 'स्थिति', te: 'స్థితి', ta: 'நிலை', kn: 'ಸ್ಥಿತಿ', ml: 'നില', en: 'Status' },
    'details': { hi: 'विवरण', te: 'వివరాలు', ta: 'விவரங்கள்', kn: 'ವಿವರಗಳು', ml: 'വിശദാംശங்கள்', en: 'Details' }
  };

  function lookupDictionary(text, targetLang) {
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (!trimmed) return null;
    const lower = trimmed.toLowerCase().replace(/[:.!?]+$/, '');
    if (DICTIONARY[lower] && DICTIONARY[lower][targetLang]) {
      let trans = DICTIONARY[lower][targetLang];
      const matchPunct = trimmed.match(/[:.!?]+$/);
      if (matchPunct) trans += matchPunct[0];
      return trans;
    }
    return null;
  }

  function deduplicate(items) {
    const textToUniqueId = new Map();
    const idToUniqueId = new Map();
    const uniqueItems = [];

    for (const item of items) {
      const key = item.text.trim();
      if (!textToUniqueId.has(key)) {
        textToUniqueId.set(key, item.id);
        uniqueItems.push({ id: item.id, text: item.text });
      }
      idToUniqueId.set(item.id, textToUniqueId.get(key));
    }

    return { uniqueItems, idToUniqueId };
  }

  function isTranslatableText(text) {
    if (typeof text !== 'string') return false;
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 800) return false;
    // Skip pure numbers, currency/dates/punctuation, or symbol-only tokens so we never waste API calls
    try {
      return /\p{L}/u.test(trimmed);
    } catch (_) {
      return /[A-Za-z\u0900-\u0D7F]/.test(trimmed);
    }
  }

  function isEligibleText(text, tagName, excluded) {
    return typeof text === 'string' && text.trim().length > 0 && text.trim().length <= 800 &&
      !EXCLUDED_TAGS.has(String(tagName || '').toUpperCase()) && !excluded;
  }

  function batch(items, maxItems, maxChars) {
    const groups = [];
    let current = [], chars = 0;
    for (const item of items) {
      const length = item.text.length;
      if (current.length && (current.length >= maxItems || chars + length > maxChars)) {
        groups.push(current); current = []; chars = 0;
      }
      current.push(item); chars += length;
    }
    if (current.length) groups.push(current);
    return groups;
  }

  function validateResponse(payload, expectedIds) {
    if (!payload || !Array.isArray(payload.translations) || payload.translations.length !== expectedIds.size) {
      throw new Error('Translation response is incomplete.');
    }
    const seen = new Set();
    const mapped = new Map();
    for (const value of payload.translations) {
      if (!value || typeof value.id !== 'string' || typeof value.text !== 'string' || !value.text.trim() ||
          !expectedIds.has(value.id) || seen.has(value.id)) {
        throw new Error('Translation response has an invalid segment mapping.');
      }
      seen.add(value.id); mapped.set(value.id, value.text);
    }
    if (seen.size !== expectedIds.size) throw new Error('Translation response is missing a segment.');
    return mapped;
  }

  const api = { EXCLUDED_TAGS, DICTIONARY, lookupDictionary, deduplicate, isTranslatableText, isEligibleText, batch, validateResponse };
  root.BhashaCoreTranslatorCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
