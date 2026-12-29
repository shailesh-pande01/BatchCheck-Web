import { BatchCheckDatabase, db as defaultDb } from '../database/batchCheckDb';
import { AlertRepository } from './alertRepository';
import { settingsRepository } from './settingsRepository';

let seedPromise: Promise<void> | null = null;

/**
 * Seeds the bundled synthetic demonstration dataset exactly once on first launch.
 * Subsequent launches preserve any user-imported alert datasets without overwriting them.
 */
export function ensureDatabaseSeeded(
  database: BatchCheckDatabase = defaultDb,
  demoJsonOverride?: string
): Promise<void> {
  if (!seedPromise || database !== defaultDb) {
    const run = async () => {
      const repo = new AlertRepository(database);
      const metadata = await repo.getMetadata();
      const count = await repo.getAlertCount();

      if (database === defaultDb && settingsRepository.isDatabaseSeeded() && metadata && count > 0) {
        return;
      }
      if (metadata && count > 0) {
        if (database === defaultDb) settingsRepository.markDatabaseSeeded();
        return;
      }

      const result = demoJsonOverride
        ? await repo.importFromJsonString(demoJsonOverride, 'REPLACE_ALL')
        : await repo.reloadBundledDemoDataset();

      if (result.success && database === defaultDb) {
        settingsRepository.markDatabaseSeeded();
      }
    };

    if (database === defaultDb) {
      seedPromise = run().catch((err) => {
        seedPromise = null;
        throw err;
      });
      return seedPromise;
    }
    return run();
  }
  return seedPromise;
}
