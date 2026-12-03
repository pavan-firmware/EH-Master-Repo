import 'package:flutter/material.dart';

import '../../../../core/api/api_client.dart';
import '../../../../core/config/app_config.dart';
import '../../../../core/theme/app_theme.dart';
import '../settings_ui.dart';

class SupportRequestPage extends StatefulWidget {
  const SupportRequestPage({
    super.key,
    this.apiClient,
    this.homeId,
  });

  final ApiClient? apiClient;
  final String? homeId;

  @override
  State<SupportRequestPage> createState() => _SupportRequestPageState();
}

class _SupportRequestPageState extends State<SupportRequestPage> {
  final _formKey = GlobalKey<FormState>();
  final _subject = TextEditingController(text: 'EH Home App Support Request');
  final _description = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _subject.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate() || _submitting) return;
    setState(() => _submitting = true);
    try {
      final client = widget.apiClient ??
          ApiClient.sharedClient ??
          ApiClient(baseUrl: AppConfig.backendBaseUrl);
      final res = await client.post(
        '/api/v1/support/tickets',
        body: {
          'subject': _subject.text.trim(),
          'message': _description.text.trim(),
          if (widget.homeId != null && widget.homeId!.isNotEmpty) 'homeId': widget.homeId,
        },
      );
      if (!mounted) return;
      final serverId = res is Map ? (res['ticketId'] ?? res['id'])?.toString() : null;
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Row(
            children: [
              const Icon(Icons.check_circle_rounded, color: Colors.white, size: 20),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  serverId != null
                      ? 'Support request submitted ($serverId). Our team will review your report.'
                      : 'Support request submitted. Our team will review your report.',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
          backgroundColor: const Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Could not send support request: $e'),
          backgroundColor: Colors.red.shade700,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tokens = context.ehColors;
    return NestedSettingsScaffold(
      title: 'Contact support',
      subtitle: 'Tell us what happened and we\'ll get back to you.',
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 28),
        children: [
          Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextFormField(
                  controller: _subject,
                  style: TextStyle(color: tokens.textPrimary, fontSize: 15),
                  validator: (v) => (v == null || v.trim().length < 3)
                      ? 'Please enter a short subject'
                      : null,
                  decoration: InputDecoration(
                    labelText: 'Subject',
                    filled: true,
                    fillColor: tokens.surfaceCard,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: tokens.borderSubtle),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _description,
                  maxLines: 6,
                  style: TextStyle(
                    color: tokens.textPrimary,
                    fontSize: 15,
                  ),
                  validator: (v) => (v == null || v.trim().length < 5)
                      ? 'Please describe the issue (at least 5 characters)'
                      : null,
                  decoration: InputDecoration(
                    hintText: 'How can we help? Describe your issue or question in detail...',
                    hintStyle: TextStyle(
                      color: tokens.textTertiary,
                      fontSize: 14,
                    ),
                    filled: true,
                    fillColor: tokens.surfaceCard,
                    contentPadding: const EdgeInsets.all(16),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: tokens.borderSubtle),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: tokens.borderSubtle),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: tokens.bluePrimary, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: tokens.bluePrimary,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(50),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: _submitting ? null : _submit,
                  child: _submitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text(
                          'Send request',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                        ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
