import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/models/category_display_config.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../auth/auth_session.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';
import 'favorites_controller.dart';

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});

  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  final _refreshThrottle = RefreshThrottle();

  @override
  void initState() {
    super.initState();
    FavoritesController.instance.ensureLoaded();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([
        AuthSession.instance,
        FavoritesController.instance,
      ]),
      builder: (context, _) {
        final session = AuthSession.instance;
        final controller = FavoritesController.instance;

        if (!session.isAuthenticated) {
          return const _GuestFavorites();
        }

        if (controller.loading) {
          return const _FavoritesScaffold(
            children: [
              SizedBox(height: 90),
              Center(child: CircularProgressIndicator()),
              SizedBox(height: 12),
              Center(
                  child: Text(
                      '\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0645\u0641\u0636\u0644\u0629...')),
            ],
          );
        }

        final hasItems = controller.offers.isNotEmpty ||
            controller.stores.isNotEmpty ||
            controller.categories.isNotEmpty;

        return RefreshIndicator(
          onRefresh: () => _refreshThrottle.run(controller.load),
          child: _FavoritesScaffold(
            children: [
              if (controller.error != null && !hasItems) ...[
                EmptyState(
                  title:
                      '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0645\u0641\u0636\u0644\u0629',
                  message: controller.error!,
                  icon: Icons.wifi_off_outlined,
                  actionLabel:
                      '\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629',
                  onAction: controller.load,
                ),
              ] else if (!hasItems) ...[
                EmptyState(
                  title:
                      '\u0644\u0645 \u062a\u062d\u0641\u0638 \u0623\u064a \u0639\u0631\u0648\u0636 \u0628\u0639\u062f',
                  message:
                      '\u0627\u0628\u062f\u0623 \u0628\u062d\u0641\u0638 \u0627\u0644\u0639\u0631\u0648\u0636 \u0623\u0648 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062a\u0627\u062c\u0631 \u0644\u062a\u0638\u0647\u0631 \u0647\u0646\u0627.',
                  icon: Icons.favorite_border,
                  actionLabel:
                      '\u062a\u0635\u0641\u062d \u0627\u0644\u0639\u0631\u0648\u0636',
                  onAction: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text(
                          '\u0627\u0641\u062a\u062d \u062a\u0628\u0648\u064a\u0628 \u0627\u0644\u0639\u0631\u0648\u0636 \u0645\u0646 \u0627\u0644\u0623\u0633\u0641\u0644',
                        ),
                      ),
                    );
                  },
                ),
              ] else ...[
                if (controller.error != null) ...[
                  _InlineMessage(message: controller.error!),
                  const SizedBox(height: 12),
                ],
                if (controller.offers.isNotEmpty) ...[
                  const AppSectionHeader(
                    title:
                        '\u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0645\u062d\u0641\u0648\u0638\u0629',
                  ),
                  const SizedBox(height: 12),
                  for (final deal in controller.offers)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: DealCard(
                        deal: deal,
                        onTap: () => showPublicDealDetailsSheet(
                          context,
                          deal.id,
                          initialDeal: deal,
                        ),
                      ),
                    ),
                ],
                if (controller.stores.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  const AppSectionHeader(
                    title:
                        '\u0627\u0644\u0645\u062a\u0627\u062c\u0631 \u0627\u0644\u0645\u062a\u0627\u0628\u0639\u0629',
                  ),
                  const SizedBox(height: 12),
                  for (final store in controller.stores)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _FavoriteStoreCard(store: store),
                    ),
                ],
                if (controller.categories.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  const AppSectionHeader(
                    title:
                        '\u0627\u0644\u0641\u0626\u0627\u062a \u0627\u0644\u0645\u062d\u0641\u0648\u0638\u0629',
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final category in controller.categories)
                        InputChip(
                          label: Text(
                              approvedCategoryLabelFromRaw(category.nameAr)),
                          avatar: const Icon(Icons.category_outlined),
                          onDeleted: () => FavoritesController.instance
                              .toggleCategory(category.id),
                        ),
                    ],
                  ),
                ],
              ],
            ],
          ),
        );
      },
    );
  }
}

class _FavoritesScaffold extends StatelessWidget {
  const _FavoritesScaffold({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
      children: [
        const AppSectionHeader(
          title: '\u0627\u0644\u0645\u0641\u0636\u0644\u0629',
        ),
        const SizedBox(height: 14),
        ...children,
      ],
    );
  }
}

class _GuestFavorites extends StatelessWidget {
  const _GuestFavorites();

  @override
  Widget build(BuildContext context) {
    return _FavoritesScaffold(
      children: [
        EmptyState(
          title:
              '\u0633\u062c\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u0639\u0631\u0636 \u0645\u0641\u0636\u0644\u0627\u062a\u0643',
          message:
              '\u0627\u062d\u0641\u0638 \u0639\u0631\u0648\u0636\u0643 \u0648\u0645\u062a\u0627\u062c\u0631\u0643 \u0627\u0644\u0645\u0641\u0636\u0644\u0629 \u0648\u062a\u0627\u0628\u0639\u0647\u0627 \u0645\u0646 \u0623\u064a \u062c\u0647\u0627\u0632',
          icon: Icons.favorite_border,
          actionLabel:
              '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644',
          onAction: () => Navigator.of(context).pushNamed(AppRoutes.login),
          secondaryActionLabel:
              '\u062a\u0635\u0641\u062d \u0627\u0644\u0639\u0631\u0648\u0636',
          onSecondaryAction: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text(
                  '\u0627\u0641\u062a\u062d \u062a\u0628\u0648\u064a\u0628 \u0627\u0644\u0639\u0631\u0648\u0636 \u0645\u0646 \u0627\u0644\u0623\u0633\u0641\u0644',
                ),
              ),
            );
          },
        ),
      ],
    );
  }
}

class _FavoriteStoreCard extends StatelessWidget {
  const _FavoriteStoreCard({required this.store});

  final MockStore store;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.line),
      ),
      child: Column(
        children: [
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              backgroundColor: AppColors.blue.withAlpha(18),
              backgroundImage: store.logoImageUrl == null
                  ? null
                  : NetworkImage(store.logoImageUrl!),
              child: store.logoImageUrl == null
                  ? Text(store.name.isEmpty ? '?' : store.name.substring(0, 1))
                  : null,
            ),
            title: Text(
              store.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.w900),
            ),
            subtitle: Text(
              '${store.category} \u2022 ${store.area}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (context) => StoreDetailsScreen(store: store),
              ),
            ),
          ),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FavoriteActionButton(
                type: FavoriteTargetType.store,
                id: store.id,
              ),
              OutlinedButton.icon(
                onPressed: () => showShareStoreSheet(context, store),
                icon: const Icon(Icons.share_outlined, size: 18),
                label: const Text('\u0645\u0634\u0627\u0631\u0643\u0629'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _InlineMessage extends StatelessWidget {
  const _InlineMessage({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.gold.withAlpha(28),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        message,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: AppColors.ink,
              fontWeight: FontWeight.w800,
            ),
      ),
    );
  }
}
