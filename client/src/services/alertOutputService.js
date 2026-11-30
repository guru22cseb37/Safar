/**
 * Multi-Modal Alert Output Service (6 Indian Languages + Wake-Up Alarm + Share)
 *
 * Handles:
 * - Audible chimes via Web Audio API (offline-safe)
 * - Repeating wake-up alarm loop for overnight / highway travel
 * - Device vibration via `navigator.vibrate`
 * - Voice announcements via Web Speech API in EN, TA, HI, TE, ML, KN
 * - Browser notifications via Notification API
 * - Manual 1-tap journey status share
 *
 * Strictly contains NO automated phone calling APIs.
 */

export const DEFAULT_NOTIFICATION_CHANNELS = {
  soundEnabled: true,
  vibrationEnabled: true,
  voiceEnabled: true,
  browserNotificationsEnabled: true,
  wakeUpAlarmEnabled: false,
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', speechLang: 'ml-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
];

export const CONDUCTOR_PHRASES = {
  en: {
    prompt: 'Please tell me when this bus stop arrives:',
    speakTemplate: 'Excuse me, please tell me when {destination} arrives.',
  },
  ta: {
    prompt: 'தயவுசெய்து இந்தப் பேருந்து நிறுத்தம் வந்ததும் சொல்லுங்கள்:',
    speakTemplate: 'தயவுசெய்து {destination} நிறுத்தம் வந்ததும் சொல்லுங்கள்.',
  },
  hi: {
    prompt: 'कृपया यह बस स्टॉप आने पर बताएं:',
    speakTemplate: 'कृपया {destination} स्टॉप आने पर मुझे बताएं।',
  },
  te: {
    prompt: 'దయచేసి ఈ బస్ స్టాప్ వచ్చినప్పుడు చెప్పండి:',
    speakTemplate: 'దయచేసి {destination} స్టాప్ వచ్చినప్పుడు నాకు చెప్పండి.',
  },
  ml: {
    prompt: 'ദയവായി ഈ ബസ് സ്റ്റോപ്പ് എത്തുമ്പോൾ പറയുക:',
    speakTemplate: 'ദയവായി {destination} സ്റ്റോപ്പ് എത്തുമ്പോൾ എന്നോട് പറയുക.',
  },
  kn: {
    prompt: 'ದಯವಿಟ್ಟು ಈ ಬಸ್ ನಿಲ್ದಾಣ ಬಂದಾಗ ತಿಳಿಸಿ:',
    speakTemplate: 'ದಯವಿಟ್ಟು {destination} ನಿಲ್ದಾಣ ಬಂದಾಗ ನನಗೆ ತಿಳಿಸಿ.',
  },
};

