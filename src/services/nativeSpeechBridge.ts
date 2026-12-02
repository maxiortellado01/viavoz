interface CapacitorTTSPlugin {
  speak: (options: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
  }) => Promise<void>;
  stop: () => Promise<void>;
  getSupportedLanguages?: () => Promise<{languages: string[]}>;
}

interface CapacitorSpeechRecognitionPlugin {
  available: () => Promise<{available: boolean}>;
  requestPermissions?: () => Promise<{speechRecognition?: string}>;
  start: (options: {
    language: string;
    maxResults?: number;
    prompt?: string;
    partialResults?: boolean;
    popup?: boolean;
  }) => Promise<{matches?: string[]}>;
  stop: () => Promise<void>;
}

export type AppShortcutTarget = 'ocr' | 'conversation' | 'emergency';

const ALLOWED_SHORTCUTS: ReadonlySet<AppShortcutTarget> = new Set([
  'ocr',
  'conversation',
  'emergency',
]);

interface CapacitorAppPlugin {
  getLaunchUrl?: () => Promise<{url?: string}>;
  exitApp?: () => Promise<void>;
  addListener?: (
    eventName: 'appUrlOpen' | 'backButton',
    listenerFunc: (data: {url?: string; canGoBack?: boolean}) => void,
  ) => Promise<{remove: () => Promise<void>}>;
}

interface CapacitorBrowserPlugin {
  open?: (options: {url: string}) => Promise<void>;
}

interface CapacitorGoogleAuthPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  signIn?: () => Promise<{
    authentication?: {idToken?: string; accessToken?: string};
  }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    TextToSpeech?: CapacitorTTSPlugin;
    SpeechRecognition?: CapacitorSpeechRecognitionPlugin;
    App?: CapacitorAppPlugin;
    Browser?: CapacitorBrowserPlugin;
    GoogleAuth?: CapacitorGoogleAuthPlugin;
  };
}

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as {Capacitor?: CapacitorGlobal}).Capacitor;
  return cap || null;
}

export function isCapacitorNativeAndroid(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  try {
    return Boolean(cap.isNativePlatform?.() && cap.getPlatform?.() === 'android');
  } catch {
    return false;
  }
}

