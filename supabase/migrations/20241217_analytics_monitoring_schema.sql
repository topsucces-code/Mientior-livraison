-- 📊 Analytics and Monitoring Schema - Mientior Livraison
-- Comprehensive analytics, monitoring, and performance tracking tables

-- ==========================================
-- 📊 ANALYTICS EVENTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    session_id VARCHAR(255) NOT NULL,
    properties JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    platform VARCHAR(50) DEFAULT 'mobile',
    app_version VARCHAR(50) DEFAULT '1.0.0',
    user_role VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for analytics events
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id ON analytics_events(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_role ON analytics_events(user_role);

-- ==========================================
-- 🔍 ERROR REPORTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS error_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    error_type VARCHAR(100) NOT NULL CHECK (error_type IN ('crash', 'api_error', 'network_error', 'validation_error', 'payment_error')),
    message TEXT NOT NULL,
    stack TEXT,
    context VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    session_id VARCHAR(255) NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    app_version VARCHAR(50) DEFAULT '1.0.0',
    device_info JSONB DEFAULT '{}',
    additional_data JSONB DEFAULT '{}',
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for error reports
CREATE INDEX IF NOT EXISTS idx_error_reports_error_type ON error_reports(error_type);
CREATE INDEX IF NOT EXISTS idx_error_reports_timestamp ON error_reports(timestamp);
CREATE INDEX IF NOT EXISTS idx_error_reports_user_id ON error_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_error_reports_resolved ON error_reports(resolved);

-- ==========================================
-- 📈 PERFORMANCE REPORTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS performance_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_type VARCHAR(100) NOT NULL CHECK (metric_type IN ('app_load', 'screen_load', 'api_response', 'payment_process', 'search_query')),
    metric_name VARCHAR(255) NOT NULL,
    value NUMERIC NOT NULL,
    unit VARCHAR(20) DEFAULT 'ms' CHECK (unit IN ('ms', 'seconds', 'bytes', 'count')),
    context VARCHAR(255),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    session_id VARCHAR(255) NOT NULL,
    additional_data JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance reports
CREATE INDEX IF NOT EXISTS idx_performance_reports_metric_type ON performance_reports(metric_type);
CREATE INDEX IF NOT EXISTS idx_performance_reports_metric_name ON performance_reports(metric_name);
CREATE INDEX IF NOT EXISTS idx_performance_reports_timestamp ON performance_reports(timestamp);
CREATE INDEX IF NOT EXISTS idx_performance_reports_user_id ON performance_reports(user_id);

-- ==========================================
-- 🚨 BUSINESS ALERTS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS business_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type VARCHAR(100) NOT NULL CHECK (alert_type IN ('high_error_rate', 'payment_failure', 'delivery_delay', 'low_performance')),
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    message TEXT NOT NULL,
    threshold_value NUMERIC,
    current_value NUMERIC,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for business alerts
CREATE INDEX IF NOT EXISTS idx_business_alerts_alert_type ON business_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_business_alerts_severity ON business_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_business_alerts_resolved ON business_alerts(resolved);
CREATE INDEX IF NOT EXISTS idx_business_alerts_timestamp ON business_alerts(timestamp);

-- ==========================================
-- 👤 USER ANALYTICS PROPERTIES TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS user_analytics_properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    properties JSONB DEFAULT '{}',
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Index for user analytics properties
CREATE INDEX IF NOT EXISTS idx_user_analytics_properties_user_id ON user_analytics_properties(user_id);

-- ==========================================
-- 📊 ANALYTICS SUMMARY VIEW
-- ==========================================

CREATE OR REPLACE VIEW analytics_summary AS
SELECT 
    DATE_TRUNC('day', timestamp) as date,
    COUNT(*) as total_events,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT session_id) as unique_sessions,
    COUNT(*) FILTER (WHERE event_name = 'order_placed') as orders_placed,
    COUNT(*) FILTER (WHERE event_name = 'payment_completed') as payments_completed,
    COUNT(*) FILTER (WHERE event_name = 'delivery_completed') as deliveries_completed,
    COUNT(*) FILTER (WHERE event_name = 'app_crash') as app_crashes,
    COUNT(*) FILTER (WHERE user_role = 'client') as client_events,
    COUNT(*) FILTER (WHERE user_role = 'livreur') as delivery_events,
    COUNT(*) FILTER (WHERE user_role = 'commercant') as merchant_events
FROM analytics_events
WHERE timestamp >= NOW() - INTERVAL '30 days'
GROUP BY DATE_TRUNC('day', timestamp)
ORDER BY date DESC;

-- ==========================================
-- 🔍 ERROR SUMMARY VIEW
-- ==========================================

CREATE OR REPLACE VIEW error_summary AS
SELECT 
    DATE_TRUNC('hour', timestamp) as hour,
    error_type,
    COUNT(*) as error_count,
    COUNT(DISTINCT user_id) as affected_users,
    COUNT(DISTINCT session_id) as affected_sessions
FROM error_reports
WHERE timestamp >= NOW() - INTERVAL '7 days'
GROUP BY DATE_TRUNC('hour', timestamp), error_type
ORDER BY hour DESC, error_count DESC;

