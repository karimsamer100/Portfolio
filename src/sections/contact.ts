import { $, esc, reducedMotion } from '../lib/dom';
import { clamp, easeOut } from '../lib/math';
import { onFrame } from '../lib/scroll-engine';
import { site } from '../content/site';

/** Closing lock-up: the ink line signs off as the section arrives; email is copyable text. */
export function initContact() {
  const mail = $('mail');
  const copy = $('copyMail');
  const section = $('contact');
  const line = document.getElementById('endPath') as unknown as SVGPathElement;
  const idleLabel = copy.textContent ?? 'Copy address';
  let resetTimer = 0;
  // Break only after the @ so a narrow column never splits the address mid-word.
  mail.innerHTML = esc(site.email).replace('@', '@<wbr>');
  copy.setAttribute('aria-live', 'polite');
  line.style.strokeDasharray = '1';

  function feedback(message: string) {
    copy.textContent = message;
    clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => (copy.textContent = idleLabel), 2000);
  }

  copy.addEventListener('click', () => {
    navigator.clipboard.writeText(site.email).then(
      () => feedback('Copied'),
      () => {
        const range = document.createRange();
        range.selectNodeContents(mail);
        const sel = getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        feedback('Selected, press copy');
      },
    );
  });

  onFrame(() => {
    const r = section.getBoundingClientRect();
    line.style.strokeDashoffset = reducedMotion ? '0' : String(1 - easeOut(clamp(1 - r.top / (innerHeight * 0.7))));
  });
}
