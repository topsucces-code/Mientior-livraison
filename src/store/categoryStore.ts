import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category } from '../types/category';

interface CategoryState {
  // Current selection state
  selectedCategory: Category | null;
  lastSelectedCategoryId: string | null;
  
  // Filter preferences
  filterPreferences: {
    showOnlyOpen: boolean;
    showOnlyVerified: boolean;
    sortBy: 'name' | 'popularity' | 'rating' | 'distance';
    sortOrder: 'asc' | 'desc';
  };
  
  // Recent categories for quick access
  recentCategories: Category[];
  
  // Actions
  selectCategory: (category: Category) => void;
  clearSelection: () => void;
  addToRecent: (category: Category) => void;
  updateFilterPreferences: (preferences: Partial<CategoryState['filterPreferences']>) => void;
  resetFilters: () => void;
  
  // Getters
  isSelected: (categoryId: string) => boolean;
  getSelectedCategoryId: () => string | null;
  getFilteredCategories: (categories: Category[]) => Category[];
}

const DEFAULT_FILTER_PREFERENCES = {
  showOnlyOpen: true,
  showOnlyVerified: true,
  sortBy: 'name' as const,
  sortOrder: 'asc' as const,
};

export const useCategoryStore = create<CategoryState>()(
  persist(
    (set, get) => ({
      // Initial state
      selectedCategory: null,
      lastSelectedCategoryId: null,
      filterPreferences: DEFAULT_FILTER_PREFERENCES,
      recentCategories: [],

      // Actions
      selectCategory: (category: Category) => {
        console.log('📂 CategoryStore: Selecting category', category.name);
        set({ 
          selectedCategory: category,
          lastSelectedCategoryId: category.id 
        });
        
        // Add to recent categories
        get().addToRecent(category);
      },

      clearSelection: () => {
        console.log('📂 CategoryStore: Clearing category selection');
        set({ 
          selectedCategory: null,
          lastSelectedCategoryId: null 
        });
      },

      addToRecent: (category: Category) => {
        const { recentCategories } = get();
        
        // Remove if already exists
        const filtered = recentCategories.filter(cat => cat.id !== category.id);
        
        // Add to beginning and limit to 5 recent categories
        const updated = [category, ...filtered].slice(0, 5);
        
        set({ recentCategories: updated });
        console.log('📂 CategoryStore: Added to recent categories', category.name);
      },

      updateFilterPreferences: (preferences) => {
        console.log('📂 CategoryStore: Updating filter preferences', preferences);
        set(state => ({
          filterPreferences: { ...state.filterPreferences, ...preferences }
        }));
      },

      resetFilters: () => {
        console.log('📂 CategoryStore: Resetting filters to default');
        set({ filterPreferences: DEFAULT_FILTER_PREFERENCES });
      },

      // Getters
      isSelected: (categoryId: string) => {
        const { selectedCategory } = get();
        return selectedCategory?.id === categoryId;
      },

      getSelectedCategoryId: () => {
        const { selectedCategory } = get();
        return selectedCategory?.id || null;
      },

      getFilteredCategories: (categories: Category[]) => {
        const { filterPreferences } = get();
        
        let filtered = [...categories];
        
        // Apply sorting
        filtered.sort((a, b) => {
          let comparison = 0;
          
          switch (filterPreferences.sortBy) {
            case 'name':
              comparison = a.name.localeCompare(b.name);
              break;
            case 'popularity':
              comparison = (a.sort_order || 0) - (b.sort_order || 0);
              break;
            default:
              comparison = a.name.localeCompare(b.name);
          }
          
          return filterPreferences.sortOrder === 'desc' ? -comparison : comparison;
        });
        
        return filtered;
      },
    }),
    {
      name: 'category-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        selectedCategory: state.selectedCategory,
        lastSelectedCategoryId: state.lastSelectedCategoryId,
        filterPreferences: state.filterPreferences,
        recentCategories: state.recentCategories,
      }),
    }
  )
);
