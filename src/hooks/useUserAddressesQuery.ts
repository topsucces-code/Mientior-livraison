import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { 
  userAddressService, 
  UserAddress, 
  CreateAddressData, 
  UpdateAddressData 
} from '../services/userAddressService';

// Query keys pour les adresses
export const addressQueryKeys = {
  all: ['addresses'] as const,
  lists: () => [...addressQueryKeys.all, 'list'] as const,
  list: (userId: string) => [...addressQueryKeys.lists(), userId] as const,
  details: () => [...addressQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...addressQueryKeys.details(), id] as const,
  default: (userId: string) => [...addressQueryKeys.all, 'default', userId] as const,
};

/**
 * Hook pour récupérer les adresses d'un utilisateur
 */
export const useUserAddressesQuery = (userId?: string) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;
  const queryClient = useQueryClient();

  const addressesQuery = useQuery({
    queryKey: addressQueryKeys.list(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return userAddressService.getUserAddresses(finalUserId);
    },
    enabled: !!finalUserId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  const refresh = async () => {
    return addressesQuery.refetch();
  };

  const invalidateAddresses = () => {
    queryClient.invalidateQueries({ queryKey: addressQueryKeys.list(finalUserId || '') });
  };

  return {
    addresses: addressesQuery.data || [],
    loading: addressesQuery.isLoading,
    error: addressesQuery.error?.message || null,
    refreshing: addressesQuery.isFetching && !addressesQuery.isLoading,
    refresh,
    invalidateAddresses,
    isStale: addressesQuery.isStale,
    dataUpdatedAt: addressesQuery.dataUpdatedAt,
  };
};

/**
 * Hook pour récupérer l'adresse par défaut
 */
export const useDefaultAddressQuery = (userId?: string) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;

  const defaultAddressQuery = useQuery({
    queryKey: addressQueryKeys.default(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return userAddressService.getDefaultAddress(finalUserId);
    },
    enabled: !!finalUserId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  return {
    defaultAddress: defaultAddressQuery.data,
    loading: defaultAddressQuery.isLoading,
    error: defaultAddressQuery.error?.message || null,
    refresh: defaultAddressQuery.refetch,
  };
};

/**
 * Hook pour créer une nouvelle adresse
 */
export const useCreateAddressMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addressData: CreateAddressData) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return userAddressService.createAddress(user.id, addressData);
    },
    onSuccess: (newAddress) => {
      // Invalider et refetch les adresses
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.list(user?.id || '') });
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.default(user?.id || '') });
      
      // Ajouter optimistiquement la nouvelle adresse au cache
      queryClient.setQueryData<UserAddress[]>(
        addressQueryKeys.list(user?.id || ''),
        (oldAddresses) => {
          if (!oldAddresses) return [newAddress];
          return [newAddress, ...oldAddresses];
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error creating address:', error);
    },
  });
};

/**
 * Hook pour mettre à jour une adresse
 */
export const useUpdateAddressMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updateData: UpdateAddressData) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return userAddressService.updateAddress(user.id, updateData);
    },
    onSuccess: (updatedAddress) => {
      // Invalider et refetch les adresses
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.list(user?.id || '') });
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.default(user?.id || '') });
      
      // Mettre à jour optimistiquement l'adresse dans le cache
      queryClient.setQueryData<UserAddress[]>(
        addressQueryKeys.list(user?.id || ''),
        (oldAddresses) => {
          if (!oldAddresses) return [updatedAddress];
          return oldAddresses.map(addr => 
            addr.id === updatedAddress.id ? updatedAddress : addr
          );
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error updating address:', error);
    },
  });
};

/**
 * Hook pour supprimer une adresse
 */
export const useDeleteAddressMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addressId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return userAddressService.deleteAddress(user.id, addressId);
    },
    onSuccess: (_, deletedAddressId) => {
      // Invalider et refetch les adresses
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.list(user?.id || '') });
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.default(user?.id || '') });
      
      // Supprimer optimistiquement l'adresse du cache
      queryClient.setQueryData<UserAddress[]>(
        addressQueryKeys.list(user?.id || ''),
        (oldAddresses) => {
          if (!oldAddresses) return [];
          return oldAddresses.filter(addr => addr.id !== deletedAddressId);
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error deleting address:', error);
    },
  });
};

/**
 * Hook pour définir une adresse par défaut
 */
export const useSetDefaultAddressMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addressId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return userAddressService.setDefaultAddress(user.id, addressId);
    },
    onSuccess: (_, addressId) => {
      // Invalider et refetch les adresses
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.list(user?.id || '') });
      queryClient.invalidateQueries({ queryKey: addressQueryKeys.default(user?.id || '') });
      
      // Mettre à jour optimistiquement les adresses dans le cache
      queryClient.setQueryData<UserAddress[]>(
        addressQueryKeys.list(user?.id || ''),
        (oldAddresses) => {
          if (!oldAddresses) return [];
          return oldAddresses.map(addr => ({
            ...addr,
            is_default: addr.id === addressId,
          }));
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error setting default address:', error);
    },
  });
};

/**
 * Hook combiné pour toutes les opérations d'adresses
 */
export const useAddresses = (userId?: string) => {
  const addressesQuery = useUserAddressesQuery(userId);
  const defaultAddressQuery = useDefaultAddressQuery(userId);
  const createMutation = useCreateAddressMutation();
  const updateMutation = useUpdateAddressMutation();
  const deleteMutation = useDeleteAddressMutation();
  const setDefaultMutation = useSetDefaultAddressMutation();

  const createAddress = async (addressData: CreateAddressData) => {
    return createMutation.mutateAsync(addressData);
  };

  const updateAddress = async (updateData: UpdateAddressData) => {
    return updateMutation.mutateAsync(updateData);
  };

  const deleteAddress = async (addressId: string) => {
    return deleteMutation.mutateAsync(addressId);
  };

  const setDefaultAddress = async (addressId: string) => {
    return setDefaultMutation.mutateAsync(addressId);
  };

  const getAddressById = (addressId: string): UserAddress | undefined => {
    return addressesQuery.addresses.find(addr => addr.id === addressId);
  };

  const getAddressesByType = (type: 'home' | 'work' | 'other'): UserAddress[] => {
    return addressesQuery.addresses.filter(addr => addr.address_type === type);
  };

  return {
    // Data
    addresses: addressesQuery.addresses,
    defaultAddress: defaultAddressQuery.defaultAddress,
    
    // Loading states
    loading: addressesQuery.loading || defaultAddressQuery.loading,
    refreshing: addressesQuery.refreshing,
    
    // Error states
    error: addressesQuery.error || defaultAddressQuery.error,
    
    // Mutation states
    creating: createMutation.isPending,
    updating: updateMutation.isPending,
    deleting: deleteMutation.isPending,
    settingDefault: setDefaultMutation.isPending,
    
    // Actions
    refresh: addressesQuery.refresh,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    
    // Utilities
    getAddressById,
    getAddressesByType,
    
    // Query info
    isStale: addressesQuery.isStale,
    dataUpdatedAt: addressesQuery.dataUpdatedAt,
  };
};
