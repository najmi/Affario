import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../features/auth/auth_session.dart';
import '../mock_data/mock_models.dart';
import '../state/followed_stores_repository.dart';

class FollowStoreButton extends StatefulWidget {
  const FollowStoreButton({
    super.key,
    required this.store,
    this.repository,
    this.isSignedIn,
  });

  final MockStore store;
  final FollowedStoresRepository? repository;

  /// For tests; defaults to the current sign-in.
  final bool Function()? isSignedIn;

  /// The sign-in hint is shown once per app launch, so it never nags.
  static bool _hintShown = false;

  @visibleForTesting
  static void resetHintForTesting() => _hintShown = false;

  @override
  State<FollowStoreButton> createState() => _FollowStoreButtonState();
}

class _FollowStoreButtonState extends State<FollowStoreButton> {
  late final FollowedStoresRepository _repository =
      widget.repository ?? FollowedStoresRepository.instance;
  late final Future<void> _loadFuture = _repository.load();

  @override
  void initState() {
    super.initState();
    _repository.addListener(_onChanged);
  }

  @override
  void dispose() {
    _repository.removeListener(_onChanged);
    super.dispose();
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  // Following works without an account, but alerts for the store's new
  // offers need one: say so at the moment it matters, once.
  void _maybeSuggestSignIn() {
    final signedIn =
        (widget.isSignedIn ?? () => AuthSession.instance.isAuthenticated)();
    if (signedIn || FollowStoreButton._hintShown) return;
    FollowStoreButton._hintShown = true;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(
        key: const ValueKey('follow-sign-in-hint'),
        duration: const Duration(seconds: 6),
        content: const Text(
            'تمت المتابعة. سجّل الدخول ليصلك تنبيه بعروض المتجر الجديدة.'),
        action: SnackBarAction(
          label: 'تسجيل الدخول',
          onPressed: () => Navigator.of(context).pushNamed(AppRoutes.login),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<void>(
      future: _loadFuture,
      builder: (context, _) {
        final followed = _repository.isFollowed(widget.store.id);
        return OutlinedButton.icon(
          key: ValueKey('follow-store-${widget.store.id}'),
          onPressed: () {
            if (followed) {
              unawaited(_repository.unfollow(widget.store.id));
            } else {
              unawaited(_repository.follow(widget.store));
              _maybeSuggestSignIn();
            }
          },
          icon: Icon(
            followed ? Icons.check_circle : Icons.add_circle_outline,
          ),
          label: Text(followed ? '✓ متابَع' : 'متابعة'),
          style: OutlinedButton.styleFrom(
            foregroundColor: followed ? Colors.green.shade700 : AppColors.blue,
            backgroundColor:
                followed ? Colors.green.withAlpha(18) : Colors.transparent,
            side: BorderSide(
              color: followed ? Colors.green.shade600 : AppColors.line,
            ),
          ),
        );
      },
    );
  }
}
