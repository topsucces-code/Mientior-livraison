# 📱 Comprehensive Screen Definitions - Mientior Livraison

**African Delivery App Screen Documentation**

## 📋 **Overview**
This document provides comprehensive definitions for all screens in the Mientior Livraison African delivery application, organized by user role and implementation status.

**Legend:**
- ✅ **Implemented**: Screen is fully functional
- 🚧 **Partial**: Screen exists but needs enhancement
- ❌ **Missing**: Screen planned but not yet implemented

---

## 🔐 **Authentication & Onboarding Screens**

### 1. OnboardingCarouselScreen ✅
- **User Role**: All users (first-time)
- **Navigation Path**: App launch → First time users
- **Primary Purpose**: Introduce app features and African market benefits
- **Key Components**: Carousel slides, skip/next buttons, progress indicators
- **Data Requirements**: Static content in French, app feature highlights
- **User Actions**: Swipe through slides, skip to auth, proceed to language selection
- **Integration Points**: AsyncStorage for first-time flag
- **African Market Considerations**: French language, African imagery, local service types

### 2. LanguageSelectionScreen ✅
- **User Role**: All users (onboarding)
- **Navigation Path**: Onboarding → Language selection
- **Primary Purpose**: Select preferred language (French primary, local languages)
- **Key Components**: Language options list, confirmation button
- **Data Requirements**: Available languages (French, Dioula, Baoulé)
- **User Actions**: Select language, confirm choice
- **Integration Points**: AsyncStorage for language preference
- **African Market Considerations**: French as primary, local language support

### 3. LocationPermissionScreen ✅
- **User Role**: All users (onboarding)
- **Navigation Path**: Language selection → Location permission
- **Primary Purpose**: Request location permissions for delivery services
- **Key Components**: Permission explanation, allow/deny buttons, manual location option
- **Data Requirements**: Permission status, fallback location options
- **User Actions**: Grant/deny location permission, enter manual location
- **Integration Points**: expo-location, GPS services
- **African Market Considerations**: Offline location fallback, landmark-based addresses

### 4. AuthChoiceScreen ✅
- **User Role**: All users (authentication)
- **Navigation Path**: Onboarding → Auth choice OR Direct app launch
- **Primary Purpose**: Choose between sign in and sign up
- **Key Components**: Sign in button, sign up button, social login options
- **Data Requirements**: None (navigation only)
- **User Actions**: Navigate to sign in/up, social authentication
- **Integration Points**: Social auth providers (Google, Facebook)
- **African Market Considerations**: Mobile-first design, social login preferences

### 5. SignInScreen ✅
- **User Role**: Returning users
- **Navigation Path**: Auth choice → Sign in
- **Primary Purpose**: User authentication with email/phone
- **Key Components**: Email/phone input, password field, remember me, forgot password
- **Data Requirements**: User credentials, validation rules
- **User Actions**: Enter credentials, toggle remember me, submit, forgot password
- **Integration Points**: Supabase Auth, AsyncStorage for credentials
- **African Market Considerations**: Phone number login, SMS OTP fallback

### 6. SignUpScreen ✅
- **User Role**: New users
- **Navigation Path**: Auth choice → Sign up
- **Primary Purpose**: User registration with role selection
- **Key Components**: Personal info form, role selection, terms acceptance
- **Data Requirements**: User registration data, role options
- **User Actions**: Fill form, select role, accept terms, submit
- **Integration Points**: Supabase Auth, user profile creation
- **African Market Considerations**: Mobile money number collection, local ID formats

### 7. OTPVerificationScreen ✅
- **User Role**: All users (phone verification)
- **Navigation Path**: Sign up/Sign in → OTP verification
- **Primary Purpose**: Verify phone number via SMS OTP
- **Key Components**: OTP input fields, resend button, timer
- **Data Requirements**: OTP code, phone number, verification status
- **User Actions**: Enter OTP, resend code, verify
- **Integration Points**: SMS providers (Orange, MTN, Moov), Supabase Auth
- **African Market Considerations**: African telecom integration, USSD fallback

### 8. RoleSelectionScreen ✅
- **User Role**: New users (post-registration)
- **Navigation Path**: Sign up → Role selection
- **Primary Purpose**: Select user role (Client, Livreur, Commerçant)
- **Key Components**: Role cards with descriptions, selection confirmation
- **Data Requirements**: Role options, role descriptions
- **User Actions**: Select role, confirm choice
- **Integration Points**: Supabase user profile update
- **African Market Considerations**: Role-specific onboarding, local business types

### 9. ForgotPasswordScreen ✅
- **User Role**: Users who forgot password
- **Navigation Path**: Sign in → Forgot password
- **Primary Purpose**: Password reset via email/SMS
- **Key Components**: Email/phone input, reset method selection, submit button
- **Data Requirements**: User contact info, reset preferences
- **User Actions**: Enter email/phone, select reset method, submit
- **Integration Points**: Supabase Auth, email/SMS services
- **African Market Considerations**: SMS reset preference, offline recovery options

