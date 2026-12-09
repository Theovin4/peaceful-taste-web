const CHUNK_RECOVERY_KEY = "peacefulTaste:chunkRecoveryReloadedAt";
const RECOVERY_WINDOW_MS = 60_000;

function errorText(error: unknown) {
  if (error instanceof Error) {
    return `${error.name} ${error.message} ${error.stack ?? ""}`;
  }

  return String(error ?? "");
}

export function isChunkLoadError(error: unknown) {
  const text = errorText(error).toLowerCase();

  return [
    "failed to fetch dynamically imported module",
    "error loading dynamically imported module",
    "importing a module script failed",
    "failed to load module script",
    "loading chunk",
    "chunkloaderror",
    "css chunk load failed",
  ].some((pattern) => text.includes(pattern));
}

export function recoverFromChunkLoadError(error: unknown) {
  if (!isChunkLoadError(error) || typeof window === "undefined") {
    return false;
  }

  const now = Date.now();
  const lastReloadedAt = Number(window.sessionStorage.getItem(CHUNK_RECOVERY_KEY) || 0);

  if (now - lastReloadedAt < RECOVERY_WINDOW_MS) {
    return false;
  }

  window.sessionStorage.setItem(CHUNK_RECOVERY_KEY, String(now));
  window.setTimeout(() => window.location.reload(), 120);
  return true;
}

export async function retryChunkImport<T>(loader: () => Promise<T>) {
  try {
    return await loader();
  } catch (error) {
    if (recoverFromChunkLoadError(error)) {
      return new Promise<T>(() => {
        // Keep Suspense active while the browser reloads the latest deployment.
      });
    }

    throw error;
  }
}
