import type { ErpLoginHistoryEntry } from './erpStore';

export type GenderOption = 'male' | 'female';
export type TimePeriod = 'morning' | 'afternoon' | 'evening';

const GENDER_PREF_STORAGE_KEY = 'NSDW_USER_GENDER_PREFS_V1';
const VOICE_ENABLED_STORAGE_KEY = 'NSDW_LOGIN_VOICE_WISH_V1';
const VOICE_NAME_PREF_KEY = 'NSDW_VOICE_NAME_PREFS_V1';
const NOTIF_SOUND_STORAGE_KEY = 'NSDW_NOTIFICATION_SOUND_V1';

export const getNotificationSoundEnabled = (): boolean => {
  try {
    const raw = localStorage.getItem(NOTIF_SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
};

export const setNotificationSoundEnabled = (enabled: boolean): void => {
  try {
    localStorage.setItem(NOTIF_SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
};

export const playNotificationChime = (): void => {
  if (!getNotificationSoundEnabled()) return;
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.14 },
      { freq: 1174.66, start: 0.12, duration: 0.24 },
    ];
    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore audio autoplay restrictions
  }
};

export interface DailyGreetingInfo {
  period: TimePeriod;
  greeting: 'Good Morning' | 'Good Afternoon' | 'Good Evening';
  sessionLabel: string;
  timeRange: string;
}

export const getDailyTimeGreeting = (now: Date = new Date()): DailyGreetingInfo => {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return {
      period: 'morning',
      greeting: 'Good Morning',
      sessionLabel: 'Morning Session',
      timeRange: '05:00 AM – 11:59 AM',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      period: 'afternoon',
      greeting: 'Good Afternoon',
      sessionLabel: 'Afternoon Session',
      timeRange: '12:00 PM – 04:59 PM',
    };
  }
  return {
    period: 'evening',
    greeting: 'Good Evening',
    sessionLabel: 'Evening Session',
    timeRange: '05:00 PM – 04:59 AM',
  };
};

export const getSalutation = (gender: GenderOption): 'Sir' | 'Madam' =>
  gender === 'female' ? 'Madam' : 'Sir';

