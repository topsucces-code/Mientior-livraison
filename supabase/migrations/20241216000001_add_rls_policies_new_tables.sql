-- Politiques RLS pour les nouvelles tables
-- Date: 2024-12-16
-- Description: Sécurisation des accès avec Row Level Security

-- Activer RLS sur toutes les nouvelles tables
ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tracking_realtime ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_notification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLITIQUES POUR USER_ADDRESSES
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres adresses
CREATE POLICY "Users can view their own addresses" ON user_addresses
    FOR SELECT USING (auth.uid() = user_id);

-- Les utilisateurs peuvent créer leurs propres adresses
CREATE POLICY "Users can create their own addresses" ON user_addresses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Les utilisateurs peuvent modifier leurs propres adresses
CREATE POLICY "Users can update their own addresses" ON user_addresses
    FOR UPDATE USING (auth.uid() = user_id);

-- Les utilisateurs peuvent supprimer leurs propres adresses
CREATE POLICY "Users can delete their own addresses" ON user_addresses
    FOR DELETE USING (auth.uid() = user_id);

-- Les livreurs peuvent voir les adresses des commandes qui leur sont assignées
CREATE POLICY "Drivers can view delivery addresses" ON user_addresses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            WHERE d.driver_id = auth.uid()
            AND o.delivery_address_id = user_addresses.id
        )
    );

-- =====================================================
-- POLITIQUES POUR NOTIFICATIONS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres notifications
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

-- Les utilisateurs peuvent marquer leurs notifications comme lues
CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Les utilisateurs peuvent supprimer leurs propres notifications
CREATE POLICY "Users can delete their own notifications" ON notifications
    FOR DELETE USING (auth.uid() = user_id);

-- Le système peut créer des notifications pour tous les utilisateurs
CREATE POLICY "System can create notifications" ON notifications
    FOR INSERT WITH CHECK (true);

-- =====================================================
-- POLITIQUES POUR PAYMENT_METHODS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres méthodes de paiement
CREATE POLICY "Users can view their own payment methods" ON payment_methods
    FOR SELECT USING (auth.uid() = user_id);

-- Les utilisateurs peuvent créer leurs propres méthodes de paiement
CREATE POLICY "Users can create their own payment methods" ON payment_methods
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Les utilisateurs peuvent modifier leurs propres méthodes de paiement
CREATE POLICY "Users can update their own payment methods" ON payment_methods
    FOR UPDATE USING (auth.uid() = user_id);

-- Les utilisateurs peuvent supprimer leurs propres méthodes de paiement
CREATE POLICY "Users can delete their own payment methods" ON payment_methods
    FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- POLITIQUES POUR DELIVERY_TRACKING_REALTIME
-- =====================================================

-- Les livreurs peuvent voir et créer des points de tracking pour leurs livraisons
CREATE POLICY "Drivers can manage their delivery tracking" ON delivery_tracking_realtime
    FOR ALL USING (auth.uid() = driver_id);

-- Les clients peuvent voir le tracking de leurs commandes
CREATE POLICY "Clients can view their order tracking" ON delivery_tracking_realtime
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM orders o
            WHERE o.id = delivery_tracking_realtime.order_id
            AND o.user_id = auth.uid()
        )
    );

-- Les commerçants peuvent voir le tracking des commandes de leur restaurant
CREATE POLICY "Merchants can view their orders tracking" ON delivery_tracking_realtime
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM orders o
            JOIN merchant_profiles mp ON o.merchant_id = mp.user_id
            WHERE o.id = delivery_tracking_realtime.order_id
            AND mp.user_id = auth.uid()
        )
    );

-- =====================================================
-- POLITIQUES POUR PUSH_NOTIFICATION_TOKENS
-- =====================================================

-- Les utilisateurs peuvent gérer leurs propres tokens
CREATE POLICY "Users can manage their own push tokens" ON push_notification_tokens
    FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- POLITIQUES POUR NOTIFICATION_PREFERENCES
-- =====================================================

-- Les utilisateurs peuvent gérer leurs propres préférences
CREATE POLICY "Users can manage their own notification preferences" ON notification_preferences
    FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- POLITIQUES POUR PAYMENT_TRANSACTIONS
-- =====================================================

-- Les utilisateurs peuvent voir les transactions de leurs paiements
CREATE POLICY "Users can view their payment transactions" ON payment_transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM payments p
            JOIN orders o ON p.order_id = o.id
            WHERE p.id = payment_transactions.payment_id
            AND o.user_id = auth.uid()
        )
    );

-- Les commerçants peuvent voir les transactions des paiements de leurs commandes
CREATE POLICY "Merchants can view their payment transactions" ON payment_transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM payments p
            JOIN orders o ON p.order_id = o.id
            JOIN merchant_profiles mp ON o.merchant_id = mp.user_id
            WHERE p.id = payment_transactions.payment_id
            AND mp.user_id = auth.uid()
        )
    );

-- Le système peut créer et modifier les transactions
CREATE POLICY "System can manage payment transactions" ON payment_transactions
    FOR ALL USING (true);

-- =====================================================
-- FONCTIONS UTILITAIRES POUR LES POLITIQUES
-- =====================================================

