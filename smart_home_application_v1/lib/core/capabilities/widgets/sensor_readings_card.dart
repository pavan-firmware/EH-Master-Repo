import 'package:flutter/material.dart';
import '../../theme/app_theme.dart';

/// Displays live environmental & occupancy sensor telemetry reported by ESP32 / Hub.
class SensorReadingsCard extends StatelessWidget {
  const SensorReadingsCard({
    super.key,
    this.temperatureC,
    this.humidityPct,
    this.lux,
    this.motionDetected,
    this.batteryPct,
  });

  final double? temperatureC;
  final double? humidityPct;
  final int? lux;
  final bool? motionDetected;
  final int? batteryPct;

  @override
  Widget build(BuildContext context) {
    final tokens = context.ehColors;

    Widget tile(IconData icon, String title, String value, Color accent) {
      return Expanded(
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: tokens.surfaceElevated,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: tokens.borderSubtle),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, size: 18, color: accent),
              const SizedBox(height: 6),
              Text(
                value,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: tokens.textPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                title,
                style: TextStyle(fontSize: 11.5, color: tokens.textSecondary),
              ),
            ],
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: tokens.surfaceCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: tokens.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.sensors_rounded, size: 20, color: tokens.bluePrimary),
              const SizedBox(width: 8),
              Text(
                'Live Sensor Telemetry',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: tokens.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              tile(
                Icons.thermostat_rounded,
                'Temperature',
                temperatureC != null ? '${temperatureC!.toStringAsFixed(1)} °C' : '--',
                const Color(0xFFF59E0B),
              ),
              const SizedBox(width: 10),
              tile(
                Icons.water_drop_outlined,
                'Humidity',
                humidityPct != null ? '${humidityPct!.toStringAsFixed(0)} %' : '--',
                tokens.bluePrimary,
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              tile(
                Icons.directions_run_rounded,
                'Motion',
                motionDetected == null ? '--' : (motionDetected! ? 'Detected' : 'Clear'),
                motionDetected == true ? const Color(0xFFEF4444) : tokens.success,
              ),
              const SizedBox(width: 10),
              tile(
                Icons.wb_sunny_outlined,
                'Ambient Light',
                lux != null ? '$lux lx' : (batteryPct != null ? '$batteryPct%' : '--'),
                tokens.textSecondary,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
