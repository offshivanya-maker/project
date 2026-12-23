import { useEffect } from 'react';

type SeoProps = {
  title: string;
  description?: string;
};

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useSeo({ title, description }: SeoProps) {
  useEffect(() => {
    const fullTitle = `${title} | XENOPIAS`;
    document.title = fullTitle;
    setMeta('name', 'description', description ?? 'Explore. Learn. Secure. Innovate. XENOPIAS is a cybersecurity learning community and platform.');
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description ?? '');
    setMeta('property', 'og:site_name', 'XENOPIAS');
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', window.location.href);
    setMeta('name', 'twitter:card', 'summary_large_image');
  }, [title, description]);
}
