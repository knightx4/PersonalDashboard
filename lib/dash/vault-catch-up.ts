import { runVaultSyncForUser } from '@/inngest/vault/sync';

/** How long a note write waits for the sync before saving on what it has. An incremental sync takes about two seconds. */
export const CATCH_UP_MS = 25_000;

/**
 * A vault sync for one person, awaited up to CATCH_UP_MS, for a note write the
 * repository refused because the file moved on since the last sync
 * (VaultWriteEnv.catchUp). A sync already running, or none connected, is left
 * as it is: the write reads the note again either way and refuses if nothing
 * changed. Never throws.
 */
export function vaultCatchUp(userId: string, waitMs: number = CATCH_UP_MS): () => Promise<void> {
  return async () => {
    try {
      const result = await runVaultSyncForUser(userId);
      if (!result.started) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        result.run,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, waitMs);
        }),
      ]);
      clearTimeout(timer);
    } catch (error) {
      console.error('[vault catch-up]', error instanceof Error ? error.message : error);
    }
  };
}
