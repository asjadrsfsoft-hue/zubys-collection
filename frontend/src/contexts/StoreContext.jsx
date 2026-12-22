import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, clearApiCache } from '../services/api';

const StoreContext = createContext(null);
const BOOTSTRAP_STORAGE_KEY = 'zubys_bootstrap_v1';
const BOOTSTRAP_STORAGE_TTL_MS = 2 * 60 * 1000;

function hexToRgbTriplet(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return `${r} ${g} ${b}`;
}

function applyThemeFromSettings(settings) {
  const root = document.documentElement;
  const map = {
    '--rgb-burgundy': hexToRgbTriplet(settings.theme_primary_color),
    '--rgb-burgundy-dark': hexToRgbTriplet(settings.theme_primary_dark),
    '--rgb-ivory': hexToRgbTriplet(settings.theme_bg_ivory),
    '--rgb-charcoal': hexToRgbTriplet(settings.theme_charcoal),
  };
  Object.entries(map).forEach(([cssVar, val]) => {
    if (val) root.style.setProperty(cssVar, val);
  });
}

function readStoredBootstrap() {
  try {
    const raw = sessionStorage.getItem(BOOTSTRAP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data || !parsed.savedAt || Date.now() - parsed.savedAt > BOOTSTRAP_STORAGE_TTL_MS) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStoredBootstrap(data) {
  try {
    sessionStorage.setItem(BOOTSTRAP_STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // ignore quota errors
  }
}

export function StoreProvider({ children }) {
  const cachedInit = readStoredBootstrap();
  const [settings, setSettings] = useState(() => {
    if (cachedInit?.settings) applyThemeFromSettings(cachedInit.settings);
    return cachedInit?.settings || {};
  });
  const [categories, setCategories] = useState(() => cachedInit?.categories || []);
  const [brands, setBrands] = useState(() => cachedInit?.brands || []);
  const [banners, setBanners] = useState(() => cachedInit?.banners || []);
  const [homeSections, setHomeSections] = useState(() => cachedInit?.homeSections || []);
  const [cmsPages, setCmsPages] = useState(() => cachedInit?.pages || []);
  const [catalogProducts, setCatalogProducts] = useState(() => cachedInit?.products || []);
  const [loading, setLoading] = useState(() => !cachedInit);

  const loadStoreData = useCallback(async (forceFresh = false) => {
    try {
      if (forceFresh) clearApiCache();
      const endpoint = forceFresh ? `/bootstrap?_t=${Date.now()}` : '/bootstrap';
      const data = await api.get(endpoint, { bypassCache: forceFresh });
      const nextSettings = data.settings || {};
      setSettings(nextSettings);
      applyThemeFromSettings(nextSettings);
      setCategories(data.categories || []);
      setBrands(data.brands || []);
      setBanners(data.banners || []);
      setHomeSections(data.homeSections || []);
      setCmsPages(data.pages || []);
      setCatalogProducts(data.products || []);
      writeStoredBootstrap(data);
    } catch (err) {
      console.error('Store bootstrap error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData(false);
  }, [loadStoreData]);

  const refreshStore = useCallback(() => loadStoreData(true), [loadStoreData]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        brands,
        banners,
        homeSections,
        cmsPages,
        catalogProducts,
        loading,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
