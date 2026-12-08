import { useEffect, useState } from 'react';

/**
 * Keeps a lazily-loaded modal or bottom sheet unmounted until its first open,
 * then keeps it mounted across closes so exit animations finish cleanly.
 */
export default function useStickyOpen(isOpen) {
  const [hasOpened, setHasOpened] = useState(Boolean(isOpen));

  useEffect(() => {
    if (isOpen && !hasOpened) {
      setHasOpened(true);
    }
  }, [isOpen, hasOpened]);

  return hasOpened;
}
