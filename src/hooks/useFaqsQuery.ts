import { useQuery, useMutation } from '@tanstack/react-query';
import { faqService, FAQ, FeedbackData } from '../services/faqService';
import { useAuthStore } from '../store/authStore';

// Query keys pour la FAQ
export const faqQueryKeys = {
  all: ['faqs'] as const,
  lists: () => [...faqQueryKeys.all, 'list'] as const,
};

/**
 * Hook pour récupérer toutes les questions de la FAQ
 */
export const useFaqsQuery = () => {
  const faqsQuery = useQuery<FAQ[], Error>({
    queryKey: faqQueryKeys.lists(),
    queryFn: () => faqService.getFaqs(),
    staleTime: 60 * 60 * 1000, // 1 hour (FAQ content doesn't change often)
    gcTime: 24 * 60 * 60 * 1000, // 24 hours
    retry: 2,
    meta: {
      errorMessage: 'Erreur lors du chargement de la FAQ'
    }
  });

  return {
    faqs: faqsQuery.data || [],
    loading: faqsQuery.isLoading,
    error: faqsQuery.error?.message || null,
    refresh: faqsQuery.refetch,
    isStale: faqsQuery.isStale,
  };
};

/**
 * Hook pour soumettre un feedback
 */
export const useSubmitFeedbackMutation = () => {
  const { user } = useAuthStore();

  const mutation = useMutation<
    { success: boolean; error?: string },
    Error,
    string
  >({
    mutationFn: async (message: string) => {
      const feedbackData: FeedbackData = {
        message,
        userId: user?.id,
        contact_email: user?.email,
      };
      return faqService.submitFeedback(feedbackData);
    },
  });

  return {
    submitFeedback: mutation.mutate,
    submitFeedbackAsync: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error?.message || null,
  };
};
