import 'package:flutter/foundation.dart';

class NearMeState extends ChangeNotifier {
  NearMeState._();

  static final instance = NearMeState._();

  double? _latitude;
  double? _longitude;
  String? _categoryId;
  String? _categoryLabel;

  bool get isActive => _latitude != null && _longitude != null;
  double? get latitude => _latitude;
  double? get longitude => _longitude;
  String? get categoryId => _categoryId;
  String? get categoryLabel => _categoryLabel;

  void setCategory({String? id, String? label}) {
    if (_categoryId == id && _categoryLabel == label) return;
    _categoryId = id;
    _categoryLabel = label;
    notifyListeners();
  }

  void activate({required double latitude, required double longitude}) {
    _latitude = latitude;
    _longitude = longitude;
    notifyListeners();
  }

  void clear() {
    if (!isActive) return;
    _latitude = null;
    _longitude = null;
    notifyListeners();
  }
}

/// Defers a shared Nearby refresh for an inactive retained tab.
///
/// The tab consumes one pending refresh when it becomes visible, avoiding
/// duplicate browsing requests from the AppShell's IndexedStack.
class NearbyTabRefreshController {
  bool _pending = false;

  bool onNearbyStateChanged({required bool tabIsVisible}) {
    if (tabIsVisible) return true;
    _pending = true;
    return false;
  }

  bool takePendingRefresh({required bool tabIsVisible}) {
    if (!tabIsVisible || !_pending) return false;
    _pending = false;
    return true;
  }
}

/// Keeps one explicit Nearby request eligible for a single retry after the
/// app returns from Location Settings. It never creates intent on its own.
class LocationSettingsNearbyRetryController {
  bool _pending = false;

  void markPending() => _pending = true;
  void clear() => _pending = false;

  bool takeOnResume({required bool isResolving}) {
    if (!_pending || isResolving) return false;
    _pending = false;
    return true;
  }
}
