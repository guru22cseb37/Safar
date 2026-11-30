const SPEECH_LANG_MAP = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
};

export function speakAccessible(text, language = 'en') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = SPEECH_LANG_MAP[language] || 'en-IN';
    utterance.lang = targetLang;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const exactVoice = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(targetLang.toLowerCase())
    );
    if (exactVoice) {
      utterance.voice = exactVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function vibratePattern(stage = 'tap') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  const patterns = {
    tap: [60],
    far: [150, 100, 150],
    near: [250, 100, 250, 100, 250],
    arriving: [500, 150, 500, 150, 500, 150, 500],
  };
  return navigator.vibrate(patterns[stage] || patterns.tap);
}

export function formatSpokenDistance(km, language = 'en') {
  if (!Number.isFinite(km)) return '';
  if (km < 1) {
    const meters = Math.round(km * 1000);
    if (language === 'ta') return `${meters} மீட்டர்`;
    if (language === 'hi') return `${meters} मीटर`;
    return `${meters} meters`;
  }
  const rounded = km.toFixed(1);
  if (language === 'ta') return `${rounded} கிலோமீட்டர்`;
  if (language === 'hi') return `${rounded} किलोमीटर`;
  return `${rounded} kilometers`;
}

export function getAccessibleMessage(type, { destination = '', area = '', distanceKm = null } = {}, language = 'en') {
  const dist = formatSpokenDistance(distanceKm, language);

  if (language === 'ta') {
    switch (type) {
      case 'where_am_i':
        return area
          ? `நீங்கள் இப்போது ${area} அருகில் உள்ளீர்கள். ${destination ? `உங்கள் இலக்கு ${destination} இன்னும் ${dist} தொலைவில் உள்ளது.` : ''}`
          : `${destination ? `உங்கள் இலக்கு ${destination} இன்னும் ${dist} தொலைவில் உள்ளது.` : 'உங்கள் இருப்பிடம் கண்டறியப்படுகிறது.'}`;
      case 'conductor_help':
        return `தயவுசெய்து ${destination || 'அடுத்த'} நிறுத்தத்தில் இறங்க எனக்கு உதவுங்கள்.`;
      case 'eyes_free_on':
        return 'கண்கள் இல்லா ஒலி உதவி இயக்கப்பட்டது. தூர தகவல்கள் தானாக ஒலிக்கும்.';
      case 'eyes_free_off':
        return 'கண்கள் இல்லா ஒலி உதவி நிறுத்தப்பட்டது.';
      case 'approaching':
        return `எச்சரிக்கை! ${destination} இன்னும் ${dist} தொலைவில் உள்ளது. இறங்கத் தயாராகுங்கள்.`;
      default:
        return '';
    }
  }

  if (language === 'hi') {
    switch (type) {
      case 'where_am_i':
        return area
          ? `आप अभी ${area} के पास हैं। ${destination ? `आपका गंतव्य ${destination} अभी ${dist} दूर है।` : ''}`
          : `${destination ? `आपका गंतव्य ${destination} अभी ${dist} दूर है।` : 'आपकी लोकेशन देखी जा रही है।'}`;
      case 'conductor_help':
        return `कृपया मुझे ${destination || 'अगले'} स्टॉप पर उतरने में मदद करें।`;
      case 'eyes_free_on':
        return 'आँख-मुक्त ऑडियो मोड चालू हो गया है।';
      case 'eyes_free_off':
        return 'आँख-मुक्त ऑडियो मोड बंद हो गया है।';
      case 'approaching':
        return `सावधान! ${destination} केवल ${dist} दूर है। उतरने के लिए तैयार रहें।`;
      default:
        return '';
    }
  }

  switch (type) {
    case 'where_am_i':
      return area
        ? `You are near ${area}. ${destination ? `Your destination ${destination} is ${dist} away.` : ''}`
        : `${destination ? `Your destination ${destination} is ${dist} away.` : 'Checking your current location.'}`;
    case 'conductor_help':
      return `Excuse me, please help me get down at ${destination || 'my stop'}.`;
    case 'eyes_free_on':
      return 'Eyes-free audio mode enabled. Distance updates will be spoken automatically.';
    case 'eyes_free_off':
      return 'Eyes-free audio mode turned off.';
    case 'approaching':
      return `Alert! Approaching ${destination} in ${dist}. Please prepare to get down.`;
    default:
      return '';
  }
}
