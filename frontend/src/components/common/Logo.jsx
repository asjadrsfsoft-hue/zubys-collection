import { useEffect, useState } from 'react';
import { useStore } from '../../contexts/StoreContext';

const trimmedLogoCache = new Map();

function isBackgroundPixel(r, g, b, a, mode) {
  if (mode === 'transparent') return a < 20;
  // White / near-white background (or transparent)
  return a < 20 || (r >= 240 && g >= 240 && b >= 240);
}

function autoTrimLogoImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(src);
    if (trimmedLogoCache.has(src)) return resolve(trimmedLogoCache.get(src));

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h || w > 3000 || h > 3000) {
          trimmedLogoCache.set(src, src);
          return resolve(src);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(src);

        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, w, h);

        const sample = (x, y) => {
          const i = (y * w + x) * 4;
          return [data[i], data[i + 1], data[i + 2], data[i + 3]];
        };
        const corners = [
          sample(0, 0),
          sample(w - 1, 0),
          sample(0, h - 1),
          sample(w - 1, h - 1),
        ];

        const allTransparent = corners.every(([, , , a]) => a < 20);
        const allLight = corners.every(([r, g, b, a]) => a < 20 || (r >= 240 && g >= 240 && b >= 240));
        if (!allTransparent && !allLight) {
          trimmedLogoCache.set(src, src);
          return resolve(src);
        }

        const mode = allTransparent ? 'transparent' : 'light';
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (!isBackgroundPixel(data[i], data[i + 1], data[i + 2], data[i + 3], mode)) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          trimmedLogoCache.set(src, src);
          return resolve(src);
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const trimmedRatioW = cropW / w;
        const trimmedRatioH = cropH / h;

        // Only replace if there was meaningful outer padding (>5%)
        if (trimmedRatioW > 0.95 && trimmedRatioH > 0.95) {
          trimmedLogoCache.set(src, src);
          return resolve(src);
        }

        const pad = 2;
        const out = document.createElement('canvas');
        out.width = cropW + pad * 2;
        out.height = cropH + pad * 2;
        const outCtx = out.getContext('2d');
        if (!outCtx) return resolve(src);
        outCtx.drawImage(canvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);

        const croppedUrl = out.toDataURL('image/png');
        trimmedLogoCache.set(src, croppedUrl);
        resolve(croppedUrl);
      } catch {
        trimmedLogoCache.set(src, src);
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export default function Logo({ dark = false, compact = false, logoUrl }) {
  let storeLogo = '';
  try {
    const store = useStore();
    storeLogo = store?.settings?.logo_url || '';
  } catch {
    storeLogo = '';
  }

  const rawSrc = logoUrl || storeLogo || '/images/logo.png';
  const [displaySrc, setDisplaySrc] = useState(() => trimmedLogoCache.get(rawSrc) || rawSrc);

  useEffect(() => {
    let active = true;
    const cached = trimmedLogoCache.get(rawSrc);
    if (cached) {
      setDisplaySrc(cached);
      return;
    }
    setDisplaySrc(rawSrc);
    autoTrimLogoImage(rawSrc).then((trimmed) => {
      if (active && trimmed) setDisplaySrc(trimmed);
    });
    return () => {
      active = false;
    };
  }, [rawSrc]);

  return (
    <div
      className={`inline-flex items-center shrink-0 select-none ${
        dark ? 'bg-white/95 px-3 py-1.5 rounded-md shadow-sm' : ''
      }`}
    >
      <img
        src={displaySrc}
        alt="Zuby's Collection — Ladies & Gents All Brands"
        className={`${
          compact
            ? 'h-9 sm:h-10 max-w-[165px]'
            : 'h-11 sm:h-12 md:h-[52px] max-w-[180px] sm:max-w-[215px]'
        } w-auto object-contain block`}
      />
    </div>
  );
}
