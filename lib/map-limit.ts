/**
 * Runs `task` on every item, at most `limit` at a time, and resolves when all are done. The first failure is thrown
 * and no further item is started (the ones already running finish on their own). Plain module, so node:test can load it.
 */
export async function mapLimit<T>(items: readonly T[], limit: number, task: (item: T, index: number) => Promise<void>): Promise<void> {
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try {
        await task(items[index], index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}