export const loadGenderPrefs = (): Record<string, GenderOption> => {
  try {
    const raw = localStorage.getItem(GENDER_PREF_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
};

export const saveUserGenderPref = (userId: string, gender: GenderOption): void => {
  try {
    const current = loadGenderPrefs();
    current[userId] = gender;
    localStorage.setItem(GENDER_PREF_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
};

export const getVoiceWishEnabled = (): boolean => {
  try {
    const raw = localStorage.getItem(VOICE_ENABLED_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
};

export const setVoiceWishEnabled = (enabled: boolean): void => {
  try {
    localStorage.setItem(VOICE_ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
};

export const loadPreferredVoiceNames = (): Record<GenderOption, string> => {
  try {
    const raw = localStorage.getItem(VOICE_NAME_PREF_KEY);
    if (!raw) return { male: '', female: '' };
    const parsed = JSON.parse(raw);
    return {
      male: typeof parsed?.male === 'string' ? parsed.male : '',
      female: typeof parsed?.female === 'string' ? parsed.female : '',
    };
  } catch {
    return { male: '', female: '' };
  }
};

export const savePreferredVoiceName = (gender: GenderOption, voiceName: string): void => {
  try {
    const current = loadPreferredVoiceNames();
    current[gender] = voiceName;
    localStorage.setItem(VOICE_NAME_PREF_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
};

const FEMALE_PRIORITY = [
  'natural',
  'neural',
  'aria',
  'jenny',
  'sonia',
  'libby',
  'neerja',
  'google uk english female',
  'google us english',
  'samantha',
  'ava',
  'allison',
  'serena',
  'veena',
  'karen',
  'victoria',
  'tessa',
  'moira',
  'hazel',
  'zira',
  'susan',
  'female',
];

const MALE_PRIORITY = [
  'natural',
  'neural',
  'guy',
  'ryan',
  'christopher',
  'eric',
  'prabhat',
  'google uk english male',
  'daniel',
  'rishi',
  'oliver',
  'arthur',
  'aaron',
  'alex',
  'david',
  'mark',
  'george',
  'thomas',
  'male',
];

export const getAvailableEnglishVoices = (): SpeechSynthesisVoice[] => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  return en.length > 0 ? en : voices;
};

export const pickBestVoiceForGender = (
  voices: SpeechSynthesisVoice[],
  gender: GenderOption
): SpeechSynthesisVoice | null => {
  if (!voices.length) return null;
  const preferred = loadPreferredVoiceNames()[gender];
  if (preferred) {
    const exact = voices.find((v) => v.name === preferred);
    if (exact) return exact;
  }

  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = enVoices.length > 0 ? enVoices : voices;
  const priorityList = gender === 'female' ? FEMALE_PRIORITY : MALE_PRIORITY;
  const oppositeHints =
    gender === 'female'
      ? ['daniel', 'rishi', 'david', 'mark', 'guy', 'ryan', 'alex', 'fred', 'male']
      : ['samantha', 'victoria', 'karen', 'zira', 'hazel', 'aria', 'jenny', 'veena', 'female'];

  // Score each voice so high-quality Natural/Enhanced/Google/Microsoft voices win
  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const v of pool) {
    const name = v.name.toLowerCase();
    let score = 0;

    // Penalize novelty / robotic voices
    if (
      name.includes('espeak') ||
      name.includes('zarvox') ||
      name.includes('trinoids') ||
      name.includes('whisper') ||
      name.includes('bubbles') ||
      name.includes('bad news') ||
      name.includes('good news') ||
      name.includes('cellos') ||
      name.includes('bells')
    ) {
      score -= 100;
    }

    if (name.includes('enhanced') || name.includes('premium') || name.includes('natural') || name.includes('neural') || name.includes('online')) {
      score += 40;
    }
    if (name.includes('google')) score += 25;
    if (v.lang.toLowerCase() === 'en-in' || v.lang.toLowerCase() === 'en-gb' || v.lang.toLowerCase() === 'en-us') {
      score += 10;
    }

    const matchIdx = priorityList.findIndex((h) => name.includes(h));
    if (matchIdx !== -1) {
      score += 50 - matchIdx;
    }

    if (oppositeHints.some((h) => name.includes(h))) {
      score -= 60;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }

  return bestVoice || pool[0];
};

const cleanForSpeech = (text: string): string =>
  text
    .replace(/&/g, ' and ')
    .replace(/[/@_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const speakDailyGreeting = (
  greeting: string,
  gender: GenderOption,
  userName?: string,
  firmName?: string
): void => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const runSpeak = () => {
      window.speechSynthesis.cancel();
      const salutation = getSalutation(gender);
      const cleanName = userName ? cleanForSpeech(userName.split('/')[0]) : '';
      const namePart = cleanName ? `, ${cleanName}` : '';
      const cleanFirm = firmName ? cleanForSpeech(firmName) : '';
      const firmPart = cleanFirm ? ` Welcome to ${cleanFirm}.` : ' Have a great and productive day.';
      const text = `${greeting}, ${salutation}${namePart}.${firmPart}`;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.94;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const chosen = pickBestVoiceForGender(voices, gender);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      }
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      const handler = () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handler);
        runSpeak();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handler);
      window.setTimeout(runSpeak, 200);
    } else {
      runSpeak();
    }
  } catch {
    // ignore speech synthesis errors
  }
};

export interface TodayLoginStats {
  countToday: number;
  firstLoginTime: string | null;
  lastLoginTime: string | null;
}

export const getTodayLoginStats = (
  loginHistory: ErpLoginHistoryEntry[] | undefined,
  userId: string,
  now: Date = new Date()
): TodayLoginStats => {
  if (!loginHistory || !userId) {
    return { countToday: 0, firstLoginTime: null, lastLoginTime: null };
  }
  const todayStr = now.toDateString();
  const todaysEntries = loginHistory
    .filter(
      (entry) =>
        entry.userId === userId &&
        (entry.status === 'Success' || entry.status === 'Switched') &&
        new Date(entry.timestamp).toDateString() === todayStr
    )
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  if (todaysEntries.length === 0) {
    return { countToday: 0, firstLoginTime: null, lastLoginTime: null };
  }

  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return {
    countToday: todaysEntries.length,
    firstLoginTime: fmt(todaysEntries[0].timestamp),
    lastLoginTime: fmt(todaysEntries[todaysEntries.length - 1].timestamp),
  };
};
