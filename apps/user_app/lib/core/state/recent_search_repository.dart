import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../storage/recent_search_store.dart';

class RecentSearchRepository extends ChangeNotifier {
  RecentSearchRepository({RecentSearchStore? store})
      : _store = store ?? createRecentSearchStore();

  static final RecentSearchRepository instance = RecentSearchRepository();
  static const maxItems = 6;

  final RecentSearchStore _store;
  List<String> _queries = const [];
  bool _loaded = false;

  List<String> get queries => List.unmodifiable(_queries);

  Future<void> load() async {
    if (_loaded) return;
    _queries = _decode(await _store.readRecentSearches());
    _loaded = true;
    notifyListeners();
  }

  Future<void> record(String query) async {
    await load();
    final display = _displayText(query);
    if (display.runes.length < 2) return;
    final normalized = _normalize(display);
    _queries = [
      display,
      ..._queries.where((item) => _normalize(item) != normalized),
    ].take(maxItems).toList(growable: false);
    notifyListeners();
    await _persist();
  }

  Future<void> remove(String query) async {
    await load();
    final normalized = _normalize(query);
    final updated = _queries
        .where((item) => _normalize(item) != normalized)
        .toList(growable: false);
    if (updated.length == _queries.length) return;
    _queries = updated;
    notifyListeners();
    await _persist();
  }

  Future<void> _persist() => _store.writeRecentSearches(jsonEncode(_queries));

  static String _displayText(String value) =>
      value.trim().replaceAll(RegExp(r'\s+'), ' ');

  static String _normalize(String value) => _displayText(value).toLowerCase();

  List<String> _decode(String? raw) {
    if (raw == null || raw.isEmpty) return const [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      final seen = <String>{};
      return decoded
          .whereType<String>()
          .map(_displayText)
          .where((item) => item.runes.length >= 2 && seen.add(_normalize(item)))
          .take(maxItems)
          .toList(growable: false);
    } catch (_) {
      return const [];
    }
  }
}
