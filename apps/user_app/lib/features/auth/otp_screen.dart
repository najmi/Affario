import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/user_auth_api_service.dart';
import '../../core/widgets/app_section_header.dart';
import 'auth_session.dart';

class OtpScreenArgs {
  const OtpScreenArgs({
    required this.phone,
    required this.challengeId,
    required this.expiresInSeconds,
    this.developmentOtp,
  });

  final String phone;
  final String challengeId;
  final int expiresInSeconds;
  final String? developmentOtp;
}

class OtpScreen extends StatefulWidget {
  const OtpScreen({super.key});

  @override
  State<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends State<OtpScreen> {
  static const _resendCooldownSeconds = 60;

  final _api = UserAuthApiService();
  final _codeController = TextEditingController();
  bool _loading = false;
  bool _resending = false;
  bool _countdownStarted = false;
  int _resendSecondsRemaining = _resendCooldownSeconds;
  Timer? _resendTimer;
  String? _error;
  String? _developmentOtp;
  OtpScreenArgs? _args;

  bool get _canResend =>
      !_loading && !_resending && _resendSecondsRemaining <= 0;

  @override
  void initState() {
    super.initState();
    _codeController.addListener(_clearErrorOnCodeChange);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _args ??= ModalRoute.of(context)?.settings.arguments as OtpScreenArgs?;
    _developmentOtp ??= _args?.developmentOtp;
    if (!_countdownStarted && _args != null) {
      _countdownStarted = true;
      _startResendCountdown(notifyImmediately: false);
    }
  }

  @override
  void dispose() {
    _resendTimer?.cancel();
    _codeController.removeListener(_clearErrorOnCodeChange);
    _api.close();
    _codeController.dispose();
    super.dispose();
  }

  void _startResendCountdown({bool notifyImmediately = true}) {
    _resendTimer?.cancel();
    if (notifyImmediately && mounted) {
      setState(() => _resendSecondsRemaining = _resendCooldownSeconds);
    } else {
      _resendSecondsRemaining = _resendCooldownSeconds;
    }
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_resendSecondsRemaining <= 1) {
        timer.cancel();
        setState(() => _resendSecondsRemaining = 0);
        return;
      }
      setState(() => _resendSecondsRemaining -= 1);
    });
  }

  void _clearErrorOnCodeChange() {
    if (!_loading && !_resending && _error != null) {
      setState(() => _error = null);
    }
  }

  Future<void> _verify() async {
    final args = _args;
    final code = _codeController.text.trim();
    if (args == null || !RegExp(r'^\d{6}$').hasMatch(code)) {
      setState(() {
        _error =
            '\u0627\u0644\u0631\u0645\u0632 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d \u0623\u0648 \u0627\u0646\u062a\u0647\u062a \u0635\u0644\u0627\u062d\u064a\u062a\u0647';
      });
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final response = await _api.verifyOtp(phone: args.phone, code: code);
      await AuthSession.instance.completeLogin(
        response.data,
        phone: args.phone,
      );
      if (!mounted) {
        return;
      }
      Navigator.of(context).popUntil((route) => route.isFirst);
    } catch (error) {
      if (mounted) {
        setState(() => _error = authErrorMessage(error));
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _resend() async {
    final args = _args;
    if (args == null || !_canResend) {
      return;
    }
    setState(() {
      _resending = true;
      _error = null;
    });
    try {
      final response = await _api.requestOtp(phone: args.phone);
      if (!mounted) {
        return;
      }
      setState(() => _developmentOtp = response.data.developmentOtp);
      _startResendCountdown();
    } catch (error) {
      if (mounted) {
        setState(() => _error = authErrorMessage(error));
      }
    } finally {
      if (mounted) {
        setState(() => _resending = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final args = _args;
    final resendLabel = _resending
        ? '\u062c\u0627\u0631\u064a \u0627\u0644\u0625\u0631\u0633\u0627\u0644...'
        : _resendSecondsRemaining > 0
            ? '\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0628\u0639\u062f $_resendSecondsRemaining \u062b\u0627\u0646\u064a\u0629'
            : '\u0625\u0639\u0627\u062f\u0629 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0645\u0632';

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          '\u0623\u062f\u062e\u0644 \u0631\u0645\u0632 \u0627\u0644\u062a\u062d\u0642\u0642',
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
        children: [
          const AppSectionHeader(
            title:
                '\u0623\u062f\u062e\u0644 \u0631\u0645\u0632 \u0627\u0644\u062a\u062d\u0642\u0642',
          ),
          const SizedBox(height: 8),
          Text(
            args == null
                ? '\u062a\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0637\u0644\u0628 \u0627\u0644\u062a\u062d\u0642\u0642'
                : '\u0623\u0631\u0633\u0644\u0646\u0627 \u0631\u0645\u0632\u0627\u064b \u0625\u0644\u0649 \u0631\u0642\u0645\u0643 ${args.phone}',
          ),
          if (_developmentOtp != null && _developmentOtp!.isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.gold.withAlpha(35),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.gold.withAlpha(90)),
              ),
              child: Text(
                '\u0631\u0645\u0632 \u0627\u0644\u062a\u0637\u0648\u064a\u0631: $_developmentOtp',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      fontWeight: FontWeight.w900,
                      color: AppColors.blueDark,
                    ),
              ),
            ),
          ],
          const SizedBox(height: 18),
          TextField(
            controller: _codeController,
            enabled: !_loading,
            keyboardType: TextInputType.number,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: AppColors.ink,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                ),
            maxLength: 6,
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(6),
            ],
            decoration: InputDecoration(
              counterText: '',
              hintText: '000000',
              hintStyle: TextStyle(color: AppColors.muted.withAlpha(135)),
              filled: true,
              fillColor: Colors.white,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
              ),
            ),
            onSubmitted: (_) => _verify(),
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
          FilledButton(
            onPressed: _loading ? null : _verify,
            child: _loading
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text('\u062a\u0623\u0643\u064a\u062f'),
          ),
          const SizedBox(height: 8),
          TextButton(
            onPressed: _loading ? null : () => Navigator.of(context).maybePop(),
            child: const Text(
              '\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0631\u0642\u0645',
            ),
          ),
          TextButton(
            onPressed: _canResend ? _resend : null,
            child: Text(resendLabel),
          ),
        ],
      ),
    );
  }
}
