import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Produit } from '../types';

interface CartItem {
  product: Produit;
  quantity: number;
  options?: {
    size?: string;
    color?: string;
    extras?: string[];
    notes?: string;
  };
  subtotal: number;
}

interface CartState {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  merchantId: string | null;
  loading: boolean;
  error: string | null;
}

const CART_STORAGE_KEY = '@cart_items';

export const useCart = () => {
  const [state, setState] = useState<CartState>({
    items: [],
    totalItems: 0,
    subtotal: 0,
    deliveryFee: 0,
    total: 0,
    merchantId: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    loadCartFromStorage();
  }, []);

  useEffect(() => {
    calculateTotals();
    saveCartToStorage();
  }, [state.items, state.deliveryFee]);

  const loadCartFromStorage = async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      const cartData = await AsyncStorage.getItem(CART_STORAGE_KEY);
      
      if (cartData) {
        const parsedCart = JSON.parse(cartData);
        setState(prev => ({
          ...prev,
          items: parsedCart.items || [],
          merchantId: parsedCart.merchantId || null,
          deliveryFee: parsedCart.deliveryFee || 0,
          loading: false,
        }));
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        error: 'Erreur lors du chargement du panier',
        loading: false,
      }));
    }
  };

  const saveCartToStorage = async () => {
    try {
      const cartData = {
        items: state.items,
        merchantId: state.merchantId,
        deliveryFee: state.deliveryFee,
      };
      await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartData));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du panier:', error);
    }
  };

  const calculateTotals = () => {
    const totalItems = state.items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = state.items.reduce((sum, item) => sum + item.subtotal, 0);
    const total = subtotal + state.deliveryFee;

    setState(prev => ({
      ...prev,
      totalItems,
      subtotal,
      total,
    }));
  };

  const addItem = (
    product: Produit,
    quantity: number = 1,
    options?: CartItem['options']
  ) => {
    // Vérifier si le produit vient du même restaurant
    if (state.merchantId && state.merchantId !== product.merchant_id) {
      setState(prev => ({
        ...prev,
        error: 'Vous ne pouvez commander que dans un seul restaurant à la fois',
      }));
      return false;
    }

    const price = product.prix_reduit || product.prix;
    const subtotal = price * quantity;

    // Vérifier si l'item existe déjà avec les mêmes options
    const existingItemIndex = state.items.findIndex(item =>
      item.product.id === product.id &&
      JSON.stringify(item.options) === JSON.stringify(options)
    );

    setState(prev => {
      let newItems;
      
      if (existingItemIndex >= 0) {
        // Mettre à jour la quantité de l'item existant
        newItems = [...prev.items];
        newItems[existingItemIndex] = {
          ...newItems[existingItemIndex],
          quantity: newItems[existingItemIndex].quantity + quantity,
          subtotal: newItems[existingItemIndex].subtotal + subtotal,
        };
      } else {
        // Ajouter un nouvel item
        const newItem: CartItem = {
          product,
          quantity,
          options,
          subtotal,
        };
        newItems = [...prev.items, newItem];
      }

      return {
        ...prev,
        items: newItems,
        merchantId: product.merchant_id,
        error: null,
      };
    });

    return true;
  };

  const removeItem = (productId: string, options?: CartItem['options']) => {
    setState(prev => {
      const newItems = prev.items.filter(item =>
        !(item.product.id === productId &&
          JSON.stringify(item.options) === JSON.stringify(options))
      );

      return {
        ...prev,
        items: newItems,
        merchantId: newItems.length > 0 ? prev.merchantId : null,
      };
    });
  };

  const updateQuantity = (
    productId: string,
    newQuantity: number,
    options?: CartItem['options']
  ) => {
    if (newQuantity <= 0) {
      removeItem(productId, options);
      return;
    }

    setState(prev => {
      const newItems = prev.items.map(item => {
        if (item.product.id === productId &&
            JSON.stringify(item.options) === JSON.stringify(options)) {
          const price = item.product.prix_reduit || item.product.prix;
          return {
            ...item,
            quantity: newQuantity,
            subtotal: price * newQuantity,
          };
        }
        return item;
      });

      return {
        ...prev,
        items: newItems,
      };
    });
  };

  const decreaseQuantity = (productId: string, options?: CartItem['options']) => {
    const currentQuantity = getItemQuantity(productId, options);
    if (currentQuantity > 1) {
      updateQuantity(productId, currentQuantity - 1, options);
    } else {
      removeItem(productId, options);
    }
  };

  const clearCart = async () => {
    setState(prev => ({
      ...prev,
      items: [],
      totalItems: 0,
      subtotal: 0,
      total: 0,
      merchantId: null,
      error: null,
    }));

    try {
      await AsyncStorage.removeItem(CART_STORAGE_KEY);
    } catch (error) {
      console.error('Erreur lors de la suppression du panier:', error);
    }
  };

  const setDeliveryFee = (fee: number) => {
    setState(prev => ({ ...prev, deliveryFee: fee }));
  };

  const getItemQuantity = (productId: string, options?: CartItem['options']): number => {
    const item = state.items.find(item =>
      item.product.id === productId &&
      JSON.stringify(item.options) === JSON.stringify(options)
    );
    return item ? item.quantity : 0;
  };

  const isProductInCart = (productId: string, options?: CartItem['options']): boolean => {
    return getItemQuantity(productId, options) > 0;
  };

  const canAddProduct = (product: Produit): boolean => {
    if (!state.merchantId) return true;
    return state.merchantId === product.merchant_id;
  };

  const getCartSummary = () => {
    return {
      itemCount: state.totalItems,
      subtotal: state.subtotal,
      deliveryFee: state.deliveryFee,
      total: state.total,
      merchantId: state.merchantId,
    };
  };

  const validateCart = (): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (state.items.length === 0) {
      errors.push('Votre panier est vide');
    }

    // Vérifier la disponibilité des produits
    const unavailableItems = state.items.filter(item => !item.product.is_disponible);
    if (unavailableItems.length > 0) {
      errors.push('Certains produits ne sont plus disponibles');
    }

    // Vérifier les quantités minimales/maximales si nécessaire
    const invalidQuantities = state.items.filter(item => 
      item.quantity < 1 || (item.product.quantite_max && item.quantity > item.product.quantite_max)
    );
    if (invalidQuantities.length > 0) {
      errors.push('Certaines quantités sont invalides');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  };

  const applyPromoCode = (promoCode: string): boolean => {
    // Logique pour appliquer un code promo
    // À implémenter selon les règles business
    console.log('Application du code promo:', promoCode);
    return false;
  };

  const estimateDeliveryTime = (): number => {
    if (!state.merchantId || state.items.length === 0) return 0;
    
    // Estimation basée sur le temps de préparation moyen
    const avgPrepTime = 30; // minutes par défaut
    const deliveryTime = 15; // temps de livraison estimé
    
    return avgPrepTime + deliveryTime;
  };

  return {
    ...state,
    addItem,
    removeItem,
    updateQuantity,
    decreaseQuantity,
    clearCart,
    setDeliveryFee,
    getItemQuantity,
    isProductInCart,
    canAddProduct,
    getCartSummary,
    validateCart,
    applyPromoCode,
    estimateDeliveryTime,
  };
};
