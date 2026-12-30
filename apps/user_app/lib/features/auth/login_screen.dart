import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/user_auth_api_service.dart';
import '../../core/widgets/app_section_header.dart';
import 'auth_session.dart';
import 'consent_notice.dart';
import 'otp_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _api = UserAuthApiService();
  final _phoneController = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _phoneController.addListener(_clearErrorOnPhoneChange);
  }

  @override
  void dispose() {
    _phoneController.removeListener(_clearErrorOnPhoneChange);
    _api.close();
    _phoneController.dispose();
    super.dispose();
  }

  void _clearErrorOnPhoneChange() {
    if (!_loading && _error != null) {
      setState(() => _error = null);
    }
  }

  Future<void> _requestOtp() async {
    final phone = _phoneController.text.trim();
    if (!_isValidLibyanPhone(phone)) {
      setState(() {
        _error =
            '\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u0631\u0642\u0645 \u0623\u0648 \u0627\u0644\u0631\u0645\u0632 \u0648\u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649';
      });
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final response = await _api.requestOtp(phone: phone);
      if (!mounted) {
        return;
      }
      await Navigator.of(context).pushNamed(
        AppRoutes.otp,
        arguments: OtpScreenArgs(
          phone: phone,
          challengeId: response.data.challengeId,
          expiresInSeconds: response.data.expiresInSeconds,
          developmentOtp: response.data.developmentOtp,
        ),
      );
    } catch (error) {
      if (!mounted) {
        return;
      }
      setState(() => _error = authErrorMessage(error));
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
            '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: AppColors.blue.withAlpha(12),
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: AppColors.blue.withAlpha(24)),
            ),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppSectionHeader(
                  title:
                      '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644',
                ),
                SizedBox(height: 8),
                Text(
                  '\u0627\u062d\u0641\u0638 \u0639\u0631\u0648\u0636\u0643 \u0627\u0644\u0645\u0641\u0636\u0644\u0629 \u0648\u062a\u0627\u0628\u0639\u0647\u0627 \u0645\u0646 \u0623\u064a \u062c\u0647\u0627\u0632',
                ),
                SizedBox(height: 8),
                Text(
                  '\u0633\u0646\u0631\u0633\u0644 \u0631\u0645\u0632 \u062a\u062d\u0642\u0642 \u0644\u0645\u0631\u0629 \u0648\u0627\u062d\u062f\u0629 \u0639\u0628\u0631 \u0648\u0627\u062a\u0633\u0627\u0628 \u0625\u0646 \u0623\u0645\u0643\u0646',
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          TextField(
            controller: _phoneController,
            keyboardType: TextInputType.phone,
            textInputAction: TextInputAction.done,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppColors.ink,
                  fontWeight: FontWeight.w800,
                ),
            enabled: !_loading,
            onSubmitted: (_) => _requestOtp(),
            decoration: InputDecoration(
              labelText:
                  '\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062a\u0641',
              hintText: '0912345678',
              hintStyle: TextStyle(color: AppColors.muted.withAlpha(135)),
              prefixIcon: const Icon(Icons.phone_outlined),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
              ),
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            Text(
              _error!,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.red,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ],
          const SizedBox(height: 16),
          const ConsentNotice(),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: _loading ? null : _requestOtp,
            child: _loading
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text(
                    '\u0625\u0631\u0633\u0627\u0644 \u0631\u0645\u0632 \u0627\u0644\u062a\u062d\u0642\u0642',
                  ),
          ),
          const SizedBox(height: 8),
          TextButton(
            onPressed: _loading ? null : () => Navigator.of(context).maybePop(),
            child: const Text(
              '\u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629 \u0628\u062f\u0648\u0646 \u062a\u0633\u062c\u064a\u0644',
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            '\u064a\u0645\u0643\u0646\u0643 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u062a\u0635\u0641\u062d \u0628\u062f\u0648\u0646 \u062a\u0633\u062c\u064a\u0644',
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  bool _isValidLibyanPhone(String value) {
    return RegExp(r'^(\+218|0)?9[1-6]\d{7}$').hasMatch(value.trim());
  }
}
