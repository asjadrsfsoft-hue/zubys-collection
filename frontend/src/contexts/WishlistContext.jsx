import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);
const LOCAL_KEY = 'zubys_guest_wishlist';

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (user) {
      setLoading(true);
      try {
        const data = await api.get('/wishlist');
        setItems(data.items || []);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    } else {
      try {
        const stored = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
        setItems(Array.isArray(stored) ? stored : []);
      } catch {
        setItems([]);
      }
    }
  }, [user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isWishlisted = useCallback((productId) => items.some((i) => i.id === productId), [items]);

  const toggleWishlist = async (product) => {
    if (!product?.id) return;
    if (user) {
      try {
        const res = await api.post('/wishlist/toggle', { productId: product.id });
        showToast(res.message, res.added ? 'success' : 'info');
        await loadWishlist();
      } catch (err) {
        showToast(err.message || 'Could not update wishlist', 'error');
      }
    } else {
      const exists = items.some((i) => i.id === product.id);
      const next = exists ? items.filter((i) => i.id !== product.id) : [product, ...items];
      setItems(next);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', exists ? 'info' : 'success');
    }
  };

  return (
    <WishlistContext.Provider value={{ items, loading, isWishlisted, toggleWishlist, refreshWishlist: loadWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
