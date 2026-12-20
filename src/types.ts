export type AppView = 'assistant' | 'controls' | 'reminders' | 'android' | 'settings';

export type AssistantStatus = 'idle' | 'listening' | 'thinking' | 'speaking';

export type ActionType =
  | 'none'
  | 'open_app'
  | 'open_youtube'
  | 'search_youtube'
  | 'play_music'
  | 'open_camera'
  | 'open_settings'
  | 'make_call'
  | 'send_sms'
  | 'set_alarm'
  | 'set_reminder'
  | 'toggle_flashlight'
  | 'adjust_volume'
  | 'check_battery'
  | 'check_internet'
  | 'open_wifi_settings'
  | 'read_notifications'
  | 'accessibility_action';

export type ActionStatus = 'pending' | 'executed' | 'cancelled' | 'requires_android';

export interface SuggestedAction {
  type: ActionType;
  label: string;
  target: string;
  detail: string;
  requiresConfirmation: boolean;
  status?: ActionStatus;
  outcomeMessage?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: 'en' | 'hi' | 'hinglish';
  timestamp: string;
  action?: SuggestedAction;
  error?: boolean;
}

export interface ReminderItem {
  id: string;
  title: string;
  timeLabel: string;
  kind: 'alarm' | 'reminder';
  completed: boolean;
  createdAt: string;
}

export interface PermissionSettings {
  microphone: boolean;
  memory: boolean;
  notifications: boolean;
  accessibility: boolean;
  callConfirm: boolean;
  smsConfirm: boolean;
  continuousVoice: boolean;
  wakePhrase: boolean;
}

export interface PersonaSettings {
  userName: string;
  languageMode: 'auto' | 'en' | 'hi' | 'hinglish';
  warmthLevel: 'balanced' | 'playful' | 'concise';
  voiceEngine: 'gemini' | 'browser';
  voiceName: 'Kore' | 'Zephyr';
  autoSpeak: boolean;
}

export interface DeviceState {
  batteryPercent: number | null;
  isCharging: boolean | null;
  online: boolean;
  flashlightOn: boolean;
  volumeLevel: number;
}

export interface AndroidProjectFile {
  path: string;
  category:
    | 'Project & Gradle'
    | 'Manifest & Resources'
    | 'UI & Theme'
    | 'AI & Data'
    | 'Voice & Controls'
    | 'Services & Security'
    | 'Build Guide';
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'properties';
  summary: string;
  content: string;
}
