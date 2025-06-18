# 🚀 Production Deployment Guide - Mientior Livraison

## 📋 **Overview**

This guide provides comprehensive instructions for deploying the Mientior livraison app to production environments including Google Play Store and Apple App Store.

## 🔐 **Security Configuration**

### **1. Environment Variables Setup**

**Create production environment files:**
```bash
# Copy the example file
cp .env.example .env.production

# Fill in production values (NEVER commit these files)
# Use secure values for all API keys and secrets
```

**Required Production Variables:**
- `PRODUCTION_SUPABASE_URL` - Production Supabase project URL
- `PRODUCTION_SUPABASE_ANON_KEY` - Production Supabase anonymous key
- `PRODUCTION_GOOGLE_MAPS_API_KEY` - Production Google Maps API key
- `PRODUCTION_SENTRY_DSN` - Production Sentry error tracking
- `PRODUCTION_ORANGE_MONEY_API_KEY` - Orange Money production API
- `PRODUCTION_MTN_MONEY_API_KEY` - MTN Mobile Money production API
- `PRODUCTION_WAVE_API_KEY` - Wave payment production API

### **2. API Key Security**

**Google Maps API Key:**
- Create separate API keys for development, staging, and production
- Restrict API keys by application (Android package name, iOS bundle ID)
- Enable only required APIs (Maps SDK, Places API, Directions API)
- Set up billing alerts and quotas

**Supabase Security:**
- Use separate Supabase projects for development, staging, and production
- Enable Row Level Security (RLS) on all tables
- Configure proper authentication policies
- Set up database backups and monitoring

## 🏗️ **Build Configuration**

### **1. EAS Build Profiles**

The project includes 4 build profiles:

**Development:**
```bash
eas build --profile development --platform android
```
- Development client with debugging enabled
- Internal distribution only
- Debug configuration

**Preview:**
```bash
eas build --profile preview --platform android
```
- Internal testing with staging environment
- APK format for easy distribution
- Production-like configuration

**Staging:**
```bash
eas build --profile staging --platform android
```
- Full staging environment testing
- Includes error tracking and analytics
- Internal distribution

**Production:**
```bash
eas build --profile production --platform android
eas build --profile production --platform ios
```
- Production environment
- App bundle for Android, optimized for Play Store
- Release configuration for iOS

### **2. Build Commands**

**Android Production Build:**
```bash
# Build for Google Play Store
eas build --profile production --platform android

# Submit to Google Play Store
eas submit --profile production --platform android
```

**iOS Production Build:**
```bash
# Build for App Store
eas build --profile production --platform ios

# Submit to App Store
eas submit --profile production --platform ios
```

## 📱 **App Store Configuration**

### **1. Google Play Store Setup**

**Prerequisites:**
- Google Play Console account
- Google Play App Signing enabled
- Service account JSON key file

**Steps:**
1. Create app in Google Play Console
2. Configure app information and store listing
3. Set up app signing
4. Upload service account key to `../secrets/google-play-service-account.json`
5. Configure release tracks (internal → alpha → beta → production)

**Store Listing Requirements:**
- App title: "Mientior - Livraison Afrique"
- Short description (80 characters max)
- Full description (4000 characters max)
- Screenshots (phone, tablet, TV if applicable)
- Feature graphic (1024 x 500)
- App icon (512 x 512)
- Privacy policy URL
- Content rating questionnaire

### **2. Apple App Store Setup**

**Prerequisites:**
- Apple Developer account ($99/year)
- App Store Connect access
- iOS Distribution Certificate
- App Store Provisioning Profile

**Steps:**
1. Create app in App Store Connect
2. Configure app information
3. Set up App Store Connect API key
4. Configure TestFlight for beta testing
5. Submit for App Store review

