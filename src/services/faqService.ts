import { supabase } from './supabase';

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: 'orders' | 'delivery' | 'payment' | 'account' | 'general';
  created_at: string;
}

export interface FeedbackData {
    message: string;
    userId?: string;
    contact_email?: string;
}

class FaqService {
  /**
   * Récupère toutes les questions de la FAQ depuis la base de données
   */
  async getFaqs(): Promise<FAQ[]> {
    try {
      console.log('❓ Fetching FAQs from database...');

      if (!supabase) {
        console.error('❌ Supabase not available');
        return this.getMockFaqs(); // Fallback to mock data
      }

      const { data, error } = await supabase
        .from('faqs')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('❌ Error fetching FAQs:', error);
        throw new Error(`Erreur lors de la récupération de la FAQ: ${error.message}`);
      }

      console.log(`✅ ${data.length} FAQs fetched successfully`);
      return data as FAQ[];

    } catch (error) {
      console.error('❌ Error in getFaqs:', error);
      // En cas d'erreur réseau ou autre, retourner les données mock
      return this.getMockFaqs();
    }
  }

  /**
   * Soumet un message de feedback à la base de données
   */
  async submitFeedback(feedbackData: FeedbackData): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('✉️ Submitting feedback...');

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { error } = await supabase
        .from('feedback')
        .insert([
          {
            message: feedbackData.message,
            user_id: feedbackData.userId,
            contact_email: feedbackData.contact_email,
          }
        ]);

      if (error) {
        console.error('❌ Error submitting feedback:', error);
        throw new Error(`Erreur lors de l'envoi du feedback: ${error.message}`);
      }

      console.log('✅ Feedback submitted successfully');
      return { success: true };

    } catch (error) {
      console.error('❌ Error in submitFeedback:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Données mock pour le développement et le mode offline
   */
  private getMockFaqs(): FAQ[] {
    console.log('❓ Using mock FAQs');
    return [
      {
        id: '1',
        category: 'orders',
        question: 'Comment passer une commande ?',
        answer: 'Pour passer une commande, parcourez nos restaurants, ajoutez des articles à votre panier, puis cliquez sur "Commander". Suivez les étapes pour choisir votre adresse de livraison et votre méthode de paiement.',
        created_at: new Date().toISOString(),
      },
      {
        id: '2',
        category: 'delivery',
        question: 'Combien de temps prend la livraison ?',
        answer: 'Le temps de livraison varie entre 30 et 60 minutes selon votre localisation et la charge du restaurant. Vous pouvez suivre votre commande en temps réel dans l\'application.',
        created_at: new Date().toISOString(),
      },
      {
        id: '3',
        category: 'payment',
        question: 'Quels moyens de paiement acceptez-vous ?',
        answer: 'Nous acceptons Orange Money, MTN Mobile Money, Wave et le paiement à la livraison. Tous les paiements sont sécurisés et protégés.',
        created_at: new Date().toISOString(),
      },
      {
        id: '4',
        category: 'account',
        question: 'Comment créer un compte ?',
        answer: 'Téléchargez l\'application, cliquez sur "S\'inscrire", entrez votre numéro de téléphone et suivez les instructions. Vous recevrez un code de vérification par SMS.',
        created_at: new Date().toISOString(),
      },
    ];
  }
}

export const faqService = new FaqService();
