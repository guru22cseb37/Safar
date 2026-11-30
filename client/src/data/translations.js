const EN_BASE = {
  brandName: 'Safar',
  brandTagline: 'Smart Bus Stop Alert',
  skipToContent: 'Skip to main content',
  nav: {
    home: 'Home',
    search: 'Search',
    journey: 'Journey',
    map: 'Map',
    alerts: 'Alerts',
    saved: 'Saved',
    profile: 'Profile',
    about: 'About',
  },
  hero: {
    eyebrow: 'India Bus Passenger Assistant',
    title: 'Never miss your bus stop again.',
    subtitle:
      'Travelling in an unfamiliar city? Pick your destination stop, put your phone in your pocket, and get early alerts at 5 km, 3 km, 1 km, 500 m, and arrival.',
    noAccountNote: 'No account needed to start your journey.',
  },
  searchBox: {
    label: 'Where are you getting down?',
    placeholder: 'Search bus stop, railway station, hospital, or city in India',
    clearLabel: 'Clear destination',
    selectedLabel: 'Selected destination',
    useLocationBtn: 'Use Current Location',
    checkingLocationBtn: 'Checking GPS...',
    startJourneyBtn: 'Start Journey',
    selectFirstHint: 'Please select a destination stop first to start your journey.',
    noMatches: 'No matching stops found.',
    demoNotice: 'Real MTC Chennai GTFS stops & OpenStreetMap India places.',
  },
  locationStatus: {
    successPrefix: 'GPS ready',
    accuracyLabel: 'Accuracy',
    unsupported: 'Your browser does not support GPS location access.',
    denied:
      'Location permission was denied. Please allow location access in browser settings when you are ready for live tracking.',
    unavailable: 'GPS signal is currently unavailable. Try moving near a bus window.',
    timeout: 'Location request timed out. Please try again.',
    genericError: 'Could not read your location right now.',
    requiresHttps: 'Live GPS requires HTTPS (or localhost during development).',
  },
  recent: {
    title: 'Recently Used Destinations',
    subtitle: 'Saved locally on this device for quick one-tap selection.',
    empty: 'No recent destinations yet. Choose a stop above to save it here.',
    clearAll: 'Clear recent',
  },
  popular: {
    title: 'Popular Bus Hubs',
    subtitle: 'Busiest interchanges ranked by real GTFS route connections.',
  },
  nearby: {
    title: 'Nearby Bus Stops',
    subtitleWithGps: 'Sorted from your current GPS position.',
    subtitleNoGps: 'Tap "Use Current Location" above to sort stops nearest to you.',
    awayKm: 'km away',
    awayM: 'm away',
    selectStop: 'Select Stop',
  },
  howItWorks: {
    title: 'How Safar Works',
    subtitle: 'Three simple steps designed for stress-free bus travel.',
    steps: [
      {
        step: '1',
        title: 'Select your destination stop',
        desc: 'Search by bus stop, railway station, hospital, or city — no account required.',
      },
      {
        step: '2',
        title: 'Travel with peace of mind',
        desc: 'Safar monitors your remaining distance locally on your device as your bus moves.',
      },
      {
        step: '3',
        title: 'Get multi-stage & wake-up alerts',
        desc: 'Receive clear warnings at 5 km, 3 km, 1 km, 500 m, and arrival (plus 15 km / 10 km on night highway buses).',
      },
    ],
  },
  features: {
    title: 'Built for Real Indian Bus Journeys',
    subtitle: 'Accessible for first-time visitors, elderly passengers, and daily commuters.',
    items: [
      {
        title: 'City & Highway Wake-Up Modes',
        desc: 'Switch between City Bus alerts (5 km down to 500 m) and Overnight Highway Wake-Up alerts (15 km & 10 km).',
      },
      {
        title: '6-Language Sound, Voice & Conductor Card',
        desc: 'Spoken alerts and full-screen conductor cards in English, Tamil, Hindi, Telugu, Malayalam, and Kannada.',
      },
      {
        title: 'Works Locally & Privately',
        desc: 'Distance calculations run on your phone without uploading continuous GPS history to external servers.',
      },
      {
        title: '1-Transfer Routes & Street Exit Tips',
        desc: 'Find connecting bus transfers and read crowd-verified exit landmarks stored in MongoDB.',
      },
    ],
  },
  safety: {
    title: 'Safety, Privacy & Browser GPS Limitations',
    points: [
      {
        heading: 'Honest Browser Tracking Notice',
        text: 'A standard web browser may pause GPS updates or notifications if your phone screen is locked or minimized. Safar activates Screen Wake Lock while open, and includes native Android architecture for pocket tracking.',
      },
      {
        heading: 'No Automated Phone Calls',
        text: 'Safar uses visual banners, wake-up alarms, vibration, voice announcements, and browser notifications only — never automated calling.',
      },
      {
        heading: 'Your Location Stays Yours',
        text: 'Permission-based GPS access only. Safar does not track you in the background when no journey is active.',
      },
    ],
  },
  footer: {
    tagline: 'Helping passengers travel confidently across India without missing their bus stop.',
    roadmapNote: 'MTC Chennai GTFS + OpenStreetMap India + MongoDB Atlas ready.',
    linksTitle: 'Navigation',
    trustTitle: 'Transparency',
    copyright: 'Safar Project • Built for Indian Public Transport Passengers',
  },
};

