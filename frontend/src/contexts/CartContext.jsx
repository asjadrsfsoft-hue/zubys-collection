import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  shippingCost: 0,
  freeShippingThreshold: 5000,
  grandTotal: 0,
  coupon: null,
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      const data = await api.get('/cart');
      setCart(data.cart || EMPTY_CART);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart, user?.id]);

  const addToCart = async (productId, variantId = null, quantity = 1, openDrawer = true) => {
    setLoading(true);
    try {
      const data = await api.post('/cart/items', { productId, variantId, quantity });
      setCart(data.cart);
      showToast('Added to your shopping bag');
      if (openDrawer) setDrawerOpen(true);
      return true;
    } catch (err) {
      showToast(err.message || 'Could not add item to bag', 'error');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const buyNow = async (productId, variantId = null, quantity = 1) => {
    setLoading(true);
    try {
      const data = await api.post('/cart/items', { productId, variantId, quantity });
      setCart(data.cart);
      setDrawerOpen(false);
      return true;
    } catch (err) {
      showToast(err.message || 'Could not proceed to checkout', 'error');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const updateItemQuantity = async (itemId, quantity) => {
    setLoading(true);
    try {
      const data = await api.put(`/cart/items/${itemId}`, { quantity });
      setCart(data.cart);
    } catch (err) {
      showToast(err.message || 'Could not update quantity', 'error');
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId) => {
    setLoading(true);
    try {
      const data = await api.delete(`/cart/items/${itemId}`);
      setCart(data.cart);
      showToast('Removed from bag', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove item', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyCoupon = async (code) => {
    const data = await api.post('/cart/coupon', { code });
    setCart(data.cart);
    showToast(data.message || 'Coupon applied');
    return data.cart;
  };

  const removeCoupon = async () => {
    const data = await api.delete('/cart/coupon');
    setCart(data.cart);
    showToast('Coupon removed', 'info');
  };

  const clearCart = async () => {
    const data = await api.delete('/cart');
    setCart(data.cart || EMPTY_CART);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        fetchCart,
        addToCart,
        buyNow,
        updateItemQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
