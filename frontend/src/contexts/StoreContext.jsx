import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const StoreContext = createContext(null);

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

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [banners, setBanners] = useState([]);
  const [homeSections, setHomeSections] = useState([]);
  const [cmsPages, setCmsPages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStoreData = useCallback(async () => {
    try {
      const [settingsRes, catRes, brandRes, bannerRes, sectionsRes, pagesRes] = await Promise.all([
        api.get('/settings/public'),
        api.get('/categories'),
        api.get('/brands'),
        api.get('/banners'),
        api.get('/sections?page=home'),
        api.get('/pages'),
      ]);
      const nextSettings = settingsRes.settings || {};
      setSettings(nextSettings);
      applyThemeFromSettings(nextSettings);
      setCategories(catRes.categories || []);
      setBrands(brandRes.brands || []);
      setBanners(bannerRes.banners || []);
      setHomeSections(sectionsRes.sections || []);
      setCmsPages(pagesRes.pages || []);
    } catch (err) {
      console.error('Store bootstrap error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        brands,
        banners,
        homeSections,
        cmsPages,
        loading,
        refreshStore: loadStoreData,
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
