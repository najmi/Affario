import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/models/category_display_config.dart';
import '../../core/models/search_intent.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/utils/city_search_query.dart';
import '../../core/utils/pilot_area_filter.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/smart_chip.dart';
import 'deal_details_sheet.dart';

class DealsListScreen extends StatefulWidget {
  const DealsListScreen({super.key});

  @override
  State<DealsListScreen> createState() => _DealsListScreenState();
}

class _DealsListScreenState extends State<DealsListScreen> {
  final _api = PublicApiService();
  final _refreshThrottle = RefreshThrottle();
  final _searchController = TextEditingController();

  Timer? _searchDebounce;
  bool _loading = true;
  String? _error;
  String _sort = 'latest';
  String? _categoryId;
  String? _categoryLabel;
  String? _areaLabel;
  List<CategoryFilterOption> _categoryOptions = const [];
  List<MockDeal> _deals = const [];

  @override
  void initState() {
    super.initState();
    _loadDeals();
  }

  @override
  void dispose() {
    _searchDebounce?.cancel();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  Future<void> _loadDeals() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await _ensureCategoryOptions();
      final cityQuery = CitySearchQuery.parse(_searchController.text);
      final searchIntent = SearchIntent.parse(cityQuery.searchText ?? '');
      final categoryOption = _categoryId == null
          ? _categoryOptionFor(searchIntent.categoryConfig)
          : null;
      final effectiveCategoryId = _categoryId ?? categoryOption?.categoryId;
      final effectiveCategoryLabel = _categoryLabel ?? categoryOption?.label;
      final response = await _api.fetchOffers(
        q: _searchQueryText(cityQuery, searchIntent, categoryOption),
        categoryId: effectiveCategoryId,
        limit: 30,
        sort: _sort,
      );
      if (!mounted) return;
      setState(() {
        _deals = cityQuery
            .filterDeals(
                response.data.items.map(offerToMock).toList(growable: false))
            .where((deal) => _areaLabel == null
                ? true
                : matchesPilotArea(deal.area, _areaLabel!) ||
                    matchesPilotArea(deal.locationAddress, _areaLabel!))
            .map((deal) => effectiveCategoryLabel == null
                ? deal
                : _dealWithCategoryLabel(deal, effectiveCategoryLabel))
            .toList(growable: false);
        _deals =
            searchIntent.filterDealsByDiscount(_deals).toList(growable: false);
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'تعذر تحميل العروض حالياً';
        _loading = false;
      });
    }
  }

  String? get _activeSearchText {
    final text = _searchController.text.trim();
    if (text.isEmpty) return null;
    if (text.contains('%') || text.contains('٪')) {
      return text;
    }
    if (RegExp(r'\d').hasMatch(text) && text.length >= 2) {
      return text;
    }
    return text.length >= 2 ? text : null;
  }

  bool get _hasActiveSearch => _activeSearchText != null;
  bool get _hasActiveFilters => _categoryId != null || _areaLabel != null;
  bool get _hasActiveQueryIntent {
    final cityQuery = CitySearchQuery.parse(_searchController.text);
    return SearchIntent.parse(cityQuery.searchText ?? '').hasStructuredSearch;
  }

  void _onSearchChanged(String value) {
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _loadDeals();
    });
  }

  void _setSort(String sort) {
    if (_sort == sort) return;
    setState(() => _sort = sort);
    _loadDeals();
  }

  Future<void> _pickCategory() async {
    try {
      final response = await _api.fetchCategories();
      final options = buildCategoryFilterOptions(response.data);
      _categoryOptions = options;
      if (!mounted) return;
      await showModalBottomSheet<void>(
        context: context,
        builder: (context) => _CategoryPickerSheet(
          title: 'اختر الفئة',
          options: options,
          selectedCategoryId: _categoryId,
          selectedCategoryLabel: _categoryLabel,
          onSelect: (category) {
            Navigator.of(context).pop();
            setState(() {
              _categoryId = category.categoryId;
              _categoryLabel = category.label;
            });
            _loadDeals();
          },
          onClear: () {
            Navigator.of(context).pop();
            setState(() {
              _categoryId = null;
              _categoryLabel = null;
            });
            _loadDeals();
          },
        ),
      );
    } catch (_) {
      if (!mounted) return;
      _showMessage('تعذر تحميل الفئات، حاول لاحقاً');
    }
  }

  Future<void> _pickArea() async {
    await showModalBottomSheet<void>(
      context: context,
      isDismissible: true,
      enableDrag: true,
      builder: (context) => _AreaPickerSheet(
        selectedArea: _areaLabel,
        onSelect: (area) {
          Navigator.of(context).pop();
          setState(() => _areaLabel = area);
          _loadDeals();
        },
        onClear: () {
          Navigator.of(context).pop();
          setState(() => _areaLabel = null);
          _loadDeals();
        },
      ),
    );
  }

  void _clearSearch() {
    _searchController.clear();
    _loadDeals();
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _categoryId = null;
      _categoryLabel = null;
      _areaLabel = null;
    });
    _loadDeals();
  }

  Future<void> _ensureCategoryOptions() async {
    if (_categoryOptions.isNotEmpty) return;
    try {
      final response = await _api.fetchCategories();
      _categoryOptions = buildCategoryFilterOptions(response.data);
    } catch (_) {
      _categoryOptions = const [];
    }
  }

  CategoryFilterOption? _categoryOptionFor(CategoryDisplayConfig? config) {
    if (config == null) return null;
    for (final option in _categoryOptions) {
      if (option.config.key == config.key) return option;
    }
    return null;
  }

  String? _searchQueryText(
    CitySearchQuery cityQuery,
    SearchIntent intent,
    CategoryFilterOption? categoryOption,
  ) {
    if (_activeSearchText == null && !intent.hasStructuredSearch) return null;
    final categoryMapped =
        intent.categoryConfig == null || categoryOption != null;
    if (intent.hasStructuredSearch && categoryMapped) return intent.searchText;
    return cityQuery.searchText;
  }

  void _showDeferredFilter() {
    _showMessage('سيتم تفعيل هذا الفلتر لاحقاً');
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: () => _refreshThrottle.run(_loadDeals),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
        children: [
          const AppSectionHeader(title: 'العروض'),
          const SizedBox(height: 12),
          TextField(
            controller: _searchController,
            textInputAction: TextInputAction.search,
            onChanged: _onSearchChanged,
            onSubmitted: (_) => _loadDeals(),
            decoration: InputDecoration(
              hintText: 'ابحث عن عرض أو منتج',
              hintStyle: TextStyle(color: AppColors.muted.withAlpha(150)),
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchController.text.isEmpty
                  ? null
                  : IconButton(
                      onPressed: _clearSearch,
                      icon: const Icon(Icons.close),
                      tooltip: 'مسح البحث',
                    ),
              filled: true,
              fillColor: Colors.white,
              border:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
            ),
          ),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                SmartChip(
                  label: 'الأحدث',
                  selected: _sort == 'latest',
                  onTap: () => _setSort('latest'),
                ),
                const SizedBox(width: 8),
                SmartChip(
                  label: 'ينتهي قريباً',
                  selected: _sort == 'ending_soon',
                  onTap: () => _setSort('ending_soon'),
                ),
                const SizedBox(width: 8),
                SmartChip(label: 'الأعلى خصماً', onTap: _showDeferredFilter),
                const SizedBox(width: 8),
                SmartChip(label: 'قريب منك', onTap: _showDeferredFilter),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              FilterPill(
                label: _categoryLabel ?? 'الفئة',
                icon: Icons.category_outlined,
                onPressed: _pickCategory,
              ),
              const SizedBox(width: 8),
              FilterPill(
                label: _areaLabel ?? 'المنطقة',
                icon: Icons.place_outlined,
                onPressed: _pickArea,
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: Text('جاري تحميل العروض...')),
            )
          else if (_error != null)
            EmptyState(
              title: 'تعذر تحميل العروض حالياً',
              message: 'تأكد من اتصال التطبيق بالخادم ثم أعد المحاولة.',
              icon: Icons.wifi_off_outlined,
              actionLabel: 'إعادة المحاولة',
              onAction: _loadDeals,
            )
          else if (_deals.isEmpty)
            EmptyState(
              title: _hasActiveSearch || _hasActiveFilters
                  ? _emptyFilteredTitle()
                  : 'لا توجد عروض حالياً',
              message: _hasActiveSearch || _hasActiveFilters
                  ? 'جرّب تغيير كلمة البحث أو إزالة الفلاتر'
                  : 'جرّب تحديث العروض أو العودة لاحقاً.',
              icon: Icons.local_offer_outlined,
              actionLabel:
                  _hasActiveSearch || _hasActiveFilters || _hasActiveQueryIntent
                      ? 'إزالة الفلاتر'
                      : 'إعادة التحميل',
              onAction:
                  _hasActiveSearch || _hasActiveFilters || _hasActiveQueryIntent
                      ? _clearFilters
                      : _loadDeals,
              secondaryActionLabel: 'اقتراح متجر',
              onSecondaryAction: () =>
                  Navigator.of(context).pushNamed(AppRoutes.requestStore),
            )
          else
            ..._deals.map(
              (deal) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: DealCard(
                  deal: deal,
                  onTap: () => showPublicDealDetailsSheet(
                    context,
                    deal.id,
                    initialDeal: deal,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  String _emptyFilteredTitle() {
    final cityQuery = CitySearchQuery.parse(_searchController.text);
    final intent = SearchIntent.parse(cityQuery.searchText ?? '');
    if (intent.minimumDiscountPercent != null) {
      return 'لا توجد عروض بخصم ${intent.minimumDiscountPercent}% أو أكثر حالياً';
    }
    final label =
        _categoryLabel ?? _categoryOptionFor(intent.categoryConfig)?.label;
    if (label != null) return 'لا توجد نتائج ضمن فئة $label حالياً';
    if (_areaLabel != null) return 'لا توجد عروض في $_areaLabel حالياً';
    return 'لا توجد عروض مطابقة حالياً';
  }
}

MockDeal _dealWithCategoryLabel(MockDeal deal, String label) {
  return MockDeal(
    id: deal.id,
    title: deal.title,
    storeName: deal.storeName,
    category: label,
    area: deal.area,
    discountLabel: deal.discountLabel,
    endsIn: deal.endsIn,
    availabilityNote: deal.availabilityNote,
    imageUrl: deal.imageUrl,
    storeId: deal.storeId,
    categoryId: deal.categoryId,
    shareUrl: deal.shareUrl,
    deepLink: deal.deepLink,
    locationAddress: deal.locationAddress,
    latitude: deal.latitude,
    longitude: deal.longitude,
  );
}

class _CategoryPickerSheet extends StatelessWidget {
  const _CategoryPickerSheet({
    required this.title,
    required this.options,
    required this.selectedCategoryId,
    required this.selectedCategoryLabel,
    required this.onSelect,
    required this.onClear,
  });

  final String title;
  final List<CategoryFilterOption> options;
  final String? selectedCategoryId;
  final String? selectedCategoryLabel;
  final ValueChanged<CategoryFilterOption> onSelect;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(18),
        shrinkWrap: true,
        children: [
          Text(
            title,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 10),
          ListTile(
            leading: const Icon(Icons.clear),
            title: const Text('كل الفئات'),
            selected: selectedCategoryId == null,
            onTap: onClear,
          ),
          for (final category in options)
            ListTile(
              leading:
                  Icon(category.config.icon, color: category.config.iconColor),
              title: Text(category.label),
              selected: selectedCategoryId == category.categoryId &&
                  selectedCategoryLabel == category.label,
              onTap: () => onSelect(category),
            ),
        ],
      ),
    );
  }
}

class _AreaPickerSheet extends StatelessWidget {
  const _AreaPickerSheet({
    required this.selectedArea,
    required this.onSelect,
    required this.onClear,
  });

  final String? selectedArea;
  final ValueChanged<String> onSelect;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(18),
        shrinkWrap: true,
        children: [
          Text(
            'اختر المنطقة',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 10),
          ListTile(
            leading: const Icon(Icons.clear),
            title: const Text('كل المناطق'),
            selected: selectedArea == null,
            onTap: onClear,
          ),
          for (final area in pilotAreaFilterOptions)
            ListTile(
              leading: const Icon(Icons.place_outlined),
              title: Text(area),
              selected: selectedArea == area,
              onTap: () => onSelect(area),
            ),
        ],
      ),
    );
  }
}
