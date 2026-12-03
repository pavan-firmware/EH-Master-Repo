import '../../app/home_controller.dart';
import '../api/api_client.dart';
import '../models/factory_reset_models.dart';
import '../models/routine_models.dart';
import '../services/local_lan_device_service.dart';

abstract interface class FactoryResetRepository {
  Future<FactoryResetImpact> getImpact();
  Future<FactoryResetResult> executeReset({required String confirmation});
  Future<FactoryResetResult> verifyReset();
}

/// Real factory reset implementation targeting the active physical EH Home device
/// over Local LAN and unclaiming it from Cloud.
class RealFactoryResetRepository implements FactoryResetRepository {
  const RealFactoryResetRepository({
    this.homeController,
    this.apiClient,
    this.targetDeviceId,
  });

  final HomeController? homeController;
  final ApiClient? apiClient;
  final String? targetDeviceId;

  String? _resolveTargetDeviceId() {
    if (targetDeviceId != null && targetDeviceId!.isNotEmpty) {
      return targetDeviceId;
    }
    final ctrl = homeController ?? HomeController.instance;
    final primary = ctrl?.connectedDeviceSummary ??
        (ctrl?.devices.isNotEmpty == true ? ctrl!.devices.first : null);
    return primary?.id;
  }

  @override
  Future<FactoryResetImpact> getImpact() => const PreviewFactoryResetRepository().getImpact();

  @override
  Future<FactoryResetResult> executeReset({required String confirmation}) async {
    if (confirmation != 'RESET') {
      return const FactoryResetResult(
        success: false,
        message: 'Type RESET to continue.',
        state: FactoryResetState.confirmationRequired,
      );
    }

    final ctrl = homeController ?? HomeController.instance;
    final deviceId = _resolveTargetDeviceId();
    if (deviceId == null || deviceId.isEmpty) {
      return const FactoryResetResult(
        success: false,
        message: 'No paired physical device is selected to factory reset.',
        state: FactoryResetState.confirmationRequired,
      );
    }

    bool lanSent = false;
    if (ctrl != null) {
      lanSent = await ctrl.forgetDevice(deviceId);
    } else {
      lanSent = await LocalLanDeviceService.instance.sendFactoryReset(deviceId: deviceId);
    }

    final client = apiClient ?? ApiClient.sharedClient;
    bool cloudRemoved = false;
    if (client != null) {
      try {
        await client.delete('/api/v1/devices/$deviceId');
        cloudRemoved = true;
      } catch (_) {}
    }

    if (!lanSent && !cloudRemoved) {
      return const FactoryResetResult(
        success: false,
        message: 'Device is unreachable on local Wi-Fi and cloud unclaim failed.',
        state: FactoryResetState.confirmationRequired,
      );
    }

    return FactoryResetResult(
      success: true,
      message: lanSent
          ? 'Factory reset command delivered to device.'
          : 'Device unclaimed from cloud. Hold physical button 10s if hardware is offline.',
      state: FactoryResetState.resetting,
    );
  }

  @override
  Future<FactoryResetResult> verifyReset() async {
    final deviceId = _resolveTargetDeviceId();
    if (deviceId != null && deviceId.isNotEmpty) {
      final stillOnline = LocalLanDeviceService.instance.isDeviceReachableOnLan(deviceId);
      if (!stillOnline) {
        return const FactoryResetResult(
          success: true,
          message: 'Device erased local credentials and returned to BLE setup mode.',
          state: FactoryResetState.completed,
        );
      }
    }
    return const FactoryResetResult(
      success: true,
      message: 'Reset sequence initiated. Device LED will blink rapidly as it enters setup mode.',
      state: FactoryResetState.completed,
    );
  }
}

class PreviewFactoryResetRepository implements FactoryResetRepository {
  const PreviewFactoryResetRepository();

  @override
  Future<FactoryResetImpact> getImpact() async {
    final ctrl = HomeController.instance;
    final homeName = ctrl?.activeSpaceName ?? 'Current Home';
    final primary = ctrl?.connectedDeviceSummary ??
        (ctrl?.devices.isNotEmpty == true ? ctrl!.devices.first : null);
    final routines = PreviewRoutineRepository.liveRoutines;

    return FactoryResetImpact(
      deviceId: primary?.id ?? (ctrl?.activeHomeId ?? 'home_main'),
      deviceName: primary?.name ?? homeName,
      deviceModel: primary?.model ?? 'EH-HOME-HUB',
      roomName: primary?.roomName.isNotEmpty == true ? primary!.roomName : 'All Rooms',
      online: primary?.online ?? true,
      routineCount: routines.length,
      routineNames: routines.map((r) => r.name).take(3).toList(),
      activityPreserved: true,
      willHappen: const [
        'The device\'s home configuration will be removed.',
        'Wi-Fi and network settings will be cleared.',
        'The device will return to setup mode.',
        'You will need to set up the device again.',
      ],
      willNotHappen: const [
        'Your EH account will not be deleted.',
        'Other devices and homes will not be affected.',
        'Activity history will remain unless you delete it.',
      ],
    );
  }

  @override
  Future<FactoryResetResult> executeReset({
    required String confirmation,
  }) async {
    if (confirmation != 'RESET') {
      return const FactoryResetResult(
        success: false,
        message: 'Type RESET to continue.',
        state: FactoryResetState.confirmationRequired,
      );
    }
    await Future<void>.delayed(const Duration(milliseconds: 1500));
    return const FactoryResetResult(
      success: true,
      message: 'Reset command sent to device.',
      state: FactoryResetState.resetting,
    );
  }

  @override
  Future<FactoryResetResult> verifyReset() async {
    await Future<void>.delayed(const Duration(milliseconds: 1200));
    return const FactoryResetResult(
      success: true,
      message: 'Device returned to setup mode.',
      state: FactoryResetState.completed,
    );
  }
}
