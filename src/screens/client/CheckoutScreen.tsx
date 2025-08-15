import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';
import { useCart } from '../../hooks/useCartWrapper';
import { useAuthStore } from '../../store/authStore';
import { useOrdersQuery } from '../../hooks/useOrdersQuery';
import { useAddresses } from '../../hooks/useUserAddressesQuery';
import { ActivityIndicator } from 'react-native';

// Types pour le checkout
interface DeliveryAddress {
  id: string;
  label: string;
  address: string;
  details?: string;
  is_default: boolean;
}

interface PaymentMethod {
  id: string;
  type: 'orange_money' | 'mtn_money' | 'wave' | 'cash';
  name: string;
  icon: string;
  details?: string;
  isDefault: boolean;
}

interface DeliveryOption {
  id: string;
  name: string;
  description: string;
  estimatedTime: string;
  price: number;
  icon: string;
}

export const CheckoutScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuthStore();
  const {
    items,
    subtotal,
    deliveryFee: cartDeliveryFee,
    total: cartTotal,
    clearCart,
  } = useCart();
  const { createOrder, creatingOrder, createError } = useOrdersQuery();
  const { addresses: deliveryAddresses, loading: loadingAddresses, error: addressesError } = useAddresses();


  // États du checkout
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('1');
  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<string>('1');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);

  // Utiliser l'état de création de commande du hook
  const isProcessing = creatingOrder;

  useEffect(() => {
    if (deliveryAddresses && deliveryAddresses.length > 0) {
      const defaultAddress = deliveryAddresses.find(a => a.is_default) || deliveryAddresses[0];
      if (defaultAddress) {
        setSelectedAddress(defaultAddress.id);
      }
    }
  }, [deliveryAddresses]);

  // Méthodes de paiement africaines
  const paymentMethods: PaymentMethod[] = [
    {
      id: '1',
      type: 'orange_money',
      name: 'Orange Money',
      icon: 'phone-portrait-outline',
      details: '•••• •••• 1234',
      isDefault: true,
    },
    {
      id: '2',
      type: 'mtn_money',
      name: 'MTN Mobile Money',
      icon: 'phone-portrait-outline',
      details: '•••• •••• 5678',
      isDefault: false,
    },
    {
      id: '3',
      type: 'wave',
      name: 'Wave',
      icon: 'card-outline',
      details: '•••• •••• 9012',
      isDefault: false,
    },
    {
      id: '4',
      type: 'cash',
      name: 'Paiement à la livraison',
      icon: 'cash-outline',
      isDefault: false,
    },
  ];

  // Options de livraison
  const deliveryOptions: DeliveryOption[] = [
    {
      id: '1',
      name: 'Livraison standard',
      description: 'Livraison normale',
      estimatedTime: '30-45 min',
      price: 1500,
      icon: 'bicycle-outline',
    },
    {
      id: '2',
      name: 'Livraison express',
      description: 'Livraison rapide',
      estimatedTime: '15-25 min',
      price: 2500,
      icon: 'flash-outline',
    },
  ];

  // Calculs des prix
  const selectedDeliveryPrice = deliveryOptions.find(opt => opt.id === selectedDeliveryOption)?.price || 1500;
  const serviceFee = Math.round(subtotal * 0.05); // 5% de frais de service
  const totalBeforeDiscount = subtotal + selectedDeliveryPrice + serviceFee;
  const finalTotal = totalBeforeDiscount - promoDiscount;

  // Gestion du code promo
  const applyPromoCode = () => {
    if (promoCode.toLowerCase() === 'bienvenue10') {
      const discount = Math.round(subtotal * 0.1); // 10% de réduction
      setPromoDiscount(discount);
      Alert.alert('Code promo appliqué !', `Réduction de ${discount} FCFA`);
    } else {
      Alert.alert('Code promo invalide', 'Veuillez vérifier votre code promo.');
    }
  };

  // Traitement de la commande
  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      Alert.alert('Erreur', 'Votre panier est vide');
      return;
    }

    if (!user) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour passer commande.');
      return;
    }

    try {
      // Préparer les données de la commande
      const orderItems = items.map(item => ({
        productId: item.produit?.id || item.product?.id || 'unknown',
        productName: item.produit?.nom || item.product?.nom || 'Produit',
        quantity: item.quantite || item.quantity || 1,
        unitPrice: item.produit?.prix || item.product?.prix || 0,
        specialInstructions: item.notes || '',
      }));

      // Obtenir l'ID du marchand depuis le premier item
      const merchantId = items[0]?.produit?.merchant_id || items[0]?.product?.merchant_id || 'default-merchant';

      // Créer la commande via le hook
      const result = await createOrder({
        userId: user.id,
        merchantId: merchantId,
        items: orderItems,
        deliveryAddressId: selectedAddress,
        paymentMethod: paymentMethods.find(p => p.id === selectedPaymentMethod)?.name || 'Orange Money',
        subtotal,
        deliveryFee: selectedDeliveryPrice,
        serviceFee,
        promoDiscount,
        total: finalTotal,
        specialInstructions,
        promoCode: promoCode || undefined,
      });

      console.log('✅ Order created successfully:', result.orderId);

      // Vider le panier après commande réussie
      clearCart();

      // Navigation vers le suivi de commande
      Alert.alert(
        'Commande confirmée !',
        'Votre commande a été passée avec succès. Vous pouvez suivre son statut.',
        [
          {
            text: 'Suivre ma commande',
            onPress: () => {
              navigation.navigate('OrderTracking', { orderId: result.orderId });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Erreur lors de la commande:', error);
      const errorMessage = createError || 'Une erreur est survenue. Veuillez réessayer.';
      Alert.alert('Erreur', errorMessage);
    }
  };

  // Rendu des adresses
  const renderAddressOption = (address: DeliveryAddress) => (
    <TouchableOpacity
      key={address.id}
      style={[
        styles.optionCard,
        selectedAddress === address.id && styles.selectedOption,
      ]}
      onPress={() => setSelectedAddress(address.id)}
    >
      <View style={styles.optionContent}>
        <View style={styles.optionHeader}>
          <Ionicons name="location-outline" size={20} color="#0DCAA8" />
          <Text style={styles.optionTitle}>{address.label}</Text>
          {address.is_default && (
            <View style={styles.defaultBadge}>
              <Text style={styles.defaultBadgeText}>Par défaut</Text>
            </View>
          )}
        </View>
        <Text style={styles.optionDescription}>{address.address}</Text>
        {address.details && (
          <Text style={styles.optionSubtext}>{address.details}</Text>
        )}
      </View>
      <View style={styles.radioButton}>
        {selectedAddress === address.id && (
          <View style={styles.radioButtonSelected} />
        )}
      </View>
    </TouchableOpacity>
  );

  // Rendu des méthodes de paiement
  const renderPaymentMethod = (method: PaymentMethod) => (
    <TouchableOpacity
      key={method.id}
      style={[
        styles.optionCard,
        selectedPaymentMethod === method.id && styles.selectedOption,
      ]}
      onPress={() => setSelectedPaymentMethod(method.id)}
    >
      <View style={styles.optionContent}>
        <View style={styles.optionHeader}>
          <Ionicons name={method.icon as any} size={20} color="#0DCAA8" />
          <Text style={styles.optionTitle}>{method.name}</Text>
          {method.isDefault && (
            <View style={styles.defaultBadge}>
              <Text style={styles.defaultBadgeText}>Par défaut</Text>
            </View>
          )}
        </View>
        {method.details && (
          <Text style={styles.optionDescription}>{method.details}</Text>
        )}
      </View>
      <View style={styles.radioButton}>
        {selectedPaymentMethod === method.id && (
          <View style={styles.radioButtonSelected} />
        )}
      </View>
    </TouchableOpacity>
  );

  // Rendu des options de livraison
  const renderDeliveryOption = (option: DeliveryOption) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.optionCard,
        selectedDeliveryOption === option.id && styles.selectedOption,
      ]}
      onPress={() => setSelectedDeliveryOption(option.id)}
    >
      <View style={styles.optionContent}>
        <View style={styles.optionHeader}>
          <Ionicons name={option.icon as any} size={20} color="#0DCAA8" />
          <Text style={styles.optionTitle}>{option.name}</Text>
          <Text style={styles.optionPrice}>{option.price} FCFA</Text>
        </View>
        <Text style={styles.optionDescription}>{option.description}</Text>
        <Text style={styles.optionSubtext}>Temps estimé: {option.estimatedTime}</Text>
      </View>
      <View style={styles.radioButton}>
        {selectedDeliveryOption === option.id && (
          <View style={styles.radioButtonSelected} />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={theme.colors.white} barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Finaliser la commande</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Adresse de livraison */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Adresse de livraison</Text>
          {loadingAddresses ? (
            <ActivityIndicator size="large" color={theme.colors.primary[500]} />
          ) : addressesError ? (
            <Text style={styles.errorText}>{addressesError}</Text>
          ) : (
            deliveryAddresses.map(renderAddressOption)
          )}
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddAddress', { from: 'Checkout' })}
          >
            <Ionicons name="add-outline" size={20} color="#0DCAA8" />
            <Text style={styles.addButtonText}>Ajouter une nouvelle adresse</Text>
          </TouchableOpacity>
        </View>

        {/* Options de livraison */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Options de livraison</Text>
          {deliveryOptions.map(renderDeliveryOption)}
        </View>

        {/* Méthode de paiement */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Méthode de paiement</Text>
          {paymentMethods.map(renderPaymentMethod)}
        </View>

        {/* Code promo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Code promo</Text>
          <View style={styles.promoContainer}>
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
          {promoDiscount > 0 && (
            <View style={styles.promoApplied}>
              <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
              <Text style={styles.promoAppliedText}>
                Code appliqué ! Réduction de {promoDiscount} FCFA
              </Text>
            </View>
          )}
        </View>

        {/* Instructions spéciales */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions spéciales</Text>
          <TextInput
            style={styles.instructionsInput}
            value={specialInstructions}
            onChangeText={setSpecialInstructions}
            placeholder="Instructions pour le livreur (optionnel)"
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Résumé de la commande */}
        <View style={styles.summarySection}>
          <Text style={styles.sectionTitle}>Résumé de la commande</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Sous-total ({items.length} articles)</Text>
              <Text style={styles.summaryValue}>{subtotal} FCFA</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Frais de livraison</Text>
              <Text style={styles.summaryValue}>{selectedDeliveryPrice} FCFA</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Frais de service</Text>
              <Text style={styles.summaryValue}>{serviceFee} FCFA</Text>
            </View>
            {promoDiscount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: '#4CAF50' }]}>Réduction</Text>
                <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>-{promoDiscount} FCFA</Text>
              </View>
            )}
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{finalTotal} FCFA</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bouton de commande */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.orderButton, isProcessing && styles.orderButtonDisabled]}
          onPress={handlePlaceOrder}
          disabled={isProcessing}
        >
          <Text style={styles.orderButtonText}>
            {isProcessing ? 'Traitement...' : `Passer la commande • ${finalTotal} FCFA`}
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
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
    marginTop: 50, // Status bar spacing
  },
  errorText: {
    color: theme.colors.error,
    textAlign: 'center',
    marginVertical: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.background.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text.primary,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text.primary,
    marginBottom: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedOption: {
    borderColor: '#0DCAA8',
    backgroundColor: '#E8F5E8',
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text.primary,
    marginLeft: 8,
    flex: 1,
  },
  optionPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0DCAA8',
  },
  optionDescription: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    marginLeft: 28,
    marginBottom: 2,
  },
  optionSubtext: {
    fontSize: 12,
    color: theme.colors.text.secondary,
    marginLeft: 28,
  },
  defaultBadge: {
    backgroundColor: '#0DCAA8',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  defaultBadgeText: {
    fontSize: 10,
    color: theme.colors.white,
    fontWeight: '600',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  radioButtonSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0DCAA8',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0DCAA8',
    borderStyle: 'dashed',
  },
  addButtonText: {
    fontSize: 14,
    color: '#0DCAA8',
    fontWeight: '600',
    marginLeft: 8,
  },
  promoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  promoInput: {
    flex: 1,
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: theme.colors.text.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    marginRight: 12,
  },
  promoButton: {
    backgroundColor: '#0DCAA8',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  promoButtonText: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  promoApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 8,
    borderRadius: 8,
  },
  promoAppliedText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
    fontWeight: '500',
  },
  instructionsInput: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: theme.colors.text.primary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    minHeight: 80,
  },
  summarySection: {
    marginBottom: 100, // Space for footer button
  },
  summaryCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: theme.colors.text.secondary,
  },
  summaryValue: {
    fontSize: 14,
    color: theme.colors.text.primary,
    fontWeight: '500',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text.primary,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: theme.colors.white,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  orderButton: {
    backgroundColor: '#0DCAA8',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 56, // WCAG 2.1 AA touch target
  },
  orderButtonDisabled: {
    backgroundColor: theme.colors.text.secondary,
  },
  orderButtonText: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default CheckoutScreen;
