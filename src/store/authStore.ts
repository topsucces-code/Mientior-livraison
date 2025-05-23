import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';
import { authService, supabase } from '../services/supabase';

interface AuthState {
  user: User | null;
  session: any;
  loading: boolean;
  isAuthenticated: boolean;
  
  // Actions
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  setUser: (user: User | null) => void;
  setSession: (session: any) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      loading: true,
      isAuthenticated: false,

      signIn: async (email: string, password: string) => {
        try {
          set({ loading: true });
          
          const { session } = await authService.signIn(email, password);
          const user = await authService.getCurrentUser();
          
          set({
            user,
            session,
            isAuthenticated: !!user,
            loading: false,
          });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      signUp: async (email: string, password: string, userData: Partial<User>) => {
        try {
          set({ loading: true });
          
          await authService.signUp(email, password, userData);
          
          // Après l'inscription, l'utilisateur doit vérifier son email
          set({ loading: false });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      signOut: async () => {
        try {
          set({ loading: true });
          
          await authService.signOut();
          
          set({
            user: null,
            session: null,
            isAuthenticated: false,
            loading: false,
          });
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      updateProfile: async (updates: Partial<User>) => {
        // Try block removed as the catch was useless and only re-threw the error.
        // Errors will now propagate naturally.
        const { user } = get();
        if (!user) throw new Error('Utilisateur non connecté');

        const updatedUser = await authService.updateProfile(user.id, updates);
        
        set({ user: updatedUser });
      },

      setUser: (user: User | null) => {
        set({ 
          user, 
          isAuthenticated: !!user 
        });
      },

      setSession: (session: any) => {
        set({ session });
      },

      setLoading: (loading: boolean) => {
        set({ loading });
      },

      initialize: async () => {
        try {
          set({ loading: true });

          // Vérifier la session existante
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session) {
            const user = await authService.getCurrentUser();
            set({
              user,
              session,
              isAuthenticated: !!user,
            });
          }
          
          // Écouter les changements d'authentification
          supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session) {
              const user = await authService.getCurrentUser();
              set({
                user,
                session,
                isAuthenticated: !!user,
              });
            } else if (event === 'SIGNED_OUT') {
              set({
                user: null,
                session: null,
                isAuthenticated: false,
              });
            }
          });
          
        } catch (error) {
          console.error('Erreur lors de l\'initialisation:', error);
        } finally {
          set({ loading: false });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
); 