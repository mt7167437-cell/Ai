import JSZip from 'jszip';
import { AndroidProjectFile } from '../../types';
import { configAndManifestFiles } from './configAndManifest';
import { kotlinCoreFiles } from './kotlinCore';
import { kotlinComposeUiFiles } from './kotlinComposeUi';

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  ...configAndManifestFiles,
  ...kotlinCoreFiles,
  ...kotlinComposeUiFiles,
];

export const ANDROID_CATEGORIES: AndroidProjectFile['category'][] = [
  'Build Guide',
  'Project & Gradle',
  'Manifest & Resources',
  'AI & Data',
  'Voice & Controls',
  'Services & Security',
  'UI & Theme',
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('YESMIN-AI');
  if (!root) return;

  for (const file of ANDROID_PROJECT_FILES) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'YESMIN-AI-Android.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
