import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Send, Volume2, Copy, Check, Search, Trash2, ExternalLink } from 'lucide-react';
import { ChatMessage, SuggestedAction } from '../types';

interface ChatPanelProps {
  messages: ChatMessage[];
  isThinking: boolean;
  memoryEnabled: boolean;
  onSend: (text: string) => void;
  onSpeakMessage: (msg: ChatMessage) => void;
  onTriggerAction: (action: SuggestedAction) => void;
  onClearHistory: () => void;
}

const QUICK_PROMPTS = [
  'Namaste Yesmin! Aaj mera din kaise organize karoon?',
  'Write a Kotlin coroutine example for Room database',
  'Search YouTube for lo-fi coding beats',
  'Check my battery and internet status',
];

function renderFormattedText(text: string) {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith('```') && seg.endsWith('```')) {
      const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9+-]+\n/, '');
      return (
        <CodeBlock key={i} code={inner.trim()} />
      );
    }
    return (
      <span key={i} className="whitespace-pre-wrap leading-relaxed">
        {seg}
      </span>
    );
  });
}

const CodeBlock: React.FC<{ code: string }> = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-2.5 rounded-xl bg-[#04060C] border border-slate-800 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/80 text-xs text-slate-400">
        <span className="font-mono">Code</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono text-blue-100/90 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  isThinking,
  memoryEnabled,
  onSend,
  onSpeakMessage,
  onTriggerAction,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => m.text.toLowerCase().includes(q));
  }, [messages, search]);

  useEffect(() => {
    if (!search.trim()) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, isThinking, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    onSend(trimmed);
    setInput('');
  };

  return (
    <section
      aria-label="Conversation"
      className="flex flex-col h-[540px] lg:h-[620px] rounded-2xl bg-[#0B1020]/90 border border-slate-800/80 overflow-hidden"
    >
      {/* Header toolbar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-100 whitespace-nowrap shrink-0">
            Conversation
          </h2>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-xs text-slate-400 truncate">
            {memoryEnabled ? 'Saved locally' : 'Memory paused'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {messages.length > 0 && (
            <>
              <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chat"
                  aria-label="Search conversation"
                  className="w-36 pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-[#05070E] border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
                />
              </div>
              <button
                type="button"
                onClick={onClearHistory}
                title="Clear conversation history"
                aria-label="Clear conversation history"
                className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Scrollable transcript */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <p className="font-display text-lg font-medium text-slate-200">
              {search ? 'No matching messages' : 'Say hello to YESMIN'}
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-slate-400 leading-relaxed">
              {search
                ? 'Try a different keyword or clear the search field.'
                : 'Ask a question, debug Kotlin code, solve maths, or try a phone command in Hindi, English, or Hinglish.'}
            </p>
            {!search && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSend(q)}
                    className="text-left px-3.5 py-2.5 text-xs text-slate-300 bg-[#05070E]/80 border border-slate-800/90 rounded-xl hover:border-blue-500/45 hover:text-slate-100 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          filtered.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 mb-1 text-xs text-slate-500 tabular-nums">
                  <span>{isUser ? 'You' : 'YESMIN'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase tracking-wide text-[11px]">{msg.language}</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? 'bg-gradient-to-r from-blue-600/90 to-indigo-600/90 text-white'
                      : msg.error
                        ? 'bg-rose-950/40 border border-rose-500/35 text-rose-200'
                        : 'bg-[#05070E]/85 border border-slate-800/90 text-slate-100'
                  }`}
                >
                  {renderFormattedText(msg.text)}

                  {msg.action && msg.action.type !== 'none' && (
                    <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-slate-400">
                        <span className="text-slate-200 font-medium">{msg.action.label}</span>
                        {msg.action.outcomeMessage && (
                          <span className="block mt-0.5 text-slate-400">
                            {msg.action.outcomeMessage}
                          </span>
                        )}
                      </div>
                      {(!msg.action.status || msg.action.status === 'pending') && (
                        <button
                          type="button"
                          onClick={() => onTriggerAction(msg.action!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-200 hover:bg-blue-600/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{msg.action.requiresConfirmation ? 'Review & Confirm' : 'Run Action'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {!isUser && !msg.error && (
                  <button
                    type="button"
                    onClick={() => onSpeakMessage(msg)}
                    className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak</span>
                  </button>
                )}
              </div>
            );
          })
        )}

        {isThinking && (
          <div className="flex flex-col items-start">
            <span className="text-xs text-slate-500 mb-1">YESMIN · Thinking</span>
            <div className="px-4 py-3 rounded-2xl bg-[#05070E]/85 border border-slate-800/90 text-sm text-slate-400">
              Composing response...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-3 border-t border-slate-800/80 bg-[#070B16]"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type in Hindi, English, or Hinglish..."
          className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-[#0B1020] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
        />
        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          aria-label="Send message"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </section>
  );
};
