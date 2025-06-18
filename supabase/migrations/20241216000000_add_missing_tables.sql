-- Migration pour ajouter les tables manquantes pour les nouvelles fonctionnalités
-- Date: 2024-12-16
-- Description: Tables pour notifications, adresses utilisateur, méthodes de paiement, tracking temps réel

-- Table pour les adresses utilisateur (extension de la table addresses existante)
CREATE TABLE IF NOT EXISTS user_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label VARCHAR(100) NOT NULL, -- 'Domicile', 'Bureau', 'Chez Maman', etc.
    address TEXT NOT NULL,
    details TEXT, -- Informations supplémentaires (étage, code, point de repère)
    coordinates GEOMETRY(POINT, 4326), -- Coordonnées GPS
    address_type VARCHAR(20) NOT NULL DEFAULT 'other' CHECK (address_type IN ('home', 'work', 'other')),
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour les adresses utilisateur
CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id ON user_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_user_addresses_default ON user_addresses(user_id, is_default) WHERE is_default = true;
CREATE INDEX IF NOT EXISTS idx_user_addresses_coordinates ON user_addresses USING GIST(coordinates);

-- Table pour les notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('order', 'promotion', 'delivery', 'system', 'payment')),
    is_read BOOLEAN NOT NULL DEFAULT false,
    data JSONB, -- Données supplémentaires (orderId, restaurantId, etc.)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ
);

-- Index pour les notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Table pour les méthodes de paiement
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    method_type VARCHAR(50) NOT NULL CHECK (method_type IN ('card', 'mobile_money', 'cash', 'bank_transfer')),
    provider VARCHAR(100), -- 'Orange Money', 'MTN Mobile Money', 'Visa', etc.
    name VARCHAR(100) NOT NULL, -- Nom affiché à l'utilisateur
    details JSONB, -- Détails spécifiques (numéro masqué, etc.)
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour les méthodes de paiement
CREATE INDEX IF NOT EXISTS idx_payment_methods_user_id ON payment_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_default ON payment_methods(user_id, is_default) WHERE is_default = true;
CREATE INDEX IF NOT EXISTS idx_payment_methods_active ON payment_methods(user_id, is_active) WHERE is_active = true;

