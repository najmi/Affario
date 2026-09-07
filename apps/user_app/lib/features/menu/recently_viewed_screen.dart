import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/state/recently_viewed_repository.dart';
import '../../core/widgets/affario_network_image.dart';
import '../../core/widgets/empty_state.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';

class RecentlyViewedScreen extends StatefulWidget {
  const RecentlyViewedScreen({super.key, this.repository});

  final RecentlyViewedRepository? repository;

  @override
  State<RecentlyViewedScreen> createState() => _RecentlyViewedScreenState();
}

class _RecentlyViewedScreenState extends State<RecentlyViewedScreen> {
  late final RecentlyViewedRepository _repository =
      widget.repository ?? RecentlyViewedRepository.instance;
  late final Future<void> _loadFuture = _repository.load();

  @override
  void initState() {
    super.initState();
    _repository.addListener(_onHistoryChanged);
  }

  @override
  void dispose() {
    _repository.removeListener(_onHistoryChanged);
    super.dispose();
  }

  void _onHistoryChanged() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('شوهد مؤخراً'),
        actions: [
          if (_repository.items.isNotEmpty)
            TextButton(
              onPressed: () => _repository.clear(),
              child: const Text('مسح السجل'),
            ),
        ],
      ),
      body: FutureBuilder<void>(
        future: _loadFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          final items = _repository.items;
          if (items.isEmpty) {
            return const Padding(
              padding: EdgeInsets.all(18),
              child: Center(
                child: EmptyState(
                  title: 'لم تشاهد أي عروض أو متاجر بعد',
                  message: 'ستظهر هنا العروض والمتاجر التي تفتح تفاصيلها.',
                  icon: Icons.history_outlined,
                ),
              ),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 32),
            itemCount: items.length,
            separatorBuilder: (_, __) => const SizedBox(height: 10),
            itemBuilder: (context, index) => _RecentlyViewedRow(
              item: items[index],
              onTap: () => _openItem(context, items[index]),
            ),
          );
        },
      ),
    );
  }

  void _openItem(BuildContext context, RecentlyViewedItem item) {
    if (item.type == RecentlyViewedType.offer) {
      showPublicDealDetailsSheet(context, item.id);
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => StoreDetailsScreen(store: item.toStoreSnapshot()),
      ),
    );
  }
}

class _RecentlyViewedRow extends StatelessWidget {
  const _RecentlyViewedRow({required this.item, required this.onTap});

  final RecentlyViewedItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isOffer = item.type == RecentlyViewedType.offer;
    final label = isOffer ? 'عرض' : 'متجر';
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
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
                    imageUrl: item.imageUrl,
                    fallback: ColoredBox(
                      color: AppColors.blue.withAlpha(18),
                      child: Icon(
                        isOffer
                            ? Icons.local_offer_outlined
                            : Icons.storefront_outlined,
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
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.blue.withAlpha(18),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            label,
                            style: const TextStyle(
                              color: AppColors.blueDark,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        if (item.discountLabel != null) ...[
                          const SizedBox(width: 6),
                          Text(
                            item.discountLabel!,
                            style: const TextStyle(
                              color: AppColors.red,
                              fontSize: 12,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      item.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                    if (item.secondaryLabel != null &&
                        item.secondaryLabel!.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        item.secondaryLabel!,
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
              const SizedBox(width: 8),
              const Icon(Icons.chevron_left, color: AppColors.muted),
            ],
          ),
        ),
      ),
    );
  }
}