### 10. ResetPasswordScreen ✅
- **User Role**: Users resetting password
- **Navigation Path**: Forgot password → Reset link/code
- **Primary Purpose**: Set new password after verification
- **Key Components**: New password fields, strength indicator, submit button
- **Data Requirements**: Reset token, password validation rules
- **User Actions**: Enter new password, confirm password, submit
- **Integration Points**: Supabase Auth, password validation
- **African Market Considerations**: Simple password requirements, local language hints

---

## 👤 **Client Screens**

### 11. HomeScreen ✅
- **User Role**: Client
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Browse services, restaurants, and recent orders
- **Key Components**: Service type cards, restaurant carousel, recent orders, search bar
- **Data Requirements**: Service types, featured restaurants, user's recent orders
- **User Actions**: Browse services, search, view restaurants, track orders
- **Integration Points**: Supabase restaurants/orders, real-time updates
- **African Market Considerations**: Local service types, French language, offline caching

### 12. SearchScreen ✅
- **User Role**: Client
- **Navigation Path**: Main tab navigation OR Home search
- **Primary Purpose**: Search restaurants, products, and services
- **Key Components**: Search bar, filter tabs, results list, voice search button
- **Data Requirements**: Search results, filter options, search history
- **User Actions**: Text search, voice search, apply filters, view results
- **Integration Points**: Supabase search, Expo Speech, search analytics
- **African Market Considerations**: French search terms, voice search in local languages

### 13. OrdersScreen 🚧
- **User Role**: Client
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: View order history and track active orders
- **Key Components**: Order list, status filters, order details
- **Data Requirements**: User's orders, order statuses, tracking info
- **User Actions**: View orders, filter by status, track active orders
- **Integration Points**: Supabase orders, real-time tracking
- **African Market Considerations**: Offline order history, mobile money payment status

### 14. ProfileScreen ✅
- **User Role**: Client
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage account settings and preferences
- **Key Components**: Profile info, settings menu, logout option
- **Data Requirements**: User profile, preferences, app settings
- **User Actions**: Edit profile, change settings, manage addresses, logout
- **Integration Points**: Supabase user profile, AsyncStorage preferences
- **African Market Considerations**: Mobile money management, language preferences

### 15. ServiceTypeScreen ✅
- **User Role**: Client
- **Navigation Path**: Home → Service type selection
- **Primary Purpose**: Browse specific service categories (Repas, Colis, Marchandises)
- **Key Components**: Service category grid, business type filters
- **Data Requirements**: Service types, business categories, available merchants
- **User Actions**: Select service type, filter businesses, navigate to listings
- **Integration Points**: Supabase service_types, merchant filtering
- **African Market Considerations**: Local business types (maquis, kiosque), cultural services

### 16. RestaurantListScreen ✅
- **User Role**: Client
- **Navigation Path**: Service types → Restaurant listing
- **Primary Purpose**: Browse restaurants and shops by category
- **Key Components**: Restaurant cards, filters, sorting options, map view
- **Data Requirements**: Restaurants/shops, ratings, availability, delivery info
- **User Actions**: Browse listings, apply filters, sort results, view on map
- **Integration Points**: Supabase restaurants, Google Maps, real-time availability
- **African Market Considerations**: Delivery zones, local business hours, offline browsing

### 17. RestaurantDetailScreen ✅
- **User Role**: Client
- **Navigation Path**: Restaurant list → Restaurant details
- **Primary Purpose**: View restaurant info, menu, and place orders
- **Key Components**: Restaurant header, menu sections, cart integration, reviews
- **Data Requirements**: Restaurant details, menu items, reviews, availability
- **User Actions**: Browse menu, add to cart, read reviews, view info
- **Integration Points**: Supabase restaurant/menu data, cart management
- **African Market Considerations**: Local cuisine categories, XOF pricing, mobile money

### 18. ProductDetailScreen ✅
- **User Role**: Client
- **Navigation Path**: Restaurant detail → Product selection
- **Primary Purpose**: View product details and customize order
- **Key Components**: Product images, description, options, quantity selector, add to cart
- **Data Requirements**: Product details, options, pricing, availability
- **User Actions**: View details, select options, adjust quantity, add to cart
- **Integration Points**: Supabase product data, cart state management
- **African Market Considerations**: Local ingredients, portion sizes, dietary preferences

### 19. CartScreen ✅
- **User Role**: Client
- **Navigation Path**: Add to cart → Cart review
- **Primary Purpose**: Review and modify cart before checkout
- **Key Components**: Cart items list, quantity controls, total calculation, checkout button
- **Data Requirements**: Cart items, pricing, delivery fees, promotions
- **User Actions**: Modify quantities, remove items, apply promos, proceed to checkout
- **Integration Points**: Zustand cart store, pricing calculations
- **African Market Considerations**: Delivery fee transparency, XOF currency, bulk discounts

