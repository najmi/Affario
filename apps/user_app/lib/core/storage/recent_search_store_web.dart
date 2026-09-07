// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;

import 'recent_search_store_base.dart';

RecentSearchStore createRecentSearchStore() => _WebRecentSearchStore();

class _WebRecentSearchStore implements RecentSearchStore {
  static const _key = 'affario.recentSearches.v1';

  @override
  Future<String?> readRecentSearches() async => html.window.localStorage[_key];

  @override
  Future<void> writeRecentSearches(String value) async {
    html.window.localStorage[_key] = value;
  }
}
