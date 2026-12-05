import 'package:flutter/material.dart';
import '../../theme/app_theme.dart';

/// Metadata-driven Smart Curtain control widget (Open / Stop / Close + 0-100% slider).
class CurtainControl extends StatelessWidget {
  const CurtainControl({
    super.key,
    required this.position,
    required this.onPositionChanged,
    this.onAction,
    this.label = 'Curtain Position',
  });

  final int position;
  final ValueChanged<int> onPositionChanged;
  final ValueChanged<String>? onAction;
  final String label;

  @override
  Widget build(BuildContext context) {
    final tokens = context.ehColors;
    final clamped = position.clamp(0, 100);

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: tokens.surfaceCard,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: tokens.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.curtains_rounded, size: 18, color: tokens.bluePrimary),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: tokens.textPrimary,
                  ),
                ),
              ),
              Text(
                '$clamped%',
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 13.5,
                  color: tokens.bluePrimary,
                ),
              ),
            ],
          ),
          Slider(
            value: clamped.toDouble(),
            min: 0,
            max: 100,
            divisions: 20,
            activeColor: tokens.bluePrimary,
            onChanged: (v) => onPositionChanged(v.round()),
          ),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () {
                    onAction?.call('open');
                    onPositionChanged(100);
                  },
                  icon: const Icon(Icons.unfold_more_rounded, size: 16),
                  label: const Text('Open'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => onAction?.call('stop'),
                  icon: const Icon(Icons.pause_rounded, size: 16),
                  label: const Text('Stop'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () {
                    onAction?.call('close');
                    onPositionChanged(0);
                  },
                  icon: const Icon(Icons.unfold_less_rounded, size: 16),
                  label: const Text('Close'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