-- Table pour le tracking en temps réel des livraisons
CREATE TABLE IF NOT EXISTS delivery_tracking_realtime (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    current_location GEOMETRY(POINT, 4326) NOT NULL,
    heading DECIMAL(5,2), -- Direction en degrés (0-360)
    speed DECIMAL(5,2), -- Vitesse en km/h
    accuracy DECIMAL(8,2), -- Précision GPS en mètres
    battery_level INTEGER, -- Niveau de batterie du téléphone
    is_online BOOLEAN NOT NULL DEFAULT true,
    estimated_arrival TIMESTAMPTZ,
    distance_to_destination DECIMAL(8,2), -- Distance restante en km
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour le tracking temps réel
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_delivery_id ON delivery_tracking_realtime(delivery_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_order_id ON delivery_tracking_realtime(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_driver_id ON delivery_tracking_realtime(driver_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_location ON delivery_tracking_realtime USING GIST(current_location);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_created_at ON delivery_tracking_realtime(created_at DESC);

-- Table pour les tokens de notification push
CREATE TABLE IF NOT EXISTS push_notification_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    platform VARCHAR(20) NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
    device_info JSONB, -- Informations sur l'appareil
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour les tokens de notification
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_notification_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_active ON push_notification_tokens(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_push_tokens_platform ON push_notification_tokens(platform);

-- Table pour les préférences de notification
CREATE TABLE IF NOT EXISTS notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_updates BOOLEAN NOT NULL DEFAULT true,
    promotions BOOLEAN NOT NULL DEFAULT true,
    delivery_updates BOOLEAN NOT NULL DEFAULT true,
    system_notifications BOOLEAN NOT NULL DEFAULT true,
    payment_notifications BOOLEAN NOT NULL DEFAULT true,
    email_notifications BOOLEAN NOT NULL DEFAULT false,
    sms_notifications BOOLEAN NOT NULL DEFAULT false,
    push_notifications BOOLEAN NOT NULL DEFAULT true,
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Index pour les préférences de notification
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id);

-- Table pour l'historique des paiements (extension de la table payments existante)
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    transaction_id VARCHAR(255) UNIQUE, -- ID de transaction du provider
    provider VARCHAR(100) NOT NULL, -- Orange Money, MTN, etc.
    provider_transaction_id VARCHAR(255), -- ID de transaction chez le provider
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded')),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'XOF',
    fees DECIMAL(10,2) DEFAULT 0,
    provider_response JSONB, -- Réponse complète du provider
    webhook_data JSONB, -- Données reçues via webhook
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Index pour les transactions de paiement
CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_id ON payment_transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_transaction_id ON payment_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_provider ON payment_transactions(provider);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at ON payment_transactions(created_at DESC);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_user_addresses_updated_at BEFORE UPDATE ON user_addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON payment_methods FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_push_notification_tokens_updated_at BEFORE UPDATE ON push_notification_tokens FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_preferences_updated_at BEFORE UPDATE ON notification_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON payment_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour s'assurer qu'un seul élément par défaut par utilisateur
CREATE OR REPLACE FUNCTION ensure_single_default_address()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_default = true THEN
        UPDATE user_addresses 
        SET is_default = false 
        WHERE user_id = NEW.user_id AND id != NEW.id;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE FUNCTION ensure_single_default_payment_method()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_default = true THEN
        UPDATE payment_methods 
        SET is_default = false 
        WHERE user_id = NEW.user_id AND id != NEW.id;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour les éléments par défaut
CREATE TRIGGER ensure_single_default_address_trigger 
    BEFORE INSERT OR UPDATE ON user_addresses 
    FOR EACH ROW EXECUTE FUNCTION ensure_single_default_address();

CREATE TRIGGER ensure_single_default_payment_method_trigger 
    BEFORE INSERT OR UPDATE ON payment_methods 
    FOR EACH ROW EXECUTE FUNCTION ensure_single_default_payment_method();

-- Fonction pour marquer automatiquement la notification comme lue
CREATE OR REPLACE FUNCTION mark_notification_read()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_read = true AND OLD.is_read = false THEN
        NEW.read_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER mark_notification_read_trigger 
    BEFORE UPDATE ON notifications 
    FOR EACH ROW EXECUTE FUNCTION mark_notification_read();

-- Fonction pour nettoyer les anciens tracking points (garder seulement les 100 derniers par livraison)
CREATE OR REPLACE FUNCTION cleanup_old_tracking_points()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM delivery_tracking_realtime 
    WHERE delivery_id = NEW.delivery_id 
    AND id NOT IN (
        SELECT id FROM delivery_tracking_realtime 
        WHERE delivery_id = NEW.delivery_id 
        ORDER BY created_at DESC 
        LIMIT 100
    );
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER cleanup_old_tracking_points_trigger 
    AFTER INSERT ON delivery_tracking_realtime 
    FOR EACH ROW EXECUTE FUNCTION cleanup_old_tracking_points();

-- Commentaires pour la documentation
COMMENT ON TABLE user_addresses IS 'Adresses sauvegardées des utilisateurs avec géolocalisation';
COMMENT ON TABLE notifications IS 'Système de notifications push et in-app';
COMMENT ON TABLE payment_methods IS 'Méthodes de paiement sauvegardées des utilisateurs';
COMMENT ON TABLE delivery_tracking_realtime IS 'Tracking GPS en temps réel des livraisons';
COMMENT ON TABLE push_notification_tokens IS 'Tokens pour les notifications push';
COMMENT ON TABLE notification_preferences IS 'Préférences de notification des utilisateurs';
COMMENT ON TABLE payment_transactions IS 'Historique détaillé des transactions de paiement';
