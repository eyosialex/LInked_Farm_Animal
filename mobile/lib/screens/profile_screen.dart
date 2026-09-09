import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../shared/widgets.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;

    if (user == null) {
      return const Center(child: CircularProgressIndicator(color: kPrimary));
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(children: [
        // Avatar + name
        const SizedBox(height: 12),
        CircleAvatar(
          radius: 44,
          backgroundColor: kPrimary.withOpacity(0.12),
          child: Text(
            user.fullName.substring(0, 1).toUpperCase(),
            style: const TextStyle(
                fontSize: 36, fontWeight: FontWeight.bold, color: kPrimary),
          ),
        ),
        const SizedBox(height: 12),
        Text(user.fullName,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
        const SizedBox(height: 4),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
          decoration: BoxDecoration(
            color: kPrimary.withOpacity(0.1),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Text(
            user.role.toUpperCase(),
            style: const TextStyle(
                color: kPrimary, fontWeight: FontWeight.w700, fontSize: 12),
          ),
        ),
        const SizedBox(height: 6),
        Text(user.email, style: const TextStyle(color: kTextMid)),
        const SizedBox(height: 24),

        // Menu sections
        _MenuSection(title: 'My Account', items: [
          _MenuItem(
            icon: Icons.person_outline,
            label: 'Edit Profile',
            onTap: () => Navigator.pushNamed(context, '/edit_profile'),
          ),
          _MenuItem(
            icon: Icons.lock_outline,
            label: 'Change Password',
            onTap: () => _showChangePasswordSheet(context),
          ),
        ]),
        const SizedBox(height: 12),
        _MenuSection(title: 'Activity', items: [
          if (user.role == 'farmer') ...[
            _MenuItem(
              icon: Icons.home_work_outlined,
              label: 'My Farms',
              onTap: () => Navigator.pushNamed(context, '/farms'),
            ),
            _MenuItem(
              icon: Icons.pets_outlined,
              label: 'My Animals',
              onTap: () => Navigator.pushNamed(context, '/animals'),
            ),
            _MenuItem(
              icon: Icons.calendar_today_outlined,
              label: 'My Bookings',
              onTap: () => Navigator.pushNamed(context, '/bookings'),
            ),
          ],
          _MenuItem(
            icon: Icons.work_outline,
            label: 'My Jobs & Applications',
            onTap: () => Navigator.pushNamed(context, '/jobs'),
          ),
          _MenuItem(
            icon: Icons.receipt_long_outlined,
            label: 'My Orders',
            onTap: () => Navigator.pushNamed(context, '/orders'),
          ),
          _MenuItem(
            icon: Icons.school_outlined,
            label: 'Learning Progress',
            onTap: () => Navigator.pushNamed(context, '/learning'),
          ),
          _MenuItem(
            icon: Icons.chat_bubble_outline,
            label: 'AI Chat History',
            onTap: () => Navigator.pushNamed(context, '/ai_history'),
          ),
        ]),
        const SizedBox(height: 12),
        _MenuSection(title: 'Support', items: [
          _MenuItem(
            icon: Icons.help_outline,
            label: 'Help & FAQ',
            onTap: () {},
          ),
          _MenuItem(
            icon: Icons.info_outline,
            label: 'About Animal Farm',
            onTap: () => _showAbout(context),
          ),
        ]),
        const SizedBox(height: 20),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            icon: const Icon(Icons.logout, color: Color(0xFFD32F2F)),
            label: const Text('Sign Out',
                style: TextStyle(color: Color(0xFFD32F2F))),
            style: OutlinedButton.styleFrom(
              side: const BorderSide(color: Color(0xFFD32F2F)),
            ),
            onPressed: () async {
              final ok = await showConfirmDialog(
                context,
                title: 'Sign Out',
                content: 'Are you sure you want to sign out?',
                confirmLabel: 'Sign Out',
              );
              if (ok && context.mounted) {
                await context.read<AuthProvider>().logout();
                Navigator.pushNamedAndRemoveUntil(
                    context, '/login', (_) => false);
              }
            },
          ),
        ),
        const SizedBox(height: 16),
      ]),
    );
  }
}

class _MenuSection extends StatelessWidget {
  final String title;
  final List<_MenuItem> items;
  const _MenuSection({required this.title, required this.items});

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 6),
            child: Text(title,
                style: const TextStyle(
                    color: kTextMid,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.5)),
          ),
          Card(
            child: Column(
              children: items.map((item) {
                final isLast = items.last == item;
                return Column(children: [
                  ListTile(
                    leading: Icon(item.icon, color: kPrimary, size: 22),
                    title: Text(item.label,
                        style: const TextStyle(fontSize: 15)),
                    trailing: const Icon(Icons.chevron_right,
                        color: kTextMid, size: 20),
                    onTap: item.onTap,
                  ),
                  if (!isLast)
                    const Divider(height: 1, indent: 56),
                ]);
              }).toList(),
            ),
          ),
        ],
      );
}

class _MenuItem {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  const _MenuItem(
      {required this.icon, required this.label, required this.onTap});
}

// ─── Change Password sheet ────────────────────────────────────
void _showChangePasswordSheet(BuildContext context) {
  final currentCtrl = TextEditingController();
  final newCtrl = TextEditingController();
  final confirmCtrl = TextEditingController();
  final formKey = GlobalKey<FormState>();

  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx2, ss) {
        bool saving = false;
        return Padding(
          padding: EdgeInsets.only(
              bottom: MediaQuery.of(ctx2).viewInsets.bottom,
              left: 20,
              right: 20,
              top: 20),
          child: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Text('Change Password',
                    style: TextStyle(
                        fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 16),
                TextFormField(
                  controller: currentCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                      labelText: 'Current Password'),
                  validator: (v) =>
                      (v == null || v.isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: newCtrl,
                  obscureText: true,
                  decoration:
                      const InputDecoration(labelText: 'New Password'),
                  validator: (v) => (v == null || v.length < 6)
                      ? 'Min 6 characters'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: confirmCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(
                      labelText: 'Confirm New Password'),
                  validator: (v) => v != newCtrl.text
                      ? 'Passwords do not match'
                      : null,
                ),
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: saving
                        ? null
                        : () async {
                            if (!formKey.currentState!.validate()) return;
                            ss(() => saving = true);
                            final ok = await ctx2
                                .read<AuthProvider>()
                                .changePassword(
                                  currentPassword: currentCtrl.text,
                                  newPassword: newCtrl.text,
                                );
                            if (ctx2.mounted) {
                              ss(() => saving = false);
                              Navigator.pop(ctx2);
                              ScaffoldMessenger.of(ctx2).showSnackBar(SnackBar(
                                content: Text(ok
                                    ? 'Password changed successfully'
                                    : ctx2
                                            .read<AuthProvider>()
                                            .error ??
                                        'Failed'),
                                backgroundColor:
                                    ok ? kPrimary : const Color(0xFFD32F2F),
                              ));
                            }
                          },
                    child: saving
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(
                                color: Colors.white, strokeWidth: 2))
                        : const Text('Update Password'),
                  ),
                ),
                const SizedBox(height: 12),
              ]),
            ),
          ),
        );
      },
    ),
  );
}

void _showAbout(BuildContext context) {
  showAboutDialog(
    context: context,
    applicationName: 'Animal Farm',
    applicationVersion: '1.0.0',
    applicationIcon:
        const Icon(Icons.agriculture, color: kPrimary, size: 40),
    children: const [
      Text(
          'Animal Farm is a digital livestock and farming ecosystem connecting farmers with AI guidance, advisors, marketplace, jobs, and learning resources.'),
    ],
  );
}
