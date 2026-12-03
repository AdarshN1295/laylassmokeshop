import { useEffect } from 'react';

// Native dialogs trap focus; also prevent the page behind them from scrolling.
export default function LayoutInteractions() {
  useEffect(() => {
    const root = document.documentElement;
    let previousOverflow;
    let locked = false;
    function synchronize() {
      const hasDialog = Boolean(document.querySelector('dialog[open]'));
      if (hasDialog && !locked) { previousOverflow = root.style.overflow; root.style.overflow = 'hidden'; locked = true; }
      else if (!hasDialog && locked) { root.style.overflow = previousOverflow; locked = false; }
    }
    const observer = new MutationObserver(synchronize);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    synchronize();
    return () => { observer.disconnect(); if (locked) root.style.overflow = previousOverflow; };
  }, []);
  return null;
}
