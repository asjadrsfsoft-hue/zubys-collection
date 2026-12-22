import { useEffect } from 'react';

function setMeta(selector, attr, value) {
  if (!value) return;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    if (selector.includes('property=')) {
      const prop = selector.match(/property="([^"]+)"/)?.[1];
      if (prop) el.setAttribute('property', prop);
    } else {
      const name = selector.match(/name="([^"]+)"/)?.[1];
      if (name) el.setAttribute('name', name);
    }
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

export default function SEO({
  title,
  description,
  canonical,
  image,
  type = 'website',
  jsonLd = null,
}) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | Zuby's Collection`
      : "Zuby's Collection | Premium Pakistani Fashion";
    document.title = fullTitle;

    const desc =
      description ||
      "Shop luxury Pakistani fashion at Zuby's Collection. Designer ladies pret, unstitched lawn, gents kurtas & suiting, and modern western wear across Pakistan.";
    const url = canonical || window.location.href;
    const ogImage = image ? (image.startsWith('http') ? image : `${window.location.origin}${image}`) : `${window.location.origin}/images/campaigns/hero-desktop.webp`;

    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:type"]', 'content', type);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[property="og:image"]', 'content', ogImage);
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'content', fullTitle);
    setMeta('meta[name="twitter:description"]', 'content', desc);
    setMeta('meta[name="twitter:image"]', 'content', ogImage);

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);

    // Structured Data (JSON-LD)
    const scriptId = 'zubys-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) existingScript.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById(scriptId);
      if (s) s.remove();
    };
  }, [title, description, canonical, image, type, jsonLd]);

  return null;
}
