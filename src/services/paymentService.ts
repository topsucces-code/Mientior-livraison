import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PaymentMethod {
  id: string;
  user_id: string;
  method_type: 'card' | 'mobile_money' | 'cash' | 'bank_transfer';
  provider: string; // 'Orange Money', 'MTN Mobile Money', 'Visa', etc.
  name: string;
  details: any; // Détails spécifiques (numéro masqué, etc.)
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentMethodData {
  method_type: 'card' | 'mobile_money' | 'cash' | 'bank_transfer';
  provider: string;
  name: string;
  details: any;
  is_default?: boolean;
}

export interface PaymentTransaction {
  id: string;
  payment_id: string;
  transaction_id: string;
  provider: string;
  provider_transaction_id?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  amount: number;
  currency: string;
  fees: number;
  provider_response?: any;
  webhook_data?: any;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  payment_method_id: string;
  order_id: string;
  description?: string;
  service_type: string; // Ajouté pour la tarification dynamique
  zone: string;         // Ajouté pour la tarification dynamique
}

export interface PaymentResult {
  success: boolean;
  transaction_id?: string;
  provider_transaction_id?: string;
  error_message?: string;
  requires_confirmation?: boolean;
  confirmation_url?: string;
}

const PAYMENT_METHODS_CACHE_KEY = 'payment_methods_cache';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

class PaymentService {
  private readonly ORANGE_MONEY_API_URL = process.env.EXPO_PUBLIC_ORANGE_MONEY_API_URL || 'https://api.orange.com/orange-money-webpay/dev/v1';
  private readonly MTN_MOMO_API_URL = process.env.EXPO_PUBLIC_MTN_MOMO_API_URL || 'https://sandbox.momodeveloper.mtn.com';
  private readonly ORANGE_MONEY_API_KEY = process.env.EXPO_PUBLIC_ORANGE_MONEY_API_KEY;
  private readonly MTN_MOMO_API_KEY = process.env.EXPO_PUBLIC_MTN_MOMO_API_KEY;

  /**
   * Récupère les méthodes de paiement d'un utilisateur
   */
  async getUserPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    try {
      console.log('💳 Fetching payment methods for user:', userId);

      if (!supabase) {
        return this.getCachedPaymentMethods(userId);
      }

      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching payment methods:', error);
        return this.getCachedPaymentMethods(userId);
      }

      const paymentMethods = data || [];
      
      // Cache les méthodes de paiement
      await this.cachePaymentMethods(userId, paymentMethods);
      
      console.log(`✅ ${paymentMethods.length} payment methods fetched for user ${userId}`);
      return paymentMethods;

    } catch (error) {
      console.error('❌ Error in getUserPaymentMethods:', error);
      return this.getCachedPaymentMethods(userId);
    }
  }

  /**
   * Crée une nouvelle méthode de paiement
   */
  async createPaymentMethod(userId: string, methodData: CreatePaymentMethodData): Promise<PaymentMethod> {
    try {
      console.log('💳 Creating payment method for user:', userId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { data, error } = await supabase
        .from('payment_methods')
        .insert([{
          user_id: userId,
          method_type: methodData.method_type,
          provider: methodData.provider,
          name: methodData.name,
          details: methodData.details,
          is_default: methodData.is_default || false,
          is_active: true,
        }])
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating payment method:', error);
        throw new Error(`Erreur lors de la création: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ Payment method created successfully:', data.id);
      return data;

    } catch (error) {
      console.error('❌ Error in createPaymentMethod:', error);
      throw error;
    }
  }

  /**
   * Traite un paiement
   */
  async processPayment(paymentRequest: PaymentRequest): Promise<PaymentResult> {
    try {
      console.log('💳 Processing payment:', paymentRequest);

      // Récupérer la méthode de paiement
      const { data: paymentMethod, error: methodError } = await supabase!
        .from('payment_methods')
        .select('*')
        .eq('id', paymentRequest.payment_method_id)
        .single();

      if (methodError || !paymentMethod) {
        throw new Error('Méthode de paiement introuvable');
      }

      // Calculer la commission dynamique
      const currentHour = new Date().getHours();
      const commission = this.calculateDynamicCommission(
        paymentRequest.amount,
        paymentRequest.service_type,
        paymentRequest.zone,
        currentHour
      );

      // Créer l'enregistrement de paiement avec commission
      const { data: payment, error: paymentError } = await supabase!
        .from('payments')
        .insert([{
          order_id: paymentRequest.order_id,
          amount: paymentRequest.amount,
          currency: paymentRequest.currency,
          payment_method: paymentMethod.provider,
          status: 'pending',
          commission_rate: commission.rate,
          commission_amount: commission.amount,
          commission_details: commission.factors,
        }])
        .select()
        .single();

      if (paymentError) {
        throw new Error(`Erreur lors de la création du paiement: ${paymentError.message}`);
      }

      // Ajouter la commission au montant facturé
      const totalAmount = paymentRequest.amount + commission.amount;

      // Mettre à jour la requête de paiement avec le montant total
      const updatedPaymentRequest = {
        ...paymentRequest,
        amount: totalAmount
      };

      // Traiter selon le provider avec le nouveau montant
      let result: PaymentResult;
      
      switch (paymentMethod.provider) {
        case 'Orange Money':
          result = await this.processOrangeMoneyPayment(payment.id, updatedPaymentRequest, paymentMethod);
          break;
        case 'MTN Mobile Money':
          result = await this.processMTNMoMoPayment(payment.id, updatedPaymentRequest, paymentMethod);
          break;
        case 'Cash':
          result = await this.processCashPayment(payment.id, updatedPaymentRequest);
          break;
        default:
          throw new Error(`Provider non supporté: ${paymentMethod.provider}`);
      }

      // Mettre à jour le statut du paiement
      await supabase!
        .from('payments')
        .update({
          status: result.success ? 'completed' : 'failed',
          transaction_id: result.transaction_id,
        })
        .eq('id', payment.id);

      return result;

    } catch (error) {
      console.error('❌ Error processing payment:', error);
      return {
        success: false,
        error_message: error instanceof Error ? error.message : 'Erreur de paiement inconnue',
      };
    }
  }

  /**
   * Traite un paiement Orange Money
   */
  /**
   * Calcule la commission dynamique basée sur divers facteurs
   */
  private calculateDynamicCommission(
    amount: number,
    serviceType: string,
    zone: string,
    hour: number
  ): { rate: number; amount: number; factors: any } {
    // Taux de base selon le type de service
    let baseRate = 0.15; // 15% par défaut
    
    if (serviceType === 'food') baseRate = 0.20;     // Nourriture: 20%
    if (serviceType === 'parcel') baseRate = 0.18;   // Colis: 18%
    if (serviceType === 'pharmacy') baseRate = 0.12; // Pharmacie: 12%

    // Surcharge horaire (17h-20h)
    const isPeakHour = hour >= 17 && hour < 20;
    const hourSurcharge = isPeakHour ? 0.03 : 0;

    // Surcharge géographique
    let zoneSurcharge = 0;
    if (zone === 'downtown') zoneSurcharge = 0.02;
    if (zone === 'remote') zoneSurcharge = 0.05;

    // Calcul du taux final (max 25% comme spécifié)
    const finalRate = Math.min(baseRate + hourSurcharge + zoneSurcharge, 0.25);
    const commissionAmount = amount * finalRate;

    return {
      rate: finalRate,
      amount: commissionAmount,
      factors: {
        base_rate: baseRate,
        hour_surcharge: hourSurcharge,
        zone_surcharge: zoneSurcharge,
        is_peak_hour: isPeakHour,
        service_type: serviceType
      }
    };
  }

  private async processOrangeMoneyPayment(
    paymentId: string,
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): Promise<PaymentResult> {
    try {
      if (!this.ORANGE_MONEY_API_KEY) {
        throw new Error('Clé API Orange Money non configurée');
      }

      const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulation d'appel API Orange Money
      const apiResponse = await fetch(`${this.ORANGE_MONEY_API_URL}/webpayment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.ORANGE_MONEY_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merchant_key: 'your_merchant_key',
          currency: request.currency,
          order_id: request.order_id,
          amount: request.amount,
          return_url: 'https://yourapp.com/payment/return',
          cancel_url: 'https://yourapp.com/payment/cancel',
          notif_url: 'https://yourapp.com/payment/webhook',
          lang: 'fr',
          reference: transactionId,
        }),
      });

      if (!apiResponse.ok) {
        throw new Error('Erreur API Orange Money');
      }

      const responseData = await apiResponse.json();

      // Enregistrer la transaction
      await this.createPaymentTransaction(paymentId, {
        transaction_id: transactionId,
        provider: 'Orange Money',
        status: 'pending',
        amount: request.amount,
        currency: request.currency,
        provider_response: responseData,
      });

      // En mode sandbox/développement, simuler un succès
      if (process.env.NODE_ENV === 'development') {
        setTimeout(async () => {
          await this.updateTransactionStatus(transactionId, 'completed');
        }, 3000);

        return {
          success: true,
          transaction_id: transactionId,
          provider_transaction_id: responseData.payment_token || 'OM_' + transactionId,
        };
      }

      return {
        success: true,
        transaction_id: transactionId,
        provider_transaction_id: responseData.payment_token,
        requires_confirmation: true,
        confirmation_url: responseData.payment_url,
      };

    } catch (error) {
      console.error('❌ Orange Money payment error:', error);
      return {
        success: false,
        error_message: error instanceof Error ? error.message : 'Erreur Orange Money',
      };
    }
  }

  /**
   * Traite un paiement MTN Mobile Money
   */
  private async processMTNMoMoPayment(
    paymentId: string,
    request: PaymentRequest,
    paymentMethod: PaymentMethod
  ): Promise<PaymentResult> {
    try {
      if (!this.MTN_MOMO_API_KEY) {
        throw new Error('Clé API MTN MoMo non configurée');
      }

      const transactionId = `MTN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Simulation d'appel API MTN MoMo
      const apiResponse = await fetch(`${this.MTN_MOMO_API_URL}/collection/v1_0/requesttopay`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.MTN_MOMO_API_KEY}`,
          'X-Reference-Id': transactionId,
          'X-Target-Environment': 'sandbox',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: request.amount.toString(),
          currency: request.currency,
          externalId: request.order_id,
          payer: {
            partyIdType: 'MSISDN',
            partyId: paymentMethod.details.phone_number,
          },
          payerMessage: request.description || 'Paiement commande',
          payeeNote: `Commande ${request.order_id}`,
        }),
      });

      if (!apiResponse.ok) {
        throw new Error('Erreur API MTN MoMo');
      }

      // Enregistrer la transaction
      await this.createPaymentTransaction(paymentId, {
        transaction_id: transactionId,
        provider: 'MTN Mobile Money',
        status: 'pending',
        amount: request.amount,
        currency: request.currency,
        provider_response: { reference_id: transactionId },
      });

      // En mode sandbox/développement, simuler un succès
      if (process.env.NODE_ENV === 'development') {
        setTimeout(async () => {
          await this.updateTransactionStatus(transactionId, 'completed');
        }, 5000);
      }

      return {
        success: true,
        transaction_id: transactionId,
        provider_transaction_id: transactionId,
      };

    } catch (error) {
      console.error('❌ MTN MoMo payment error:', error);
      return {
        success: false,
        error_message: error instanceof Error ? error.message : 'Erreur MTN MoMo',
      };
    }
  }

  /**
   * Traite un paiement en espèces
   */
  private async processCashPayment(paymentId: string, request: PaymentRequest): Promise<PaymentResult> {
    const transactionId = `CASH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Enregistrer la transaction
    await this.createPaymentTransaction(paymentId, {
      transaction_id: transactionId,
      provider: 'Cash',
      status: 'pending',
      amount: request.amount,
      currency: request.currency,
    });

    return {
      success: true,
      transaction_id: transactionId,
      provider_transaction_id: transactionId,
    };
  }

  /**
   * Crée une transaction de paiement
   */
  private async createPaymentTransaction(paymentId: string, transactionData: any): Promise<void> {
    try {
      await supabase!
        .from('payment_transactions')
        .insert([{
          payment_id: paymentId,
          ...transactionData,
        }]);
    } catch (error) {
      console.error('❌ Error creating payment transaction:', error);
    }
  }

  /**
   * Met à jour le statut d'une transaction
   */
  private async updateTransactionStatus(transactionId: string, status: string): Promise<void> {
    try {
      await supabase!
        .from('payment_transactions')
        .update({
          status,
          completed_at: status === 'completed' ? new Date().toISOString() : null,
        })
        .eq('transaction_id', transactionId);
    } catch (error) {
      console.error('❌ Error updating transaction status:', error);
    }
  }

  /**
   * Cache les méthodes de paiement
   */
  private async cachePaymentMethods(userId: string, methods: PaymentMethod[]): Promise<void> {
    try {
      const cacheData = {
        methods,
        timestamp: Date.now(),
        userId,
      };
      await AsyncStorage.setItem(`${PAYMENT_METHODS_CACHE_KEY}_${userId}`, JSON.stringify(cacheData));
    } catch (error) {
      console.warn('⚠️ Failed to cache payment methods:', error);
    }
  }

  /**
   * Récupère les méthodes de paiement depuis le cache
   */
  private async getCachedPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    try {
      const cached = await AsyncStorage.getItem(`${PAYMENT_METHODS_CACHE_KEY}_${userId}`);
      if (!cached) return this.getMockPaymentMethods(userId);

      const cacheData = JSON.parse(cached);
      const isExpired = Date.now() - cacheData.timestamp > CACHE_DURATION;
      
      if (isExpired || cacheData.userId !== userId) {
        await AsyncStorage.removeItem(`${PAYMENT_METHODS_CACHE_KEY}_${userId}`);
        return this.getMockPaymentMethods(userId);
      }

      console.log(`💳 Using cached payment methods for user ${userId}`);
      return cacheData.methods || [];
    } catch (error) {
      console.warn('⚠️ Failed to get cached payment methods:', error);
      return this.getMockPaymentMethods(userId);
    }
  }

  /**
   * Invalide le cache
   */
  private async invalidateCache(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${PAYMENT_METHODS_CACHE_KEY}_${userId}`);
    } catch (error) {
      console.warn('⚠️ Failed to invalidate payment methods cache:', error);
    }
  }

  /**
   * Données mock pour le développement
   */
  private getMockPaymentMethods(userId: string): PaymentMethod[] {
    return [
      {
        id: 'mock-1',
        user_id: userId,
        method_type: 'mobile_money',
        provider: 'Orange Money',
        name: 'Orange Money',
        details: { masked_number: '•••• •••• 1234' },
        is_default: true,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'mock-2',
        user_id: userId,
        method_type: 'mobile_money',
        provider: 'MTN Mobile Money',
        name: 'MTN Mobile Money',
        details: { masked_number: '•••• •••• 5678' },
        is_default: false,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }
}

export const paymentService = new PaymentService();
