enum OffersEmptyRecoveryAction {
  clearSearch,
  clearCategory,
  clearArea,
  clearAllFilters,
}

class OffersEmptyRecovery {
  const OffersEmptyRecovery._();

  static OffersEmptyRecoveryAction? primary({
    required bool hasSearch,
    required bool hasCategory,
    required bool hasArea,
  }) {
    final activeCount =
        (hasSearch ? 1 : 0) + (hasCategory ? 1 : 0) + (hasArea ? 1 : 0);
    if (activeCount == 0) return null;
    if (activeCount > 1) return OffersEmptyRecoveryAction.clearAllFilters;
    if (hasSearch) return OffersEmptyRecoveryAction.clearSearch;
    if (hasCategory) return OffersEmptyRecoveryAction.clearCategory;
    return OffersEmptyRecoveryAction.clearArea;
  }
}
