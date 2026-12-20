import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, FileCode, Search, FolderArchive } from 'lucide-react';
import {
  ANDROID_CATEGORIES,
  ANDROID_PROJECT_FILES,
  downloadAndroidProjectZip,
} from '../data/androidProject';
import { AndroidProjectFile } from '../types';

export const AndroidProjectView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | AndroidProjectFile['category']>('All');
  const [search, setSearch] = useState('');
  const [activePath, setActivePath] = useState<string>(ANDROID_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ANDROID_PROJECT_FILES.filter((file) => {
      const catMatch = selectedCategory === 'All' || file.category === selectedCategory;
      const textMatch =
        !q ||
        file.path.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.content.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, search]);

  const activeFile = useMemo(
    () =>
      ANDROID_PROJECT_FILES.find((f) => f.path === activePath) ??
      filteredFiles[0] ??
      ANDROID_PROJECT_FILES[0],
    [activePath, filteredFiles]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'file.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Android Studio Project — com.yesmin.ai
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {ANDROID_PROJECT_FILES.length} production files · Kotlin · Jetpack Compose · MVVM · Room · SpeechRecognizer · TextToSpeech · Accessibility & Notification Services
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <FolderArchive className="w-4 h-4" />
          <span>{downloading ? 'Packaging ZIP...' : 'Download YESMIN-AI-Android.zip'}</span>
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0B1020] border border-slate-800/80">
          {(['All', ...ANDROID_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative ml-auto w-full sm:w-60">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter Kotlin / XML files..."
            aria-label="Filter project files"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#0B1020] border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
          />
        </div>
      </div>

      {/* Split Explorer & Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <aside className="lg:col-span-4 rounded-2xl bg-[#0B1020] border border-slate-800/80 overflow-hidden flex flex-col max-h-[640px]">
          <div className="px-4 py-3 border-b border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
            <span>Project Files</span>
            <span className="font-mono tabular-nums">{filteredFiles.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {filteredFiles.map((file) => {
              const selected = file.path === activeFile.path;
              const shortName = file.path.split('/').pop() || file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActivePath(file.path)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-600/15 text-blue-100'
                      : 'text-slate-300 hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileCode className={`w-4 h-4 shrink-0 ${selected ? 'text-blue-400' : 'text-slate-500'}`} />
                    <span className="text-sm font-medium truncate">{shortName}</span>
                  </div>
                  <p className="mt-1 text-[11px] font-mono text-slate-500 truncate">
                    {file.path}
                  </p>
                </button>
              );
            })}
            {filteredFiles.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                No project files match that filter.
              </div>
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 rounded-2xl bg-[#060912] border border-slate-800/80 overflow-hidden flex flex-col max-h-[640px]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0B1020] border-b border-slate-800/80">
            <div className="min-w-0">
              <p className="font-mono text-xs text-blue-300 truncate">{activeFile.path}</p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{activeFile.summary}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 rounded-lg border border-slate-700/80 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 rounded-lg border border-slate-700/80 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>File</span>
              </button>
            </div>
          </div>

          <pre className="flex-1 overflow-auto p-4 text-xs font-mono text-slate-200/95 leading-relaxed">
            <code>{activeFile.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
};
