import React from 'react';
import {
  Youtube,
  Music,
  Camera,
  Settings,
  Phone,
  MessageSquare,
  Flashlight,
  Volume2,
  Wifi,
  BatteryCharging,
  Battery,
  Bell,
  Accessibility,
  Smartphone,
  Globe,
} from 'lucide-react';
import { DeviceState, PermissionSettings, SuggestedAction } from '../types';

interface ControlsViewProps {
  deviceState: DeviceState;
  permissions: PermissionSettings;
  onTogglePermission: (key: keyof PermissionSettings) => void;
  onToggleFlashlight: () => void;
  onChangeVolume: (value: number) => void;
  onRunAction: (action: SuggestedAction) => void;
  lastFeedback: string | null;
}

export const ControlsView: React.FC<ControlsViewProps> = ({
  deviceState,
  permissions,
  onTogglePermission,
  onToggleFlashlight,
  onChangeVolume,
  onRunAction,
  lastFeedback,
}) => {
  const quickActions: {
    title: string;
    detail: string;
    androidApi: string;
    icon: React.ReactNode;
    action: SuggestedAction;
  }[] = [
    {
      title: 'Open YouTube',
      detail: 'Launch YouTube or search videos',
      androidApi: 'ACTION_VIEW · youtube.com',
      icon: <Youtube className="w-5 h-5 text-blue-400" />,
      action: {
        type: 'search_youtube',
        label: 'Search YouTube',
        target: 'lo-fi focus music',
        detail: 'Opens YouTube search results transparently in a new browser tab or Android app.',
        requiresConfirmation: false,
      },
    },
    {
      title: 'Play Music',
      detail: 'Send search intent to installed music apps',
      androidApi: 'INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH',
      icon: <Music className="w-5 h-5 text-violet-400" />,
      action: {
        type: 'play_music',
        label: 'Play Music',
        target: 'Bollywood acoustic chill',
        detail: 'Dispatched via MediaStore search intent on Android.',
        requiresConfirmation: false,
      },
    },
    {
      title: 'Open Camera',
      detail: 'Launch system still-image camera',
      androidApi: 'INTENT_ACTION_STILL_IMAGE_CAMERA',
      icon: <Camera className="w-5 h-5 text-sky-400" />,
      action: {
        type: 'open_camera',
        label: 'Open Camera',
        target: 'System Camera',
        detail: 'Requires native Android camera intent.',
        requiresConfirmation: false,
      },
    },
    {
      title: 'Call Contact',
      detail: 'Always asks confirmation before dialing',
      androidApi: 'ACTION_CALL / ACTION_DIAL',
      icon: <Phone className="w-5 h-5 text-blue-400" />,
      action: {
        type: 'make_call',
        label: 'Call Contact',
        target: '+91 98765 43210',
        detail: 'Example confirmation prompt before placing a phone call.',
        requiresConfirmation: permissions.callConfirm,
      },
    },
    {
      title: 'Compose SMS',
      detail: 'Opens default SMS app; never sends silently',
      androidApi: 'ACTION_SENDTO · smsto:',
      icon: <MessageSquare className="w-5 h-5 text-violet-400" />,
      action: {
        type: 'send_sms',
        label: 'Compose SMS',
        target: '+91 98765 43210',
        detail: 'On my way, reaching in 15 minutes.',
        requiresConfirmation: permissions.smsConfirm,
      },
    },
    {
      title: 'Android Settings',
      detail: 'Open system settings or Wi-Fi panel',
      androidApi: 'Settings.Panel.ACTION_INTERNET_CONNECTIVITY',
      icon: <Settings className="w-5 h-5 text-slate-300" />,
      action: {
        type: 'open_wifi_settings',
        label: 'Open Wi-Fi Panel',
        target: 'Internet Connectivity',
        detail: 'Android 10+ requires manual user toggle inside the system panel.',
        requiresConfirmation: false,
      },
    },
    {
      title: 'Read Notifications',
      detail: 'Blocked unless Notification Access is enabled',
      androidApi: 'NotificationListenerService',
      icon: <Bell className="w-5 h-5 text-amber-400" />,
      action: {
        type: 'read_notifications',
        label: 'Read Recent Notifications',
        target: 'Notification Shade',
        detail: permissions.notifications
          ? 'Notification Access toggle is enabled in this preview.'
          : 'Enable Notification Access below or in Android Settings first.',
        requiresConfirmation: true,
      },
    },
    {
      title: 'Accessibility Action',
      detail: 'User-approved back, home, or shade action',
      androidApi: 'AccessibilityService',
      icon: <Accessibility className="w-5 h-5 text-cyan-400" />,
      action: {
        type: 'accessibility_action',
        label: 'Open Quick Settings Shade',
        target: 'quick_settings',
        detail: 'Transparently controlled by the user; never reads screen text silently.',
        requiresConfirmation: true,
      },
    },
  ];

  const permissionItems: {
    key: keyof PermissionSettings;
    label: string;
    description: string;
  }[] = [
    {
      key: 'microphone',
      label: 'Microphone Access',
      description: 'Required for Speech-to-Text and optional wake-phrase detection while active.',
    },
    {
      key: 'memory',
      label: 'Conversation Memory',
      description: 'Save chat history locally on this device so YESMIN remembers context.',
    },
    {
      key: 'callConfirm',
      label: 'Confirm Before Calls',
      description: 'Show a confirmation prompt before placing any phone call.',
    },
    {
      key: 'smsConfirm',
      label: 'Confirm Before SMS',
      description: 'Always confirm and open the SMS composer rather than sending silently.',
    },
    {
      key: 'notifications',
      label: 'Notification Access',
      description: 'Opt-in only. Required on Android via System Special App Access settings.',
    },
    {
      key: 'accessibility',
      label: 'Accessibility Service',
      description: 'Opt-in only. Enables transparent navigation actions when explicitly asked.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Phone Controls & Permissions
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
            Honest overview of what YESMIN executes natively via Android APIs versus what is previewed safely here in your browser.
          </p>
        </div>
      </div>

      {lastFeedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-blue-950/35 border border-blue-500/30 text-sm text-blue-100"
        >
          {lastFeedback}
        </div>
      )}

      {/* Real Browser Telemetry + Interactive Preview Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0B1020] border border-slate-800/80">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Battery</span>
            {deviceState.isCharging ? (
              <BatteryCharging className="w-4 h-4 text-blue-400" />
            ) : (
              <Battery className="w-4 h-4 text-slate-400" />
            )}
          </div>
          <p className="mt-2 font-mono text-2xl font-medium text-slate-100 tabular-nums">
            {deviceState.batteryPercent != null ? `${deviceState.batteryPercent}%` : 'N/A'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {deviceState.batteryPercent != null
              ? deviceState.isCharging
                ? 'Charging · Browser API'
                : 'Discharging · Browser API'
              : 'Uses BatteryManager on Android'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1020] border border-slate-800/80">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Internet</span>
            <Globe className="w-4 h-4 text-blue-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-slate-100">
            {deviceState.online ? 'Online' : 'Offline'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Live connectivity status</p>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1020] border border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Flashlight (Preview)</span>
            <Flashlight className={`w-4 h-4 ${deviceState.flashlightOn ? 'text-amber-300' : 'text-slate-500'}`} />
          </div>
          <button
            type="button"
            onClick={onToggleFlashlight}
            className={`mt-3 w-full py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              deviceState.flashlightOn
                ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                : 'bg-[#05070E] border-slate-700/80 text-slate-300 hover:border-slate-500'
            }`}
          >
            {deviceState.flashlightOn ? 'Turn Off Torch' : 'Turn On Torch'}
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[#0B1020] border border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Media Volume</span>
            <span className="font-mono text-slate-200 tabular-nums">{deviceState.volumeLevel}%</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              value={deviceState.volumeLevel}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="Preview media volume"
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">AudioManager on Android</p>
        </div>
      </div>

      {/* Action Grid */}
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-100 mb-3">
          Supported Android Intents & Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onRunAction(item.action)}
              className="text-left p-4 rounded-xl bg-[#0B1020] border border-slate-800/80 hover:border-blue-500/45 hover:bg-[#0E1529] transition-colors cursor-pointer flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                {item.icon}
                <Smartphone className="w-3.5 h-3.5 text-slate-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
              <span className="mt-auto pt-2 text-[11px] font-mono text-slate-500 truncate">
                {item.androidApi}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Granular Permission Controls */}
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-100 mb-3">
          Privacy & Permission Controls
        </h2>
        <div className="rounded-2xl bg-[#0B1020] border border-slate-800/80 divide-y divide-slate-800/80">
          {permissionItems.map((perm) => {
            const enabled = permissions[perm.key];
            return (
              <div
                key={perm.key}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-medium text-slate-100">{perm.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{perm.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onTogglePermission(perm.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors cursor-pointer ${
                    enabled
                      ? 'bg-blue-600 border-blue-500'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform mt-0.5 ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <Wifi className="w-3.5 h-3.5 shrink-0" />
          <span>
            Android 10+ restricts silent Wi-Fi toggling by third-party apps; YESMIN opens the official Internet Settings panel transparently.
          </span>
        </div>
      </div>
    </div>
  );
};
