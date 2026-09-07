import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../mock_data/mock_models.dart';
import '../storage/recently_viewed_store.dart';

enum RecentlyViewedType { offer, store }

class RecentlyViewedItem {
  const RecentlyViewedItem({
    required this.type,
    required this.id,
    required this.title,
    required this.imageUrl,
    required this.secondaryLabel,
    required this.viewedAt,
    this.discountLabel,
  });

  final RecentlyViewedType type;
  final String id;
  final String title;
  final String? imageUrl;
  final String? secondaryLabel;
  final String? discountLabel;
  final DateTime viewedAt;

  String get identity => '${type.name}:$id';

  factory RecentlyViewedItem.fromJson(Map<String, Object?> value) {
    final type = value['type'] == RecentlyViewedType.store.name
        ? RecentlyViewedType.store
        : RecentlyViewedType.offer;
    return RecentlyViewedItem(
      type: type,
      id: value['id'] as String? ?? '',
      title: value['title'] as String? ?? '',
      imageUrl: value['imageUrl'] as String?,
      secondaryLabel: value['secondaryLabel'] as String?,
      discountLabel: value['discountLabel'] as String?,
      viewedAt: DateTime.tryParse(value['viewedAt'] as String? ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
    );
  }

  Map<String, Object?> toJson() => {
        'type': type.name,
        'id': id,
        'title': title,
        'imageUrl': imageUrl,
        'secondaryLabel': secondaryLabel,
        'discountLabel': discountLabel,
        'viewedAt': viewedAt.toUtc().toIso8601String(),
      };

  MockStore toStoreSnapshot() => MockStore(
        id: id,
        name: title,
        category: secondaryLabel ?? 'غير متوفر',
        area: 'الموقع غير محدد',
        branches: 0,
        hasActiveDeals: false,
        logoImageUrl: imageUrl,
        coverImageUrl: imageUrl,
      );
}

class RecentlyViewedRepository extends ChangeNotifier {
  RecentlyViewedRepository({RecentlyViewedStore? store})
      : _store = store ?? createRecentlyViewedStore();

  static final RecentlyViewedRepository instance = RecentlyViewedRepository();
  static const maxItems = 20;

  final RecentlyViewedStore _store;
  List<RecentlyViewedItem> _items = const [];
  Future<void> _pending = Future<void>.value();
  bool _loaded = false;

  List<RecentlyViewedItem> get items => List.unmodifiable(_items);

  Future<void> load() async {
    if (_loaded) return;
    final raw = await _store.readHistory();
    _items = _decode(raw);
    _loaded = true;
    notifyListeners();
  }

  Future<void> recordOffer(MockDeal deal) => _record(
        RecentlyViewedItem(
          type: RecentlyViewedType.offer,
          id: deal.id,
          title: deal.title,
          imageUrl: deal.imageUrl,
          secondaryLabel: deal.storeName,
          discountLabel: deal.discountLabel.isEmpty ? null : deal.discountLabel,
          viewedAt: DateTime.now(),
        ),
      );

  Future<void> recordStore(MockStore store) => _record(
        RecentlyViewedItem(
          type: RecentlyViewedType.store,
          id: store.id,
          title: store.name,
          imageUrl: store.logoThumbnailUrl ??
              store.logoImageUrl ??
              store.coverCardImageUrl ??
              store.coverImageUrl,
          secondaryLabel: store.category,
          viewedAt: DateTime.now(),
        ),
      );

  Future<void> clear() {
    _pending = _pending.then((_) async {
      await load();
      _items = const [];
      await _store.clearHistory();
      notifyListeners();
    });
    return _pending;
  }

  Future<void> _record(RecentlyViewedItem item) {
    _pending = _pending.then((_) async {
      await load();
      final updated = <RecentlyViewedItem>[
        item,
        ..._items.where((existing) => existing.identity != item.identity),
      ];
      _items = updated.take(maxItems).toList(growable: false);
      await _store.writeHistory(
        jsonEncode(_items.map((item) => item.toJson()).toList()),
      );
      notifyListeners();
    });
    return _pending;
  }

  List<RecentlyViewedItem> _decode(String? raw) {
    if (raw == null || raw.isEmpty) return const [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return decoded
          .whereType<Map<String, dynamic>>()
          .map((value) => RecentlyViewedItem.fromJson(
                value.map<String, Object?>((key, item) => MapEntry(key, item)),
              ))
          .where((item) => item.id.isNotEmpty && item.title.isNotEmpty)
          .toList(growable: false);
    } catch (_) {
      return const [];
    }
  }
}