export const VOICE_TEMPLATES = {
  en: {
    'alert-15km':
      'Wake up alert. Your highway destination {destination} is 15 kilometres away.',
    'alert-10km':
      'Get ready. Your destination {destination} is 10 kilometres away.',
    'alert-5km':
      'Your destination {destination} is approaching. Approximately 5 kilometres remaining.',
    'alert-3km':
      'Please pay attention. Your bus stop {destination} is approaching.',
    'alert-2km':
      'Your destination {destination} is 2 kilometres away. Please wake up and prepare.',
    'alert-1km':
      'Your destination {destination} is nearby. Please prepare to get down.',
    'alert-500m':
      'Your bus stop {destination} is very close. Please get ready to get down.',
    'alert-arrival':
      'You have reached your destination {destination}. Please get down safely.',
    'alert-passed':
      'Warning. You may have passed {destination}. Please check with the bus conductor.',
  },
  ta: {
    'alert-15km':
      'எழுந்திருங்கள். உங்கள் நிறுத்தம் {destination} 15 கிலோமீட்டர் தொலைவில் உள்ளது.',
    'alert-10km':
      'தயாராகுங்கள். உங்கள் நிறுத்தம் {destination} 10 கிலோமீட்டரில் உள்ளது.',
    'alert-5km':
      'உங்கள் நிறுத்தம் {destination} நெருங்குகிறது. சுமார் 5 கிலோமீட்டர் உள்ளது.',
    'alert-3km':
      'கவனிக்கவும். உங்கள் பேருந்து நிறுத்தம் {destination} நெருங்குகிறது.',
    'alert-2km':
      'உங்கள் நிறுத்தம் {destination} 2 கிலோமீட்டரில் உள்ளது. இறங்கத் தயாராகுங்கள்.',
    'alert-1km':
      'உங்கள் நிறுத்தம் {destination} அருகில் உள்ளது. இறங்கத் தயாராகுங்கள்.',
    'alert-500m':
      'உங்கள் நிறுத்தம் {destination} மிக அருகில் உள்ளது. உடனே இறங்கத் தயாராகுங்கள்.',
    'alert-arrival':
      'உங்கள் நிறுத்தம் {destination} வந்துவிட்டது. பாதுகாப்பாக இறங்கவும்.',
    'alert-passed':
      'எச்சரிக்கை. நீங்கள் {destination} நிறுத்தத்தைக் கடந்திருக்கலாம். நடத்துநரிடம் சரிபார்க்கவும்.',
  },
  hi: {
    'alert-15km':
      'जाग जाइए। आपका स्टॉप {destination} 15 किलोमीटर दूर है।',
    'alert-10km':
      'तैयार हो जाइए। आपका स्टॉप {destination} 10 किलोमीटर दूर है।',
    'alert-5km':
      'आपका गंतव्य {destination} पास आ रहा है। लगभग 5 किलोमीटर बाकी है।',
    'alert-3km':
      'कृपया ध्यान दें। आपका बस स्टॉप {destination} आने वाला है।',
    'alert-2km':
      'आपका स्टॉप {destination} 2 किलोमीटर दूर है। उतरने की तैयारी करें।',
    'alert-1km':
      'आपका स्टॉप {destination} बहुत नजदीक है। कृपया उतरने के लिए तैयार रहें।',
    'alert-500m':
      'आपका बस स्टॉप {destination} बिल्कुल पास है। कृपया उतरने की तैयारी करें।',
    'alert-arrival':
      'आप अपने गंतव्य {destination} पर पहुंच गए हैं। कृपया सुरक्षित उतरें।',
    'alert-passed':
      'चेतावनी। शायद आप {destination} से आगे निकल गए हैं। कृपया कंडक्टर से पूछें।',
  },
  te: {
    'alert-15km':
      'మేల్కొనండి. మీ గమ్యస్థానం {destination} 15 కిలోమీటర్ల దూరంలో ఉంది.',
    'alert-10km':
      'సిద్ధంగా ఉండండి. మీ స్టాప్ {destination} 10 కిలోమీటర్లలో ఉంది.',
    'alert-5km':
      'మీ గమ్యస్థానం {destination} దగ్గరపడుతోంది. సుమారు 5 కిలోమీటర్లు ఉంది.',
    'alert-3km':
      'దయచేసి గమనించండి. మీ బస్ స్టాప్ {destination} దగ్గరలో ఉంది.',
    'alert-2km':
      'మీ స్టాప్ {destination} 2 కిలోమీటర్ల దూరంలో ఉంది. దిగడానికి సిద్ధం కండి.',
    'alert-1km':
      'మీ గమ్యస్థానం {destination} సమీపంలో ఉంది. దయచేసి దిగడానికి సిద్ధంగా ఉండండి.',
    'alert-500m':
      'మీ బస్ స్టాప్ {destination} చాలా దగ్గరలో ఉంది. వెంటనే దిగడానికి సిద్ధమవ్వండి.',
    'alert-arrival':
      'మీరు మీ గమ్యస్థానం {destination} చేరుకున్నారు. దయచేసి సురక్షితంగా దిగండి.',
    'alert-passed':
      'హెచ్చరిక. మీరు {destination} స్టాప్ దాటి వెళ్లి ఉండవచ్చు. కండక్టర్‌ను అడగండి.',
  },
  ml: {
    'alert-15km':
      'ഉണരുക. നിങ്ങളുടെ ലക്ഷ്യസ്ഥാനം {destination} 15 കിലോമീറ്റർ അകലെയാണ്.',
    'alert-10km':
      'തയ്യാറാകുക. നിങ്ങളുടെ സ്റ്റോപ്പ് {destination} 10 കിലോമീറ്റർ അകലെയാണ്.',
    'alert-5km':
      'നിങ്ങളുടെ ലക്ഷ്യസ്ഥാനം {destination} അടുക്കുന്നു. ഏകദേശം 5 കിലോമീറ്റർ ബാക്കിയുണ്ട്.',
    'alert-3km':
      'ശ്രദ്ധിക്കുക. നിങ്ങളുടെ ബസ് സ്റ്റോപ്പ് {destination} അടുത്തുകൊണ്ടിരിക്കുന്നു.',
    'alert-2km':
      'നിങ്ങളുടെ സ്റ്റോപ്പ് {destination} 2 കിലോമീറ്റർ അകലെയാണ്. ഇറങ്ങാൻ തയ്യാറാകുക.',
    'alert-1km':
      'നിങ്ങളുടെ ലക്ഷ്യസ്ഥാനം {destination} അടുത്താണ്. ദയവായി ഇറങ്ങാൻ തയ്യാറെടുക്കുക.',
    'alert-500m':
      'നിങ്ങളുടെ ബസ് സ്റ്റോപ്പ് {destination} വളരെ അടുത്താണ്. ഇറങ്ങാൻ തയ്യാറാകൂ.',
    'alert-arrival':
      'നിങ്ങൾ {destination} എത്തിയിരിക്കുന്നു. ദയവായി സുരക്ഷിതമായി ഇറങ്ങുക.',
    'alert-passed':
      'മുന്നറിയിപ്പ്. നിങ്ങൾ {destination} സ്റ്റോപ്പ് കടന്നുപോയിരിക്കാം. കണ്ടക്ടറോട് ചോദിക്കുക.',
  },
  kn: {
    'alert-15km':
      'ಎಚ್ಚರಗೊಳ್ಳಿ. ನಿಮ್ಮ ನಿಲ್ದಾಣ {destination} 15 ಕಿಲೋಮೀಟರ್ ದೂರದಲ್ಲಿದೆ.',
    'alert-10km':
      'ಸಿದ್ಧರಾಗಿ. ನಿಮ್ಮ ನಿಲ್ದಾಣ {destination} 10 ಕಿಲೋಮೀಟರ್ ದೂರದಲ್ಲಿದೆ.',
    'alert-5km':
      'ನಿಮ್ಮ ಗುರಿ {destination} ಹತ್ತಿರವಾಗುತ್ತಿದೆ. ಸುಮಾರು 5 ಕಿಲೋಮೀಟರ್ ಬಾಕಿ ಇದೆ.',
    'alert-3km':
      'ದಯವಿಟ್ಟು ಗಮನಿಸಿ. ನಿಮ್ಮ ಬಸ್ ನಿಲ್ದಾಣ {destination} ಹತ್ತಿರ ಬರುತ್ತಿದೆ.',
    'alert-2km':
      'ನಿಮ್ಮ ನಿಲ್ದಾಣ {destination} 2 ಕಿಲೋಮೀಟರ್ ದೂರದಲ್ಲಿದೆ. ಇಳಿಯಲು ಸಿದ್ಧರಾಗಿ.',
    'alert-1km':
      'ನಿಮ್ಮ ನಿಲ್ದಾಣ {destination} ಸಮೀಪದಲ್ಲಿದೆ. ದಯವಿಟ್ಟು ಇಳಿಯಲು ಸಿದ್ಧರಾಗಿ.',
    'alert-500m':
      'ನಿಮ್ಮ ಬಸ್ ನಿಲ್ದಾಣ {destination} ಬಹಳ ಹತ್ತಿರದಲ್ಲಿದೆ. ಇಳಿಯಲು ತಯಾರಾಗಿ.',
    'alert-arrival':
      'ನೀವು ನಿಮ್ಮ ನಿಲ್ದಾಣ {destination} ತಲುಪಿದ್ದೀರಿ. ದಯವಿಟ್ಟು ಸುರಕ್ಷಿತವಾಗಿ ಇಳಿಯಿರಿ.',
    'alert-passed':
      'ಎಚ್ಚರಿಕೆ. ನೀವು {destination} ನಿಲ್ದಾಣವನ್ನು ದಾಟಿರಬಹುದು. ಕಂಡಕ್ಟರ್ ಬಳಿ ಕೇಳಿ.',
  },
};

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export async function unlockAudio() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function playAlertChime(alert) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    let notes = [523.25, 659.25];

    if (alert?.isArrival) {
      notes = [523.25, 659.25, 783.99, 1046.5];
    } else if (alert?.visualState === 'red' || alert?.isPassedWarning) {
      notes = [880, 698.46, 880, 698.46];
    } else if (alert?.visualState === 'orange') {
      notes = [659.25, 783.99, 659.25];
    }

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.16;
      const duration = 0.14;

      osc.type = alert?.visualState === 'red' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.24, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    });

    return true;
  } catch {
    return false;
  }
}

