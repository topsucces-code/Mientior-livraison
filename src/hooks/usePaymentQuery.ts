import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { 
  paymentService, 
  PaymentMethod, 
  CreatePaymentMethodData,
  PaymentRequest,
  PaymentResult 
} from '../services/paymentService';

// Query keys pour les paiements
export const paymentQueryKeys = {
  all: ['payments'] as const,
  methods: () => [...paymentQueryKeys.all, 'methods'] as const,
  userMethods: (userId: string) => [...paymentQueryKeys.methods(), userId] as const,
  transactions: () => [...paymentQueryKeys.all, 'transactions'] as const,
  userTransactions: (userId: string) => [...paymentQueryKeys.transactions(), userId] as const,
};

/**
 * Hook pour récupérer les méthodes de paiement d'un utilisateur
 */
export const usePaymentMethodsQuery = (userId?: string) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;
  const queryClient = useQueryClient();

  const paymentMethodsQuery = useQuery({
    queryKey: paymentQueryKeys.userMethods(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return paymentService.getUserPaymentMethods(finalUserId);
    },
    enabled: !!finalUserId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
  });

  const refresh = async () => {
    return paymentMethodsQuery.refetch();
  };

  const invalidatePaymentMethods = () => {
    queryClient.invalidateQueries({ queryKey: paymentQueryKeys.userMethods(finalUserId || '') });
  };

  return {
    paymentMethods: paymentMethodsQuery.data || [],
    loading: paymentMethodsQuery.isLoading,
    error: paymentMethodsQuery.error?.message || null,
    refreshing: paymentMethodsQuery.isFetching && !paymentMethodsQuery.isLoading,
    refresh,
    invalidatePaymentMethods,
    isStale: paymentMethodsQuery.isStale,
    dataUpdatedAt: paymentMethodsQuery.dataUpdatedAt,
  };
};

/**
 * Hook pour créer une nouvelle méthode de paiement
 */
export const useCreatePaymentMethodMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (methodData: CreatePaymentMethodData) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return paymentService.createPaymentMethod(user.id, methodData);
    },
    onSuccess: (newMethod) => {
      // Invalider et refetch les méthodes de paiement
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.userMethods(user?.id || '') });
      
      // Ajouter optimistiquement la nouvelle méthode au cache
      queryClient.setQueryData<PaymentMethod[]>(
        paymentQueryKeys.userMethods(user?.id || ''),
        (oldMethods) => {
          if (!oldMethods) return [newMethod];
          return [newMethod, ...oldMethods];
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error creating payment method:', error);
    },
  });
};

/**
 * Hook pour traiter un paiement
 */
export const useProcessPaymentMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (paymentRequest: PaymentRequest): Promise<PaymentResult> => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      // Ajouter les informations contextuelles nécessaires pour la tarification dynamique
      const enhancedRequest: PaymentRequest = {
        ...paymentRequest,
        service_type: paymentRequest.service_type || 'food', // Valeur par défaut
        zone: paymentRequest.zone || 'default' // Valeur par défaut
      };
      return paymentService.processPayment(enhancedRequest);
    },
    onSuccess: (result, paymentRequest) => {
      // Invalider les queries liées aux transactions si nécessaire
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: paymentQueryKeys.userTransactions(user?.id || '') });
        
        // Optionnel: invalider les commandes pour refléter le nouveau statut de paiement
        queryClient.invalidateQueries({ queryKey: ['orders'] });
      }
    },
    onError: (error) => {
      console.error('❌ Error processing payment:', error);
    },
  });
};

/**
 * Hook pour supprimer une méthode de paiement
 */
export const useDeletePaymentMethodMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (methodId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      // Note: Cette fonction devrait être ajoutée au paymentService
      throw new Error('Delete payment method not implemented yet');
    },
    onSuccess: (_, deletedMethodId) => {
      // Invalider et refetch les méthodes de paiement
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.userMethods(user?.id || '') });
      
      // Supprimer optimistiquement la méthode du cache
      queryClient.setQueryData<PaymentMethod[]>(
        paymentQueryKeys.userMethods(user?.id || ''),
        (oldMethods) => {
          if (!oldMethods) return [];
          return oldMethods.filter(method => method.id !== deletedMethodId);
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error deleting payment method:', error);
    },
  });
};

/**
 * Hook pour définir une méthode de paiement par défaut
 */
export const useSetDefaultPaymentMethodMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (methodId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      // Note: Cette fonction devrait être ajoutée au paymentService
      throw new Error('Set default payment method not implemented yet');
    },
    onSuccess: (_, methodId) => {
      // Invalider et refetch les méthodes de paiement
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.userMethods(user?.id || '') });
      
      // Mettre à jour optimistiquement les méthodes dans le cache
      queryClient.setQueryData<PaymentMethod[]>(
        paymentQueryKeys.userMethods(user?.id || ''),
        (oldMethods) => {
          if (!oldMethods) return [];
          return oldMethods.map(method => ({
            ...method,
            is_default: method.id === methodId,
          }));
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error setting default payment method:', error);
    },
  });
};

