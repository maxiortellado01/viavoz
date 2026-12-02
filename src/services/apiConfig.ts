import {isNativeCapacitorRuntime} from './nativeSpeechBridge';

const STORAGE_KEY = 'viavoz-api-base-url';

export interface ApiUrlValidationResult {
  ok: true;
  url: string;
}

export interface ApiUrlValidationError {
  ok: false;
  error: string;
}

export function validateApiBaseUrl(
  raw: string,
): ApiUrlValidationResult | ApiUrlValidationError {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {ok: false, error: 'Ingresa una URL válida (por ejemplo https://tu-app.run.app).'};
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Formato de URL inválido. Debe iniciar con https://',
    };
  }

  const isLocalHost =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  const protocolOk =
    parsed.protocol === 'https:' ||
    (parsed.protocol === 'http:' && isLocalHost);

  if (!protocolOk) {
    return {
      ok: false,
      error: 'Por seguridad, solo se permiten direcciones HTTPS (o localhost en pruebas).',
    };
  }

  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    return {
      ok: false,
      error: 'La URL del servidor no debe incluir credenciales, parámetros ni fragmentos.',
    };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return {
    ok: true,
    url: `${parsed.origin}${cleanPath}`,
  };
}

function getBuildEnvApiUrl(): string {
  try {
    const env = import.meta.env as Record<string, string | undefined>;
    const raw = (env.VITE_API_BASE_URL || '').trim();
    if (!raw) return '';
    const check = validateApiBaseUrl(raw);
    return check.ok ? check.url : '';
  } catch {
    return '';
  }
}

export function getApiBaseUrl(): string {
  try {
    const saved = (localStorage.getItem(STORAGE_KEY) || '').trim();
    if (saved) {
      const check = validateApiBaseUrl(saved);
      if (check.ok) return check.url;
    }
  } catch {
    // ignore storage read error
  }
  return getBuildEnvApiUrl();
}

export function setApiBaseUrl(raw: string): string {
  const check = validateApiBaseUrl(raw);
  if (!check.ok) {
    throw new Error(check.error);
  }
  try {
    localStorage.setItem(STORAGE_KEY, check.url);
  } catch {
    // ignore storage write error
  }
  return check.url;
}

export function clearApiBaseUrl(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function hasOnlineAiBackend(): boolean {
  if (!isNativeCapacitorRuntime()) {
    return true;
  }
  return Boolean(getApiBaseUrl());
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (!base) {
    return normalizedPath;
  }
  return `${base}${normalizedPath}`;
}

export async function testApiHealth(candidateUrl?: string): Promise<{
  ok: boolean;
  url: string;
  hasApiKey?: boolean;
  error?: string;
}> {
  let targetBase = '';
  if (typeof candidateUrl === 'string') {
    const check = validateApiBaseUrl(candidateUrl);
    if (!check.ok) {
      return {ok: false, url: '', error: check.error};
    }
    targetBase = check.url;
  } else {
    targetBase = getApiBaseUrl();
  }

  const endpoint = targetBase ? `${targetBase}/api/health` : '/api/health';
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        url: targetBase,
        error: `El servidor respondió con estado ${res.status}.`,
      };
    }
    const data = (await res.json()) as {ok?: boolean; hasApiKey?: boolean};
    if (!data?.ok) {
      return {
        ok: false,
        url: targetBase,
        error: 'El servidor no devolvió una respuesta válida de ViaVoz.',
      };
    }
    return {
      ok: true,
      url: targetBase,
      hasApiKey: Boolean(data.hasApiKey),
    };
  } catch {
    return {
      ok: false,
      url: targetBase,
      error: 'No se pudo conectar con ese servidor. Verifica la URL y tu conexión.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
