import { imageAt } from './images';

export interface Credential {
  /** File name (without extension) of the scan in src/assets/photos/certificates/. */
  key: string;
  title: string;
  issuer: string;
  /** Issue date when verified; omitted otherwise. */
  date?: string;
  group: 'AI & machine learning' | 'Data & cloud' | 'Automation' | 'Language';
  /** Short issuer monogram shown on the shelf. */
  mark: string;
  /** Public verification page, when the issuer offers one. */
  verify?: string;
  /** Extra line shown on the typeset card when there is no scan (e.g. sub-scores). */
  detail?: string;
  /** Filled from the scan file when present; otherwise a typeset card is shown. */
  image?: string;
}

const list: Omit<Credential, 'image'>[] = [
  { key: 'applied-ml-michigan', title: 'Applied Machine Learning in Python', issuer: 'University of Michigan · Coursera', date: 'Nov 2026', group: 'AI & machine learning', mark: 'UM', verify: 'https://coursera.org/verify/ISG1QZXWRCOT' },
  { key: 'pytorch-fundamentals', title: 'PyTorch: Fundamentals', issuer: 'DeepLearning.AI · Coursera', date: 'Dec 2026', group: 'AI & machine learning', mark: 'PT', verify: 'https://coursera.org/verify/8TPHC7B6SPLI' },
  { key: 'ibm-deep-learning', title: 'Intro to Deep Learning & Neural Networks', issuer: 'IBM · Coursera', date: 'Sep 2026', group: 'AI & machine learning', mark: 'IBM', verify: 'https://coursera.org/verify/P0XO40I4K464' },
  { key: 'sas-trustworthy-ai', title: 'Responsible Innovation & Trustworthy AI', issuer: 'SAS', date: 'Sep 2025', group: 'AI & machine learning', mark: 'SAS' },
  { key: 'microsoft-ml-engineer', title: 'Machine Learning Engineer track', issuer: 'Microsoft · DEPI', date: '2026', group: 'AI & machine learning', mark: 'MS' },
  { key: 'huawei-hcia-big-data', title: 'HCIA-Big Data', issuer: 'Huawei', date: 'Nov 2024', group: 'Data & cloud', mark: 'HW' },
  { key: 'aws-cloud-foundations', title: 'Cloud Foundations', issuer: 'AWS Academy', group: 'Data & cloud', mark: 'AWS' },
  { key: 'uipath-automation', title: 'Automation Developer Associate Training', issuer: 'UiPath', date: 'Aug 2025', group: 'Automation', mark: 'UI' },
  // No scan on purpose: the test report carries private identifiers. Scores only.
  { key: 'ielts', title: 'IELTS Academic 7.5', issuer: 'CEFR C1', date: 'Sep 2024', group: 'Language', mark: 'EN', detail: 'Listening 8 · Reading 8 · Writing 6.5 · Speaking 6.5' },
];

export const credentials: Credential[] = list.map((c) => ({ ...c, image: imageAt('certificates', c.key) }));
