import { useCartStore } from '../store/cartStore';

/**
 * Wrapper pour useCartStore qui fournit une interface compatible avec useCart
 */
export const useCart = () => {
  const store = useCartStore();
  
  return {
    // Propriétés compatibles
    items: store.panier?.items || [],
    totalItems: store.getTotalItems(),
    subtotal: store.panier?.sous_total || 0,
    deliveryFee: 0, // À calculer selon la logique métier
    total: (store.panier?.sous_total || 0) + 0, // subtotal + deliveryFee
    
    // Actions compatibles
    addItem: (product: any, quantity: number = 1) => {
      try {
        store.addItem(product, quantity);
        return true;
      } catch (error) {
        console.error('Erreur lors de l\'ajout au panier:', error);
        return false;
      }
    },
    
    removeItem: (productId: string) => {
      store.removeItem(productId);
    },
    
    updateQuantity: (productId: string, quantity: number) => {
      store.updateQuantity(productId, quantity);
    },
    
    decreaseQuantity: (productId: string) => {
      const currentQuantity = store.getItemCount(productId);
      if (currentQuantity > 1) {
        store.updateQuantity(productId, currentQuantity - 1);
      } else {
        store.removeItem(productId);
      }
    },
    
    getItemQuantity: (productId: string) => {
      return store.getItemCount(productId);
    },
    
    clearCart: () => {
      store.clearCart();
    },
    
    validateCart: () => {
      const items = store.panier?.items || [];
      const errors: string[] = [];
      
      if (items.length === 0) {
        errors.push('Votre panier est vide');
      }
      
      return {
        isValid: errors.length === 0,
        errors
      };
    }
  };
};
