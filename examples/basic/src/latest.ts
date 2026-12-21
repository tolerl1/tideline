/**
 * Wraps an async call so only the latest one's answer arrives: an older call that settles after a
 * newer one began never resolves or rejects, so a quick change never shows a stale result. Kept
 * free of imports, so the repo's tests can load it on its own.
 *
 * @param call - The async call to wrap.
 * @returns The wrapped call.
 */
export function latestOnly<Args extends unknown[], Result>(
  call: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  let latest = 0;
  return (...args) => {
    latest += 1;
    const mine = latest;
    return new Promise<Result>((resolve, reject) => {
      call(...args).then(
        (result) => {
          if (mine === latest) {
            resolve(result);
          }
        },
        (error: unknown) => {
          if (mine === latest) {
            reject(error);
          }
        },
      );
    });
  };
}