-- ==========================================
-- 📈 PERFORMANCE SUMMARY VIEW
-- ==========================================

CREATE OR REPLACE VIEW performance_summary AS
SELECT 
    DATE_TRUNC('hour', timestamp) as hour,
    metric_type,
    metric_name,
    AVG(value) as avg_value,
    MIN(value) as min_value,
    MAX(value) as max_value,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value) as median_value,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY value) as p95_value,
    COUNT(*) as sample_count
FROM performance_reports
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', timestamp), metric_type, metric_name
ORDER BY hour DESC, avg_value DESC;

-- ==========================================
-- 🚨 ACTIVE ALERTS VIEW
-- ==========================================

CREATE OR REPLACE VIEW active_alerts AS
SELECT 
    id,
    alert_type,
    severity,
    message,
    threshold_value,
    current_value,
    timestamp,
    EXTRACT(EPOCH FROM (NOW() - timestamp))/3600 as hours_since_created
FROM business_alerts
WHERE resolved = FALSE
ORDER BY 
    CASE severity 
        WHEN 'critical' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
    END,
    timestamp DESC;

-- ==========================================
-- 🔐 ROW LEVEL SECURITY POLICIES
-- ==========================================

-- Enable RLS on all tables
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE error_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_analytics_properties ENABLE ROW LEVEL SECURITY;

-- Analytics events policies
CREATE POLICY "Users can insert their own analytics events" ON analytics_events
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins can view all analytics events" ON analytics_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view their own analytics events" ON analytics_events
    FOR SELECT USING (auth.uid() = user_id);

-- Error reports policies
CREATE POLICY "Users can insert error reports" ON error_reports
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins can view and manage error reports" ON error_reports
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Performance reports policies
CREATE POLICY "Users can insert performance reports" ON performance_reports
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins can view performance reports" ON performance_reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Business alerts policies
CREATE POLICY "Admins can manage business alerts" ON business_alerts
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- User analytics properties policies
CREATE POLICY "Users can manage their own analytics properties" ON user_analytics_properties
    FOR ALL USING (auth.uid() = user_id);

-- ==========================================
-- 📊 ANALYTICS FUNCTIONS
-- ==========================================

-- Function to get enhanced analytics
CREATE OR REPLACE FUNCTION get_enhanced_analytics(
    p_timeframe TEXT DEFAULT '24h',
    p_user_id UUID DEFAULT NULL,
    p_user_role TEXT DEFAULT NULL,
    p_merchant_id UUID DEFAULT NULL,
    p_delivery_person_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSONB;
    time_filter TIMESTAMPTZ;
BEGIN
    -- Set time filter based on timeframe
    CASE p_timeframe
        WHEN '1h' THEN time_filter := NOW() - INTERVAL '1 hour';
        WHEN '24h' THEN time_filter := NOW() - INTERVAL '24 hours';
        WHEN '7d' THEN time_filter := NOW() - INTERVAL '7 days';
        WHEN '30d' THEN time_filter := NOW() - INTERVAL '30 days';
        WHEN '90d' THEN time_filter := NOW() - INTERVAL '90 days';
        ELSE time_filter := NOW() - INTERVAL '24 hours';
    END CASE;

    -- Build analytics result
    SELECT jsonb_build_object(
        'business', jsonb_build_object(
            'totalOrders', COALESCE((
                SELECT COUNT(*) FROM orders 
                WHERE created_at >= time_filter
                AND (p_user_id IS NULL OR client_id = p_user_id)
                AND (p_merchant_id IS NULL OR restaurant_id = p_merchant_id)
            ), 0),
            'totalRevenue', COALESCE((
                SELECT SUM(total_amount) FROM orders 
                WHERE created_at >= time_filter 
                AND status = 'delivered'
                AND (p_user_id IS NULL OR client_id = p_user_id)
                AND (p_merchant_id IS NULL OR restaurant_id = p_merchant_id)
            ), 0),
            'orderCompletionRate', COALESCE((
                SELECT 
                    CASE WHEN COUNT(*) > 0 
                    THEN (COUNT(*) FILTER (WHERE status = 'delivered')::FLOAT / COUNT(*) * 100)
                    ELSE 0 END
                FROM orders 
                WHERE created_at >= time_filter
            ), 0)
        ),
        'performance', jsonb_build_object(
            'errorRate', COALESCE((
                SELECT COUNT(*) FROM error_reports 
                WHERE timestamp >= time_filter
            ), 0),
            'avgApiResponseTime', COALESCE((
                SELECT AVG(value) FROM performance_reports 
                WHERE timestamp >= time_filter 
                AND metric_type = 'api_response'
            ), 0)
        ),
        'africanMarket', jsonb_build_object(
            'mobileMoneyUsage', COALESCE((
                SELECT 
                    CASE WHEN COUNT(*) > 0 
                    THEN (COUNT(*) FILTER (WHERE payment_method IN ('orange_money', 'mtn_money', 'wave'))::FLOAT / COUNT(*) * 100)
                    ELSE 0 END
                FROM orders 
                WHERE created_at >= time_filter
            ), 0)
        )
    ) INTO result;

    RETURN result;
END;
$$;