export function isVibrationSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerAlertVibration(alert) {
  if (!isVibrationSupported()) return false;
  try {
    let pattern = [200, 100, 200];
    if (alert?.isArrival) {
      pattern = [350, 120, 350, 120, 500];
    } else if (alert?.visualState === 'red' || alert?.isPassedWarning) {
      pattern = [300, 100, 300, 100, 300];
    } else if (alert?.visualState === 'orange') {
      pattern = [250, 100, 250];
    }
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getSpeechLangCode(language = 'en') {
  const entry = SUPPORTED_LANGUAGES.find((l) => l.code === language);
  return entry ? entry.speechLang : 'en-IN';
}

export function buildVoiceAnnouncementText(alert, destinationName, language = 'en') {
  const langDict = VOICE_TEMPLATES[language] || VOICE_TEMPLATES.en;
  const template = langDict[alert?.id];
  if (template) {
    return template.replace('{destination}', destinationName || 'your stop');
  }
  return `${alert?.headline || 'Stop alert'}. ${alert?.message || ''}`.trim();
}

export function speakText(text, language = 'en') {
  if (!isSpeechSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const speechLang = getSpeechLangCode(language);
    utterance.lang = speechLang;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const prefix = speechLang.split('-')[0].toLowerCase();
    const matchingVoice =
      voices.find((v) => v.lang?.toLowerCase() === speechLang.toLowerCase()) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function speakAlertAnnouncement(alert, destinationName, language = 'en') {
  const text = buildVoiceAnnouncementText(alert, destinationName, language);
  return speakText(text, language);
}

export function getBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'denied';
  }
}

export function showBrowserNotification(alert, destinationName) {
  if (getBrowserNotificationPermission() !== 'granted') {
    return false;
  }
  try {
    const title = `Safar: ${alert?.headline || 'Bus Stop Alert'}`;
    const body = alert?.message || `Approaching ${destinationName || 'your stop'}.`;
    new Notification(title, {
      body,
      tag: `safar-${alert?.id || 'alert'}`,
      icon: '/icons/icon-192.png',
      requireInteraction: Boolean(alert?.isArrival || alert?.visualState === 'red'),
    });
    return true;
  } catch {
    return false;
  }
}

export function dispatchAlertOutputs({
  alert,
  destinationName,
  language = 'en',
  channels = DEFAULT_NOTIFICATION_CHANNELS,
}) {
  const results = {
    sound: false,
    vibration: false,
    voice: false,
    browserNotification: false,
  };

  if (!alert) return results;

  if (channels.soundEnabled) {
    results.sound = playAlertChime(alert);
  }
  if (channels.vibrationEnabled) {
    results.vibration = triggerAlertVibration(alert);
  }
  if (channels.voiceEnabled) {
    results.voice = speakAlertAnnouncement(alert, destinationName, language);
  }
  if (channels.browserNotificationsEnabled) {
    results.browserNotification = showBrowserNotification(alert, destinationName);
  }

  return results;
}

/**
 * Build a clean, manual-only family share message and WhatsApp URL.
 */
export function buildJourneyShareData({
  destinationName,
  distanceLabel = null,
  etaLabel = null,
}) {
  const parts = [`Safar Bus Update: Travelling to ${destinationName || 'my stop'}.`];
  if (distanceLabel && distanceLabel !== '--') {
    parts.push(`Remaining distance: ${distanceLabel}.`);
  }
  if (etaLabel) {
    parts.push(`Estimated time: ${etaLabel}.`);
  }
  const text = parts.join(' ');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  return { title: 'Safar Bus Stop Update', text, whatsappUrl };
}

export async function shareJourneyStatus(params) {
  const data = buildJourneyShareData(params);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: data.title, text: data.text });
      return { method: 'native-share', ...data };
    } catch {
      // User cancelled or share failed; fall back cleanly
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(data.text);
      return { method: 'clipboard', ...data };
    } catch {
      // Ignore clipboard failures
    }
  }

  return { method: 'whatsapp-link', ...data };
}
