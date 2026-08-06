import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/public_api_models.dart';
import '../../core/models/category_display_config.dart';
import '../../core/search/unified_search.dart';
import '../../core/search/pagination_state.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/scroll_to_top_button.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/smart_chip.dart';
import '../../core/widgets/smart_facet_picker_sheet.dart';
import 'deal_details_sheet.dart';
import '../search/search_result_total.dart';
import 'offers_empty_recovery.dart';

class DealsListScreen extends StatefulWidget {
  const DealsListScreen({
    super.key,
    this.initialSort = 'latest',
    this.initialCategoryId,
    this.initialCategoryLabel,
  });

  final String initialSort;
  final String? initialCategoryId;
  final String? initialCategoryLabel;

  @override
  State<DealsListScreen> createState() => DealsListScreenState();
}

class DealsListScreenState extends State<DealsListScreen> {
  final _api = PublicApiService();
  final _refreshThrottle = RefreshThrottle();
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  final _pagination = PaginationState<MockDeal>(idOf: (deal) => deal.id);
  final _locationState = SelectedCityState.instance;

  Timer? _searchDebounce;
  bool _showScrollToTop = false;
  String? _error;
  late String _sort;
  bool _createdToday = false;
  bool _endingToday = false;
  DateTime? _dayStartUtc;
  DateTime? _dayEndUtc;
  String? _categoryId;
  String? _categoryLabel;
  String? _areaLabel;
  late String _locationKey;
  List<CategoryFilterOption> _categoryOptions = const [];
  PublicFacets _facets = const PublicFacets();

  @override
  void initState() {
    super.initState();
    _sort = widget.initialSort;
    _categoryId = widget.initialCategoryId;
    _categoryLabel = widget.initialCategoryLabel;
    _areaLabel = _locationState.area;
    _locationKey = _currentLocationKey;
    _locationState.addListener(_onSharedLocationChanged);
    _scrollController.addListener(_onScroll);
    _resetAndLoadDeals();
  }