**App Store Requirements:**
- App name: "Mientior - Livraison Afrique"
- Subtitle (30 characters max)
- Keywords (100 characters max)
- Description (4000 characters max)
- Screenshots for all supported devices
- App preview videos (optional but recommended)
- App icon (1024 x 1024)
- Privacy policy URL

## 🔧 **Pre-Deployment Checklist**

### **1. Code Quality**
- [ ] All TypeScript errors resolved
- [ ] ESLint warnings addressed
- [ ] Code review completed
- [ ] Security audit performed

### **2. Testing**
- [ ] Unit tests passing
- [ ] Integration tests completed
- [ ] End-to-end testing on real devices
- [ ] Performance testing completed
- [ ] Accessibility testing passed

### **3. Configuration**
- [ ] Production environment variables set
- [ ] API keys configured and restricted
- [ ] Database migrations applied
- [ ] CDN and assets configured
- [ ] Error tracking enabled (Sentry)
- [ ] Analytics configured (Firebase)

### **4. Security**
- [ ] API keys secured and not exposed
- [ ] HTTPS enforced for all endpoints
- [ ] Input validation implemented
- [ ] Authentication flows tested
- [ ] Data encryption verified

### **5. Performance**
- [ ] Bundle size optimized
- [ ] Images compressed and optimized
- [ ] Lazy loading implemented
- [ ] Caching strategies configured
- [ ] Database queries optimized

## 🚀 **Deployment Process**

### **1. Staging Deployment**
```bash
# 1. Build staging version
eas build --profile staging --platform android

# 2. Test on staging environment
# - Verify all features work
# - Test payment integrations
# - Validate user flows

# 3. Submit to internal testing
eas submit --profile staging --platform android
```

### **2. Production Deployment**
```bash
# 1. Final code review and approval
git checkout main
git pull origin main

# 2. Update version numbers
# Update version in app.json and package.json

# 3. Build production version
eas build --profile production --platform android
eas build --profile production --platform ios

# 4. Test production builds
# Download and test on real devices

# 5. Submit to app stores
eas submit --profile production --platform android
eas submit --profile production --platform ios
```

## 📊 **Post-Deployment Monitoring**

### **1. Error Tracking**
- Monitor Sentry for crashes and errors
- Set up alerts for critical issues
- Review error reports daily

### **2. Performance Monitoring**
- Monitor app performance metrics
- Track user engagement and retention
- Monitor API response times

### **3. User Feedback**
- Monitor app store reviews and ratings
- Set up in-app feedback collection
- Track user support requests

### **4. Business Metrics**
- Monitor order completion rates
- Track payment success rates
- Analyze user acquisition and retention

## 🔄 **Update Process**

### **1. Regular Updates**
- Security patches: Weekly
- Bug fixes: Bi-weekly
- Feature updates: Monthly
- Major releases: Quarterly

### **2. Emergency Updates**
- Critical security issues: Immediate
- Payment system issues: Within 24 hours
- Major bugs affecting core functionality: Within 48 hours

## 📞 **Support and Maintenance**

### **1. Monitoring Setup**
- 24/7 error monitoring with Sentry
- Performance monitoring with Firebase
- Uptime monitoring for backend services
- Payment system monitoring

### **2. Backup and Recovery**
- Daily database backups
- Weekly full system backups
- Disaster recovery plan documented
- Recovery time objective: 4 hours

### **3. Support Channels**
- In-app support chat
- Email support: support@mientior.com
- Phone support for merchants and delivery partners
- Community forum for users

## 🎯 **Success Metrics**

### **1. Technical Metrics**
- App crash rate < 0.1%
- App load time < 3 seconds
- API response time < 500ms
- 99.9% uptime

### **2. Business Metrics**
- User retention rate > 70% (30 days)
- Order completion rate > 95%
- Payment success rate > 98%
- Customer satisfaction > 4.5/5

---

**🎉 Ready for Production Deployment!**

This guide ensures a secure, reliable, and successful deployment of the Mientior livraison app to production environments.
