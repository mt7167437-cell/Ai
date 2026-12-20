import React from 'react';
import { Mic, Square, Loader2, Volume2 } from 'lucide-react';
import { AssistantStatus } from '../types';

interface YesminOrbProps {
  status: AssistantStatus;
  amplitude: number; // 0..1
  wakePhraseActive: boolean;
  onToggleMic: () => void;
  onStopAll: () => void;
}

const STATUS_COPY: Record<AssistantStatus, string> = {
  idle: 'Ready to listen',
  listening: 'Listening to your voice',
  thinking: 'Thinking with Gemini',
  speaking: 'Speaking response',
};

const WAVE_BARS = [
  0.32, 0.48, 0.65, 0.42, 0.85, 0.96, 0.72, 0.54, 0.88, 1.0,
  0.76, 0.48, 0.92, 0.64, 0.44, 0.78, 0.56, 0.36, 0.62, 0.34,
];

export const YesminOrb: React.FC<YesminOrbProps> = ({
  status,
  amplitude,
  wakePhraseActive,
  onToggleMic,
  onStopAll,
}) => {
  const isListening = status === 'listening';
  const isThinking = status === 'thinking';
  const isSpeaking = status === 'speaking';
  const isActive = isListening || isThinking || isSpeaking;

  const orbScale = isListening ? 1 + amplitude * 0.14 : isSpeaking ? 1.06 : 1;

  return (
    <div className="flex flex-col items-center justify-center w-full py-6 select-none">
      {/* Main Circular AI Core */}
      <div className="relative flex items-center justify-center w-72 h-72 sm:w-80 sm:h-80">
        {/* Ambient radial glow */}
        <div
          className={`absolute inset-4 rounded-full blur-3xl transition-opacity duration-300 ${
            isListening
              ? 'bg-gradient-to-tr from-blue-500/40 via-cyan-400/25 to-violet-500/35 opacity-100'
              : isSpeaking
                ? 'bg-gradient-to-tr from-violet-500/40 via-blue-500/30 to-sky-400/25 opacity-100'
                : isThinking
                  ? 'bg-gradient-to-tr from-indigo-500/40 via-violet-500/30 to-blue-500/30 opacity-90'
                  : 'bg-gradient-to-tr from-blue-600/22 via-indigo-500/18 to-violet-600/22 opacity-75'
          }`}
          style={{ transform: `scale(${orbScale})` }}
          aria-hidden="true"
        />

        {/* Expanding pulse ring while listening or speaking */}
        {(isListening || isSpeaking) && (
          <div
            className="absolute inset-8 rounded-full border border-blue-400/45 animate-orb-pulse-ring pointer-events-none"
            aria-hidden="true"
          />
        )}

        {/* Rotating SVG HUD rings */}
        <svg
          viewBox="0 0 320 320"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="yesminArcBlue" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="yesminArcViolet" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.9" />
              <stop offset="60%" stopColor="#6366F1" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* Outer hairline compass circle */}
          <circle
            cx="160"
            cy="160"
            r="146"
            fill="none"
            stroke="rgba(148,163,184,0.14)"
            strokeWidth="1"
            strokeDasharray="3 9"
          />

          {/* Primary rotating arc */}
          <g
            className={isThinking ? 'animate-orb-spin-fast' : 'animate-orb-spin-slow'}
            style={{ transformOrigin: '160px 160px' }}
          >
            <circle
              cx="160"
              cy="160"
              r="128"
              fill="none"
              stroke="url(#yesminArcBlue)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="240 160 110 190"
            />
          </g>

          {/* Counter-rotating inner arc */}
          <g
            className="animate-orb-reverse"
            style={{ transformOrigin: '160px 160px' }}
          >
            <circle
              cx="160"
              cy="160"
              r="106"
              fill="none"
              stroke="url(#yesminArcViolet)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="150 90 190 220"
            />
          </g>

          {/* Inner core halo ring */}
          <circle
            cx="160"
            cy="160"
            r="84"
            fill="none"
            stroke={isActive ? 'rgba(96,165,250,0.45)' : 'rgba(99,102,241,0.28)'}
            strokeWidth="1.25"
          />
        </svg>

        {/* Breathing glass inner shell */}
        <div
          className="absolute w-40 h-40 rounded-full bg-gradient-to-b from-[#0E1730]/95 to-[#060914]/95 border border-blue-400/20 shadow-[inset_0_0_32px_rgba(59,130,246,0.22)] animate-orb-breathe"
          aria-hidden="true"
        />

        {/* Center Interactive Microphone Button */}
        <button
          type="button"
          onClick={isListening || isSpeaking ? onStopAll : onToggleMic}
          disabled={isThinking}
          aria-label={isListening || isSpeaking ? 'Stop listening' : 'Start talking to YESMIN AI'}
          className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#05070E] ${
            isListening
              ? 'bg-gradient-to-tr from-blue-500 via-cyan-500 to-violet-500 shadow-[0_0_45px_rgba(56,189,248,0.6)] scale-105'
              : isSpeaking
                ? 'bg-gradient-to-tr from-violet-500 via-indigo-500 to-blue-500 shadow-[0_0_42px_rgba(139,92,246,0.55)]'
                : isThinking
                  ? 'bg-gradient-to-tr from-indigo-600/80 to-violet-600/80 opacity-90 cursor-wait'
                  : 'bg-gradient-to-tr from-blue-600 via-indigo-500 to-violet-600 shadow-[0_0_32px_rgba(59,130,246,0.42)] hover:scale-105 hover:shadow-[0_0_44px_rgba(139,92,246,0.52)]'
          }`}
        >
          {isThinking ? (
            <Loader2 className="w-9 h-9 text-white animate-spin" />
          ) : isListening ? (
            <Square className="w-7 h-7 text-white fill-white" />
          ) : isSpeaking ? (
            <Volume2 className="w-9 h-9 text-white" />
          ) : (
            <Mic className="w-9 h-9 text-white" />
          )}
        </button>
      </div>

      {/* Live Voice Waveform */}
      <div
        className="flex items-center justify-center gap-1 h-10 mt-2"
        aria-label="Voice waveform"
      >
        {WAVE_BARS.map((weight, idx) => {
          const dynamicScale = isListening
            ? Math.max(0.22, Math.min(1, weight * (0.35 + amplitude * 1.15)))
            : isSpeaking
              ? weight
              : isThinking
                ? 0.25 + (idx % 3) * 0.14
                : 0.24;

          return (
            <span
              key={idx}
              className={`w-1 h-8 rounded-full transition-transform duration-100 ${
                isListening
                  ? 'bg-gradient-to-t from-blue-500 to-cyan-300'
                  : isSpeaking
                    ? 'bg-gradient-to-t from-violet-500 to-blue-300 animate-wave-speak'
                    : isThinking
                      ? 'bg-indigo-400/75 animate-wave-idle'
                      : 'bg-slate-600/50 animate-wave-idle'
              }`}
              style={{
                transform: isListening ? `scaleY(${dynamicScale})` : undefined,
                animationDelay: `${(idx % 6) * 110}ms`,
              }}
            />
          );
        })}
      </div>

      {/* Clean unboxed Status Metadata */}
      <div className="mt-3 text-center space-y-1">
        <p className="font-display text-lg font-semibold tracking-tight text-slate-100">
          {STATUS_COPY[status]}
        </p>
        <p className="text-xs text-slate-400">
          {wakePhraseActive ? 'Wake phrase active ("Hey Yesmin")' : 'Tap microphone to speak'}
          <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
          <span>Hindi / English / Hinglish</span>
        </p>
      </div>

      {/* Explicit Stop Listening control when active */}
      {(isListening || isSpeaking || wakePhraseActive) && (
        <button
          type="button"
          onClick={onStopAll}
          className="mt-4 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-900/90 border border-slate-700/80 rounded-lg hover:bg-slate-800 hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Stop Listening
        </button>
      )}
    </div>
  );
};
