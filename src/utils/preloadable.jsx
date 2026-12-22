import { lazy } from 'react';

/**
 * Wraps a dynamic import so once preload() finishes, the component renders
 * synchronously without flashing a <Suspense> fallback on its first mount.
 * Mobile bundles stay lean because preload() is only invoked when needed.
 */
export function createPreloadable(loader) {
  let Resolved = null;
  let promise = null;

  const load = () => {
    if (!promise) {
      promise = loader().then((mod) => {
        Resolved = mod.default;
        return mod;
      });
    }
    return promise;
  };

  const Lazy = lazy(load);

  function Preloadable(props) {
    if (Resolved) {
      return <Resolved {...props} />;
    }
    return <Lazy {...props} />;
  }

  return { load, Component: Preloadable };
}
