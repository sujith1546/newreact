import React, { useEffect, useRef, useState } from 'react';

/**
 * Defers downloading and mounting a heavy custom-event/shortcut overlay
 * (e.g. ChatBot, CommandPalette, SettingsSidebar) until either `eager` is true
 * or the user invokes its trigger event / keyboard shortcut.
 */
export default function LazyEventWidget({
  loader,
  listenEvents = [],
  listenKeyK = false,
  eager = false,
  componentProps = {},
}) {
  const [Component, setComponent] = useState(null);
  const pendingRef = useRef(null);
  const loadingRef = useRef(false);

  const loadComponent = () => {
    if (Component || loadingRef.current) return;
    loadingRef.current = true;
    loader()
      .then((mod) => {
        setComponent(() => mod.default || mod);
      })
      .catch(() => {
        loadingRef.current = false;
      });
  };

  useEffect(() => {
    if (eager && !Component) {
      loadComponent();
    }
  }, [eager, Component]);

  useEffect(() => {
    if (Component) return undefined;

    const handleTrigger = (evtName, detail) => {
      pendingRef.current = { evtName, detail };
      loadComponent();
    };

    const registered = listenEvents.map((evtName) => {
      const handler = (e) => handleTrigger(evtName, e?.detail);
      window.addEventListener(evtName, handler);
      return [evtName, handler];
    });

    const onKeyDown = listenKeyK
      ? (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            handleTrigger('toggle-command-palette');
          }
        }
      : null;

    if (onKeyDown) {
      window.addEventListener('keydown', onKeyDown);
    }

    return () => {
      registered.forEach(([evtName, handler]) => window.removeEventListener(evtName, handler));
      if (onKeyDown) window.removeEventListener('keydown', onKeyDown);
    };
  }, [Component, listenKeyK]);

  useEffect(() => {
    if (Component && pendingRef.current) {
      const { evtName, detail } = pendingRef.current;
      pendingRef.current = null;
      const t = setTimeout(() => {
        window.dispatchEvent(new CustomEvent(evtName, { detail }));
      }, 30);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [Component]);

  return Component ? <Component {...componentProps} /> : null;
}
