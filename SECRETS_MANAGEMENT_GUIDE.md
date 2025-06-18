# 🔐 Secrets Management Guide - Mientior Livraison

## 📋 **Overview**

This guide provides comprehensive instructions for securely managing API keys, credentials, and sensitive configuration data for the Mientior livraison application across all environments.

## 🚨 **Security Principles**

### **1. Never Commit Secrets**
- ❌ Never commit API keys, passwords, or tokens to version control
- ❌ Never hardcode secrets in source code
- ❌ Never share secrets via email, chat, or unsecured channels
- ✅ Use environment variables and secure secret management systems
- ✅ Use different secrets for each environment (dev, staging, production)

### **2. Principle of Least Privilege**
- Grant minimum necessary permissions to each API key
- Restrict API keys by application, domain, or IP address
- Regularly rotate secrets and revoke unused ones
- Monitor secret usage and access patterns

## 🔑 **Required Secrets by Category**

### **1. Database & Backend**
```bash
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Production Supabase (separate project)
PRODUCTION_SUPABASE_URL=https://your-prod-project.supabase.co
PRODUCTION_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
PRODUCTION_SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### **2. Maps & Location Services**
```bash
# Google Maps API Keys (restricted by application)
GOOGLE_MAPS_API_KEY=AIzaSyC...  # Development
STAGING_GOOGLE_MAPS_API_KEY=AIzaSyD...  # Staging
PRODUCTION_GOOGLE_MAPS_API_KEY=AIzaSyE...  # Production

# Mapbox (if used)
MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoieW91cnVzZXJuYW1lIiwiYSI6ImNr...
```

### **3. African Payment Providers**
```bash
# Orange Money
ORANGE_MONEY_API_KEY=your_orange_api_key
ORANGE_MONEY_MERCHANT_ID=your_merchant_id
ORANGE_MONEY_SECRET_KEY=your_orange_secret

# MTN Mobile Money
MTN_MONEY_API_KEY=your_mtn_api_key
MTN_MONEY_USER_ID=your_mtn_user_id
MTN_MONEY_SUBSCRIPTION_KEY=your_mtn_subscription_key

# Wave
WAVE_API_KEY=your_wave_api_key
WAVE_SECRET_KEY=your_wave_secret

# Moov Money
MOOV_MONEY_API_KEY=your_moov_api_key
MOOV_MONEY_MERCHANT_ID=your_moov_merchant_id
```

### **4. Push Notifications & Analytics**
```bash
# Expo Push Notifications
EXPO_ACCESS_TOKEN=your_expo_access_token

# Firebase
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-project.iam.gserviceaccount.com

# Sentry Error Tracking
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
SENTRY_AUTH_TOKEN=your_sentry_auth_token
```

### **5. App Store Credentials**
```bash
# Apple App Store
APPLE_ID=your-apple-id@example.com
APPLE_TEAM_ID=AB12CD34EF
ASC_APP_ID=1234567890
APPLE_APP_SPECIFIC_PASSWORD=your_app_specific_password

# Google Play Store
GOOGLE_SERVICE_ACCOUNT_KEY=path/to/service-account.json
GOOGLE_PLAY_TRACK=production
```

## 🏗️ **Environment Setup**

### **1. Development Environment**
```bash
# Create .env file (never commit this)
cp .env.example .env

# Fill in development values
EXPO_PUBLIC_SUPABASE_URL=https://dev-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=dev_anon_key
GOOGLE_MAPS_API_KEY=dev_maps_key
# ... other development secrets
```

### **2. Staging Environment**
```bash
# Create .env.staging file
cp .env.example .env.staging

# Fill in staging values
EXPO_PUBLIC_SUPABASE_URL=https://staging-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=staging_anon_key
GOOGLE_MAPS_API_KEY=staging_maps_key
# ... other staging secrets
```

### **3. Production Environment**
```bash
# Production secrets managed via EAS Secrets or CI/CD
# Never store production secrets in local files
```

## 🔧 **Secret Management Tools**

### **1. EAS Secrets (Recommended for Expo)**
```bash
# Set production secrets
eas secret:create --scope project --name PRODUCTION_SUPABASE_URL --value "https://prod.supabase.co"
eas secret:create --scope project --name PRODUCTION_SUPABASE_ANON_KEY --value "prod_anon_key"
eas secret:create --scope project --name PRODUCTION_GOOGLE_MAPS_API_KEY --value "prod_maps_key"

# List secrets
eas secret:list --scope project

