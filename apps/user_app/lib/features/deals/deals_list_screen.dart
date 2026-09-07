import 'dart:async';

import 'package:flutter/foundation.dart';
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
import '../../core/state/near_me_state.dart';
import '../../core/state/recent_search_repository.dart';
import '../../core/location/user_location_service.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/scroll_to_top_button.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/smart_chip.dart';
import '../../core/widgets/smart_facet_picker_sheet.dart';
import '../../core/widgets/recent_search_chips.dart';
import 'deal_details_sheet.dart';
import '../menu/recently_viewed_screen.dart';
import '../search/search_result_total.dart';
import 'offers_empty_recovery.dart';

bool dealsAreaFilterEnabled({required bool nearbyActive}) => !nearbyActive;

class DealsListScreen extends StatefulWidget {
  const DealsListScreen({
    super.key,
    this.initialSort = 'latest',
    this.initialCategoryId,
    this.initialCategoryLabel,
    this.initialNearby = false,
    this.recentSearchRepository,
    this.userLocationService,
    this.activeTabIndex,
    this.tabIndex,
  });

  final String initialSort;
  final String? initialCategoryId;
  final String? initialCategoryLabel;
  final bool initialNearby;
  final RecentSearchRepository? recentSearchRepository;
  final UserLocationService? userLocationService;
  final ValueListenable<int>? activeTabIndex;
  final int? tabIndex;

  @override
  State<DealsListScreen> createState() => DealsListScreenState();
}

