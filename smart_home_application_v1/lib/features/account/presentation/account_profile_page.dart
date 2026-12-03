import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/models/access_control_models.dart';
import '../../../core/repositories/account_home_repository.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/iana_timezones.dart';
import '../../auth/auth_controller.dart';

class AccountProfilePage extends StatefulWidget {
  const AccountProfilePage({
    super.key,
    required this.repository,
    this.authController,
  });

  final AccountHomeRepository repository;
  final AuthController? authController;

  @override
  State<AccountProfilePage> createState() => _AccountProfilePageState();
}

class _AccountProfilePageState extends State<AccountProfilePage> {
  UserAccountProfile? _profile;
  List<AccountSessionItem> _sessions = [];
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final profile = await widget.repository.getAccountProfile();
      final sessions = await widget.repository.listSessions();
      if (mounted) {
        setState(() {
          _profile = profile;
          _sessions = sessions;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  static const MethodChannel _systemChannel = MethodChannel('eh_home/system_ble');

  ImageProvider<Object>? _buildAvatarImageProvider(String? avatarUrl) {
    if (avatarUrl == null || avatarUrl.trim().isEmpty) return null;
    final trimmed = avatarUrl.trim();
    if (trimmed.startsWith('data:image/')) {
      final commaIdx = trimmed.indexOf(',');
      if (commaIdx > 0 && commaIdx + 1 < trimmed.length) {
        try {
          final bytes = base64Decode(trimmed.substring(commaIdx + 1));
          return MemoryImage(bytes);
        } catch (_) {
          return null;
        }
      }
      return null;
    }
    return NetworkImage(trimmed);
  }

  Future<void> _showEditProfileDialog() async {
    if (_profile == null) return;
    final nameCtrl = TextEditingController(text: _profile!.fullName ?? '');
    final phoneCtrl = TextEditingController(text: _profile!.phoneNumber ?? '');
    String selectedTimezone = _profile!.timezone.trim().isNotEmpty
        ? _profile!.timezone.trim()
        : 'UTC';

    final saved = await showDialog<bool>(
      context: context,
      builder: (ctx) {
        final tokens = ctx.ehColors;
        return StatefulBuilder(
          builder: (ctx, setDialogState) => AlertDialog(
            backgroundColor: tokens.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            titlePadding: const EdgeInsets.fromLTRB(24, 22, 24, 8),
            contentPadding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 18),
            title: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: tokens.iconBgBlue,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(Icons.person_outline_rounded, color: tokens.bluePrimary, size: 20),
                ),
                const SizedBox(width: 12),
                Text(
                  'Edit Profile',
                  style: TextStyle(color: tokens.textPrimary, fontWeight: FontWeight.w800, fontSize: 18),
                ),
              ],
            ),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(
                      color: tokens.surfaceElevated,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: tokens.borderSubtle),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.email_outlined, size: 18, color: tokens.textSecondary),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Account Email', style: TextStyle(fontSize: 11, color: tokens.textTertiary)),
                              Text(
                                _profile!.email,
                                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: tokens.textPrimary),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: nameCtrl,
                    style: TextStyle(color: tokens.textPrimary),
                    decoration: InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: const Icon(Icons.badge_outlined, size: 20),
                      filled: true,
                      fillColor: tokens.surfaceElevated,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    style: TextStyle(color: tokens.textPrimary),
                    decoration: InputDecoration(
                      labelText: 'Phone Number',
                      hintText: '+91 98765 43210',
                      prefixIcon: const Icon(Icons.phone_outlined, size: 20),
                      filled: true,
                      fillColor: tokens.surfaceElevated,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  InkWell(
                    borderRadius: BorderRadius.circular(14),
                    onTap: () async {
                      final picked = await showIanaTimezonePicker(
                        ctx,
                        initialValue: selectedTimezone,
                      );
                      if (picked != null && picked.isNotEmpty) {
                        setDialogState(() => selectedTimezone = picked);
                      }
                    },
                    child: InputDecorator(
                      decoration: InputDecoration(
                        labelText: 'Timezone',
                        prefixIcon: const Icon(Icons.public_rounded, size: 20),
                        suffixIcon: const Icon(Icons.keyboard_arrow_down_rounded),
                        filled: true,
                        fillColor: tokens.surfaceElevated,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text(
                        selectedTimezone,
                        style: TextStyle(color: tokens.textPrimary, fontSize: 14.5),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              FilledButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Save Changes'),
              ),
            ],
          ),
        );
      },
    );

    if (saved == true) {
      try {
        final nextName = nameCtrl.text.trim().isNotEmpty
            ? nameCtrl.text.trim()
            : _profile!.fullName;
        final nextPhone = phoneCtrl.text.trim().isNotEmpty
            ? phoneCtrl.text.trim()
            : _profile!.phoneNumber;
        final updated = await widget.repository.updateAccountProfile(
          fullName: nextName,
          phoneNumber: nextPhone,
          timezone: selectedTimezone,
        );
        await widget.authController?.syncLocalUserProfile(fullName: updated.fullName);
        if (mounted) {
          setState(() => _profile = updated);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Profile updated successfully')),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Failed to update profile: $e')),
          );
        }
      }
    }
  }

  Future<void> _showAvatarPickerDialog() async {
    final avatarOptions = [
      {'name': 'Default Blue', 'val': 'https://api.dicebear.com/7.x/bottts/png?seed=HomeAdmin'},
      {'name': 'Smart Tech', 'val': 'https://api.dicebear.com/7.x/identicon/png?seed=SmartTech'},
      {'name': 'Home Eco', 'val': 'https://api.dicebear.com/7.x/bottts/png?seed=GreenEco'},
      {'name': 'Minimalist', 'val': 'https://api.dicebear.com/7.x/shapes/png?seed=Minimalist'},
    ];

    final existingUrl = _profile?.avatarUrl ?? '';
    final customUrlCtrl = TextEditingController(
      text: existingUrl.startsWith('data:image/') ? '' : existingUrl,
    );

    final selected = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (bCtx) => SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(24, 8, 24, MediaQuery.of(bCtx).viewInsets.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Change Profile Picture / Avatar', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () async {
                    try {
                      final dataUrl = await _systemChannel.invokeMethod<String>('pickProfilePhoto');
                      if (dataUrl != null && dataUrl.isNotEmpty && bCtx.mounted) {
                        Navigator.pop(bCtx, dataUrl);
                      }
                    } catch (e) {
                      if (bCtx.mounted) {
                        ScaffoldMessenger.of(bCtx).showSnackBar(
                          SnackBar(content: Text('Could not pick photo: $e')),
                        );
                      }
                    }
                  },
                  icon: const Icon(Icons.photo_library_outlined),
                  label: const Text('Upload Photo from Gallery'),
                ),
              ),
              const SizedBox(height: 16),
              const Text('Or choose an avatar preset:'),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: avatarOptions.map((opt) {
                  return GestureDetector(
                    onTap: () => Navigator.pop(bCtx, opt['val']),
                    child: Column(
                      children: [
                        CircleAvatar(
                          radius: 28,
                          backgroundImage: NetworkImage(opt['val']!),
                        ),
                        const SizedBox(height: 6),
                        Text(opt['name']!, style: const TextStyle(fontSize: 11)),
                      ],
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 20),
              TextField(
                controller: customUrlCtrl,
                decoration: const InputDecoration(
                  labelText: 'Or enter custom Image / Avatar URL',
                  hintText: 'https://...',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.image_outlined),
                ),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: () => Navigator.pop(bCtx, customUrlCtrl.text.trim()),
                  icon: const Icon(Icons.check_rounded),
                  label: const Text('Save Picture'),
                ),
              ),
            ],
          ),
        ),
      ),
    );

    if (selected != null && selected.isNotEmpty) {
      try {
        final updated = await widget.repository.updateAccountProfile(
          avatarUrl: selected,
        );
        await widget.authController?.syncLocalUserProfile(fullName: updated.fullName);
        if (mounted) {
          setState(() => _profile = updated);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Profile picture updated successfully.')),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Failed to update picture: $e')),
          );
        }
      }
    }
  }

  Future<void> _showChangePasswordDialog() async {
    final oldCtrl = TextEditingController();
    final newCtrl = TextEditingController();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) {
        final tokens = ctx.ehColors;
        return AlertDialog(
          backgroundColor: tokens.surfaceCard,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          titlePadding: const EdgeInsets.fromLTRB(24, 22, 24, 8),
          contentPadding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
          actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 18),
          title: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: tokens.iconBgBlue,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(Icons.lock_reset_rounded, color: tokens.bluePrimary, size: 20),
              ),
              const SizedBox(width: 12),
              Text(
                'Change Password',
                style: TextStyle(color: tokens.textPrimary, fontWeight: FontWeight.w800, fontSize: 18),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: oldCtrl,
                obscureText: true,
                style: TextStyle(color: tokens.textPrimary),
                decoration: InputDecoration(
                  labelText: 'Current Password',
                  prefixIcon: const Icon(Icons.lock_outline_rounded, size: 20),
                  filled: true,
                  fillColor: tokens.surfaceElevated,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: newCtrl,
                obscureText: true,
                style: TextStyle(color: tokens.textPrimary),
                decoration: InputDecoration(
                  labelText: 'New Password (min 8 chars)',
                  prefixIcon: const Icon(Icons.vpn_key_outlined, size: 20),
                  filled: true,
                  fillColor: tokens.surfaceElevated,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Update Password'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      try {
        await widget.repository.changePassword(
          oldPassword: oldCtrl.text,
          newPassword: newCtrl.text,
        );
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Password updated. Other sessions revoked.')),
          );
        }
        _loadData();
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Error: $e')),
          );
        }
      }
    }
  }

  Future<void> _revokeSession(String sessionId) async {
    try {
      await widget.repository.revokeSession(sessionId);
      setState(() {
        _sessions.removeWhere((s) => s.id == sessionId);
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Session revoked successfully')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to revoke session: $e')),
        );
      }
    }
  }

  Future<void> _revokeOtherSessions() async {
    if (_sessions.length <= 1) return;
    final toRevoke = _sessions.skip(1).toList();
    for (final s in toRevoke) {
      try {
        await widget.repository.revokeSession(s.id);
      } catch (_) {}
    }
    if (mounted) {
      await _loadData();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Revoked ${toRevoke.length} older session(s)')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final tokens = context.ehColors;
    return Scaffold(
      backgroundColor: tokens.bgApp,
      appBar: AppBar(
        backgroundColor: tokens.bgApp,
        elevation: 0,
        title: Text(
          'Account & Security',
          style: TextStyle(color: tokens.textPrimary, fontWeight: FontWeight.w800, fontSize: 18),
        ),
        actions: [
          IconButton(
            icon: Icon(Icons.refresh_rounded, color: tokens.headerAction),
            onPressed: _loadData,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _errorMessage != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.cloud_off_rounded, size: 42, color: tokens.textTertiary),
                        const SizedBox(height: 12),
                        Text('Error: $_errorMessage', textAlign: TextAlign.center, style: TextStyle(color: const Color(0xFFEF4444))),
                        const SizedBox(height: 16),
                        FilledButton.icon(onPressed: _loadData, icon: const Icon(Icons.refresh_rounded), label: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(18, 12, 18, 32),
                  children: [
                    // Profile Header Card
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: tokens.surfaceCard,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: tokens.borderSubtle),
                      ),
                      child: Row(
                        children: [
                          Stack(
                            children: [
                              CircleAvatar(
                                radius: 34,
                                backgroundColor: tokens.iconBgBlue,
                                backgroundImage: _buildAvatarImageProvider(_profile?.avatarUrl),
                                child: _buildAvatarImageProvider(_profile?.avatarUrl) == null
                                    ? Text(
                                        (_profile?.fullName?.isNotEmpty == true
                                                ? _profile!.fullName!
                                                : _profile?.email ?? 'U')[0]
                                            .toUpperCase(),
                                        style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: tokens.bluePrimary),
                                      )
                                    : null,
                              ),
                              Positioned(
                                right: 0,
                                bottom: 0,
                                child: GestureDetector(
                                  onTap: _showAvatarPickerDialog,
                                  child: Container(
                                    padding: const EdgeInsets.all(5),
                                    decoration: BoxDecoration(
                                      color: tokens.bluePrimary,
                                      shape: BoxShape.circle,
                                      border: Border.all(color: tokens.surfaceCard, width: 2),
                                    ),
                                    child: const Icon(Icons.camera_alt_rounded, size: 13, color: Colors.white),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  _profile?.fullName ?? 'Unnamed User',
                                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: tokens.textPrimary),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  _profile?.email ?? '',
                                  style: TextStyle(fontSize: 13, color: tokens.textSecondary),
                                ),
                                const SizedBox(height: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: tokens.surfaceElevated,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: tokens.borderSubtle),
                                  ),
                                  child: Text(
                                    'Timezone: ${_profile?.timezone ?? 'UTC'}',
                                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: tokens.textSecondary),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          IconButton.filledTonal(
                            icon: const Icon(Icons.edit_outlined, size: 20),
                            tooltip: 'Edit Profile',
                            onPressed: _showEditProfileDialog,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),

                    // Security & Password Section
                    Text(
                      'SECURITY',
                      style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, letterSpacing: 0.8, color: tokens.textTertiary),
                    ),
                    const SizedBox(height: 10),
                    Material(
                      color: tokens.surfaceCard,
                      clipBehavior: Clip.antiAlias,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                        side: BorderSide(color: tokens.borderSubtle),
                      ),
                      child: ListTile(
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        leading: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: tokens.iconBgBlue,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(Icons.lock_outline_rounded, color: tokens.bluePrimary, size: 22),
                        ),
                        title: Text('Change Password', style: TextStyle(fontWeight: FontWeight.w700, color: tokens.textPrimary)),
                        subtitle: Padding(
                          padding: const EdgeInsets.only(top: 3),
                          child: Text('Update password and secure your account', style: TextStyle(fontSize: 12.5, color: tokens.textSecondary)),
                        ),
                        trailing: Icon(Icons.chevron_right_rounded, color: tokens.textTertiary),
                        onTap: _showChangePasswordDialog,
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Active Sessions Section
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'ACTIVE DEVICE SESSIONS (${_sessions.length})',
                          style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, letterSpacing: 0.8, color: tokens.textTertiary),
                        ),
                        if (_sessions.length > 1)
                          TextButton(
                            onPressed: _revokeOtherSessions,
                            child: Text('Sign out others', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: const Color(0xFFEF4444))),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    if (_sessions.isEmpty)
                      Container(
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          color: tokens.surfaceCard,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: tokens.borderSubtle),
                        ),
                        child: Text('No active device sessions found.', style: TextStyle(color: tokens.textSecondary)),
                      )
                    else
                      ..._sessions.map((s) => Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Material(
                              color: tokens.surfaceCard,
                              clipBehavior: Clip.antiAlias,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(16),
                                side: BorderSide(color: tokens.borderSubtle),
                              ),
                              child: ListTile(
                                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                                leading: Container(
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: tokens.surfaceElevated,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Icon(Icons.phone_android_rounded, color: tokens.bluePrimary, size: 22),
                                ),
                                title: Text(s.deviceName, style: TextStyle(fontWeight: FontWeight.w700, color: tokens.textPrimary)),
                                subtitle: Padding(
                                  padding: const EdgeInsets.only(top: 3),
                                  child: Text('${s.ipAddress} • ${s.userAgent}', style: TextStyle(fontSize: 12, color: tokens.textSecondary)),
                                ),
                                trailing: IconButton(
                                  icon: Icon(Icons.delete_outline_rounded, color: const Color(0xFFEF4444)),
                                  tooltip: 'Revoke session',
                                  onPressed: () => _revokeSession(s.id),
                                ),
                              ),
                            ),
                          )),
                  ],
                ),
    );
  }
}
