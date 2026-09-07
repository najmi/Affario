import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/followed_stores_repository.dart';
import '../../core/widgets/affario_network_image.dart';
import '../../core/widgets/empty_state.dart';
import '../stores/store_details_screen.dart';

typedef StoreDetailsBuilder = Widget Function(MockStore store);

class FollowedStoresScreen extends StatefulWidget {
  const FollowedStoresScreen({
    super.key,
    this.repository,
    this.storeDetailsBuilder,
  });

  final FollowedStoresRepository? repository;
  final StoreDetailsBuilder? storeDetailsBuilder;

  @override
  State<FollowedStoresScreen> createState() => _FollowedStoresScreenState();
}

class _FollowedStoresScreenState extends State<FollowedStoresScreen> {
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('متاجر أتابعها')),
      body: FutureBuilder<void>(
        future: _loadFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          final stores = _repository.followedStores;
          if (stores.isEmpty) {
            return const Padding(
              padding: EdgeInsets.all(18),
              child: Center(
                child: EmptyState(
                  title: 'لا توجد متاجر تتابعها بعد',
                  message:
                      'يمكنك متابعة المتاجر من صفحة المتجر للعودة إليها بسهولة.',
                  icon: Icons.storefront_outlined,
                ),
              ),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 32),
            itemCount: stores.length,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (context, index) => _FollowedStoreRow(
              store: stores[index],
              onOpen: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) =>
                      widget.storeDetailsBuilder?.call(
                        stores[index].toStoreSnapshot(),
                      ) ??
                      StoreDetailsScreen(
                          store: stores[index].toStoreSnapshot()),
                ),
              ),
              onUnfollow: () => unawaited(
                _repository.unfollow(stores[index].id),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _FollowedStoreRow extends StatelessWidget {
  const _FollowedStoreRow({
    required this.store,
    required this.onOpen,
    required this.onUnfollow,
  });

  final FollowedStore store;
  final VoidCallback onOpen;
  final VoidCallback onUnfollow;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onOpen,
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.line),
          ),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: SizedBox(
                  width: 54,
                  height: 54,
                  child: AffarioNetworkImage(
                    imageUrl: store.imageUrl,
                    fallback: ColoredBox(
                      color: AppColors.blue.withAlpha(18),
                      child: const Icon(
                        Icons.storefront_outlined,
                        color: AppColors.blue,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      store.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                    if (store.category != null &&
                        store.category!.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        store.category!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.muted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              IconButton(
                onPressed: onUnfollow,
                tooltip: 'إلغاء المتابعة',
                icon: const Icon(Icons.check_circle_outline),
                color: AppColors.blue,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
