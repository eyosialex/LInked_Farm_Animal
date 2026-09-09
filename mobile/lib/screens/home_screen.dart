import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../providers/farm_provider.dart';
import '../providers/notification_provider.dart';
import '../shared/widgets.dart';
import 'ai_chat_screen.dart';
import 'animals_screen.dart';
import 'profile_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<FarmProvider>().loadFarms();
      context.read<FarmProvider>().loadAnimals();
      context.read<NotificationProvider>().load();
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final notif = context.watch<NotificationProvider>();
    final firstName = auth.userName.split(' ').first;

    return Scaffold(
      appBar: AppBar(
        title: Text('Hello, $firstName 👋'),
        actions: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined),
                onPressed: () =>
                    Navigator.pushNamed(context, '/notifications'),
              ),
              if (notif.unreadCount > 0)
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.all(3),
                    decoration: const BoxDecoration(
                        color: Color(0xFFD32F2F), shape: BoxShape.circle),
                    child: Text('${notif.unreadCount}',
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold)),
                  ),
                ),
            ],
          ),
        ],
      ),
      body: IndexedStack(
        index: _tab,
        children: const [
          _DashboardTab(),
          AnimalsScreen(),
          AiChatScreen(),
          ProfileScreen(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home),
              label: 'Home'),
          NavigationDestination(
              icon: Icon(Icons.pets_outlined),
              selectedIcon: Icon(Icons.pets),
              label: 'Animals'),
          NavigationDestination(
              icon: Icon(Icons.chat_outlined),
              selectedIcon: Icon(Icons.chat),
              label: 'AI Chat'),
          NavigationDestination(
              icon: Icon(Icons.person_outline),
              selectedIcon: Icon(Icons.person),
              label: 'Profile'),
        ],
      ),
    );
  }
}

// ─── Dashboard tab ────────────────────────────────────────────

class _DashboardTab extends StatelessWidget {
  const _DashboardTab();

  @override
  Widget build(BuildContext context) {
    final farms = context.watch<FarmProvider>().farms;
    final animals = context.watch<FarmProvider>().animals;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // AI CTA
        Card(
          color: kPrimary,
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => Navigator.pushNamed(context, '/ai_chat'),
            child: const Padding(
              padding: EdgeInsets.all(16),
              child: Row(children: [
                Icon(Icons.psychology, color: Colors.white, size: 40),
                SizedBox(width: 16),
                Expanded(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('AI Farm Advisor',
                            style: TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold)),
                        SizedBox(height: 4),
                        Text('Ask anything about your animals or farm',
                            style: TextStyle(
                                color: Colors.white70, fontSize: 13)),
                      ]),
                ),
                Icon(Icons.arrow_forward_ios,
                    color: Colors.white70, size: 16),
              ]),
            ),
          ),
        ),
        const SizedBox(height: 20),

        // Stats row
        Row(children: [
          _StatCard(
              icon: Icons.home_work,
              label: 'Farms',
              value: '${farms.length}',
              onTap: () => Navigator.pushNamed(context, '/farms')),
          const SizedBox(width: 10),
          _StatCard(
              icon: Icons.pets,
              label: 'Animals',
              value: '${animals.length}',
              onTap: () => Navigator.pushNamed(context, '/animals')),
        ]),
        const SizedBox(height: 20),

        // Services grid
        const SectionHeader(title: 'Services'),
        const SizedBox(height: 12),
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 3,
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 0.9,
          children: const [
            _QuickLink(
                icon: Icons.person_search,
                label: 'Advisors',
                route: '/advisors'),
            _QuickLink(
                icon: Icons.shopping_bag_outlined,
                label: 'Marketplace',
                route: '/marketplace'),
            _QuickLink(
                icon: Icons.work_outline,
                label: 'Jobs',
                route: '/jobs'),
            _QuickLink(
                icon: Icons.school_outlined,
                label: 'Learning',
                route: '/learning'),
            _QuickLink(
                icon: Icons.home_work_outlined,
                label: 'Farms',
                route: '/farms'),
            _QuickLink(
                icon: Icons.calendar_today_outlined,
                label: 'Bookings',
                route: '/bookings'),
          ],
        ),
      ]),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final VoidCallback onTap;
  const _StatCard(
      {required this.icon,
      required this.label,
      required this.value,
      required this.onTap});

  @override
  Widget build(BuildContext context) => Expanded(
        child: Card(
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                Icon(icon, color: kPrimary, size: 28),
                const SizedBox(height: 8),
                Text(value,
                    style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: kPrimary)),
                Text(label,
                    style: const TextStyle(color: kTextMid, fontSize: 12)),
              ]),
            ),
          ),
        ),
      );
}

class _QuickLink extends StatelessWidget {
  final IconData icon;
  final String label;
  final String route;
  const _QuickLink(
      {required this.icon, required this.label, required this.route});

  @override
  Widget build(BuildContext context) => Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => Navigator.pushNamed(context, route),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(icon, color: kPrimary, size: 30),
            const SizedBox(height: 6),
            Text(label,
                textAlign: TextAlign.center,
                style: const TextStyle(
                    fontSize: 11,
                    color: kTextDark,
                    fontWeight: FontWeight.w500)),
          ]),
        ),
      );
}
