import { $, esc, h, reducedMotion } from '../lib/dom';
import { guardFocus, setPageInert, trapFocus } from '../lib/modal';
import { viewerRoute } from '../lib/route';
import { addScene, renderRest, tick } from '../lib/scroll-engine';
import { projects } from '../content/projects';
import type { Chapter } from './projects/types';
import { drrepo } from './projects/drrepo';
import { sirengrid } from './projects/sirengrid';
import { distributed } from './projects/distributed';
import { supportRag } from './projects/support-rag';
import { mnist } from './projects/mnist';

const CHAPTERS: Record<string, () => Chapter> = {
  drrepo,
  sirengrid,
  distributed,
  'support-rag': supportRag,
  mnist,
};

/**
 * Project chapters open in a full-screen layer with an iris transition from the click point.
 * Each chapter is its own pinned scroll scene inside the layer, followed by a short dossier.
 */
export function initViewer() {
  const viewer = $('viewer');
  const close = $('vClose');
  const counter = $('vIdx');
  const articles: HTMLElement[] = [];
  const chapters: (Chapter | undefined)[] = [];
  let opener: HTMLElement | null = null;
  let origin = { x: innerWidth / 2, y: innerHeight / 2 };
  const route = viewerRoute(
    'project',
    (id) => {
      const i = projects.findIndex((p) => p.id === id);
      if (i < 0) return false;
      if (viewer.hidden) open(i, null);
      else show(i);
      return true;
    },
    () => shut(),
  );

  projects.forEach((p, i) => {
    const article = h('article', 'proj');
    article.hidden = true;
    article.setAttribute('aria-labelledby', `p-${p.id}-t`);
    const next = projects[(i + 1) % projects.length];
    article.innerHTML = `
      <section class="scene proj-scene">
        <div class="stage p-stage pad${p.tone === 'paper' ? ' paper' : ''}">
          <div class="w-copy">
            <span class="lbl mono">Selected work · ${String(i + 1).padStart(2, '0')} &nbsp;/&nbsp; <span class="ar" lang="ar">أعمال</span></span>
            <h2 class="w-title" id="p-${p.id}-t">${esc(p.title)}</h2>
            <p class="w-sub">${esc(p.description)}</p>
          </div>
          <div class="visual"></div>
        </div>
      </section>
      <div class="dossier pad">
        <h3>The detail</h3>
        <dl class="facts">${p.facts
          .map((f) => `<div><dt class="mono">${esc(f.label)}</dt><dd${f.todo ? ' class="todo"' : ''}>${esc(f.text)}</dd></div>`)
          .join('')}</dl>
        <div class="ev"><a href="${p.repo}" target="_blank" rel="noopener">Repository ↗</a></div>
        <button class="next" type="button"><span class="mono">Next project</span><b>${esc(next.name)} →</b></button>
      </div>`;
    article.querySelector('.next')!.addEventListener('click', () => switchTo((i + 1) % projects.length));
    viewer.append(article);
    articles.push(article);
  });

  function mountChapter(i: number) {
    const existing = chapters[i];
    if (existing) return existing;
    const article = articles[i];
    const stage = article.querySelector<HTMLElement>('.p-stage')!;
    const copy = article.querySelector<HTMLElement>('.w-copy')!;
    const visual = article.querySelector<HTMLElement>('.visual')!;
    try {
      const chapter = CHAPTERS[projects[i].id]();
      chapter.mount(copy, visual);
      if (chapter.visualFirst) stage.prepend(visual);
      addScene({ el: article.querySelector<HTMLElement>('.proj-scene')!, update: chapter.update, rest: 1 });
      chapters[i] = chapter;
      return chapter;
    } catch (error) {
      copy.classList.remove('beat-copy');
      copy.querySelectorAll(':scope > :not(.lbl):not(.w-title):not(.w-sub)').forEach((node) => node.remove());
      visual.className = 'visual';
      visual.removeAttribute('aria-hidden');
      visual.removeAttribute('style');
      visual.replaceChildren();
      visual.insertAdjacentHTML(
        'beforeend',
        '<p class="chapter-fallback mono" role="status">This project chapter could not load. Close it and try again.</p>',
      );
      console.error(`Unable to mount project chapter "${projects[i].id}"`, error);
      return undefined;
    }
  }

  function show(i: number) {
    const chapter = mountChapter(i);
    articles.forEach((a, j) => (a.hidden = j !== i));
    chapter?.activate?.();
    counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(articles.length).padStart(2, '0')}`;
    viewer.setAttribute('aria-label', projects[i].name);
    route.opened(projects[i].id);
    viewer.scrollTop = 0;
    if (reducedMotion) renderRest();
    else tick();
  }

  function open(i: number, from: MouseEvent | null, trigger?: HTMLElement) {
    opener = trigger ?? (document.activeElement as HTMLElement | null);
    origin = from ? { x: from.clientX, y: from.clientY } : { x: innerWidth / 2, y: innerHeight / 2 };
    viewer.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    setPageInert(true);
    show(i);
    if (!reducedMotion) {
      viewer.style.transition = 'none';
      viewer.style.clipPath = `circle(0px at ${origin.x}px ${origin.y}px)`;
      viewer.getBoundingClientRect();
      viewer.style.transition = 'clip-path .9s cubic-bezier(.7,0,.2,1)';
      viewer.style.clipPath = `circle(${Math.hypot(innerWidth, innerHeight)}px at ${origin.x}px ${origin.y}px)`;
    }
    close.focus({ preventScroll: true });
  }

  function shut() {
    const done = () => {
      viewer.hidden = true;
      document.documentElement.style.overflow = '';
      setPageInert(false);
      opener?.focus({ preventScroll: true });
    };
    if (reducedMotion) return done();
    viewer.style.clipPath = `circle(0px at ${origin.x}px ${origin.y}px)`;
    setTimeout(done, 880);
  }

  function switchTo(i: number) {
    if (reducedMotion) return show(i);
    viewer.style.transition = 'opacity .35s';
    viewer.style.opacity = '0';
    setTimeout(() => {
      show(i);
      viewer.style.opacity = '1';
      close.focus({ preventScroll: true });
    }, 360);
  }

  close.addEventListener('click', route.requestClose);
  viewer.addEventListener('keydown', (e) => trapFocus(e, viewer));
  document.addEventListener('focusin', (e) => guardFocus(e, viewer, close));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !viewer.hidden) route.requestClose();
  });
  return { open, viewer };
}