### 20. CheckoutScreen ✅
- **User Role**: Client
- **Navigation Path**: Cart → Checkout process
- **Primary Purpose**: Complete order with delivery and payment details
- **Key Components**: Address selection, delivery time, payment method, order summary
- **Data Requirements**: Delivery addresses, payment methods, order total, delivery options
- **User Actions**: Select address, choose delivery time, select payment, place order
- **Integration Points**: Supabase orders, payment providers, address management
- **African Market Considerations**: Mobile money integration, cash on delivery, landmark addresses

### 21. OrderTrackingScreen ✅
- **User Role**: Client
- **Navigation Path**: Order placed → Tracking OR Orders → Active order
- **Primary Purpose**: Track order status and delivery progress
- **Key Components**: Order status timeline, delivery map, contact options, ETA
- **Data Requirements**: Order status, delivery person location, estimated time
- **User Actions**: View status, track delivery, contact delivery person, rate order
- **Integration Points**: Supabase real-time, GPS tracking, push notifications
- **African Market Considerations**: SMS updates, offline tracking, landmark navigation

### 22. LocationScreenClean ✅
- **User Role**: Client
- **Navigation Path**: Address management → Location selection
- **Primary Purpose**: Select delivery location on map
- **Key Components**: Interactive map, location marker, address confirmation, search
- **Data Requirements**: Current location, map data, address suggestions
- **User Actions**: Move map, confirm location, search addresses, save location
- **Integration Points**: Google Maps/Expo Maps, expo-location, address geocoding
- **African Market Considerations**: Landmark-based addresses, offline maps, GPS alternatives

### 23. AddressesScreen ✅
- **User Role**: Client
- **Navigation Path**: Profile → Manage addresses
- **Primary Purpose**: Manage saved delivery addresses
- **Key Components**: Address list, add/edit/delete options, default address setting
- **Data Requirements**: User's saved addresses, address validation
- **User Actions**: View addresses, add new, edit existing, delete, set default
- **Integration Points**: Supabase addresses table, location services
- **African Market Considerations**: Landmark descriptions, family addresses, neighborhood names

### 24. AddAddressScreen ✅
- **User Role**: Client
- **Navigation Path**: Addresses → Add new address
- **Primary Purpose**: Add new delivery address with location details
- **Key Components**: Address form, map selection, landmark input, contact info
- **Data Requirements**: Address fields, location coordinates, validation rules
- **User Actions**: Fill form, select on map, add landmarks, save address
- **Integration Points**: Location services, address validation, Supabase storage
- **African Market Considerations**: Landmark-based addressing, local area names, contact person

### 25. PaymentScreen ✅
- **User Role**: Client
- **Navigation Path**: Checkout → Payment processing
- **Primary Purpose**: Process payment for order
- **Key Components**: Payment method selection, amount display, processing status
- **Data Requirements**: Payment methods, order total, transaction status
- **User Actions**: Select payment method, confirm payment, view status
- **Integration Points**: African payment providers (Orange Money, MTN, Wave)
- **African Market Considerations**: Mobile money integration, USSD payments, cash handling

### 26. HelpScreen ✅
- **User Role**: Client
- **Navigation Path**: Profile → Help & Support
- **Primary Purpose**: Provide help, FAQ, and support contact
- **Key Components**: FAQ sections, contact options, troubleshooting guides
- **Data Requirements**: Help articles, contact information, support categories
- **User Actions**: Browse FAQ, contact support, search help topics
- **Integration Points**: Support ticket system, in-app messaging
- **African Market Considerations**: French language support, local contact methods, offline help

---

## 🚚 **Delivery Person Screens**

### 27. DeliveryHomeScreen 🚧
- **User Role**: Delivery Person (Livreur)
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: View available orders and delivery dashboard
- **Key Components**: Available orders list, earnings summary, availability toggle
- **Data Requirements**: Available orders, delivery person stats, earnings data
- **User Actions**: View orders, toggle availability, accept orders, view earnings
- **Integration Points**: Supabase orders, real-time updates, location tracking
- **African Market Considerations**: Fuel cost tracking, zone-based delivery, offline order queue

### 28. DeliveryOrdersScreen 🚧
- **User Role**: Delivery Person
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage active and completed deliveries
- **Key Components**: Active deliveries, delivery history, status updates
- **Data Requirements**: Assigned orders, delivery history, status options
- **User Actions**: View active orders, update status, view history, navigate to customer
- **Integration Points**: Supabase orders, GPS navigation, status updates
- **African Market Considerations**: Offline status updates, landmark navigation, SMS notifications

