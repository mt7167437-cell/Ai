import React from 'react';
import { ShieldAlert, Phone, MessageSquare, Bell, Accessibility, Smartphone, X } from 'lucide-react';
import { SuggestedAction } from '../types';

interface ActionConfirmModalProps {
  action: SuggestedAction | null;
  onConfirm: (action: SuggestedAction) => void;
  onCancel: (action: SuggestedAction) => void;
}

export const ActionConfirmModal: React.FC<ActionConfirmModalProps> = ({
  action,
  onConfirm,
  onCancel,
}) => {
  if (!action) return null;

  const icon =
    action.type === 'make_call' ? (
      <Phone className="w-5 h-5 text-blue-400" />
    ) : action.type === 'send_sms' ? (
      <MessageSquare className="w-5 h-5 text-violet-400" />
    ) : action.type === 'read_notifications' ? (
      <Bell className="w-5 h-5 text-amber-400" />
    ) : action.type === 'accessibility_action' ? (
      <Accessibility className="w-5 h-5 text-cyan-400" />
    ) : (
      <Smartphone className="w-5 h-5 text-blue-400" />
    );

  const honestyNote =
    action.type === 'make_call'
      ? 'On Android, YESMIN checks CALL_PHONE permission or opens the system dialer. Here in the browser preview, confirming opens a safe tel: link only if supported.'
      : action.type === 'send_sms'
        ? 'YESMIN never sends SMS silently. On Android this opens your SMS composer so you press Send yourself.'
        : action.type === 'read_notifications'
          ? 'Reading notifications requires explicit Android Notification Access permission in System Settings.'
          : action.type === 'accessibility_action'
            ? 'Screen actions require explicit user approval in Android Accessibility Settings and never scrape content silently.'
            : 'Please confirm before running this device action.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0B1020] border border-slate-700/70 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/25 shrink-0">
              {icon}
            </div>
            <div>
              <h2 id="confirm-action-title" className="font-display text-lg font-semibold text-slate-100">
                Confirm Sensitive Action
              </h2>
              <p className="text-xs text-slate-400">User approval required</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCancel(action)}
            aria-label="Close confirmation"
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-slate-800/80">
            <span className="text-slate-400">Action</span>
            <span className="font-medium text-slate-100">{action.label || action.type}</span>
          </div>
          {action.target && (
            <div className="flex items-center justify-between py-2 border-b border-slate-800/80 gap-4">
              <span className="text-slate-400 shrink-0">Target</span>
              <span className="font-mono text-xs text-blue-300 truncate">{action.target}</span>
            </div>
          )}
          {action.detail && (
            <div className="py-2 border-b border-slate-800/80">
              <span className="block text-slate-400 mb-1">Details</span>
              <p className="text-slate-200 leading-relaxed">{action.detail}</p>
            </div>
          )}

          <div className="flex items-start gap-2.5 pt-2 text-xs text-slate-400 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{honestyNote}</span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onCancel(action)}
            className="px-4 py-2 text-sm font-medium text-slate-300 rounded-lg border border-slate-700/80 hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(action)}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Confirm & Continue
          </button>
        </div>
      </div>
    </div>
  );
};