# Delete secret
eas secret:delete --scope project --name SECRET_NAME
```

### **2. GitHub Secrets (for CI/CD)**
```bash
# Set in GitHub repository settings > Secrets and variables > Actions
EXPO_TOKEN=your_expo_token
PRODUCTION_SUPABASE_URL=https://prod.supabase.co
PRODUCTION_SUPABASE_ANON_KEY=prod_anon_key
PRODUCTION_GOOGLE_MAPS_API_KEY=prod_maps_key
GOOGLE_SERVICE_ACCOUNT_KEY=base64_encoded_service_account_json
```

### **3. Local Development**
```bash
# Use direnv for automatic environment loading
echo "export EXPO_PUBLIC_SUPABASE_URL=dev_url" >> .envrc
echo "export GOOGLE_MAPS_API_KEY=dev_key" >> .envrc
direnv allow

# Or use dotenv in your development workflow
npm install --save-dev dotenv
```

## 🔒 **API Key Security Best Practices**

### **1. Google Maps API Key Restrictions**
```javascript
// Restrict by application
// Android: com.eliseedev.mientiorlivraison
// iOS: com.eliseedev.mientiorlivraison

// Restrict by API
// - Maps SDK for Android
// - Maps SDK for iOS
// - Places API
// - Directions API
// - Geocoding API

// Set quotas and billing alerts
// - Daily quota: 10,000 requests
// - Monthly budget alert: $100
```

### **2. Supabase Security**
```sql
-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
```

### **3. Payment Provider Security**
```bash
# Use separate API keys for each environment
# Enable webhook signature verification
# Set up IP whitelisting where possible
# Monitor transaction patterns for anomalies
# Implement rate limiting and fraud detection
```

## 📊 **Secret Rotation Schedule**

### **1. Regular Rotation**
- **API Keys**: Every 90 days
- **Database Passwords**: Every 60 days
- **JWT Secrets**: Every 30 days
- **Service Account Keys**: Every 180 days

### **2. Emergency Rotation**
- Immediately upon suspected compromise
- When team member leaves with access
- After security incident or breach
- When moving from staging to production

## 🚨 **Incident Response**

### **1. Suspected Secret Compromise**
1. **Immediate Actions:**
   - Revoke compromised secret immediately
   - Generate new secret
   - Update all applications using the secret
   - Monitor for unauthorized usage

2. **Investigation:**
   - Review access logs
   - Identify potential impact
   - Document incident details
   - Notify relevant stakeholders

3. **Recovery:**
   - Deploy updated secrets
   - Verify application functionality
   - Monitor for issues
   - Update security procedures

### **2. Emergency Contacts**
- **Technical Lead**: [contact info]
- **Security Team**: [contact info]
- **DevOps Team**: [contact info]
- **Payment Provider Support**: [contact info]

## 📋 **Secret Audit Checklist**

### **Monthly Review**
- [ ] Review all active API keys and their usage
- [ ] Check for unused or expired secrets
- [ ] Verify secret restrictions and permissions
- [ ] Review access logs for anomalies
- [ ] Update secret inventory documentation

### **Quarterly Security Audit**
- [ ] Rotate all secrets according to schedule
- [ ] Review and update secret management procedures
- [ ] Conduct security training for team members
- [ ] Test incident response procedures
- [ ] Update emergency contact information

## 🔧 **Implementation Examples**

### **1. Environment Variable Loading**
```typescript
// src/config/environment.ts
export const config = {
  supabase: {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL!,
    anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  },
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY!,
  },
  payments: {
    orangeMoney: {
      apiKey: process.env.ORANGE_MONEY_API_KEY!,
      merchantId: process.env.ORANGE_MONEY_MERCHANT_ID!,
    },
  },
};

// Validate required environment variables
const requiredEnvVars = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'GOOGLE_MAPS_API_KEY',
];

requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
});
```

### **2. Secure Secret Storage**
```typescript
// src/utils/secureStorage.ts
import * as SecureStore from 'expo-secure-store';

export const secureStorage = {
  async setItem(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(key, value);
  },
  
  async getItem(key: string): Promise<string | null> {
    return await SecureStore.getItemAsync(key);
  },
  
  async removeItem(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key);
  },
};
```

---

## 🎯 **Success Metrics**

- ✅ Zero secrets committed to version control
- ✅ All API keys properly restricted
- ✅ Regular secret rotation schedule followed
- ✅ No unauthorized access incidents
- ✅ Team trained on security best practices

**Remember: Security is everyone's responsibility!** 🔐
