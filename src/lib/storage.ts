import {
  ChatMessage,
  PermissionSettings,
  PersonaSettings,
  ReminderItem,
} from '../types';

const KEYS = {
  history: 'yesmin_ai_history_v1',
  reminders: 'yesmin_ai_reminders_v1',
  permissions: 'yesmin_ai_permissions_v1',
  persona: 'yesmin_ai_persona_v1',
};

export const DEFAULT_PERMISSIONS: PermissionSettings = {
  microphone: true,
  memory: true,
  notifications: false,
  accessibility: false,
  callConfirm: true,
  smsConfirm: true,
  continuousVoice: false,
  wakePhrase: false,
};

export const DEFAULT_PERSONA: PersonaSettings = {
  userName: '',
  languageMode: 'auto',
  warmthLevel: 'playful',
  voiceEngine: 'gemini',
  voiceName: 'Kore',
  autoSpeak: true,
};

export const INITIAL_REMINDERS: ReminderItem[] = [
  {
    id: 'rem-1',
    title: 'Review YESMIN AndroidManifest permissions',
    timeLabel: 'Today · 6:30 PM',
    kind: 'reminder',
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'rem-2',
    title: 'Morning Alarm',
    timeLabel: 'Tomorrow · 7:00 AM',
    kind: 'alarm',
    completed: false,
    createdAt: new Date().toISOString(),
  },
];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadPermissions(): PermissionSettings {
  return { ...DEFAULT_PERMISSIONS, ...safeParse<Partial<PermissionSettings>>(localStorage.getItem(KEYS.permissions), {}) };
}

export function savePermissions(perms: PermissionSettings): void {
  localStorage.setItem(KEYS.permissions, JSON.stringify(perms));
}

export function loadPersona(): PersonaSettings {
  return { ...DEFAULT_PERSONA, ...safeParse<Partial<PersonaSettings>>(localStorage.getItem(KEYS.persona), {}) };
}

export function savePersona(persona: PersonaSettings): void {
  localStorage.setItem(KEYS.persona, JSON.stringify(persona));
}

export function loadHistory(memoryEnabled: boolean): ChatMessage[] {
  if (!memoryEnabled) return [];
  return safeParse<ChatMessage[]>(localStorage.getItem(KEYS.history), []);
}

export function saveHistory(messages: ChatMessage[], memoryEnabled: boolean): void {
  if (!memoryEnabled) {
    localStorage.removeItem(KEYS.history);
    return;
  }
  localStorage.setItem(KEYS.history, JSON.stringify(messages.slice(-80)));
}

export function clearHistory(): void {
  localStorage.removeItem(KEYS.history);
}

export function loadReminders(): ReminderItem[] {
  const stored = safeParse<ReminderItem[] | null>(localStorage.getItem(KEYS.reminders), null);
  return stored ?? INITIAL_REMINDERS;
}

export function saveReminders(items: ReminderItem[]): void {
  localStorage.setItem(KEYS.reminders, JSON.stringify(items));
}
