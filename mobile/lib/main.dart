import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

// Core
import 'core/theme.dart';

// Providers
import 'providers/auth_provider.dart';
import 'providers/farm_provider.dart';
import 'providers/ai_provider.dart';
import 'providers/advisor_provider.dart';
import 'providers/marketplace_provider.dart';
import 'providers/job_provider.dart';
import 'providers/learning_provider.dart';
import 'providers/notification_provider.dart';

// Screens
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/register_screen.dart';
import 'screens/home_screen.dart';
import 'screens/edit_profile_screen.dart';
import 'screens/farms_screen.dart';
import 'screens/animals_screen.dart';
import 'screens/animal_detail_screen.dart';
import 'screens/ai_chat_screen.dart';
import 'screens/ai_history_screen.dart';
import 'screens/advisors_screen.dart';
import 'screens/advisor_detail_screen.dart';
import 'screens/book_advisor_screen.dart';
import 'screens/bookings_screen.dart';
import 'screens/marketplace_screen.dart';
import 'screens/product_detail_screen.dart';
import 'screens/cart_screen.dart';
import 'screens/orders_screen.dart';
import 'screens/jobs_screen.dart';
import 'screens/job_detail_screen.dart';
import 'screens/learning_screen.dart';
import 'screens/material_detail_screen.dart';
import 'screens/notifications_screen.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => FarmProvider()),
        ChangeNotifierProvider(create: (_) => AiProvider()),
        ChangeNotifierProvider(create: (_) => AdvisorProvider()),
        ChangeNotifierProvider(create: (_) => MarketplaceProvider()),
        ChangeNotifierProvider(create: (_) => JobProvider()),
        ChangeNotifierProvider(create: (_) => LearningProvider()),
        ChangeNotifierProvider(create: (_) => NotificationProvider()),
      ],
      child: const AnimalFarmApp(),
    ),
  );
}

class AnimalFarmApp extends StatelessWidget {
  const AnimalFarmApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Animal Farm',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      initialRoute: '/',
      onGenerateRoute: _generateRoute,
    );
  }
}

Route<dynamic> _generateRoute(RouteSettings settings) {
  Widget page;

  switch (settings.name) {
    case '/':
      page = const SplashScreen();
      break;
    case '/login':
      page = const LoginScreen();
      break;
    case '/register':
      page = const RegisterScreen();
      break;
    case '/home':
      page = const HomeScreen();
      break;
    case '/edit_profile':
      page = const EditProfileScreen();
      break;

    // Farms & Animals
    case '/farms':
      page = const FarmsScreen();
      break;
    case '/animals':
      page = const AnimalsScreen();
      break;
    case '/animal_detail':
      page = const AnimalDetailScreen();
      break;

    // AI
    case '/ai_chat':
      page = const AiChatScreen();
      break;
    case '/ai_history':
      page = const AiHistoryScreen();
      break;

    // Advisors & Bookings
    case '/advisors':
      page = const AdvisorsScreen();
      break;
    case '/advisor_detail':
      page = const AdvisorDetailScreen();
      break;
    case '/book_advisor':
      page = const BookAdvisorScreen();
      break;
    case '/bookings':
      page = const BookingsScreen();
      break;

    // Marketplace
    case '/marketplace':
      page = const MarketplaceScreen();
      break;
    case '/product_detail':
      page = const ProductDetailScreen();
      break;
    case '/cart':
      page = const CartScreen();
      break;
    case '/orders':
      page = const OrdersScreen();
      break;

    // Jobs
    case '/jobs':
      page = const JobsScreen();
      break;
    case '/job_detail':
      page = const JobDetailScreen();
      break;

    // Learning
    case '/learning':
      page = const LearningScreen();
      break;
    case '/material_detail':
      page = const MaterialDetailScreen();
      break;

    // Notifications
    case '/notifications':
      page = const NotificationsScreen();
      break;

    // Fallback
    default:
      page = Scaffold(
        appBar: AppBar(title: const Text('Not Found')),
        body: Center(
          child: Text('No route for "${settings.name}"',
              style: const TextStyle(color: kTextMid)),
        ),
      );
  }

  return MaterialPageRoute(
    builder: (_) => page,
    settings: settings,
  );
}
