import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Panier, PanierItem, Produit, Etablissement } from '../types';

interface CartState {
  panier: Panier | null;
  
  // Actions
  addItem: (produit: Produit, quantite?: number, notes?: string, modifications?: string[]) => void;
  removeItem: (produitId: string) => void;
  updateQuantity: (produitId: string, quantite: number) => void;
  updateNotes: (produitId: string, notes: string) => void;
  clearCart: () => void;
  setEtablissement: (etablissement: Etablissement) => void;
  calculateTotal: () => void;
  
  // Getters
  getTotalItems: () => number;
  getItemCount: (produitId: string) => number;
  canAddProduct: (produit: Produit) => boolean;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      panier: null,

      addItem: (produit: Produit, quantite: number = 1, notes?: string, modifications?: string[]) => {
        const { panier } = get();
        
        // Vérifier si on peut ajouter ce produit
        if (!get().canAddProduct(produit)) {
          throw new Error('Ce produit provient d\'un autre établissement. Videz d\'abord votre panier.');
        }

        // Si le panier est vide, l'initialiser
        if (!panier) {
          const nouveauPanier: Panier = {
            etablissement_id: produit.etablissement_id,
            items: [{
              produit,
              quantite,
              notes,
              modifications
            }],
            sous_total: produit.prix * quantite,
            devise: produit.devise
          };
          
          set({ panier: nouveauPanier });
          return;
        }

        // Vérifier si le produit existe déjà dans le panier
        const existingItemIndex = panier.items.findIndex(
          item => item.produit.id === produit.id
        );

        let newItems: PanierItem[];
        
        if (existingItemIndex >= 0) {
          // Mettre à jour l'item existant
          newItems = [...panier.items];
          newItems[existingItemIndex] = {
            ...newItems[existingItemIndex],
            quantite: newItems[existingItemIndex].quantite + quantite,
            notes: notes || newItems[existingItemIndex].notes,
            modifications: modifications || newItems[existingItemIndex].modifications
          };
        } else {
          // Ajouter un nouvel item
          newItems = [...panier.items, {
            produit,
            quantite,
            notes,
            modifications
          }];
        }

        // Calculer le nouveau sous-total
        const nouveauSousTotal = newItems.reduce(
          (total, item) => total + (item.produit.prix * item.quantite),
          0
        );

        set({
          panier: {
            ...panier,
            items: newItems,
            sous_total: nouveauSousTotal
          }
        });
      },

      removeItem: (produitId: string) => {
        const { panier } = get();
        if (!panier) return;

        const newItems = panier.items.filter(item => item.produit.id !== produitId);
        
        if (newItems.length === 0) {
          set({ panier: null });
          return;
        }

        const nouveauSousTotal = newItems.reduce(
          (total, item) => total + (item.produit.prix * item.quantite),
          0
        );

        set({
          panier: {
            ...panier,
            items: newItems,
            sous_total: nouveauSousTotal
          }
        });
      },

      updateQuantity: (produitId: string, quantite: number) => {
        const { panier } = get();
        if (!panier) return;

        if (quantite <= 0) {
          get().removeItem(produitId);
          return;
        }

        const newItems = panier.items.map(item => 
          item.produit.id === produitId 
            ? { ...item, quantite }
            : item
        );

        const nouveauSousTotal = newItems.reduce(
          (total, item) => total + (item.produit.prix * item.quantite),
          0
        );

        set({
          panier: {
            ...panier,
            items: newItems,
            sous_total: nouveauSousTotal
          }
        });
      },

      updateNotes: (produitId: string, notes: string) => {
        const { panier } = get();
        if (!panier) return;

        const newItems = panier.items.map(item =>
          item.produit.id === produitId
            ? { ...item, notes }
            : item
        );

        set({
          panier: {
            ...panier,
            items: newItems
          }
        });
      },

      clearCart: () => {
        set({ panier: null });
      },

      setEtablissement: (etablissement: Etablissement) => {
        const { panier } = get();
        
        if (panier && panier.etablissement_id !== etablissement.id) {
          // Si le panier contient des items d'un autre établissement, le vider
          set({ panier: null });
        }
        
        set({
          panier: {
            etablissement_id: etablissement.id,
            etablissement,
            items: panier?.items || [],
            sous_total: panier?.sous_total || 0,
            devise: panier?.devise || 'XOF'
          }
        });
      },

      calculateTotal: () => {
        const { panier } = get();
        if (!panier) return;

        const sousTotal = panier.items.reduce(
          (total, item) => total + (item.produit.prix * item.quantite),
          0
        );

        set({
          panier: {
            ...panier,
            sous_total: sousTotal
          }
        });
      },

      getTotalItems: () => {
        const { panier } = get();
        if (!panier) return 0;
        
        return panier.items.reduce((total, item) => total + item.quantite, 0);
      },

      getItemCount: (produitId: string) => {
        const { panier } = get();
        if (!panier) return 0;
        
        const item = panier.items.find(item => item.produit.id === produitId);
        return item ? item.quantite : 0;
      },

      canAddProduct: (produit: Produit) => {
        const { panier } = get();
        
        // Si le panier est vide, on peut ajouter n'importe quel produit
        if (!panier || panier.items.length === 0) return true;
        
        // Si le produit est du même établissement, on peut l'ajouter
        return panier.etablissement_id === produit.etablissement_id;
      },
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        panier: state.panier,
      }),
    }
  )
); 