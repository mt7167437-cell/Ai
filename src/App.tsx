import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FolderArchive, Menu, X } from 'lucide-react';
import {
  AppView,
  AssistantStatus,
  ChatMessage,
  DeviceState,
  PermissionSettings,
  PersonaSettings,
  ReminderItem,
  SuggestedAction,
} from './types';
import {
  clearHistory as clearStoredHistory,
  loadHistory,
  loadPermissions,
  loadPersona,
  loadReminders,
  saveHistory,
  savePermissions,
  savePersona,
  saveReminders,
} from './lib/storage';
import { downloadAndroidProjectZip } from './data/androidProject';
import { YesminOrb } from './components/YesminOrb';
import { ChatPanel } from './components/ChatPanel';
import { ActionConfirmModal } from './components/ActionConfirmModal';
import { ControlsView } from './components/ControlsView';
import { RemindersView } from './components/RemindersView';
import { AndroidProjectView } from './components/AndroidProjectView';
import { SettingsView } from './components/SettingsView';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'assistant', label: 'Assistant' },
  { id: 'controls', label: 'Controls' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'android', label: 'Android Project' },
  { id: 'settings', label: 'Settings' },
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [view, setView] = useState<AppView>('assistant');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [permissions, setPermissions] = useState<PermissionSettings>(() => loadPermissions());
  const [persona, setPersona] = useState<PersonaSettings>(() => loadPersona());
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadHistory(loadPermissions().memory)
  );
  const [reminders, setReminders] = useState<ReminderItem[]>(() => loadReminders());

  const [status, setStatus] = useState<AssistantStatus>('idle');
  const [amplitude, setAmplitude] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<SuggestedAction | null>(null);
  const [exportingZip, setExportingZip] = useState(false);

  const [deviceState, setDeviceState] = useState<DeviceState>({
    batteryPercent: null,
    isCharging: null,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    flashlightOn: false,
    volumeLevel: 65,
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const shouldContinueRef = useRef(false);

  // Persist user preferences & memory-gated history
  useEffect(() => savePermissions(permissions), [permissions]);
  useEffect(() => savePersona(persona), [persona]);
  useEffect(() => saveReminders(reminders), [reminders]);
  useEffect(() => saveHistory(messages, permissions.memory), [messages, permissions.memory]);

  // Live browser connectivity + Battery Status API (when supported)
  useEffect(() => {
    const onOnline = () => setDeviceState((s) => ({ ...s, online: true }));
    const onOffline = () => setDeviceState((s) => ({ ...s, online: false }));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
    let batteryObj: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!batteryObj) return;
      setDeviceState((s) => ({
        ...s,
        batteryPercent: Math.round(batteryObj!.level * 100),
        isCharging: batteryObj!.charging,
      }));
    };

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((b) => {
          batteryObj = b;
          syncBattery();
          b.addEventListener('levelchange', syncBattery);
          b.addEventListener('chargingchange', syncBattery);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', syncBattery);
        batteryObj.removeEventListener('chargingchange', syncBattery);
      }
    };
  }, []);

  const stopMicMeter = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAmplitude(0);
  }, []);

  const startMicMeter = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setAmplitude(Math.min(1, avg * 2.6));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // SpeechRecognition will report mic permission error transparently
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopAllVoice = useCallback(() => {
    shouldContinueRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort race
      }
      recognitionRef.current = null;
    }
    stopMicMeter();
    stopSpeaking();
    setLiveTranscript('');
    setStatus('idle');
  }, [stopMicMeter, stopSpeaking]);

  useEffect(() => {
    return () => stopAllVoice();
  }, [stopAllVoice]);

  const speakWithBrowser = useCallback(
    (text: string, lang: 'en' | 'hi' | 'hinglish', onDone?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatus('idle');
        onDone?.();
        return;
      }
      const clean = text
        .replace(/```[\s\S]*?```/g, 'Code is shown on your screen.')
        .replace(/[`*_#>]/g, ' ')
        .trim();
      const utterance = new SpeechSynthesisUtterance(clean);
      const targetLang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.lang = targetLang;
      utterance.pitch = 1.06;
      utterance.rate = 0.98;

      const voices = window.speechSynthesis.getVoices();
      const femaleMatch =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : 'en') &&
            /female|neerja|heera|kalpana|swara|zira|samantha|karen|veena|lekha/i.test(v.name)
        ) || voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'hi' ? 'hi' : 'en'));
      if (femaleMatch) utterance.voice = femaleMatch;

      utterance.onstart = () => setStatus('speaking');
      utterance.onend = () => {
        setStatus('idle');
        onDone?.();
      };
      utterance.onerror = () => {
        setStatus('idle');
        onDone?.();
      };

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const startListeningRef = useRef<(() => void) | null>(null);

  const speakText = useCallback(
    async (text: string, lang: 'en' | 'hi' | 'hinglish' = 'en') => {
      stopSpeaking();
      const afterSpeak = () => {
        if (shouldContinueRef.current && (permissions.continuousVoice || permissions.wakePhrase)) {
          setTimeout(() => startListeningRef.current?.(), 350);
        }
      };

      if (persona.voiceEngine === 'browser') {
        speakWithBrowser(text, lang, afterSpeak);
        return;
      }

      setStatus('speaking');
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voice: persona.voiceName,
            language: lang,
          }),
        });
        if (!res.ok) {
          throw new Error('TTS unavailable');
        }
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) throw new Error('Empty audio');

        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        audioRef.current = audio;
        audio.volume = Math.max(0.05, Math.min(1, deviceState.volumeLevel / 100));
        audio.onended = () => {
          audioRef.current = null;
          setStatus('idle');
          afterSpeak();
        };
        audio.onerror = () => {
          audioRef.current = null;
          speakWithBrowser(text, lang, afterSpeak);
        };
        await audio.play();
      } catch {
        // Fallback gracefully to browser female voice
        speakWithBrowser(text, lang, afterSpeak);
      }
    },
    [
      deviceState.volumeLevel,
      permissions.continuousVoice,
      permissions.wakePhrase,
      persona.voiceEngine,
      persona.voiceName,
      speakWithBrowser,
      stopSpeaking,
    ]
  );

  const executeActionOutcome = useCallback(
    (action: SuggestedAction): { status: SuggestedAction['status']; outcomeMessage: string } => {
      switch (action.type) {
        case 'search_youtube': {
          const q = encodeURIComponent(action.target || 'music');
          const url = `https://www.youtube.com/results?search_query=${q}`;
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.click();
          return {
            status: 'executed',
            outcomeMessage: `Opened YouTube search for "${action.target || 'music'}".`,
          };
        }
        case 'open_youtube': {
          const link = document.createElement('a');
          link.href = 'https://www.youtube.com';
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.click();
          return { status: 'executed', outcomeMessage: 'Opened YouTube in a new tab.' };
        }
        case 'toggle_flashlight': {
          setDeviceState((s) => ({ ...s, flashlightOn: !s.flashlightOn }));
          return {
            status: 'executed',
            outcomeMessage:
              'Toggled preview flashlight state (uses CameraManager.setTorchMode on Android).',
          };
        }
        case 'adjust_volume': {
          const pct = Number(action.target.match(/\d+/)?.[0]);
          if (!Number.isNaN(pct)) {
            const clamped = Math.max(0, Math.min(100, pct));
            setDeviceState((s) => ({ ...s, volumeLevel: clamped }));
            return { status: 'executed', outcomeMessage: `Preview media volume set to ${clamped}%.` };
          }
          const lower = action.target.toLowerCase();
          if (lower.includes('up') || lower.includes('raise')) {
            setDeviceState((s) => ({ ...s, volumeLevel: Math.min(100, s.volumeLevel + 15) }));
            return { status: 'executed', outcomeMessage: 'Raised preview volume by 15%.' };
          }
          if (lower.includes('down') || lower.includes('lower')) {
            setDeviceState((s) => ({ ...s, volumeLevel: Math.max(0, s.volumeLevel - 15) }));
            return { status: 'executed', outcomeMessage: 'Lowered preview volume by 15%.' };
          }
          return { status: 'executed', outcomeMessage: 'Volume adjusted in preview.' };
        }
        case 'check_battery': {
          return {
            status: 'executed',
            outcomeMessage:
              deviceState.batteryPercent != null
                ? `Browser reports ${deviceState.batteryPercent}% battery${deviceState.isCharging ? ' (charging)' : ''}.`
                : 'Battery API is unavailable in this browser. On Android this reads BatteryManager.',
          };
        }
        case 'check_internet': {
          return {
            status: 'executed',
            outcomeMessage: deviceState.online
              ? 'Device appears online.'
              : 'Device appears offline.',
          };
        }
        case 'set_reminder':
        case 'set_alarm': {
          const newItem: ReminderItem = {
            id: `rem-${Date.now()}`,
            title: action.target || action.label || 'YESMIN Reminder',
            timeLabel: action.detail || 'Today',
            kind: action.type === 'set_alarm' ? 'alarm' : 'reminder',
            completed: false,
            createdAt: new Date().toISOString(),
          };
          setReminders((prev) => [newItem, ...prev]);
          return {
            status: 'executed',
            outcomeMessage: `Saved ${newItem.kind} locally: "${newItem.title}".`,
          };
        }
        case 'read_notifications':
          return permissions.notifications
            ? {
                status: 'requires_android',
                outcomeMessage:
                  'Notification Access is enabled here, but live system notifications require the native Android app.',
              }
            : {
                status: 'requires_android',
                outcomeMessage:
                  'Blocked: enable Notification Access permission first (Android Special App Access).',
              };
        case 'accessibility_action':
          return permissions.accessibility
            ? {
                status: 'requires_android',
                outcomeMessage:
                  'Accessibility actions run natively on Android via YesminAccessibilityService.',
              }
            : {
                status: 'requires_android',
                outcomeMessage:
                  'Blocked: enable Accessibility Service permission explicitly first.',
              };
        case 'make_call':
          return {
            status: 'requires_android',
            outcomeMessage: `User confirmed call to "${action.target}". Direct dialing runs on Android via ACTION_CALL / ACTION_DIAL.`,
          };
        case 'send_sms':
          return {
            status: 'requires_android',
            outcomeMessage: `User confirmed SMS to "${action.target}". Android opens the default SMS app composer (never sent silently).`,
          };
        default:
          return {
            status: 'requires_android',
            outcomeMessage: `"${action.label}" requires the native Android APK (${action.type.replace(/_/g, ' ')}).`,
          };
      }
    },
    [deviceState.batteryPercent, deviceState.isCharging, deviceState.online, permissions.accessibility, permissions.notifications]
  );

  const handleTriggerAction = useCallback(
    (action: SuggestedAction) => {
      const needsConfirm =
        action.requiresConfirmation ||
        (action.type === 'make_call' && permissions.callConfirm) ||
        (action.type === 'send_sms' && permissions.smsConfirm) ||
        action.type === 'read_notifications' ||
        action.type === 'accessibility_action';

      if (needsConfirm) {
        setPendingConfirm(action);
        return;
      }

      const res = executeActionOutcome(action);
      setNotice(res.outcomeMessage);
      setMessages((prev) =>
        prev.map((m) =>
          m.action && m.action.label === action.label && m.action.target === action.target && !m.action.status
            ? { ...m, action: { ...m.action, ...res } }
            : m
        )
      );
    },
    [executeActionOutcome, permissions.callConfirm, permissions.smsConfirm]
  );

  const handleConfirmModal = (action: SuggestedAction) => {
    setPendingConfirm(null);
    const res = executeActionOutcome(action);
    setNotice(res.outcomeMessage);
    setMessages((prev) =>
      prev.map((m) =>
        m.action && m.action.label === action.label && m.action.target === action.target && !m.action.status
          ? { ...m, action: { ...m.action, ...res } }
          : m
      )
    );
  };

  const handleCancelModal = (action: SuggestedAction) => {
    setPendingConfirm(null);
    const msg = `Cancelled "${action.label || action.type}". No action was executed.`;
    setNotice(msg);
    setMessages((prev) =>
      prev.map((m) =>
        m.action && m.action.label === action.label && m.action.target === action.target && !m.action.status
          ? { ...m, action: { ...m.action, status: 'cancelled', outcomeMessage: msg } }
          : m
      )
    );
  };

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      setNotice(null);
      setLiveTranscript('');
      stopSpeaking();

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        language: persona.languageMode === 'auto' ? 'en' : persona.languageMode,
        timestamp: nowTimeLabel(),
      };

      const historySnapshot = messages
        .filter((m) => !m.error)
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setStatus('thinking');

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: permissions.memory ? historySnapshot : [],
            settings: {
              userName: persona.userName,
              languageMode: persona.languageMode,
              warmthLevel: persona.warmthLevel,
              memoryEnabled: permissions.memory,
            },
            deviceState,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not reach Gemini server.');
        }

        const suggested: SuggestedAction | undefined =
          data?.suggestedAction && data.suggestedAction.type !== 'none'
            ? { ...data.suggestedAction, status: 'pending' }
            : undefined;

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'I heard you, let me help with that.',
          language: data.language || 'en',
          timestamp: nowTimeLabel(),
          action: suggested,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        if (suggested && (suggested.type === 'set_reminder' || suggested.type === 'set_alarm')) {
          const auto = executeActionOutcome(suggested);
          setNotice(auto.outcomeMessage);
        } else if (suggested && suggested.requiresConfirmation) {
          setPendingConfirm(suggested);
        }

        if (persona.autoSpeak) {
          await speakText(assistantMsg.text, assistantMsg.language);
        } else {
          setStatus('idle');
        }
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : 'Something went wrong.';
        setStatus('idle');
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: errMsg,
            language: 'en',
            timestamp: nowTimeLabel(),
            error: true,
          },
        ]);
      }
    },
    [deviceState, executeActionOutcome, messages, permissions.memory, persona, speakText, stopSpeaking]
  );

  const startListening = useCallback(() => {
    if (!permissions.microphone) {
      setNotice('Microphone access is disabled in Controls & Permissions.');
      return;
    }
    const SpeechRec = (window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setNotice(
        'Voice input (SpeechRecognition) is not supported in this browser. Try Chrome/Edge or type your message.'
      );
      return;
    }

    stopSpeaking();
    shouldContinueRef.current = permissions.continuousVoice || permissions.wakePhrase;

    const rec = new SpeechRec();
    rec.lang = persona.languageMode === 'hi' ? 'hi-IN' : 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    recognitionRef.current = rec;

    setStatus('listening');
    setNotice(null);
    startMicMeter();

    rec.onresult = (event) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalStr += chunk;
        else interim += chunk;
      }
      setLiveTranscript(interim || finalStr);

      if (finalStr.trim()) {
        const spoken = finalStr.trim();
        stopMicMeter();

        if (permissions.wakePhrase) {
          const match = spoken.match(/\b(hey|hello)\s+yesmin[,.\s]*(.*)/i);
          if (!match) {
            setLiveTranscript('');
            setStatus('idle');
            if (shouldContinueRef.current) {
              setTimeout(() => startListeningRef.current?.(), 300);
            }
            return;
          }
          const cmd = match[2].trim();
          sendMessage(cmd || 'Hello Yesmin!');
          return;
        }
        sendMessage(spoken);
      }
    };

    rec.onerror = (evt) => {
      stopMicMeter();
      if (evt.error !== 'no-speech' && evt.error !== 'aborted') {
        setNotice(`Microphone error: ${evt.error || 'permission denied'}.`);
      }
      setStatus('idle');
    };

    rec.onend = () => {
      stopMicMeter();
      recognitionRef.current = null;
      setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
    };

    try {
      rec.start();
    } catch {
      stopMicMeter();
      setStatus('idle');
    }
  }, [
    permissions.continuousVoice,
    permissions.microphone,
    permissions.wakePhrase,
    persona.languageMode,
    sendMessage,
    startMicMeter,
    stopMicMeter,
    stopSpeaking,
  ]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const handleTogglePermission = (key: keyof PermissionSettings) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClearHistory = () => {
    clearStoredHistory();
    setMessages([]);
    setNotice('Conversation history cleared from this browser.');
  };

  const handleExportZip = async () => {
    setExportingZip(true);
    try {
      await downloadAndroidProjectZip();
      setNotice('Downloaded YESMIN-AI-Android.zip ready for Android Studio.');
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-100">
      {/* Top Bar Contract: [Brand wordmark] — [5 single-line nav links] — [1 primary CTA] */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 bg-[#05070E]/85 backdrop-blur-md border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => setView('assistant')}
          className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          YESMIN AI
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-slate-100 border-blue-500'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportZip}
            disabled={exportingZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>{exportingZip ? 'Exporting...' : 'Export ZIP'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-slate-300 hover:text-white rounded-lg border border-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden px-4 py-3 bg-[#0B1020] border-b border-slate-800 flex flex-wrap gap-2"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                view === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 bg-[#05070E] border border-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {view === 'assistant' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Dominant Anchor: Animated Orb & Quick Status */}
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div className="flex flex-col items-center">
                <div className="text-center mb-2">
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-100 text-balance">
                    {persona.userName.trim()
                      ? `Hello, ${persona.userName.trim()}`
                      : 'Personal AI, ready to help'}
                  </h1>
                  <p className="mt-2 text-sm text-slate-400">
                    Friendly female voice assistant · Kotlin Android project included
                  </p>
                </div>

                <YesminOrb
                  status={status}
                  amplitude={amplitude}
                  wakePhraseActive={permissions.wakePhrase && status === 'listening'}
                  onToggleMic={startListening}
                  onStopAll={stopAllVoice}
                />

                {liveTranscript && (
                  <p className="mt-2 max-w-sm text-center text-sm text-blue-200/90 italic px-4">
                    “{liveTranscript}”
                  </p>
                )}

                {notice && (
                  <div
                    role="status"
                    className="mt-4 w-full px-4 py-2.5 rounded-xl bg-blue-950/35 border border-blue-500/30 text-xs text-blue-100 text-center"
                  >
                    {notice}
                  </div>
                )}
              </div>

              {/* Clean unboxed bottom metadata strip */}
              <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
                <span>
                  Battery: {deviceState.batteryPercent != null ? `${deviceState.batteryPercent}%` : 'Android API'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Network: {deviceState.online ? 'Online' : 'Offline'}</span>
                <span aria-hidden="true">·</span>
                <span>Voice: {persona.voiceEngine === 'gemini' ? persona.voiceName : 'Local'}</span>
                <span aria-hidden="true">·</span>
                <span>Reminders: {reminders.filter((r) => !r.completed).length}</span>
              </div>
            </div>

            {/* Right Rail: Live Chat Interface */}
            <div className="lg:col-span-7">
              <ChatPanel
                messages={messages}
                isThinking={status === 'thinking'}
                memoryEnabled={permissions.memory}
                onSend={sendMessage}
                onSpeakMessage={(msg) => speakText(msg.text, msg.language)}
                onTriggerAction={handleTriggerAction}
                onClearHistory={handleClearHistory}
              />
            </div>
          </div>
        )}

        {view === 'controls' && (
          <ControlsView
            deviceState={deviceState}
            permissions={permissions}
            onTogglePermission={handleTogglePermission}
            onToggleFlashlight={() => {
              setDeviceState((s) => {
                const next = !s.flashlightOn;
                setNotice(
                  next
                    ? 'Preview flashlight turned ON (uses CameraManager on Android).'
                    : 'Preview flashlight turned OFF.'
                );
                return { ...s, flashlightOn: next };
              });
            }}
            onChangeVolume={(value) => setDeviceState((s) => ({ ...s, volumeLevel: value }))}
            onRunAction={handleTriggerAction}
            lastFeedback={notice}
          />
        )}

        {view === 'reminders' && (
          <RemindersView
            reminders={reminders}
            onAdd={(title, timeLabel, kind) =>
              setReminders((prev) => [
                {
                  id: `rem-${Date.now()}`,
                  title,
                  timeLabel,
                  kind,
                  completed: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ])
            }
            onToggle={(id) =>
              setReminders((prev) =>
                prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
              )
            }
            onDelete={(id) => setReminders((prev) => prev.filter((item) => item.id !== id))}
          />
        )}

        {view === 'android' && <AndroidProjectView />}

        {view === 'settings' && (
          <SettingsView
            persona={persona}
            permissions={permissions}
            onUpdatePersona={(patch) => setPersona((prev) => ({ ...prev, ...patch }))}
            onTogglePermission={handleTogglePermission}
            onClearHistory={handleClearHistory}
            onTestVoice={() =>
              speakText(
                persona.userName.trim()
                  ? `Namaste ${persona.userName.trim()}, main Yesmin hoon. Kaise madad karoon aaj?`
                  : 'Namaste, main Yesmin hoon. Ready whenever you need me!',
                persona.languageMode === 'hi' ? 'hi' : 'en'
              )
            }
          />
        )}
      </main>

      <ActionConfirmModal
        action={pendingConfirm}
        onConfirm={handleConfirmModal}
        onCancel={handleCancelModal}
      />
    </div>
  );
}
