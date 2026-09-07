// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;

import 'recently_viewed_store_base.dart';

RecentlyViewedStore createRecentlyViewedStore() => _WebRecentlyViewedStore();

class _WebRecentlyViewedStore implements RecentlyViewedStore {
  static const _historyKey = 'affario.recentlyViewed.v1';

  @override
  Future<void> clearHistory() async {
    html.window.localStorage.remove(_historyKey);
  }

  @override
  Future<String?> readHistory() async => html.window.localStorage[_historyKey];

  @override
  Future<void> writeHistory(String value) async {
    html.window.localStorage[_historyKey] = value;
  }
}
