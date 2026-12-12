/**
 * Deep links for the full-screen viewers: `#project/drrepo`, `#certificate/ielts`.
 * Opening a viewer pushes one history entry, so the browser's Back button (and Android's back
 * gesture) closes it; switching inside an open viewer only replaces the entry.
 */
type Route = { initial: () => void };
const routes: Route[] = [];

export function viewerRoute(prefix: string, show: (key: string) => boolean, hide: () => void) {
  const pattern = new RegExp(`^#${prefix}/([\\w-]+)$`);
  const read = () => location.hash.match(pattern)?.[1] ?? null;
  let isOpen = false;
  let pushed = false;
  let applying = false;

  /** Open from the URL without adding another history entry. */
  const apply = (key: string) => {
    applying = true;
    try {
      if (show(key)) isOpen = true;
    } finally {
      applying = false;
    }
  };

  addEventListener('popstate', () => {
    const key = read();
    if (key) apply(key);
    else if (isOpen) {
      isOpen = false;
      pushed = false;
      hide();
    }
  });

  const route = {
    initial() {
      const key = read();
      if (key) apply(key);
    },
    /** Call whenever the viewer shows `key`. */
    opened(key: string) {
      const url = `#${prefix}/${key}`;
      if (!applying && !isOpen) {
        history.pushState(null, '', url);
        pushed = true;
      } else if (location.hash !== url) history.replaceState(null, '', url);
      isOpen = true;
    },
    /** Call from the close button / Escape instead of hiding directly. */
    requestClose() {
      if (!isOpen) return;
      isOpen = false;
      if (pushed) {
        // Drop our own entry; the popstate that follows finds the viewer already closed.
        pushed = false;
        history.back();
      } else history.replaceState(null, '', location.pathname + location.search);
      hide();
    },
  };
  routes.push(route);
  return route;
}

/** Open whichever viewer the page was loaded with, once the page has been laid out. */
export const openInitialRoute = () => routes.forEach((r) => r.initial());
