import announcementData from './content/announcement.json';
import previewAnnouncementData from './content/announcement-preview.json';
import previewData from './content/catalog-preview.json';

interface AssetLink {
  label: string;
  url: string;
}

interface ImageData {
  src: string;
  alt: string;
}

interface Asset {
  title: string;
  summary?: string;
  category?: string;
  publishedAt?: string;
  unityVersion?: string;
  tags?: string[];
  cover?: ImageData | null;
  description?: string[];
  links?: AssetLink[];
}

interface Announcement {
  asset: string | null;
  enabled?: boolean | null;
  label?: string | null;
  title?: string | null;
  summary?: string | null;
  linkLabel?: string | null;
  linkUrl?: string | null;
  image?: ImageData | null;
  closeText?: string | null;
  closeLabel?: string | null;
}

const announcement: Announcement = announcementData;
const previewAnnouncement: Announcement = previewAnnouncementData;
const previewAssets: (Asset & { slug: string; art?: string })[] = previewData;

const files = import.meta.glob<Asset>(['./content/assets/*.json', '!./content/assets/_*.json'], {
  eager: true,
  import: 'default',
});

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function makeText<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, className?: string) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function webUrl(value: string) {
  if (!value.trim()) return null;
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function makeImage(data: ImageData | null | undefined, className: string) {
  if (!data) return null;
  const src = webUrl(data.src);
  if (!src) return null;
  const image = document.createElement('img');
  image.className = className;
  image.src = src;
  image.alt = data.alt;
  image.loading = 'lazy';
  return image;
}

function renderAsset(slug: string, asset: Asset, previewArt?: string) {
  const article = document.createElement('article');
  article.id = `asset-${slug}`;
  article.className = 'asset-entry';

  const banner = makeImage(asset.cover, 'asset-cover');
  if (banner) {
    article.append(banner);
  } else if (previewArt) {
    const cover = document.createElement('div');
    cover.className = 'asset-cover preview-cover';
    cover.setAttribute('aria-hidden', 'true');
    cover.append(makeText('pre', previewArt));
    article.append(cover);
  }

  const content = document.createElement('div');
  content.className = 'asset-content';
  const metadata = document.createElement('div');
  metadata.className = 'mono asset-meta';
  if (asset.publishedAt) {
    const date = new Date(`${asset.publishedAt}T00:00:00Z`);
    if (!Number.isNaN(date.valueOf())) {
      const time = makeText('time', dateFormat.format(date));
      time.dateTime = asset.publishedAt;
      metadata.append(time);
    }
  }
  const tags = asset.tags ?? [asset.category, asset.unityVersion && `Unity ${asset.unityVersion}`];
  for (const tag of tags) {
    if (tag) metadata.append(makeText('span', tag));
  }

  const title = document.createElement('h3');
  const permalink = makeText('a', asset.title);
  permalink.href = `#${article.id}`;
  title.append(permalink);
  if (metadata.childElementCount) content.append(metadata);
  content.append(title);
  if (asset.summary) content.append(makeText('p', asset.summary, 'asset-summary'));

  for (const paragraph of asset.description ?? []) {
    content.append(makeText('p', paragraph, 'asset-description'));
  }

  const links = document.createElement('ul');
  links.className = 'asset-links';
  for (const link of asset.links ?? []) {
    const href = webUrl(link.url);
    if (!href) continue;
    const anchor = makeText('a', link.label);
    anchor.href = href;
    const item = document.createElement('li');
    item.append(anchor);
    links.append(item);
  }
  if (links.childElementCount > 0) content.append(links);
  article.append(content);
  return article;
}

function showReleaseNotice(copy: Announcement, asset?: Asset, preview = false) {
  if (!(copy.enabled ?? Boolean(asset))) return;
  const title = copy.title || asset?.title;
  if (!title) return;
  const key = `voiwdd-release-dismissed-${copy.asset ?? title}`;
  if (!preview) {
    try {
      if (sessionStorage.getItem(key) === 'true') return;
    } catch {
      // Closing still works in the current page when storage is unavailable.
    }
  }

  const notice = document.querySelector<HTMLElement>('#release-notice')!;
  const close = document.querySelector<HTMLButtonElement>('#release-close')!;
  const link = document.querySelector<HTMLAnchorElement>('#release-link')!;
  const summary = document.querySelector<HTMLElement>('#release-summary')!;
  document.querySelector('#release-label')!.textContent = copy.label ?? 'New release';
  document.querySelector('#release-title')!.textContent = title;
  summary.textContent = copy.summary ?? asset?.summary ?? '';
  summary.hidden = !summary.textContent;
  const image = makeImage(copy.image, 'release-image');
  if (image) document.querySelector('#release-title')!.before(image);
  close.textContent = copy.closeText || '×';
  close.setAttribute('aria-label', copy.closeLabel || 'Close release notice');
  link.textContent = copy.linkLabel ?? 'View asset';
  const href = copy.linkUrl == null ? (asset ? `#asset-${copy.asset}` : null) : webUrl(copy.linkUrl);
  link.hidden = !href || !link.textContent;
  if (href) link.href = href;
  close.addEventListener('click', () => {
    notice.hidden = true;
    document.querySelector<HTMLElement>('.header-tools nav a')?.focus({ preventScroll: true });
    if (preview) return;
    try {
      sessionStorage.setItem(key, 'true');
    } catch {
      // The notice is already hidden.
    }
  });
  notice.hidden = false;
}

export function mountCatalog() {
  const entries = Object.entries(files).sort(([, first], [, second]) =>
    (second.publishedAt ?? '').localeCompare(first.publishedAt ?? ''),
  );
  const catalog = document.querySelector('#catalog-items')!;
  const count = document.querySelector<HTMLElement>('#catalog-count')!;

  if (entries.length) {
    catalog.replaceChildren(...entries.map(([path, asset]) => {
      const slug = path.slice('./content/assets/'.length, -'.json'.length);
      return renderAsset(slug, asset);
    }));
    count.textContent = `${entries.length} ${entries.length === 1 ? 'release' : 'releases'}`;

  } else if (import.meta.env.DEV) {
    catalog.replaceChildren(...previewAssets.map((asset) => renderAsset(asset.slug, asset, asset.art)));
    count.textContent = `${previewAssets.length} templates`;
  }

  const featured = announcement.asset ? files[`./content/assets/${announcement.asset}.json`] : undefined;
  showReleaseNotice(announcement, featured);
  if (import.meta.env.DEV && !entries.length && announcement.enabled !== true) {
    const example = previewAssets.find((asset) => asset.slug === previewAnnouncement.asset);
    showReleaseNotice(previewAnnouncement, example, true);
  }

  // The browser may resolve a shared fragment before the entries have mounted.
  if (location.hash.startsWith('#asset-')) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}
