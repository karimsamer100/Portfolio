/**
 * Every image under src/assets/photos is picked up automatically at build time, so adding a
 * photo is just dropping a correctly named file in the right folder (see docs/IMAGES.md).
 */
const files = import.meta.glob<string>('../assets/photos/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

/** Folder names match loosely, so "ain-shams", "ainshams" and "Ain_Shams" are the same folder. */
const norm = (dir: string) => dir.toLowerCase().replace(/[-_\s]/g, '');

const entries = Object.entries(files).map(([path, url]) => {
  const rel = path.replace('../assets/photos/', '');
  const slash = rel.lastIndexOf('/');
  const name = rel.slice(slash + 1);
  return { dir: norm(slash < 0 ? '' : rel.slice(0, slash)), base: name.replace(/\.[^.]+$/, '').toLowerCase(), url };
});

/** The image named `base` (any extension) in `dir`, if present. */
export const imageAt = (dir: string, base: string) => entries.find((e) => e.dir === norm(dir) && e.base === base)?.url;

/** All images in `dir`, in file-name order (1, 2, 10 sort naturally). */
export const imagesIn = (dir: string) =>
  entries.filter((e) => e.dir === norm(dir)).sort((a, b) => a.base.localeCompare(b.base, undefined, { numeric: true }));

/**
 * Small WebP copies of the Experience photos (400 px wide), made once from the originals so the
 * timeline never downloads full camera files for 132 px cards. A photo without a thumbnail
 * falls back to its original, so dropping in a new photo still works.
 */
const thumbs = import.meta.glob<string>('../assets/thumbs/**/*.webp', { eager: true, import: 'default' });
const thumbIndex = new Map(
  Object.entries(thumbs).map(([path, url]) => {
    const rel = path.replace('../assets/thumbs/', '').replace(/\.webp$/, '');
    const slash = rel.lastIndexOf('/');
    return [`${norm(rel.slice(0, slash))}/${rel.slice(slash + 1).toLowerCase()}`, url];
  }),
);
export const thumbOr = (dir: string, base: string, fallback: string) => thumbIndex.get(`${norm(dir)}/${base}`) ?? fallback;
