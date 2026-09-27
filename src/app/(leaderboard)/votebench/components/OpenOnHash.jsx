'use client';

import { useEffect } from 'react';

// Opens the collapsed <details> that contains the URL's target (e.g. a baseline linked from a table), then scrolls to it.
export default function OpenOnHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id && document.getElementById(id);
      if (!target) return;
      let node = target;
      let changed = false;
      while (node) {
        if (node.tagName === 'DETAILS' && !node.open) { node.open = true; changed = true; }
        node = node.parentElement;
      }
      if (changed) target.scrollIntoView();
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  return null;
}
