// Stands in for next/cache outside Next: there is no Data Cache, so cached
// functions run directly. The arguments are kept so tests can check them.
export const cacheCalls: { keys: string[] | undefined; options: { revalidate?: number | false } | undefined }[] = [];
export const cacheBoundary = { beforeRead() {} };

export function unstable_cache<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
  keys?: string[],
  options?: { revalidate?: number | false },
) {
  cacheCalls.push({ keys, options });
  return (...args: Args) => {
    cacheBoundary.beforeRead();
    return fn(...args);
  };
}