### 29. DeliveryProfileScreen 🚧
- **User Role**: Delivery Person
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage delivery person profile and settings
- **Key Components**: Profile info, vehicle details, availability settings, earnings
- **Data Requirements**: Delivery person profile, vehicle info, performance metrics
- **User Actions**: Edit profile, update vehicle info, set availability, view earnings
- **Integration Points**: Supabase delivery profiles, earnings calculations
- **African Market Considerations**: Vehicle registration, zone preferences, mobile money payouts

---

## 🏪 **Merchant Screens**

### 30. MerchantHomeScreen 🚧
- **User Role**: Merchant (Commerçant)
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Merchant dashboard with orders and analytics
- **Key Components**: New orders, sales summary, quick actions, notifications
- **Data Requirements**: Pending orders, sales data, merchant analytics
- **User Actions**: View orders, accept/reject orders, view analytics, manage business
- **Integration Points**: Supabase orders/analytics, real-time notifications
- **African Market Considerations**: Commission tracking, local business hours, offline order management

### 31. MerchantOrdersScreen 🚧
- **User Role**: Merchant
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage incoming and active orders
- **Key Components**: Order queue, order details, status management, preparation time
- **Data Requirements**: Merchant orders, order details, status options
- **User Actions**: Accept/reject orders, update status, set preparation time, contact customer
- **Integration Points**: Supabase orders, real-time updates, notification system
- **African Market Considerations**: Preparation time estimation, ingredient availability, cash orders

### 32. MerchantProductsScreen 🚧
- **User Role**: Merchant
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage menu items and product catalog
- **Key Components**: Product list, add/edit forms, availability toggle, pricing
- **Data Requirements**: Merchant products, categories, pricing, availability
- **User Actions**: Add products, edit details, toggle availability, update prices
- **Integration Points**: Supabase products, image upload, inventory management
- **African Market Considerations**: Local ingredients, seasonal availability, XOF pricing

### 33. MerchantProfileScreen 🚧
- **User Role**: Merchant
- **Navigation Path**: Main tab navigation
- **Primary Purpose**: Manage business profile and settings
- **Key Components**: Business info, operating hours, delivery settings, payment info
- **Data Requirements**: Merchant profile, business settings, payment details
- **User Actions**: Edit business info, set hours, configure delivery, update payment
- **Integration Points**: Supabase merchant profiles, payment provider setup
- **African Market Considerations**: Business registration, local operating hours, mobile money setup

---

## 📊 **Missing Screens (Planned Implementation)**

### 34. PaymentMethodsScreen ❌
- **User Role**: Client
- **Primary Purpose**: Manage saved payment methods
- **African Market Considerations**: Mobile money accounts, card management, cash preferences

### 35. NotificationSettingsScreen ❌
- **User Role**: All users
- **Primary Purpose**: Configure notification preferences
- **African Market Considerations**: SMS vs push preferences, language settings

### 36. FavoritesScreen ❌
- **User Role**: Client
- **Primary Purpose**: Manage favorite restaurants and products
- **African Market Considerations**: Offline favorites, local cuisine preferences

### 37. ReviewsScreen ❌
- **User Role**: Client
- **Primary Purpose**: View and manage reviews and ratings
- **African Market Considerations**: Cultural review patterns, French language reviews

### 38. EarningsScreen ❌
- **User Role**: Delivery Person
- **Primary Purpose**: Detailed earnings tracking and payout management
- **African Market Considerations**: Mobile money payouts, fuel cost deductions

### 39. NavigationScreen ❌
- **User Role**: Delivery Person
- **Primary Purpose**: GPS navigation for deliveries
- **African Market Considerations**: Landmark navigation, offline maps, voice directions in French

### 40. AnalyticsScreen ❌
- **User Role**: Merchant
- **Primary Purpose**: Business analytics and performance metrics
- **African Market Considerations**: Local business patterns, seasonal trends

---

## 🎯 **Implementation Priority**

**High Priority (Essential for MVP)**:
1. Complete missing client screens (PaymentMethods, Favorites, Reviews)
2. Enhance delivery person workflow screens
3. Complete merchant management screens

**Medium Priority (Enhanced Features)**:
1. Advanced analytics and reporting
2. Notification management
3. Advanced search and filtering

**Low Priority (Future Enhancements)**:
1. Social features and sharing
2. Loyalty programs
3. Advanced personalization

---

## 📱 **Screen Navigation Flow**

```
Onboarding → Language → Location → Auth Choice
    ↓
Sign In/Up → OTP → Role Selection
    ↓
Role-Based Main App:
├── Client: Home ↔ Search ↔ Orders ↔ Profile
├── Delivery: Home ↔ Orders ↔ Profile
└── Merchant: Home ↔ Orders ↔ Products ↔ Profile
```

**Total Screens**: 40 (26 implemented, 14 planned)
**Implementation Status**: 65% complete