export function isNativeCapacitorRuntime(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  try {
    return Boolean(cap.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function hasNativeAndroidTts(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.() && cap?.Plugins?.TextToSpeech);
}

export function hasNativeAndroidSpeechRecognition(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.() && cap?.Plugins?.SpeechRecognition);
}

export async function speakWithNativeAndroid(
  text: string,
  lang: 'en' | 'zh' | 'es',
  slow: boolean,
): Promise<boolean> {
  const tts = getCapacitor()?.Plugins?.TextToSpeech;
  if (!tts || !isCapacitorNativeAndroid()) return false;

  const bcp = lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-US' : 'es-ES';
  try {
    await tts.speak({
      text,
      lang: bcp,
      rate: slow ? 0.72 : 0.98,
      pitch: 1.0,
      volume: 1.0,
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopNativeAndroidSpeech(): Promise<void> {
  const tts = getCapacitor()?.Plugins?.TextToSpeech;
  if (!tts) return;
  try {
    await tts.stop();
  } catch {
    // ignore
  }
}

export async function getNativeAndroidTtsLanguages(): Promise<string[]> {
  const tts = getCapacitor()?.Plugins?.TextToSpeech;
  if (!tts?.getSupportedLanguages) return [];
  try {
    const res = await tts.getSupportedLanguages();
    return Array.isArray(res.languages) ? res.languages : [];
  } catch {
    return [];
  }
}

export async function recognizeWithNativeAndroid(
  lang: 'en' | 'zh' | 'es',
): Promise<string | null> {
  const sr = getCapacitor()?.Plugins?.SpeechRecognition;
  if (!sr || !isCapacitorNativeAndroid()) return null;

  try {
    const avail = await sr.available();
    if (!avail?.available) return null;

    if (sr.requestPermissions) {
      await sr.requestPermissions();
    }

    const bcp = lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-US' : 'es-ES';
    const prompt =
      lang === 'zh'
        ? 'Habla en Chino Mandarín'
        : lang === 'en'
          ? 'Speak in English'
          : 'Habla en Español';

    const result = await sr.start({
      language: bcp,
      maxResults: 1,
      prompt,
      partialResults: false,
      popup: true,
    });

    const first = result?.matches?.[0]?.trim();
    return first || null;
  } catch {
    return null;
  }
}

export async function stopNativeAndroidRecognition(): Promise<void> {
  const sr = getCapacitor()?.Plugins?.SpeechRecognition;
  if (!sr) return;
  try {
    await sr.stop();
  } catch {
    // ignore
  }
}

function normalizeAllowedShortcut(
  raw: string | null | undefined,
): AppShortcutTarget | null {
  if (!raw) return null;
  const candidate = raw.trim().toLowerCase() as AppShortcutTarget;
  return ALLOWED_SHORTCUTS.has(candidate) ? candidate : null;
}

export function resolveAppShortcutUrl(rawUrl: string): AppShortcutTarget | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(
      rawUrl,
      typeof window !== 'undefined' ? window.location.origin : 'https://viavoz.app',
    );
    const fromQuery = normalizeAllowedShortcut(parsed.searchParams.get('shortcut'));
    if (fromQuery) return fromQuery;

    if (parsed.protocol === 'viavoz:' && parsed.hostname === 'shortcut') {
      const seg = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return normalizeAllowedShortcut(seg);
    }
  } catch {
    const match = rawUrl.match(/viavoz:\/\/shortcut\/([a-z]+)/i);
    if (match?.[1]) {
      return normalizeAllowedShortcut(match[1]);
    }
  }
  return null;
}

export function listenAppShortcutLinks(
  onShortcut: (target: AppShortcutTarget) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};

  const initialFromQuery = resolveAppShortcutUrl(window.location.href);
  if (initialFromQuery) {
    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('shortcut');
      window.history.replaceState(
        {},
        '',
        cleanUrl.pathname + cleanUrl.search + cleanUrl.hash,
      );
    } catch {
      // ignore history error
    }
    onShortcut(initialFromQuery);
  }

  let disposed = false;
  let listenerHandle: {remove: () => Promise<void>} | null = null;
  const appPlugin = getCapacitor()?.Plugins?.App;

  if (appPlugin?.getLaunchUrl) {
    void appPlugin
      .getLaunchUrl()
      .then((res) => {
        if (disposed || !res?.url) return;
        const target = resolveAppShortcutUrl(res.url);
        if (target) onShortcut(target);
      })
      .catch(() => {});
  }

  if (appPlugin?.addListener) {
    void appPlugin
      .addListener('appUrlOpen', (data) => {
        if (disposed || !data?.url) return;
        const target = resolveAppShortcutUrl(data.url);
        if (target) onShortcut(target);
      })
      .then((handle) => {
        if (disposed) {
          void handle.remove().catch(() => {});
        } else {
          listenerHandle = handle;
        }
      })
      .catch(() => {});
  }

  return () => {
    disposed = true;
    if (listenerHandle) {
      void listenerHandle.remove().catch(() => {});
    }
  };
}

export function listenAndroidBackButton(onBack: () => void): () => void {
  const appPlugin = getCapacitor()?.Plugins?.App;
  if (!appPlugin?.addListener || !isNativeCapacitorRuntime()) {
    return () => {};
  }

  let disposed = false;
  let listenerHandle: {remove: () => Promise<void>} | null = null;

  void appPlugin
    .addListener('backButton', () => {
      if (!disposed) onBack();
    })
    .then((handle) => {
      if (disposed) {
        void handle.remove().catch(() => {});
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    if (listenerHandle) {
      void listenerHandle.remove().catch(() => {});
    }
  };
}

export function exitAndroidApp(): void {
  const appPlugin = getCapacitor()?.Plugins?.App;
  if (appPlugin?.exitApp) {
    void appPlugin.exitApp().catch(() => {});
  }
}

export async function openExternalUrl(rawUrl: string): Promise<boolean> {
  if (!rawUrl) return false;
  let safeUrl: string;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    safeUrl = parsed.toString();
  } catch {
    return false;
  }

  const browserPlugin = getCapacitor()?.Plugins?.Browser;
  if (isNativeCapacitorRuntime() && browserPlugin?.open) {
    try {
      await browserPlugin.open({url: safeUrl});
      return true;
    } catch {
      // fall through cleanly
    }
  }

  if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = safeUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  }
  return false;
}

export async function tryNativeCapacitorGoogleSignIn(): Promise<{
  idToken?: string;
  accessToken?: string;
} | null> {
  const googleAuth = getCapacitor()?.Plugins?.GoogleAuth;
  if (!googleAuth?.signIn || !isNativeCapacitorRuntime()) {
    return null;
  }
  try {
    if (googleAuth.initialize) {
      await googleAuth.initialize({
        scopes: ['profile', 'email', 'https://www.googleapis.com/auth/drive.file'],
        grantOfflineAccess: false,
      });
    }
    const res = await googleAuth.signIn();
    const idToken = res?.authentication?.idToken;
    const accessToken = res?.authentication?.accessToken;
    if (!idToken && !accessToken) return null;
    return {idToken, accessToken};
  } catch {
    return null;
  }
}

export interface ApkBuildInfo {
  version: string;
  buildNumber: string;
  repoSlug: string;
}

export function getApkBuildInfo(): ApkBuildInfo {
  const env = import.meta.env as Record<string, string | undefined>;
  const savedRepo = (() => {
    try {
      return localStorage.getItem('viavoz-github-repo') || '';
    } catch {
      return '';
    }
  })();

  return {
    version: '1.0.0',
    buildNumber: env.VITE_APK_BUILD || 'local',
    repoSlug: savedRepo || env.VITE_APK_REPO || '',
  };
}

export interface ApkReleaseCheckResult {
  found: boolean;
  latestBuild?: string;
  releaseTitle?: string;
  downloadUrl?: string;
  releasePageUrl?: string;
  publishedAt?: string;
  error?: string;
}

const VALID_GITHUB_REPO_RE = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;

function sanitizeGithubReleaseUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'github.com' ||
        parsed.hostname === 'objects.githubusercontent.com' ||
        parsed.hostname.endsWith('.githubusercontent.com'))
    ) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function checkLatestApkRelease(
  rawRepoSlug: string,
): Promise<ApkReleaseCheckResult> {
  const cleanSlug = rawRepoSlug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
  if (!VALID_GITHUB_REPO_RE.test(cleanSlug)) {
    return {
      found: false,
      error: 'Escribe tu repositorio con formato usuario/repositorio (ej. maxi/viavoz).',
    };
  }

  try {
    localStorage.setItem('viavoz-github-repo', cleanSlug);
  } catch {
    // ignore storage errors
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${cleanSlug}/releases/tags/apk-latest`,
      {headers: {Accept: 'application/vnd.github+json'}},
    );

    if (res.status === 404) {
      return {
        found: false,
        error:
          'Aún no hay un APK publicado en Releases. Ejecuta o sube cambios a main en GitHub para compilar ViaVoz.apk.',
      };
    }

    if (!res.ok) {
      return {
        found: false,
        error: 'No se pudo consultar GitHub en este momento.',
      };
    }

    const data = (await res.json()) as {
      name?: string;
      html_url?: string;
      published_at?: string;
      assets?: Array<{name?: string; browser_download_url?: string}>;
    };

    const apkAsset = data.assets?.find((a) =>
      a.name?.toLowerCase().endsWith('.apk'),
    );
    const buildMatch = data.name?.match(/#(\d+)/);

    return {
      found: true,
      latestBuild: buildMatch?.[1],
      releaseTitle: data.name || 'ViaVoz Android APK',
      downloadUrl: sanitizeGithubReleaseUrl(apkAsset?.browser_download_url),
      releasePageUrl: sanitizeGithubReleaseUrl(data.html_url),
      publishedAt: data.published_at,
    };
  } catch {
    return {
      found: false,
      error: 'Sin conexión a internet para comprobar nuevas versiones.',
    };
  }
}
