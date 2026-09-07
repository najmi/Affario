class PaginationState<T> {
  PaginationState({required this.idOf, this.limit = 20});

  final String Function(T item) idOf;
  final int limit;
  List<T> items = const [];
  int page = 0;
  int total = 0;
  bool isInitialLoading = false;
  bool isLoadingMore = false;
  Object? nextPageError;
  int _generation = 0;

  bool get hasMore => items.length < total;
  int get generation => _generation;

  int reset({bool retainItems = false}) {
    _generation += 1;
    if (!retainItems) items = const [];
    page = 0;
    total = retainItems ? items.length : 0;
    isInitialLoading = false;
    isLoadingMore = false;
    nextPageError = null;
    return _generation;
  }

  bool begin({required int requestGeneration, required bool initial}) {
    if (requestGeneration != _generation) return false;
    if (initial ? isInitialLoading : isLoadingMore || (!hasMore && page > 0)) {
      return false;
    }
    if (initial) {
      isInitialLoading = true;
    } else {
      isLoadingMore = true;
      nextPageError = null;
    }
    return true;
  }

  void complete({
    required int requestGeneration,
    required int responsePage,
    required int responseTotal,
    required List<T> responseItems,
  }) {
    if (requestGeneration != _generation) return;
    final byId = <String, T>{
      for (final item in responsePage <= 1 ? <T>[] : items) idOf(item): item,
    };
    for (final item in responseItems) {
      byId[idOf(item)] = item;
    }
    items = byId.values.toList(growable: false);
    page = responsePage;
    total = responseTotal;
    isInitialLoading = false;
    isLoadingMore = false;
    nextPageError = null;
  }

  void fail({required int requestGeneration, required Object error}) {
    if (requestGeneration != _generation) return;
    if (page == 0) {
      isInitialLoading = false;
    } else {
      isLoadingMore = false;
      nextPageError = error;
    }
  }
}