/**
 * Hook pour valider un code promo
 */
export const useValidatePromoCodeMutation = () => {
  return useMutation({
    mutationFn: async (promoCode: string): Promise<{ valid: boolean; discount: number; message: string }> => {
      // Simulation de validation de code promo
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const validCodes = {
        'PROMO50': { discount: 1000, message: 'Réduction de 1000 FCFA appliquée' },
        'WELCOME20': { discount: 500, message: 'Réduction de bienvenue de 500 FCFA' },
        'STUDENT': { discount: 750, message: 'Réduction étudiant de 750 FCFA' },
      };
      
      const upperCode = promoCode.toUpperCase();
      if (validCodes[upperCode as keyof typeof validCodes]) {
        const codeData = validCodes[upperCode as keyof typeof validCodes];
        return {
          valid: true,
          discount: codeData.discount,
          message: codeData.message,
        };
      }
      
      return {
        valid: false,
        discount: 0,
        message: 'Code promo invalide ou expiré',
      };
    },
    onError: (error) => {
      console.error('❌ Error validating promo code:', error);
    },
  });
};

/**
 * Hook combiné pour toutes les opérations de paiement
 */
export const usePayments = (userId?: string) => {
  const paymentMethodsQuery = usePaymentMethodsQuery(userId);
  const createMethodMutation = useCreatePaymentMethodMutation();
  const processPaymentMutation = useProcessPaymentMutation();
  const deleteMethodMutation = useDeletePaymentMethodMutation();
  const setDefaultMethodMutation = useSetDefaultPaymentMethodMutation();
  const validatePromoMutation = useValidatePromoCodeMutation();

  const createPaymentMethod = async (methodData: CreatePaymentMethodData) => {
    return createMethodMutation.mutateAsync(methodData);
  };

  const processPayment = async (paymentRequest: PaymentRequest) => {
    // Récupérer les détails nécessaires pour la commission dynamique
    // Si non fournis, utiliser les valeurs par défaut
    const serviceType = paymentRequest.service_type || 'food';
    const zone = paymentRequest.zone || 'downtown';

    return processPaymentMutation.mutateAsync({
      ...paymentRequest,
      service_type: serviceType,
      zone: zone
    });
  };

  const deletePaymentMethod = async (methodId: string) => {
    return deleteMethodMutation.mutateAsync(methodId);
  };

  const setDefaultPaymentMethod = async (methodId: string) => {
    return setDefaultMethodMutation.mutateAsync(methodId);
  };

  const validatePromoCode = async (promoCode: string) => {
    return validatePromoMutation.mutateAsync(promoCode);
  };

  const getPaymentMethodById = (methodId: string): PaymentMethod | undefined => {
    return paymentMethodsQuery.paymentMethods.find(method => method.id === methodId);
  };

  const getDefaultPaymentMethod = (): PaymentMethod | undefined => {
    return paymentMethodsQuery.paymentMethods.find(method => method.is_default);
  };

  const getPaymentMethodsByType = (type: PaymentMethod['method_type']): PaymentMethod[] => {
    return paymentMethodsQuery.paymentMethods.filter(method => method.method_type === type);
  };

  const getMobileMoneyMethods = (): PaymentMethod[] => {
    return getPaymentMethodsByType('mobile_money');
  };

  const getCardMethods = (): PaymentMethod[] => {
    return getPaymentMethodsByType('card');
  };

  return {
    // Data
    paymentMethods: paymentMethodsQuery.paymentMethods,
    defaultPaymentMethod: getDefaultPaymentMethod(),
    
    // Loading states
    loading: paymentMethodsQuery.loading,
    refreshing: paymentMethodsQuery.refreshing,
    
    // Error states
    error: paymentMethodsQuery.error,
    
    // Mutation states
    creatingMethod: createMethodMutation.isPending,
    processingPayment: processPaymentMutation.isPending,
    deletingMethod: deleteMethodMutation.isPending,
    settingDefault: setDefaultMethodMutation.isPending,
    validatingPromo: validatePromoMutation.isPending,
    
    // Mutation results
    paymentResult: processPaymentMutation.data,
    promoValidation: validatePromoMutation.data,
    
    // Actions
    refresh: paymentMethodsQuery.refresh,
    createPaymentMethod,
    processPayment,
    deletePaymentMethod,
    setDefaultPaymentMethod,
    validatePromoCode,
    
    // Utilities
    getPaymentMethodById,
    getDefaultPaymentMethod,
    getPaymentMethodsByType,
    getMobileMoneyMethods,
    getCardMethods,
    
    // Query info
    isStale: paymentMethodsQuery.isStale,
    dataUpdatedAt: paymentMethodsQuery.dataUpdatedAt,
  };
};
