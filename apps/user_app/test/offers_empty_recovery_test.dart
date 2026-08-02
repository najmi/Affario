import 'package:affario_user_app/features/deals/offers_empty_recovery.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  OffersEmptyRecoveryAction? resolve({
    bool search = false,
    bool category = false,
    bool area = false,
  }) =>
      OffersEmptyRecovery.primary(
        hasSearch: search,
        hasCategory: category,
        hasArea: area,
      );

  test('chooses recovery from active constraints only', () {
    expect(resolve(), isNull);
    expect(resolve(search: true), OffersEmptyRecoveryAction.clearSearch);
    expect(resolve(category: true), OffersEmptyRecoveryAction.clearCategory);
    expect(resolve(area: true), OffersEmptyRecoveryAction.clearArea);
    expect(
      resolve(search: true, category: true),
      OffersEmptyRecoveryAction.clearAllFilters,
    );
    expect(
      resolve(search: true, area: true),
      OffersEmptyRecoveryAction.clearAllFilters,
    );
  });
}