-- Fonction pour vérifier si un utilisateur est un livreur
CREATE OR REPLACE FUNCTION is_delivery_driver(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM users u
        WHERE u.id = user_uuid
        AND u.role = 'livreur'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si un utilisateur est un commerçant
CREATE OR REPLACE FUNCTION is_merchant(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM users u
        WHERE u.id = user_uuid
        AND u.role = 'marchand'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si un utilisateur est un client
CREATE OR REPLACE FUNCTION is_client(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM users u
        WHERE u.id = user_uuid
        AND u.role = 'client'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- POLITIQUES AVANCÉES BASÉES SUR LES RÔLES
-- =====================================================

-- Politique pour permettre aux livreurs de voir toutes les adresses des commandes actives
CREATE POLICY "Active drivers can view active delivery addresses" ON user_addresses
    FOR SELECT USING (
        is_delivery_driver(auth.uid()) AND
        EXISTS (
            SELECT 1 FROM orders o
            JOIN deliveries d ON o.id = d.order_id
            WHERE o.delivery_address_id = user_addresses.id
            AND d.status IN ('assigned', 'picked_up', 'on_way')
            AND d.driver_id = auth.uid()
        )
    );

-- Politique pour permettre aux commerçants de voir les adresses de livraison de leurs commandes
CREATE POLICY "Merchants can view their orders delivery addresses" ON user_addresses
    FOR SELECT USING (
        is_merchant(auth.uid()) AND
        EXISTS (
            SELECT 1 FROM orders o
            WHERE o.delivery_address_id = user_addresses.id
            AND o.merchant_id = auth.uid()
        )
    );

-- =====================================================
-- VUES POUR SIMPLIFIER LES REQUÊTES
-- =====================================================

-- Vue pour les notifications non lues avec compteur
CREATE OR REPLACE VIEW user_unread_notifications AS
SELECT 
    user_id,
    COUNT(*) as unread_count,
    MAX(created_at) as latest_notification
FROM notifications 
WHERE is_read = false
GROUP BY user_id;

-- Vue pour les adresses avec informations de géolocalisation
CREATE OR REPLACE VIEW user_addresses_with_location AS
SELECT 
    ua.*,
    ST_X(ua.coordinates) as longitude,
    ST_Y(ua.coordinates) as latitude
FROM user_addresses ua;

-- Vue pour le tracking en temps réel avec calculs de distance
CREATE OR REPLACE VIEW delivery_tracking_with_distance AS
SELECT 
    dtr.*,
    ST_X(dtr.current_location) as longitude,
    ST_Y(dtr.current_location) as latitude,
    o.delivery_address_id,
    ua.address as destination_address,
    ST_Distance(
        dtr.current_location::geography,
        ua.coordinates::geography
    ) / 1000 as distance_to_destination_calculated
FROM delivery_tracking_realtime dtr
JOIN orders o ON dtr.order_id = o.id
JOIN user_addresses ua ON o.delivery_address_id = ua.id;

-- Accorder les permissions sur les vues
GRANT SELECT ON user_unread_notifications TO authenticated;
GRANT SELECT ON user_addresses_with_location TO authenticated;
GRANT SELECT ON delivery_tracking_with_distance TO authenticated;

-- =====================================================
-- COMMENTAIRES POUR LA DOCUMENTATION
-- =====================================================

COMMENT ON POLICY "Users can view their own addresses" ON user_addresses IS 'Permet aux utilisateurs de voir leurs propres adresses sauvegardées';
COMMENT ON POLICY "Drivers can view delivery addresses" ON user_addresses IS 'Permet aux livreurs de voir les adresses des commandes qui leur sont assignées';
COMMENT ON POLICY "Users can view their own notifications" ON notifications IS 'Permet aux utilisateurs de voir leurs propres notifications';
COMMENT ON POLICY "System can create notifications" ON notifications IS 'Permet au système de créer des notifications pour tous les utilisateurs';
COMMENT ON POLICY "Users can view their own payment methods" ON payment_methods IS 'Permet aux utilisateurs de gérer leurs méthodes de paiement';
COMMENT ON POLICY "Drivers can manage their delivery tracking" ON delivery_tracking_realtime IS 'Permet aux livreurs de gérer le tracking de leurs livraisons';
COMMENT ON POLICY "Clients can view their order tracking" ON delivery_tracking_realtime IS 'Permet aux clients de suivre leurs commandes en temps réel';

COMMENT ON FUNCTION is_delivery_driver(UUID) IS 'Vérifie si un utilisateur est un livreur';
COMMENT ON FUNCTION is_merchant(UUID) IS 'Vérifie si un utilisateur est un commerçant';
COMMENT ON FUNCTION is_client(UUID) IS 'Vérifie si un utilisateur est un client';

COMMENT ON VIEW user_unread_notifications IS 'Vue pour compter les notifications non lues par utilisateur';
COMMENT ON VIEW user_addresses_with_location IS 'Vue pour les adresses avec coordonnées GPS extraites';
COMMENT ON VIEW delivery_tracking_with_distance IS 'Vue pour le tracking avec calculs de distance en temps réel';