function mergeTranslation(overrides) {
  return {
    ...EN_BASE,
    ...overrides,
    nav: { ...EN_BASE.nav, ...(overrides.nav || {}) },
    hero: { ...EN_BASE.hero, ...(overrides.hero || {}) },
    searchBox: { ...EN_BASE.searchBox, ...(overrides.searchBox || {}) },
    locationStatus: {
      ...EN_BASE.locationStatus,
      ...(overrides.locationStatus || {}),
    },
    recent: { ...EN_BASE.recent, ...(overrides.recent || {}) },
    nearby: { ...EN_BASE.nearby, ...(overrides.nearby || {}) },
    footer: { ...EN_BASE.footer, ...(overrides.footer || {}) },
  };
}

export const TRANSLATIONS = {
  en: EN_BASE,
  ta: {
    ...EN_BASE,
    brandName: 'சஃபர் (Safar)',
    brandTagline: 'ஸ்மார்ட் பேருந்து நிறுத்த எச்சரிக்கை',
    skipToContent: 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',
    nav: {
      home: 'முகப்பு',
      search: 'தேடல்',
      journey: 'பயணம்',
      map: 'வரைபடம்',
      alerts: 'எச்சரிக்கை',
      saved: 'சேமித்தவை',
      profile: 'சுயவிவரம்',
      about: 'பற்றி',
    },
    hero: {
      eyebrow: 'இந்திய பேருந்து பயணிகள் உதவியாளர்',
      title: 'இனி உங்கள் பேருந்து நிறுத்தத்தைத் தவறவிடாதீர்கள்.',
      subtitle:
        'புதிய நகரத்திற்குப் பயணிக்கிறீர்களா? உங்கள் இறங்கும் நிறுத்தத்தைத் தேர்ந்தெடுத்து, 5 கி.மீ, 3 கி.மீ, 1 கி.மீ, 500 மீ மற்றும் வருகை எச்சரிக்கைகளைப் பெறுங்கள்.',
      noAccountNote: 'பயணத்தைத் தொடங்க கணக்கு தேவையில்லை.',
    },
    searchBox: {
      ...EN_BASE.searchBox,
      label: 'நீங்கள் எங்கு இறங்க வேண்டும்?',
      placeholder: 'பேருந்து நிறுத்தம், ரயில் நிலையம், மருத்துவமனை தேடவும்',
      clearLabel: 'தேர்வை நீக்கு',
      selectedLabel: 'தேர்ந்தெடுக்கப்பட்ட நிறுத்தம்',
      useLocationBtn: 'தற்போதைய இருப்பிடம்',
      checkingLocationBtn: 'GPS சரிபார்க்கிறது...',
      startJourneyBtn: 'பயணத்தைத் தொடங்கு',
      selectFirstHint: 'பயணத்தைத் தொடங்க முதலில் ஒரு நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்.',
      noMatches: 'பொருந்தும் நிறுத்தங்கள் இல்லை.',
    },
    locationStatus: {
      successPrefix: 'GPS தயார்',
      accuracyLabel: 'துல்லியம்',
      unsupported: 'உங்கள் உலாவி GPS இருப்பிட வசதியை ஆதரிக்கவில்லை.',
      denied: 'இருப்பிட அனுமதி மறுக்கப்பட்டது.',
      unavailable: 'GPS சிக்னல் தற்போது கிடைக்கவில்லை.',
      timeout: 'இருப்பிட கோரிக்கை நேரம் முடிந்தது.',
      genericError: 'தற்போது உங்கள் இருப்பிடத்தைப் பெற முடியவில்லை.',
      requiresHttps: 'நேரடி GPS-க்கு HTTPS இணைப்பு தேவை.',
    },
    recent: {
      title: 'சமீபத்தில் பயன்படுத்திய நிறுத்தங்கள்',
      subtitle: 'விரைவான தேர்வுக்காக உங்கள் சாதனத்தில் சேமிக்கப்பட்டது.',
      empty: 'சமீபத்திய நிறுத்தங்கள் இல்லை.',
      clearAll: 'அனைத்தையும் அழி',
    },
    nearby: {
      ...EN_BASE.nearby,
      title: 'அருகிலுள்ள பேருந்து நிறுத்தங்கள்',
      subtitleWithGps: 'உங்கள் தற்போதைய GPS இடத்திலிருந்து தூரத்தின் அடிப்படையில்.',
      awayKm: 'கி.மீ தொலைவில்',
      awayM: 'மீ தொலைவில்',
      selectStop: 'தேர்ந்தெடு',
    },
  },
  hi: mergeTranslation({
    brandName: 'सफ़र (Safar)',
    brandTagline: 'स्मार्ट बस स्टॉप अलर्ट',
    nav: {
      home: 'होम',
      search: 'खोजें',
      journey: 'यात्रा',
      map: 'नक्शा',
      alerts: 'अलर्ट',
      saved: 'सहेजे गए',
      profile: 'सेटिंग्स',
      about: 'जानकारी',
    },
    hero: {
      eyebrow: 'भारतीय बस यात्री सहायक',
      title: 'अब अपना बस स्टॉप कभी न चूकें।',
      subtitle:
        'नए शहर में सफर कर रहे हैं? अपना स्टॉप चुनें और 5 किमी, 3 किमी, 1 किमी, 500 मी व पहुंचने का अलर्ट पाएं।',
      noAccountNote: 'यात्रा शुरू करने के लिए अकाउंट की जरूरत नहीं।',
    },
    searchBox: {
      label: 'आपको कहाँ उतरना है?',
      useLocationBtn: 'मेरी वर्तमान लोकेशन',
      checkingLocationBtn: 'GPS जांच हो रही है...',
      startJourneyBtn: 'यात्रा शुरू करें',
      selectedLabel: 'चुना गया स्टॉप',
    },
    nearby: {
      title: 'नज़दीकी बस स्टॉप',
      awayKm: 'किमी दूर',
      awayM: 'मी दूर',
      selectStop: 'चुनें',
    },
  }),
  te: mergeTranslation({
    brandName: 'సఫర్ (Safar)',
    brandTagline: 'స్మార్ట్ బస్ స్టాప్ అలర్ట్',
    nav: {
      home: 'హోమ్',
      search: 'శోధన',
      journey: 'ప్రయాణం',
      map: 'మ్యాప్',
      alerts: 'అలర్ట్స్',
      saved: 'సేవ్ చేసినవి',
      profile: 'సెట్టింగ్స్',
      about: 'గురించి',
    },
    hero: {
      eyebrow: 'భారతీయ బస్సు ప్రయాణికుల సహాయకుడు',
      title: 'ఇక మీ బస్ స్టాప్ ఎప్పుడూ మిస్ అవ్వకండి.',
      subtitle:
        'కొత్త నగరంలో ప్రయాణిస్తున్నారా? మీ స్టాప్ ఎంచుకుని 5 కి.మీ, 3 కి.మీ, 1 కి.మీ, 500 మీ అలర్ట్‌లు పొందండి.',
      noAccountNote: 'ప్రయాణం ప్రారంభించడానికి ఖాతా అవసరం లేదు.',
    },
    searchBox: {
      label: 'మీరు ఎక్కడ దిగాలి?',
      useLocationBtn: 'ప్రస్తుత లొకేషన్',
      startJourneyBtn: 'ప్రయాణం ప్రారంభించు',
      selectedLabel: 'ఎంచుకున్న స్టాప్',
    },
  }),
  ml: mergeTranslation({
    brandName: 'സഫർ (Safar)',
    brandTagline: 'സ്മാർട്ട് ബസ് സ്റ്റോപ്പ് അലർട്ട്',
    nav: {
      home: 'ഹോം',
      search: 'തിരയുക',
      journey: 'യാത്ര',
      map: 'മാപ്പ്',
      alerts: 'അലർട്ടുകൾ',
      saved: 'സേവ് ചെയ്തവ',
      profile: 'ക്രമീകരണം',
      about: 'വിവരം',
    },
    hero: {
      eyebrow: 'ഇന്ത്യൻ ബസ് യാത്രാ സഹായി',
      title: 'ഇനി നിങ്ങളുടെ ബസ് സ്റ്റോപ്പ് ഒരിക്കലും നഷ്ടപ്പെടില്ല.',
      subtitle:
        'പുതിയ നഗരത്തിൽ യാത്ര ചെയ്യുകയാണോ? നിങ്ങളുടെ സ്റ്റോപ്പ് തിരഞ്ഞെടുത്ത് 5 കി.മീ, 3 കി.മീ, 1 കി.മീ, 500 മീ അലർട്ടുകൾ നേടൂ.',
      noAccountNote: 'യാത്ര തുടങ്ങാൻ അക്കൗണ്ട് ആവശ്യമില്ല.',
    },
    searchBox: {
      label: 'എവിടെയാണ് ഇറങ്ങേണ്ടത്?',
      useLocationBtn: 'നിലവിലെ ലൊക്കേഷൻ',
      startJourneyBtn: 'യാത്ര തുടങ്ങുക',
      selectedLabel: 'തിരഞ്ഞെടുത്ത സ്റ്റോപ്പ്',
    },
  }),
  kn: mergeTranslation({
    brandName: 'ಸಫರ್ (Safar)',
    brandTagline: 'ಸ್ಮಾರ್ಟ್ ಬಸ್ ನಿಲ್ದಾಣ ಎಚ್ಚರಿಕೆ',
    nav: {
      home: 'ಮುಖಪುಟ',
      search: 'ಹುಡುಕಿ',
      journey: 'ಪ್ರಯಾಣ',
      map: 'ನಕ್ಷೆ',
      alerts: 'ಎಚ್ಚರಿಕೆ',
      saved: 'ಉಳಿಸಿದವು',
      profile: 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      about: 'ಬಗ್ಗೆ',
    },
    hero: {
      eyebrow: 'ಭಾರತೀಯ ಬಸ್ ಪ್ರಯಾಣಿಕರ ಸಹಾಯಕ',
      title: 'ಇನ್ನು ನಿಮ್ಮ ಬಸ್ ನಿಲ್ದಾಣವನ್ನು ಎಂದಿಗೂ ತಪ್ಪಿಸಿಕೊಳ್ಳಬೇಡಿ.',
      subtitle:
        'ಹೊಸ ನಗರದಲ್ಲಿ ಪ್ರಯಾಣಿಸುತ್ತಿದ್ದೀರಾ? ನಿಮ್ಮ ನಿಲ್ದಾಣ ಆಯ್ಕೆಮಾಡಿ 5 ಕಿ.ಮೀ, 3 ಕಿ.ಮೀ, 1 ಕಿ.ಮೀ, 500 ಮೀ ಎಚ್ಚರಿಕೆ ಪಡೆಯಿರಿ.',
      noAccountNote: 'ಪ್ರಯಾಣ ಆರಂಭಿಸಲು ಖಾತೆ ಅಗತ್ಯವಿಲ್ಲ.',
    },
    searchBox: {
      label: 'ನೀವು ಎಲ್ಲಿ ಇಳಿಯಬೇಕು?',
      useLocationBtn: 'ಪ್ರಸ್ತುತ ಸ್ಥಳ',
      startJourneyBtn: 'ಪ್ರಯಾಣ ಪ್ರಾರಂಭಿಸಿ',
      selectedLabel: 'ಆಯ್ಕೆಮಾಡಿದ ನಿಲ್ದಾಣ',
    },
  }),
};
