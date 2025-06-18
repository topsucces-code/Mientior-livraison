import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';

interface PaymentMethod {
  id: string;
  type: 'card' | 'mobile_money' | 'cash';
  name: string;
  icon: string;
  details?: string;
  isDefault: boolean;
}

interface OrderSummary {
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  discount: number;
  total: number;
}

const PaymentScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { orderData } = route.params as { orderData: any };

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('1');
  const [savePaymentMethod, setSavePaymentMethod] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [loading, setLoading] = useState(false);

  const paymentMethods: PaymentMethod[] = [
    {
      id: '1',
      type: 'mobile_money',
      name: 'Orange Money',
      icon: 'phone-portrait',
      details: '•••• •••• 1234',
      isDefault: true,
    },
    {
      id: '2',
      type: 'mobile_money',
      name: 'MTN Mobile Money',
      icon: 'phone-portrait',
      details: '•••• •••• 5678',
      isDefault: false,
    },
    {
      id: '3',
      type: 'card',
      name: 'Visa',
      icon: 'card',
      details: '•••• •••• •••• 1234',
      isDefault: false,
    },
    {
      id: '4',
      type: 'cash',
      name: 'Paiement à la livraison',
      icon: 'cash',
      isDefault: false,
    },
  ];

  const orderSummary: OrderSummary = {
    subtotal: orderData?.subtotal || 8000,
    deliveryFee: orderData?.deliveryFee || 1500,
    serviceFee: orderData?.serviceFee || 500,
    discount: promoApplied ? 1000 : 0,
    total: 0,
  };

  orderSummary.total = orderSummary.subtotal + orderSummary.deliveryFee + orderSummary.serviceFee - orderSummary.discount;

  const getPaymentMethodColor = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'mobile_money': return '#FF9800';
      case 'card': return '#2196F3';
      case 'cash': return '#4CAF50';
      default: return '#666';
    }
  };

  const applyPromoCode = () => {
    if (promoCode.toLowerCase() === 'promo50') {
      setPromoApplied(true);
      Alert.alert('Succès', 'Code promo appliqué ! Réduction de 1000 FCFA');
    } else {
      Alert.alert('Erreur', 'Code promo invalide');
    }
  };

  const removePromoCode = () => {
    setPromoApplied(false);
    setPromoCode('');
  };

  const processPayment = async () => {
    try {
      setLoading(true);
      
      // Simulation du traitement du paiement
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      Alert.alert(
        'Paiement réussi !',
        'Votre commande a été confirmée et sera bientôt préparée.',
        [
          {
            text: 'Suivre ma commande',
            onPress: () => {
              navigation.navigate('OrderTracking', { orderId: 'CMD-2024-001' });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Erreur de paiement:', error);
      Alert.alert('Erreur', 'Le paiement a échoué. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const renderPaymentMethod = (method: PaymentMethod) => (
    <TouchableOpacity
      key={method.id}
      style={[
        styles.paymentMethodCard,
        selectedPaymentMethod === method.id && styles.selectedPaymentMethod,
      ]}
      onPress={() => setSelectedPaymentMethod(method.id)}
    >
      <View style={styles.paymentMethodContent}>
        <View style={[styles.paymentMethodIcon, { backgroundColor: getPaymentMethodColor(method.type) + '20' }]}>
          <Ionicons name={method.icon as any} size={24} color={getPaymentMethodColor(method.type)} />
        </View>
        <View style={styles.paymentMethodInfo}>
          <Text style={styles.paymentMethodName}>{method.name}</Text>
          {method.details && (
            <Text style={styles.paymentMethodDetails}>{method.details}</Text>
          )}
          {method.isDefault && (
            <Text style={styles.defaultLabel}>Par défaut</Text>
          )}
        </View>
      </View>
      <View style={styles.radioButton}>
        {selectedPaymentMethod === method.id && (
          <View style={styles.radioButtonSelected} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paiement</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Order Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.sectionTitle}>Résumé de la commande</Text>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Sous-total</Text>
            <Text style={styles.summaryValue}>{orderSummary.subtotal.toLocaleString()} FCFA</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Frais de livraison</Text>
            <Text style={styles.summaryValue}>{orderSummary.deliveryFee.toLocaleString()} FCFA</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Frais de service</Text>
            <Text style={styles.summaryValue}>{orderSummary.serviceFee.toLocaleString()} FCFA</Text>
          </View>
          
          {promoApplied && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: '#4CAF50' }]}>Réduction</Text>
              <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>
                -{orderSummary.discount.toLocaleString()} FCFA
              </Text>
            </View>
          )}
          
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{orderSummary.total.toLocaleString()} FCFA</Text>
          </View>
        </View>

        {/* Promo Code */}
        <View style={styles.promoCard}>
          <Text style={styles.sectionTitle}>Code promo</Text>
          {!promoApplied ? (
            <View style={styles.promoInputContainer}>
              <TextInput
                style={styles.promoInput}
                value={promoCode}
                onChangeText={setPromoCode}
                placeholder="Entrez votre code promo"
                placeholderTextColor="#999"
              />
              <TouchableOpacity
                style={styles.promoButton}
                onPress={applyPromoCode}
                disabled={!promoCode.trim()}
              >
                <Text style={styles.promoButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.promoApplied}>
              <View style={styles.promoAppliedContent}>
                <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                <Text style={styles.promoAppliedText}>Code promo appliqué</Text>
              </View>
              <TouchableOpacity onPress={removePromoCode}>
                <Ionicons name="close" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Payment Methods */}
        <View style={styles.paymentMethodsCard}>
          <Text style={styles.sectionTitle}>Méthode de paiement</Text>
          {paymentMethods.map(renderPaymentMethod)}
        </View>

        {/* Save Payment Method */}
        <View style={styles.saveMethodCard}>
          <View style={styles.saveMethodContent}>
            <Text style={styles.saveMethodText}>Enregistrer cette méthode de paiement</Text>
            <Switch
              value={savePaymentMethod}
              onValueChange={setSavePaymentMethod}
              trackColor={{ false: '#E0E0E0', true: '#0DCAA8' }}
              thumbColor={savePaymentMethod ? '#fff' : '#fff'}
            />
          </View>
          <Text style={styles.saveMethodSubtext}>
            Pour des paiements plus rapides lors de vos prochaines commandes
          </Text>
        </View>
      </ScrollView>

      {/* Pay Button */}
      <View style={styles.payButtonContainer}>
        <TouchableOpacity
          style={[styles.payButton, loading && styles.payButtonDisabled]}
          onPress={processPayment}
          disabled={loading}
        >
          <Text style={styles.payButtonText}>
            {loading ? 'Traitement...' : `Payer ${orderSummary.total.toLocaleString()} FCFA`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#000',
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  promoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  promoInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#000',
    marginRight: 12,
  },
  promoButton: {
    backgroundColor: '#0DCAA8',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  promoButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  promoApplied: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 12,
    borderRadius: 12,
  },
  promoAppliedContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoAppliedText: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 8,
    fontWeight: '600',
  },
  paymentMethodsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  paymentMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 8,
  },
  selectedPaymentMethod: {
    borderColor: '#0DCAA8',
    backgroundColor: '#E8F5E8',
  },
  paymentMethodContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentMethodIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentMethodInfo: {
    flex: 1,
  },
  paymentMethodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  paymentMethodDetails: {
    fontSize: 12,
    color: '#666',
  },
  defaultLabel: {
    fontSize: 12,
    color: '#0DCAA8',
    fontWeight: '600',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0DCAA8',
  },
  saveMethodCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  saveMethodContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  saveMethodText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
  saveMethodSubtext: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  payButtonContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  payButton: {
    backgroundColor: '#0DCAA8',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  payButtonDisabled: {
    backgroundColor: '#B0B0B0',
  },
  payButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default PaymentScreen;