class DealsListScreenState extends State<DealsListScreen>
    with WidgetsBindingObserver {
  final _api = PublicApiService();
  final _refreshThrottle = RefreshThrottle();
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  final _sortScrollController = ScrollController();
  final _activeSortChipKey = GlobalKey();
  final _pagination = PaginationState<MockDeal>(idOf: (deal) => deal.id);
  final _locationState = SelectedCityState.instance;
  final _nearMeState = NearMeState.instance;
  late final RecentSearchRepository _recentSearches =
      widget.recentSearchRepository ?? RecentSearchRepository.instance;
  late final UserLocationService _userLocationService;
  final _nearbyTabRefresh = NearbyTabRefreshController();
  bool _isResolvingNearby = false;
  final _locationSettingsRetry = LocationSettingsNearbyRetryController();
  bool _nearbyActive = false;
  bool _hasExplicitOfferSort = false;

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
  String? _committedSearchQuery;
  String? _recordedZeroResultQuery;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _sort = _visibleOfferSort(widget.initialSort);
    _userLocationService = widget.userLocationService ?? UserLocationService();
    _categoryId = widget.initialCategoryId;
    _categoryLabel = widget.initialCategoryLabel;
    _nearbyActive = _nearMeState.isActive;
    _areaLabel = _locationState.area;
    _locationKey = _currentLocationKey;
    _locationState.addListener(_onSharedLocationChanged);
    _recentSearches.load();
    _nearMeState.addListener(_onNearMeChanged);
    widget.activeTabIndex?.addListener(_onTabVisibilityChanged);
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance
        .addPostFrameCallback((_) => _ensureActiveSortVisible());
    _resetAndLoadDeals();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _searchDebounce?.cancel();
    _locationState.removeListener(_onSharedLocationChanged);
    _nearMeState.removeListener(_onNearMeChanged);
    widget.activeTabIndex?.removeListener(_onTabVisibilityChanged);
    _scrollController.dispose();
    _sortScrollController.dispose();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed ||
        !_locationSettingsRetry.takeOnResume(
          isResolving: _isResolvingNearby,
        )) return;
    _toggleNearby();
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
    bool? nearby,
    bool? createdToday,
    bool? endingToday,
    bool preserveCategory = false,
  }) {
    final area = _locationState.area;
    final requestedCategoryId = preserveCategory ? _categoryId : categoryId;
    final requestedCategoryLabel =
        preserveCategory ? _categoryLabel : categoryLabel;
    final requestedNearby =
        (nearby == true || sort == 'nearby') && _nearMeState.isActive;
    final requestedSortInput = sort ?? _sort;
    final requestedSort = _visibleOfferSort(
      requestedSortInput == 'nearby' ? 'latest' : requestedSortInput,
    );
    final requestedExplicitSort =
        sort != null && sort != 'nearby' && sort != 'popular';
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
        _nearbyActive == requestedNearby &&
        _createdToday == requestedCreatedToday &&
        _endingToday == requestedEndingToday &&
        sort == null &&
        nearby == null &&
        createdToday == null &&
        endingToday == null) {
      return;
    }
    setState(() {
      _categoryId = requestedCategoryId;
      _categoryLabel = requestedCategoryLabel;
      _areaLabel = area;
      _sort = requestedSort;
      _nearbyActive = requestedNearby;
      _hasExplicitOfferSort = requestedExplicitSort;
      _createdToday = requestedCreatedToday;
      _endingToday = requestedEndingToday;
      _dayStartUtc = requestedDayBounds?[0];
      _dayEndUtc = requestedDayBounds?[1];
    });
    _scrollToTop();
    _scheduleActiveSortVisibility();
    _resetAndLoadDeals();
  }

  String get _currentLocationKey =>
      '${_locationState.cityId ?? ''}|${_locationState.areaId ?? ''}';

  void _onSharedLocationChanged() {
    final key = _currentLocationKey;
    if (_locationKey == key && !_nearbyActive) return;
    _locationKey = key;
    setState(() {
      _areaLabel = _locationState.area;
      _nearbyActive = false;
      if (!_hasExplicitOfferSort) _sort = 'latest';
    });
    _scrollToTop();
    _resetAndLoadDeals();
  }

  bool get _isTabVisible =>
      widget.activeTabIndex == null ||
      widget.activeTabIndex!.value == widget.tabIndex;

  void _onTabVisibilityChanged() {
    if (_nearbyTabRefresh.takePendingRefresh(tabIsVisible: _isTabVisible)) {
      _applyNearMeState();
    }
  }

  void _onNearMeChanged() {
    if (_nearbyActive == _nearMeState.isActive) return;
    if (!_nearbyTabRefresh.onNearbyStateChanged(tabIsVisible: _isTabVisible))
      return;
    _applyNearMeState();
  }

  void _applyNearMeState() {
    if (!mounted || _nearbyActive == _nearMeState.isActive) return;
    setState(() {
      _nearbyActive = _nearMeState.isActive;
      if (!_hasExplicitOfferSort) {
        _sort = _nearbyActive ? 'nearby' : 'latest';
      }
    });
    _scheduleActiveSortVisibility();
    _resetAndLoadDeals();
  }

  void _scrollToTop() {
    if (_scrollController.hasClients) _scrollController.jumpTo(0);
  }

  Future<void> _resetAndLoadDeals({bool committed = false}) async {
    _committedSearchQuery = committed ? _activeSearchText : null;
    _recordedZeroResultQuery = null;
    _pagination.reset(retainItems: _pagination.items.isNotEmpty);
    await _loadDeals();
  }

  Future<void> _loadDeals({bool nextPage = false}) async {
    final generation = _pagination.generation;
    final initial = !nextPage;
    final nearbyRequest = _nearbyActive;
    final nearbyLatitude = _nearMeState.latitude;
    final nearbyLongitude = _nearMeState.longitude;
    final sort = _sort;
    final hasExplicitOfferSort = _hasExplicitOfferSort;
    final createdToday = _createdToday;
    final endingToday = _endingToday;
    final dayStartUtc = _dayStartUtc;
    final dayEndUtc = _dayEndUtc;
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
        categoryIntentMapped: _categoryId != null ||
            searchIntent.categoryConfig == null ||
            categoryOption != null,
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
        cityId: nearbyRequest ? null : request.cityId,
        areaId: nearbyRequest ? null : request.areaId,
        minDiscount: request.minDiscount,
        createdToday: createdToday ? true : null,
        endingToday: endingToday ? true : null,
        dayStartUtc: dayStartUtc,
        dayEndUtc: dayEndUtc,
        page: nextPage ? _pagination.page + 1 : 1,
        limit: _pagination.limit,
        sort: nearbyRequest && !hasExplicitOfferSort ? 'nearby' : sort,
        lat: nearbyRequest ? nearbyLatitude : null,
        lng: nearbyRequest ? nearbyLongitude : null,
        nearby: nearbyRequest,
      );
      if (!mounted || generation != _pagination.generation) return;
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
      _recordOfferZeroResultIfReady(generation);
      setState(() {});
    } catch (_) {
      if (!mounted || generation != _pagination.generation) return;
      _pagination.fail(requestGeneration: generation, error: _);
      if (!initial) return;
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
    setState(() {});
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _resetAndLoadDeals();
    });
  }

  void _commitSearch() {
    _recentSearches.record(_searchController.text);
    _resetAndLoadDeals(committed: true);
  }

  void _recordOfferZeroResultIfReady(int generation) {
    final query = _committedSearchQuery;
    if (query == null ||
        _recordedZeroResultQuery == query ||
        generation != _pagination.generation ||
        _pagination.isInitialLoading ||
        _pagination.items.isNotEmpty ||
        _error != null) return;
    _recordedZeroResultQuery = query;
    unawaited(_recordZeroResult(query));
  }

  Future<void> _recordZeroResult(String query) async {
    try {
      await _api.recordSearchZeroResult(query: query, scope: 'OFFERS');
    } catch (_) {}
  }

  void _recordCurrentSearchIntent() {
    _recentSearches.record(_searchController.text);
  }

  void _setSort(String sort) {
    if (_sort == sort && _hasExplicitOfferSort) return;
    setState(() {
      _sort = sort;
      _hasExplicitOfferSort = true;
    });
    _scheduleActiveSortVisibility();
    _resetAndLoadDeals();
  }

  bool _isActiveSortChip(String sort) {
    if (_hasExplicitOfferSort) return _sort == sort;
    return sort == 'nearby' && _nearbyActive;
  }

  void _scheduleActiveSortVisibility() {
    WidgetsBinding.instance
        .addPostFrameCallback((_) => _ensureActiveSortVisible());
  }

  void _ensureActiveSortVisible() {
    final context = _activeSortChipKey.currentContext;
    if (!mounted || context == null) return;
    Scrollable.ensureVisible(
      context,
      alignment: 0.5,
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
    );
  }

  Future<void> _toggleNearby() async {
    if (_nearbyActive) {
      _locationSettingsRetry.clear();
      setState(() {
        _nearbyActive = false;
        if (!_hasExplicitOfferSort) _sort = 'latest';
      });
      _nearMeState.clear();
      _scheduleActiveSortVisibility();
      _resetAndLoadDeals();
      return;
    }
    setState(() => _isResolvingNearby = true);
    if (_nearMeState.isActive) {
      final unavailable = await _userLocationService.checkCurrentAvailability();
      if (!mounted) return;
      setState(() => _isResolvingNearby = false);
      if (unavailable != null) {
        _showNearbyUnavailable(unavailable.reason);
        return;
      }
      setState(() {
        _nearbyActive = true;
        if (!_hasExplicitOfferSort) _sort = 'nearby';
      });
      _scheduleActiveSortVisibility();
      _resetAndLoadDeals();
      return;
    }
    final result = await _userLocationService.requestCurrentLocation();
    if (!mounted) return;
    setState(() => _isResolvingNearby = false);
    if (result case UserLocationAvailable(:final latitude, :final longitude)) {
      setState(() {
        _nearbyActive = true;
        if (!_hasExplicitOfferSort) _sort = 'nearby';
      });
      _nearMeState.activate(latitude: latitude, longitude: longitude);
      _scheduleActiveSortVisibility();
      _resetAndLoadDeals();
    } else {
      _showNearbyUnavailable((result as UserLocationUnavailable).reason);
    }
  }

  void _showNearbyUnavailable(UserLocationUnavailableReason reason) {
    if (reason == UserLocationUnavailableReason.servicesDisabled ||
        reason == UserLocationUnavailableReason.permissionPermanentlyDenied) {
      final servicesDisabled =
          reason == UserLocationUnavailableReason.servicesDisabled;
      showDialog<void>(
        context: context,
        builder: (context) => AlertDialog(
          content: Text(servicesDisabled
              ? 'يجب تفعيل خدمة الموقع لاستخدام «قريب منك».'
              : 'يحتاج «قريب منك» إلى السماح بالوصول إلى الموقع من إعدادات التطبيق.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('إلغاء'),
            ),
            FilledButton(
              onPressed: () {
                Navigator.of(context).pop();
                if (servicesDisabled) {
                  _locationSettingsRetry.markPending();
                  _userLocationService.openLocationSettings();
                } else {
                  _userLocationService.openAppSettings();
                }
              },
              child: Text(servicesDisabled ? 'تفعيل الموقع' : 'فتح الإعدادات'),
            ),
          ],
        ),
      );
      return;
    }
    final message = switch (reason) {
      UserLocationUnavailableReason.servicesDisabled =>
        'يجب تفعيل خدمة الموقع لاستخدام «قريب منك».',
      UserLocationUnavailableReason.permissionPermanentlyDenied =>
        'يحتاج «قريب منك» إلى السماح بالوصول إلى الموقع من إعدادات التطبيق.',
      _ => 'تعذر استخدام موقعك حالياً. يمكنك متابعة التصفح كالمعتاد.',
    };
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  List<DateTime> _currentDeviceDayBoundsUtc() {
    final now = DateTime.now();
    final localStart = DateTime(now.year, now.month, now.day);
    final localEnd = localStart.add(const Duration(days: 1));
    return [localStart.toUtc(), localEnd.toUtc()];
  }

  Future<void> _pickCategory() async {
    final options = orderCategoryFacetsCanonically(
      _facets.categories,
      _categoryOptions,
    );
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
    if (!dealsAreaFilterEnabled(nearbyActive: _nearbyActive)) return;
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
    setState(() {});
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
              AppSectionHeader(
                title: 'العروض',
                actionLabel: 'شوهد مؤخراً',
                onAction: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const RecentlyViewedScreen(),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _searchController,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onChanged: _onSearchChanged,
                onSubmitted: (_) => _commitSearch(),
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
              if (_searchController.text.trim().isEmpty)
                AnimatedBuilder(
                  animation: _recentSearches,
                  builder: (context, _) => RecentSearchChips(
                    queries: _recentSearches.queries,
                    maxVisible: 4,
                    onQueryTap: (query) {
                      _searchController.text = query;
                      _commitSearch();
                      setState(() {});
                    },
                    onRemove: _recentSearches.remove,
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
              Directionality(
                textDirection: TextDirection.rtl,
                child: SingleChildScrollView(
                  controller: _sortScrollController,
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      SmartChip(
                        key: _isActiveSortChip('nearby')
                            ? _activeSortChipKey
                            : null,
                        label: _isResolvingNearby
                            ? 'جار تحديد الموقع'
                            : 'قريب منك',
                        selected: _nearbyActive,
                        onTap: _toggleNearby,
                      ),
                      const SizedBox(width: 8),
                      SmartChip(
                        key: _isActiveSortChip('latest')
                            ? _activeSortChipKey
                            : null,
                        label: 'الأحدث',
                        selected: _hasExplicitOfferSort && _sort == 'latest',
                        onTap: () => _setSort('latest'),
                      ),
                      const SizedBox(width: 8),
                      SmartChip(
                        key: _isActiveSortChip('ending_soon')
                            ? _activeSortChipKey
                            : null,
                        label: 'الأقرب انتهاءً',
                        selected:
                            _hasExplicitOfferSort && _sort == 'ending_soon',
                        onTap: () => _setSort('ending_soon'),
                      ),
                      const SizedBox(width: 8),
                      SmartChip(
                        key: _isActiveSortChip('highest_discount')
                            ? _activeSortChipKey
                            : null,
                        label: 'الأعلى خصماً',
                        selected: _hasExplicitOfferSort &&
                            _sort == 'highest_discount',
                        onTap: () => _setSort('highest_discount'),
                      ),
                    ],
                  ),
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
                    onPressed:
                        dealsAreaFilterEnabled(nearbyActive: _nearbyActive)
                            ? _pickArea
                            : null,
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (!_pagination.isInitialLoading && _error == null)
                SearchResultTotal(count: _pagination.total, stores: false),
              if (!_pagination.isInitialLoading && _error == null)
                const SizedBox(height: 8),
              if (_pagination.isInitialLoading && _pagination.items.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 28),
                  child: Center(child: Text('جاري تحميل العروض...')),
                )
              else if (_error != null && _pagination.items.isEmpty)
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
              else ...[
                if (_error != null)
                  _OffersStateMessage(
                    message: _error!,
                    onRetry: _loadDeals,
                  ),
                ..._pagination.items.map(
                  (deal) => Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: DealCard(
                      deal: deal,
                      showDistance: _nearbyActive,
                      onTap: () {
                        _recordCurrentSearchIntent();
                        showPublicDealDetailsSheet(
                          context,
                          deal.id,
                          initialDeal: deal,
                        );
                      },
                    ),
                  ),
                ),
              ],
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

class _OffersStateMessage extends StatelessWidget {
  const _OffersStateMessage({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Center(
        child: TextButton.icon(
          onPressed: onRetry,
          icon: const Icon(Icons.refresh_outlined),
          label: Text('$message — إعادة المحاولة'),
        ),
      ),
    );
  }
}

String _visibleOfferSort(String sort) => sort == 'popular' ? 'latest' : sort;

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
    endDate: deal.endDate,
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
    storePhone: deal.storePhone,
    storeWhatsApp: deal.storeWhatsApp,
    nearestBranchId: deal.nearestBranchId,
    distanceKm: deal.distanceKm,
    branchScopedBranchId: deal.branchScopedBranchId,
    offerBranchName: deal.offerBranchName,
    offerBranchAddress: deal.offerBranchAddress,
    isStoreScoped: deal.isStoreScoped,
    navigationBranchId: deal.navigationBranchId,
    navigationLatitude: deal.navigationLatitude,
    navigationLongitude: deal.navigationLongitude,
  );
}
