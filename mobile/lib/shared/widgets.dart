import 'package:flutter/material.dart';
import '../core/theme.dart';

// ─── Loading overlay ──────────────────────────────────────────

class LoadingOverlay extends StatelessWidget {
  final bool loading;
  final Widget child;
  const LoadingOverlay({super.key, required this.loading, required this.child});

  @override
  Widget build(BuildContext context) => Stack(children: [
        child,
        if (loading)
          const ColoredBox(
            color: Colors.black26,
            child: Center(child: CircularProgressIndicator(color: kPrimary)),
          ),
      ]);
}

// ─── Error banner ──────────────────────────────────────────────

class ErrorBanner extends StatelessWidget {
  final String? error;
  const ErrorBanner({super.key, this.error});

  @override
  Widget build(BuildContext context) {
    if (error == null) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      color: const Color(0xFFFFEBEE),
      child: Row(children: [
        const Icon(Icons.error_outline, color: Color(0xFFD32F2F), size: 18),
        const SizedBox(width: 8),
        Expanded(
          child: Text(error!,
              style: const TextStyle(color: Color(0xFFD32F2F), fontSize: 13)),
        ),
      ]),
    );
  }
}

// ─── Section header ────────────────────────────────────────────

class SectionHeader extends StatelessWidget {
  final String title;
  final Widget? trailing;
  const SectionHeader({super.key, required this.title, this.trailing});

  @override
  Widget build(BuildContext context) => Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(title,
              style: const TextStyle(
                  fontSize: 17, fontWeight: FontWeight.bold, color: kTextDark)),
          if (trailing != null) trailing!,
        ],
      );
}

// ─── Status chip ───────────────────────────────────────────────

class StatusChip extends StatelessWidget {
  final String label;
  final Color color;
  const StatusChip({super.key, required this.label, required this.color});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration:
            BoxDecoration(color: color.withOpacity(0.12), borderRadius: BorderRadius.circular(20)),
        child: Text(label.replaceAll('_', ' ').toUpperCase(),
            style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w700)),
      );
}

// ─── Risk badge ────────────────────────────────────────────────

class RiskBadge extends StatelessWidget {
  final String? riskLevel;
  const RiskBadge({super.key, this.riskLevel});

  Color get _color {
    switch (riskLevel) {
      case 'high': return const Color(0xFFD32F2F);
      case 'medium': return const Color(0xFFF57C00);
      default: return const Color(0xFF2E7D32);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (riskLevel == null) return const SizedBox.shrink();
    return StatusChip(
      label: riskLevel == 'high'
          ? '⚠ High Risk'
          : riskLevel == 'medium'
              ? 'Medium Risk'
              : 'Low Risk',
      color: _color,
    );
  }
}

// ─── Empty state ───────────────────────────────────────────────

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? action;

  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    this.action,
  });

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 64, color: kPrimaryLight.withOpacity(0.5)),
            const SizedBox(height: 16),
            Text(title,
                textAlign: TextAlign.center,
                style: const TextStyle(
                    fontSize: 18, fontWeight: FontWeight.bold, color: kTextMid)),
            if (subtitle != null) ...[
              const SizedBox(height: 8),
              Text(subtitle!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 14, color: kTextMid)),
            ],
            if (action != null) ...[const SizedBox(height: 20), action!],
          ]),
        ),
      );
}

// ─── Info row ──────────────────────────────────────────────────

class InfoRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const InfoRow({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 5),
        child: Row(children: [
          Icon(icon, size: 18, color: kPrimary),
          const SizedBox(width: 10),
          Text('$label: ',
              style: const TextStyle(
                  fontSize: 14, color: kTextMid, fontWeight: FontWeight.w500)),
          Expanded(
              child: Text(value,
                  style: const TextStyle(fontSize: 14, color: kTextDark))),
        ]),
      );
}

// ─── Confirm dialog ────────────────────────────────────────────

Future<bool> showConfirmDialog(
  BuildContext context, {
  required String title,
  required String content,
  String confirmLabel = 'Delete',
  Color confirmColor = const Color(0xFFD32F2F),
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(title),
      content: Text(content),
      actions: [
        TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel')),
        ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: confirmColor),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(confirmLabel,
                style: const TextStyle(color: Colors.white))),
      ],
    ),
  );
  return result ?? false;
}
