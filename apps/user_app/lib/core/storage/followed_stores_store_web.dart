// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;

import 'followed_stores_store_base.dart';

FollowedStoresStore createFollowedStoresStore() => _WebFollowedStoresStore();

class _WebFollowedStoresStore implements FollowedStoresStore {
  static const _followedStoresKey = 'affario.followedStores.v1';

  @override
  Future<void> clearFollowedStores() async {
    html.window.localStorage.remove(_followedStoresKey);
  }

  @override
  Future<String?> readFollowedStores() async =>
      html.window.localStorage[_followedStoresKey];

  @override
  Future<void> writeFollowedStores(String value) async {
    html.window.localStorage[_followedStoresKey] = value;
  }
}
