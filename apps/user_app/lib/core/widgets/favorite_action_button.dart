import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../features/auth/auth_session.dart';
import '../../features/favorites/favorites_controller.dart';
import '../mock_data/mock_models.dart';
import '../notifications/local_offer_expiry_reminder_service.dart';

enum FavoriteTargetType { offer, store, category }

class FavoriteActionButton extends StatelessWidget {
  const FavoriteActionButton({
    super.key,
    required this.type,
    required this.id,
    this.label,
    this.compact = false,
    this.filled = false,
    this.offer,
  });

  final FavoriteTargetType type;
  final String id;
  final String? label;
  final bool compact;
  final bool filled;
  final MockDeal? offer;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([
        AuthSession.instance,
        FavoritesController.instance,
      ]),
      builder: (context, _) {
        final controller = FavoritesController.instance;
        final isFavorite = switch (type) {
          FavoriteTargetType.offer => controller.isOfferFavorite(id),
          FavoriteTargetType.store => controller.isStoreFavorite(id),
          FavoriteTargetType.category => controller.isCategoryFavorite(id),
        };
        final busy = controller.isBusy(type.name, id);
        final icon = isFavorite ? Icons.favorite : Icons.favorite_border;
        final text = label ?? _labelFor(type, isFavorite);
        final onPressed = busy || id.isEmpty
            ? null
            : () => _handleTap(context, controller, isFavorite);

        if (compact) {
          return IconButton.filled(
            onPressed: onPressed,
            icon: busy
                ? const SizedBox(
                    width: 17,
                    height: 17,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Icon(icon),
            tooltip: text,
            style: IconButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: AppColors.blue,
              minimumSize: const Size(30, 30),
              fixedSize: const Size(30, 30),
              padding: EdgeInsets.zero,
            ),
          );
        }

        if (filled) {
          return FilledButton.icon(
            onPressed: onPressed,
            icon: busy
                ? const SizedBox(
                    width: 17,
                    height: 17,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Icon(icon),
            label: Text(text),
          );
        }

        return OutlinedButton.icon(
          onPressed: onPressed,
          icon: busy
              ? const SizedBox(
                  width: 17,
                  height: 17,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Icon(icon, size: 18),
          label: Text(text),
        );
      },
    );
  }

  Future<void> _handleTap(
    BuildContext context,
    FavoritesController controller,
    bool wasFavorite,
  ) async {
    if (!AuthSession.instance.isAuthenticated) {
      final loggedIn = await AuthSession.instance.requireAuth(context);
      if (!context.mounted) return;
      if (!loggedIn) {
        _showMessage(
          context,
          '\u0633\u062c\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u062d\u0641\u0638 \u0639\u0631\u0648\u0636\u0643 \u0627\u0644\u0645\u0641\u0636\u0644\u0629',
        );
        return;
      }
      await controller.ensureLoaded();
    }

    final ok = switch (type) {
      FavoriteTargetType.offer => await controller.toggleOffer(id),
      FavoriteTargetType.store => await controller.toggleStore(id),
      FavoriteTargetType.category => await controller.toggleCategory(id),
    };
    if (!context.mounted) return;
    if (ok) {
      if (type == FavoriteTargetType.offer && offer != null) {
        final reminders = LocalOfferExpiryReminderService.instance;
        if (wasFavorite) {
          unawaited(reminders.cancelForOffer(id));
        } else {
          unawaited(reminders.scheduleForFavorite(offer!));
        }
      }
      _showMessage(context, _successMessage(type, wasFavorite));
    } else {
      _showMessage(context, controller.error ?? favoritesErrorMessage());
    }
  }
}

String _labelFor(FavoriteTargetType type, bool isFavorite) {
  return switch (type) {
    FavoriteTargetType.offer =>
      isFavorite ? '\u0645\u062d\u0641\u0648\u0638' : '\u062d\u0641\u0638',
    FavoriteTargetType.store => isFavorite
        ? '\u0645\u062a\u0627\u0628\u064e\u0639'
        : '\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u062c\u0631',
    FavoriteTargetType.category => isFavorite
        ? '\u0645\u062d\u0641\u0648\u0638\u0629'
        : '\u062d\u0641\u0638 \u0627\u0644\u0641\u0626\u0629',
  };
}

String _successMessage(FavoriteTargetType type, bool wasFavorite) {
  if (type == FavoriteTargetType.store) {
    return wasFavorite
        ? '\u062a\u0645 \u0625\u0644\u063a\u0627\u0621 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u062c\u0631'
        : '\u062a\u0645\u062a \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u062c\u0631';
  }
  return wasFavorite
      ? '\u062a\u0645\u062a \u0627\u0644\u0625\u0632\u0627\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0641\u0636\u0644\u0629'
      : '\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u0641\u064a \u0627\u0644\u0645\u0641\u0636\u0644\u0629';
}

void _showMessage(BuildContext context, String message) {
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
}