  @override
  void dispose() {
    _searchDebounce?.cancel();
    _locationState.removeListener(_onSharedLocationChanged);
    _scrollController.dispose();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  void _onScroll() {
    _updateScrollToTopVisibility();
    if (_scrollController.hasClients &&
        _scrollController.position.extentAfter <= 300)
      _loadDeals(nextPage: true);
  }

  void _updateScrollToTopVisibility() {
    if (!_scrollController.hasClients) return;
    final shouldShow = _scrollController.offset >= scrollToTopThreshold;
    if (shouldShow == _showScrollToTop) return;
    setState(() => _showScrollToTop = shouldShow);
  }

  void _animateToTop() {
    if (!_scrollController.hasClients || _scrollController.offset <= 0) return;
    _scrollController.animateTo(
      0,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOutCubic,
    );
  }

  void applyHomeFilter({
    String? categoryId,
    String? categoryLabel,
    String? sort,
    bool? createdToday,
    bool? endingToday,
    bool preserveCategory = false,
  }) {
    final area = _locationState.area;
    final requestedCategoryId = preserveCategory ? _categoryId : categoryId;
    final requestedCategoryLabel =
        preserveCategory ? _categoryLabel : categoryLabel;
    final requestedSort = sort ?? _sort;
    final requestedCreatedToday =
        createdToday ?? (endingToday == null ? _createdToday : false);
    final requestedEndingToday =
        endingToday ?? (createdToday == null ? _endingToday : false);
    final refreshDayBounds = createdToday != null || endingToday != null;
    final requestedDayBounds = requestedCreatedToday || requestedEndingToday
        ? refreshDayBounds || _dayStartUtc == null || _dayEndUtc == null
            ? _currentDeviceDayBoundsUtc()
            : [_dayStartUtc!, _dayEndUtc!]
        : null;
    if (_categoryId == requestedCategoryId &&
        _categoryLabel == requestedCategoryLabel &&
        _areaLabel == area &&
        _sort == requestedSort &&
        _createdToday == requestedCreatedToday &&
        _endingToday == requestedEndingToday &&
        sort == null &&
        createdToday == null &&
        endingToday == null) {
      return;
    }
    setState(() {
      _categoryId = requestedCategoryId;
      _categoryLabel = requestedCategoryLabel;
      _areaLabel = area;
      _sort = requestedSort;
      _createdToday = requestedCreatedToday;
      _endingToday = requestedEndingToday;
      _dayStartUtc = requestedDayBounds?[0];
      _dayEndUtc = requestedDayBounds?[1];
    });
    _scrollToTop();
    _resetAndLoadDeals();
  }

  String get _currentLocationKey =>
      '${_locationState.cityId ?? ''}|${_locationState.areaId ?? ''}';

  void _onSharedLocationChanged() {
    final key = _currentLocationKey;
    if (_locationKey == key) return;
    _locationKey = key;
    setState(() => _areaLabel = _locationState.area);
    _scrollToTop();
    _resetAndLoadDeals();
  }

  void _scrollToTop() {
    if (_scrollController.hasClients) _scrollController.jumpTo(0);
  }

  Future<void> _resetAndLoadDeals() async {
    _pagination.reset();
    await _loadDeals();
  }

  Future<void> _loadDeals({bool nextPage = false}) async {
    final generation = _pagination.generation;
    final initial = !nextPage;
    if (!_pagination.begin(requestGeneration: generation, initial: initial))
      return;
    if (mounted)
      setState(() {
        if (initial) _error = null;
      });
    try {
      await _ensureCategoryOptions();
      final unifiedQuery = UnifiedSearchQuery.parse(_searchController.text);
      final searchIntent = unifiedQuery.intent;
      final categoryOption = _categoryId == null
          ? _categoryOptionFor(searchIntent.categoryConfig)
          : null;
      final effectiveCategoryId = _categoryId ?? categoryOption?.categoryId;
      final effectiveCategoryLabel = _categoryLabel ?? categoryOption?.label;
      final request = UnifiedSearchRequestBuilder.build(
        unifiedQuery,
        categoryIntentMapped:
            searchIntent.categoryConfig == null || categoryOption != null,
        catalog: _locationState.cities.isEmpty
            ? null
            : PublicLocationCatalog(cities: _locationState.cities),
        sharedCityId: _locationState.cityId,
        sharedAreaId: _locationState.areaId,
      );
      if (generation != _pagination.generation) return;
      if (searchIntent.hasInvalidDiscountPercent) {
        _pagination.complete(
            requestGeneration: generation,
            responsePage: 1,
            responseTotal: 0,
            responseItems: const []);
        if (mounted) setState(() {});
        return;
      }
      final response = await _api.fetchOffers(
        q: request.text,
        categoryId: effectiveCategoryId,
        cityId: request.cityId,
        areaId: request.areaId,
        minDiscount: request.minDiscount,
        createdToday: _createdToday ? true : null,
        endingToday: _endingToday ? true : null,
        dayStartUtc: _dayStartUtc,
        dayEndUtc: _dayEndUtc,
        page: nextPage ? _pagination.page + 1 : 1,
        limit: _pagination.limit,
        sort: _sort,
      );
      if (!mounted) return;
      final deals = response.data.items
          .map(offerToMock)
          .map((deal) => effectiveCategoryLabel == null
              ? deal
              : _dealWithCategoryLabel(deal, effectiveCategoryLabel))
          .toList(growable: false);
      _facets = response.data.facets;
      _pagination.complete(
          requestGeneration: generation,
          responsePage: response.data.pagination.page,
          responseTotal: response.data.pagination.total,
          responseItems: deals);
      setState(() {});
    } catch (_) {
      _pagination.fail(requestGeneration: generation, error: _);
      if (!mounted || !initial) return;
      setState(() {
        _error = 'تعذر تحميل العروض حالياً';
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
    return UnifiedSearchQuery.parse(_searchController.text)
        .intent
        .hasStructuredSearch;
  }

  void _onSearchChanged(String value) {
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _resetAndLoadDeals();
    });
  }

  void _setSort(String sort) {
    if (_sort == sort) return;
    setState(() => _sort = sort);
    _resetAndLoadDeals();
  }

  List<DateTime> _currentDeviceDayBoundsUtc() {
    final now = DateTime.now();
    final localStart = DateTime(now.year, now.month, now.day);
    final localEnd = localStart.add(const Duration(days: 1));
    return [localStart.toUtc(), localEnd.toUtc()];
  }

  Future<void> _pickCategory() async {
    final options = _facets.categories;
    if (options.isEmpty) {
      _showMessage('لا توجد فئات متاحة حالياً');
      return;
    }
    await showModalBottomSheet<void>(
      context: context,
      isDismissible: true,
      enableDrag: true,
      builder: (context) => SmartFacetPickerSheet(
        title: 'اختر الفئة',
        allLabel: 'كل الفئات',
        allCount: _facets.categoriesTotal,
        options: options,
        selectedId: _categoryId,
        icon: Icons.category_outlined,
        onSelect: (category) {
          Navigator.of(context).pop();
          setState(() {
            _categoryId = category.id;
            _categoryLabel = category.name;
          });
          _resetAndLoadDeals();
        },
        onClear: () {
          Navigator.of(context).pop();
          setState(() {
            _categoryId = null;
            _categoryLabel = null;
          });
          _resetAndLoadDeals();
        },
      ),
    );
  }

  Future<void> _pickArea() async {
    final options = _facets.areas;
    if (options.isEmpty) {
      _showMessage('لا توجد مناطق متاحة ضمن المدينة الحالية');
      return;
    }
    await showModalBottomSheet<void>(
      context: context,
      isDismissible: true,
      enableDrag: true,
      builder: (context) => SmartFacetPickerSheet(
        title: 'اختر المنطقة',
        allLabel: 'كل المناطق',
        allCount: _facets.areasTotal,
        options: options,
        selectedId: _locationState.areaId,
        icon: Icons.place_outlined,
        onSelect: (area) {
          Navigator.of(context).pop();
          _locationState.setArea(
            area.name,
            id: area.id,
            parentCityId: _locationState.cityId,
          );
        },
        onClear: () {
          Navigator.of(context).pop();
          _locationState.setArea(null);
        },
      ),
    );
  }

  void _clearSearch() {
    _searchController.clear();
    _resetAndLoadDeals();
  }

  void _clearAreaForEmptyState() {
    _locationState.setArea(null);
  }

  void _clearCategoryForEmptyState() {
    setState(() {
      _categoryId = null;
      _categoryLabel = null;
    });
    _resetAndLoadDeals();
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

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        RefreshIndicator(
          onRefresh: () => _refreshThrottle.run(_resetAndLoadDeals),
          child: ListView(
            controller: _scrollController,
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
            children: [
              const AppSectionHeader(title: 'العروض'),
              const SizedBox(height: 12),
              TextField(
                controller: _searchController,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onChanged: _onSearchChanged,
                onSubmitted: (_) => _resetAndLoadDeals(),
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
                  border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16)),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'ترتيب حسب',
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: AppColors.blueDark,
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 8),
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
                      label: 'الأقرب انتهاءً',
                      selected: _sort == 'ending_soon',
                      onTap: () => _setSort('ending_soon'),
                    ),
                    const SizedBox(width: 8),
                    SmartChip(
                      label: 'الأعلى خصماً',
                      selected: _sort == 'highest_discount',
                      onTap: () => _setSort('highest_discount'),
                    ),
                    const SizedBox(width: 8),
                    SmartChip(
                      label: 'الأكثر شيوعاً',
                      selected: _sort == 'popular',
                      onTap: () => _setSort('popular'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'تصفية',
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: AppColors.blueDark,
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 8),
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
              if (!_pagination.isInitialLoading && _error == null)
                SearchResultTotal(count: _pagination.total, stores: false),
              if (!_pagination.isInitialLoading && _error == null)
                const SizedBox(height: 8),
              if (_pagination.isInitialLoading)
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
              else if (_pagination.items.isEmpty &&
                  (_hasActiveSearch ||
                      _hasActiveFilters ||
                      _hasActiveQueryIntent))
                _filteredEmptyState()
              else if (_pagination.items.isEmpty)
                EmptyState(
                  title: 'لا توجد عروض حالياً',
                  message: 'جرّب تحديث العروض أو العودة لاحقاً.',
                  icon: Icons.local_offer_outlined,
                  actionLabel: 'إعادة التحميل',
                  onAction: _loadDeals,
                  secondaryActionLabel: 'اقتراح متجر',
                  onSecondaryAction: () =>
                      Navigator.of(context).pushNamed(AppRoutes.requestStore),
                )
              else
                ..._pagination.items.map(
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
              if (_pagination.isLoadingMore)
                const Padding(
                  padding: EdgeInsets.all(12),
                  child: Center(
                      child: SizedBox(
                          height: 22,
                          width: 22,
                          child: CircularProgressIndicator(strokeWidth: 2))),
                )
              else if (_pagination.nextPageError != null)
                Center(
                    child: TextButton(
                        onPressed: () => _loadDeals(nextPage: true),
                        child: const Text('إعادة المحاولة'))),
            ],
          ),
        ),
        PositionedDirectional(
          end: 18,
          bottom: 18,
          child: ScrollToTopButton(
            visible: _showScrollToTop,
            onPressed: _animateToTop,
          ),
        ),
      ],
    );
  }

  String _emptyFilteredTitle() {
    final intent = UnifiedSearchQuery.parse(_searchController.text).intent;
    if (intent.minimumDiscountPercent != null) {
      return 'لا توجد عروض بخصم ${intent.minimumDiscountPercent}% أو أكثر حالياً';
    }
    final label =
        _categoryLabel ?? _categoryOptionFor(intent.categoryConfig)?.label;
    if (label != null) return 'لا توجد نتائج ضمن فئة $label حالياً';
    if (_areaLabel != null) return 'لا توجد عروض في $_areaLabel حالياً';
    return 'لا توجد عروض مطابقة حالياً';
  }

  void _clearAllFiltersForEmptyState() {
    final hadArea =
        _locationState.areaId != null || _locationState.area != null;
    _searchController.clear();
    setState(() {
      _categoryId = null;
      _categoryLabel = null;
    });
    if (hadArea) {
      _locationState.setArea(null);
    } else {
      _resetAndLoadDeals();
    }
  }

  OffersEmptyRecoveryAction? get _emptyRecoveryAction =>
      OffersEmptyRecovery.primary(
        hasSearch: _hasActiveSearch,
        hasCategory: _categoryId != null,
        hasArea: _areaLabel != null,
      );

  String? get _emptyRecoveryLabel {
    switch (_emptyRecoveryAction) {
      case OffersEmptyRecoveryAction.clearSearch:
        return '\u0645\u0633\u062d \u0627\u0644\u0628\u062d\u062b';
      case OffersEmptyRecoveryAction.clearCategory:
        return '\u0625\u0644\u063a\u0627\u0621 \u0641\u0644\u062a\u0631 \u0627\u0644\u0641\u0626\u0629';
      case OffersEmptyRecoveryAction.clearArea:
        return '\u0625\u0644\u063a\u0627\u0621 \u0641\u0644\u062a\u0631 \u0627\u0644\u0645\u0646\u0637\u0642\u0629';
      case OffersEmptyRecoveryAction.clearAllFilters:
        return '\u0625\u0644\u063a\u0627\u0621 \u062c\u0645\u064a\u0639 \u0627\u0644\u0641\u0644\u0627\u062a\u0631';
      case null:
        return null;
    }
  }

  VoidCallback? get _onEmptyRecoveryAction {
    switch (_emptyRecoveryAction) {
      case OffersEmptyRecoveryAction.clearSearch:
        return _clearSearch;
      case OffersEmptyRecoveryAction.clearCategory:
        return _clearCategoryForEmptyState;
      case OffersEmptyRecoveryAction.clearArea:
        return _clearAreaForEmptyState;
      case OffersEmptyRecoveryAction.clearAllFilters:
        return _clearAllFiltersForEmptyState;
      case null:
        return null;
    }
  }

  Widget _filteredEmptyState() {
    return EmptyState(
      title: _emptyFilteredTitle(),
      message:
          '\u0623\u0632\u0650\u0644 \u0627\u0644\u0642\u064a\u062f \u0627\u0644\u0646\u0634\u0637 \u0644\u0639\u0631\u0636 \u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0645\u062a\u0627\u062d\u0629.',
      icon: Icons.local_offer_outlined,
      actionLabel: _emptyRecoveryLabel,
      onAction: _onEmptyRecoveryAction,
    );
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
    discountPercent: deal.discountPercent,
    imageUrl: deal.imageUrl,
    storeId: deal.storeId,
    storeLogoImageUrl: deal.storeLogoImageUrl,
    categoryId: deal.categoryId,
    shareUrl: deal.shareUrl,
    deepLink: deal.deepLink,
    locationAddress: deal.locationAddress,
    latitude: deal.latitude,
    longitude: deal.longitude,
  );
}
