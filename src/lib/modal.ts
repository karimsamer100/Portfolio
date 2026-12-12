const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const modalIds = new Set(['viewer', 'cviewer']);
const previousInert = new Map<HTMLElement, boolean>();

function focusableIn(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

/** Keep keyboard navigation inside an open full-screen dialog. */
export function trapFocus(event: KeyboardEvent, container: HTMLElement) {
  if (event.key !== 'Tab') return;
  const items = focusableIn(container);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Redirect an unexpected programmatic focus back into the active full-screen dialog. */
export function guardFocus(event: FocusEvent, container: HTMLElement, fallback: HTMLElement) {
  if (container.hidden || container.contains(event.target as Node)) return;
  fallback.focus({ preventScroll: true });
}

/** Full-screen viewers sit beside the page, so disable every page-level escape route. */
export function setPageInert(inert: boolean) {
  const page = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && !modalIds.has(el.id));
  if (inert) {
    page.forEach((el) => {
      if (!previousInert.has(el)) previousInert.set(el, el.inert);
      el.inert = true;
    });
    return;
  }
  previousInert.forEach((wasInert, el) => (el.inert = wasInert));
  previousInert.clear();
}
