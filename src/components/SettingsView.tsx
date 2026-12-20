import React from 'react';
import { Trash2 } from 'lucide-react';
import { PermissionSettings, PersonaSettings } from '../types';

interface SettingsViewProps {
  persona: PersonaSettings;
  permissions: PermissionSettings;
  onUpdatePersona: (patch: Partial<PersonaSettings>) => void;
  onTogglePermission: (key: keyof PermissionSettings) => void;
  onClearHistory: () => void;
  onTestVoice: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  persona,
  permissions,
  onUpdatePersona,
  onTogglePermission,
  onClearHistory,
  onTestVoice,
}) => {
  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
          Settings & Personality
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Customize how YESMIN addresses you, which language she prefers, and how her female voice responds.
        </p>
      </div>

      {/* Personality */}
      <section className="rounded-2xl bg-[#0B1020] border border-slate-800/80 p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Assistant Persona
        </h2>

        <div className="space-y-1.5">
          <label htmlFor="preferred-name" className="block text-sm font-medium text-slate-200">
            Preferred Name (optional)
          </label>
          <input
            id="preferred-name"
            type="text"
            value={persona.userName}
            onChange={(e) => onUpdatePersona({ userName: e.target.value })}
            placeholder="Leave empty if you prefer not to be called by name"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
          />
          <p className="text-xs text-slate-500">
            YESMIN will call you by this name only when configured here.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="lang-mode" className="block text-sm font-medium text-slate-200">
              Conversation Language
            </label>
            <select
              id="lang-mode"
              value={persona.languageMode}
              onChange={(e) =>
                onUpdatePersona({ languageMode: e.target.value as PersonaSettings['languageMode'] })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500/60"
            >
              <option value="auto">Auto-detect (Hindi, English, Hinglish)</option>
              <option value="hinglish">Hinglish</option>
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="warmth-mode" className="block text-sm font-medium text-slate-200">
              Conversation Style
            </label>
            <select
              id="warmth-mode"
              value={persona.warmthLevel}
              onChange={(e) =>
                onUpdatePersona({ warmthLevel: e.target.value as PersonaSettings['warmthLevel'] })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500/60"
            >
              <option value="playful">Friendly & slightly playful</option>
              <option value="balanced">Warm & balanced</option>
              <option value="concise">Crisp & concise</option>
            </select>
          </div>
        </div>
      </section>

      {/* Voice */}
      <section className="rounded-2xl bg-[#0B1020] border border-slate-800/80 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Female Voice & Listening
          </h2>
          <button
            type="button"
            onClick={onTestVoice}
            className="px-3.5 py-1.5 text-xs font-medium text-blue-200 bg-blue-600/15 border border-blue-500/35 rounded-lg hover:bg-blue-600/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Test Voice
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="voice-engine" className="block text-sm font-medium text-slate-200">
              Speech Engine
            </label>
            <select
              id="voice-engine"
              value={persona.voiceEngine}
              onChange={(e) =>
                onUpdatePersona({ voiceEngine: e.target.value as PersonaSettings['voiceEngine'] })
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500/60"
            >
              <option value="gemini">Natural AI Voice (Gemini TTS)</option>
              <option value="browser">Fast Local Browser Voice</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="voice-name" className="block text-sm font-medium text-slate-200">
              Female Voice Profile
            </label>
            <select
              id="voice-name"
              value={persona.voiceName}
              onChange={(e) =>
                onUpdatePersona({ voiceName: e.target.value as PersonaSettings['voiceName'] })
              }
              disabled={persona.voiceEngine !== 'gemini'}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 disabled:opacity-50 focus:outline-none focus:border-blue-500/60"
            >
              <option value="Kore">Kore — Warm & articulate</option>
              <option value="Zephyr">Zephyr — Bright & friendly</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-800/80 pt-1">
          <ToggleRow
            label="Speak replies aloud automatically"
            description="Play YESMIN's female voice after every response."
            checked={persona.autoSpeak}
            onToggle={() => onUpdatePersona({ autoSpeak: !persona.autoSpeak })}
          />
          <ToggleRow
            label="Continuous voice conversation"
            description="Re-open the microphone automatically after YESMIN finishes speaking."
            checked={permissions.continuousVoice}
            onToggle={() => onTogglePermission('continuousVoice')}
          />
          <ToggleRow
            label='Wake phrase: "Hey Yesmin"'
            description="Only active while the app is open with a visible listening indicator."
            checked={permissions.wakePhrase}
            onToggle={() => onTogglePermission('wakePhrase')}
          />
        </div>
      </section>

      {/* Memory & Privacy */}
      <section className="rounded-2xl bg-[#0B1020] border border-slate-800/80 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Memory & Privacy
        </h2>
        <ToggleRow
          label="Remember conversation context"
          description="Stores recent chat messages locally in your browser so follow-up questions feel natural."
          checked={permissions.memory}
          onToggle={() => onTogglePermission('memory')}
        />
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-200">Clear saved history</p>
            <p className="text-xs text-slate-400">Permanently removes stored chat messages from this browser.</p>
          </div>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-300 border border-rose-500/35 rounded-lg hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </section>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-4 py-3.5">
    <div>
      <p className="text-sm font-medium text-slate-200">{label}</p>
      <p className="text-xs text-slate-400 mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors cursor-pointer ${
        checked ? 'bg-blue-600 border-blue-500' : 'bg-slate-800 border-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform mt-0.5 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);
