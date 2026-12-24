import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/public_api_models.dart';
import '../../core/models/category_display_config.dart';
import '../../core/location/user_location_service.dart';
import '../../core/search/unified_search.dart';
import '../../core/search/pagination_state.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/state/near_me_state.dart';
import '../../core/state/recent_search_repository.dart';
import '../../core/utils/distance_formatter.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/scroll_to_top_button.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/widgets/smart_chip.dart';
import '../../core/widgets/smart_facet_picker_sheet.dart';
import '../../core/widgets/recent_search_chips.dart';
import 'store_details_screen.dart';
import '../menu/followed_stores_screen.dart';
import '../search/search_result_total.dart';
import '../../core/utils/arabic_count.dart';

bool storesAreaFilterEnabled({
  required bool nearbyActive,
  required bool normalAreaFacetsReady,
}) =>
    !nearbyActive && normalAreaFacetsReady;

bool hasPositiveAlternateAreaFacet(
  List<PublicFacetOption> areas, {
  String? selectedAreaId,
}) =>
    areas.any(
      (area) =>
          area.count > 0 &&
          (selectedAreaId == null || area.id != selectedAreaId),
    );

class StoresListScreen extends StatefulWidget {
  const StoresListScreen({
    super.key,
    this.publicApiService,
    this.userLocationService,
    this.recentSearchRepository,
    this.activeTabIndex,
    this.tabIndex,
  });

  final PublicApiService? publicApiService;
  final UserLocationService? userLocationService;
  final RecentSearchRepository? recentSearchRepository;
  final ValueListenable<int>? activeTabIndex;
  final int? tabIndex;

  @override
  State<StoresListScreen> createState() => StoresListScreenState();
}

class StoresListScreenState extends State<StoresListScreen>
    with WidgetsBindingObserver {
  late final PublicApiService _api;
  late final bool _ownsApi;
  late final UserLocationService _userLocationService;
  final _refreshThrottle = RefreshThrottle();
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  final _pagination = PaginationState<MockStore>(idOf: (store) => store.id);
  final _locationState = SelectedCityState.instance;
  final _nearMeState = NearMeState.instance;
  final _nearbyTabRefresh = NearbyTabRefreshController();
  bool _isResolvingNearby = false;
  final _locationSettingsRetry = LocationSettingsNearbyRetryController();
  late final RecentSearchRepository _recentSearches =
      widget.recentSearchRepository ?? RecentSearchRepository.instance;

  Timer? _searchDebounce;
  bool _showScrollToTop = false;
  String? _error;
  String? _categoryId;
  String? _categoryLabel;
  String? _areaLabel;
  bool _featured = false;
  UserLocationPosition? _nearbyPosition;
  late String _locationKey;
  List<CategoryFilterOption> _categoryOptions = const [];
  PublicFacets _facets = const PublicFacets();
  bool _normalAreaFacetsReady = false;
  String? _committedSearchQuery;
  String? _recordedZeroResultQuery;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _api = widget.publicApiService ?? PublicApiService();
    _ownsApi = widget.publicApiService == null;
    _userLocationService = widget.userLocationService ?? UserLocationService();
    if (_nearMeState.isActive) {
      _nearbyPosition = UserLocationPosition(
        latitude: _nearMeState.latitude!,
        longitude: _nearMeState.longitude!,
      );
    }
    _areaLabel = _locationState.area;
    _locationKey = _currentLocationKey;
    _locationState.addListener(_onSharedLocationChanged);
    _recentSearches.load();
    _nearMeState.addListener(_onNearMeChanged);
    widget.activeTabIndex?.addListener(_onTabVisibilityChanged);
    _scrollController.addListener(_onScroll);
    _resetAndLoadStores();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _searchDebounce?.cancel();
    _locationState.removeListener(_onSharedLocationChanged);
    _nearMeState.removeListener(_onNearMeChanged);
    widget.activeTabIndex?.removeListener(_onTabVisibilityChanged);
    _scrollController.dispose();
    _searchController.dispose();
    if (_ownsApi) _api.close();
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
      _loadStores(nextPage: true);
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

  String get _currentLocationKey =>
      '${_locationState.cityId ?? ''}|${_locationState.areaId ?? ''}';

  void _onSharedLocationChanged() {
    final key = _currentLocationKey;
    if (_locationKey == key && _nearbyPosition == null) return;
    _locationKey = key;
    setState(() {
      _areaLabel = _locationState.area;
      _nearbyPosition = null;
    });
    _resetAndLoadStores();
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
    final latitude = _nearMeState.latitude;
    final longitude = _nearMeState.longitude;
    if (_nearbyPosition?.latitude == latitude &&
        _nearbyPosition?.longitude == longitude) return;
    if (!_nearbyTabRefresh.onNearbyStateChanged(tabIsVisible: _isTabVisible))
      return;
    _applyNearMeState();
  }

  void _applyNearMeState() {
    final latitude = _nearMeState.latitude;
    final longitude = _nearMeState.longitude;
    final position = latitude == null || longitude == null
        ? null
        : UserLocationPosition(latitude: latitude, longitude: longitude);
    if (_nearbyPosition?.latitude == position?.latitude &&
        _nearbyPosition?.longitude == position?.longitude) {
      return;
    }
    setState(() {
      _nearbyPosition = position;
      _normalAreaFacetsReady = false;
    });
    _resetAndLoadStores();
  }

  Future<void> _resetAndLoadStores({bool committed = false}) async {
    _committedSearchQuery = committed ? _activeSearchText : null;
    _recordedZeroResultQuery = null;
    _pagination.reset(retainItems: _pagination.items.isNotEmpty);
    if (_nearbyPosition == null) _normalAreaFacetsReady = false;
    await _loadStores();
  }

  void applyHomeNearbyContext({
    required bool nearby,
    String? categoryId,
    String? categoryLabel,
  }) {
    if (!nearby || !_nearMeState.isActive) {
      if (_nearbyPosition == null &&
          _categoryId == null &&
          _categoryLabel == null) return;
      setState(() {
        _nearbyPosition = null;
        _categoryId = null;
        _categoryLabel = null;
        _normalAreaFacetsReady = false;
      });
      _resetAndLoadStores();
      return;
    }
    final incomingPosition = UserLocationPosition(
      latitude: _nearMeState.latitude!,
      longitude: _nearMeState.longitude!,
    );
    if (_nearbyPosition?.latitude == incomingPosition.latitude &&
        _nearbyPosition?.longitude == incomingPosition.longitude &&
        _categoryId == categoryId &&
        _categoryLabel == categoryLabel) {
      return;
    }
    setState(() {
      _categoryId = categoryId;
      _categoryLabel = categoryLabel;
      _nearbyPosition = incomingPosition;
      _normalAreaFacetsReady = false;
    });
    _resetAndLoadStores();
  }

  Future<void> _loadStores({bool nextPage = false}) async {
    final generation = _pagination.generation;
    final initial = !nextPage;
    final nearbyRequest = _nearbyPosition != null;
    final nearbyPosition = _nearbyPosition;
    if (!_pagination.begin(requestGeneration: generation, initial: initial))
      return;
    if (mounted)
      setState(() {
        if (initial) _error = null;
      });
    try {
      if (!nearbyRequest) {
        try {
          await _locationState.loadCatalog();
        } catch (_) {
          // Normal browsing remains available if the shared catalog is
          // temporarily unavailable; the normal Stores request still runs.
        }
        if (generation != _pagination.generation) return;
      }
      await _ensureCategoryOptions();
      final unifiedQuery = UnifiedSearchQuery.parse(_activeSearchText ?? '');
      final searchIntent = unifiedQuery.intent;
      final categoryOption = _categoryId == null
          ? _categoryOptionFor(searchIntent.categoryConfig)
          : null;
      final effectiveCategoryId = _categoryId ?? categoryOption?.categoryId;
      final effectiveCategoryLabel = _categoryLabel ?? categoryOption?.label;
      final categoryMapped =
          searchIntent.categoryConfig == null || categoryOption != null;
      final request = UnifiedSearchRequestBuilder.build(
        unifiedQuery,
        categoryIntentMapped: categoryMapped,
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
      final response = await _api.fetchStores(
        q: request.text,
        categoryId: effectiveCategoryId,
        cityId: nearbyRequest ? null : request.cityId,
        areaId: nearbyRequest ? null : request.areaId,
        hasOfferMinDiscount: request.minDiscount,
        featured: _featured ? true : null,
        lat: nearbyPosition?.latitude,
        lng: nearbyPosition?.longitude,
        page: nextPage ? _pagination.page + 1 : 1,
        limit: _pagination.limit,
      );
      if (!mounted || generation != _pagination.generation) return;
      final stores = response.data.items
          .map(storeSummaryToMock)
          .map((store) => effectiveCategoryLabel == null
              ? store
              : _storeWithCategoryLabel(store, effectiveCategoryLabel))
          .toList(growable: false);
      _facets = response.data.facets;
      _normalAreaFacetsReady = !nearbyRequest;
      _pagination.complete(
          requestGeneration: generation,
          responsePage: response.data.pagination.page,
          responseTotal: response.data.pagination.total,
          responseItems: stores);
      _recordStoreZeroResultIfReady(generation);
      setState(() {});
    } catch (_) {
      if (!mounted || generation != _pagination.generation) return;
      _pagination.fail(requestGeneration: generation, error: _);
      if (initial)
        setState(() {
          _error = 'تعذر تحميل المتاجر';
        });
      return;
    }
  }

  String? get _activeSearchText {
    final text = _searchController.text.trim();
    return text.length >= 2 ? text : null;
  }

  bool get _hasActiveSearch => _activeSearchText != null;
  bool get _hasActiveFilters =>
      _categoryId != null ||
      _areaLabel != null ||
      _featured ||
      _nearbyPosition != null;
  bool get _hasActiveQueryIntent =>
      UnifiedSearchQuery.parse(_activeSearchText ?? '')
          .intent
          .hasStructuredSearch;

  void _onSearchChanged(String value) {
    setState(() {});
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _resetAndLoadStores();
    });
  }

  void _commitSearch() {
    _recentSearches.record(_searchController.text);
    _resetAndLoadStores(committed: true);
  }

  void _recordStoreZeroResultIfReady(int generation) {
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
      await _api.recordSearchZeroResult(query: query, scope: 'STORES');
    } catch (_) {}
  }

  void _recordCurrentSearchIntent() {
    _recentSearches.record(_searchController.text);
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
        title: 'اختر فئة المتجر',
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
          _resetAndLoadStores();
        },
        onClear: () {
          Navigator.of(context).pop();
          setState(() {
            _categoryId = null;
            _categoryLabel = null;
          });
          _resetAndLoadStores();
        },
      ),
    );
  }

  Future<void> _pickArea() async {
    if (!storesAreaFilterEnabled(
      nearbyActive: _nearbyPosition != null,
      normalAreaFacetsReady: _normalAreaFacetsReady,
    )) {
      return;
    }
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
    _resetAndLoadStores();
  }

  void _clearAreaForEmptyState() {
    _locationState.setArea(null);
  }

  void _clearCategoryForEmptyState() {
    setState(() {
      _categoryId = null;
      _categoryLabel = null;
    });
    _resetAndLoadStores();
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

  void _showDeferredFilter() {
    _showMessage('سيتم تفعيل هذا الفلتر لاحقاً');
  }

  Future<void> _toggleNearby() async {
    if (_nearbyPosition != null) {
      _locationSettingsRetry.clear();
      setState(() {
        _nearbyPosition = null;
        _normalAreaFacetsReady = false;
      });
      _nearMeState.clear();
      await _resetAndLoadStores();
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
        _nearbyPosition = UserLocationPosition(
          latitude: _nearMeState.latitude!,
          longitude: _nearMeState.longitude!,
        );
        _normalAreaFacetsReady = false;
      });
      await _resetAndLoadStores();
      return;
    }

    final result = await _userLocationService.requestCurrentLocation();
    if (!mounted) return;
    setState(() => _isResolvingNearby = false);
    if (result case UserLocationAvailable(:final latitude, :final longitude)) {
      setState(() {
        _nearbyPosition = UserLocationPosition(
          latitude: latitude,
          longitude: longitude,
        );
        _normalAreaFacetsReady = false;
      });
      _nearMeState.activate(latitude: latitude, longitude: longitude);
      await _resetAndLoadStores();
      return;
    }

    _showNearbyUnavailable((result as UserLocationUnavailable).reason);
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
    _showMessage('تعذر استخدام موقعك حالياً. يمكنك متابعة التصفح كالمعتاد.');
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
          onRefresh: () => _refreshThrottle.run(_resetAndLoadStores),
          child: ListView(
            controller: _scrollController,
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
            children: [
              AppSectionHeader(
                title: 'المتاجر',
                actionLabel: 'متاجر أتابعها',
                onAction: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const FollowedStoresScreen(),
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
                  hintText: 'ابحث عن متجر',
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
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    SmartChip(
                      label:
                          _isResolvingNearby ? 'جار تحديد الموقع' : 'قريب منك',
                      selected: _nearbyPosition != null,
                      onTap: _toggleNearby,
                    ),
                    const SizedBox(width: 8),
                    SmartChip(
                      label: 'مميز',
                      selected: _featured,
                      onTap: () {
                        setState(() => _featured = !_featured);
                        _resetAndLoadStores();
                      },
                    ),
                    const SizedBox(width: 8),
                    SmartChip(
                        label: 'الأكثر متابعة', onTap: _showDeferredFilter),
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
                    onPressed: storesAreaFilterEnabled(
                      nearbyActive: _nearbyPosition != null,
                      normalAreaFacetsReady: _normalAreaFacetsReady,
                    )
                        ? _pickArea
                        : null,
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (!_pagination.isInitialLoading && _error == null)
                SearchResultTotal(count: _pagination.total, stores: true),
              if (!_pagination.isInitialLoading && _error == null)
                const SizedBox(height: 8),
              if (_pagination.isInitialLoading && _pagination.items.isEmpty)
                const _StoreStateMessage(message: 'جاري تحميل المتاجر...')
              else if (_error != null && _pagination.items.isEmpty)
                _StoreStateMessage(message: _error!, onRetry: _loadStores)
              else if (_pagination.items.isEmpty &&
                  (_hasActiveSearch ||
                      _hasActiveFilters ||
                      _hasActiveQueryIntent))
                _filteredEmptyState()
              else if (_pagination.items.isEmpty)
                EmptyState(
                  title: 'لا توجد متاجر حالياً',
                  message: 'تابع لاحقاً، سنعرض المتاجر المتاحة هنا.',
                  icon: Icons.storefront_outlined,
                  actionLabel: 'اقتراح متجر',
                  onAction: () =>
                      Navigator.of(context).pushNamed(AppRoutes.requestStore),
                )
              else ...[
                if (_error != null)
                  _StoreStateMessage(
                    message: _error!,
                    onRetry: _loadStores,
                    compact: true,
                  ),
                ..._pagination.items.map(
                  (store) => Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: _StoreListCard(
                      store: store,
                      activeDealsCount: store.activeOfferCount,
                      showDistance: _nearbyPosition != null,
                      onOpen: () {
                        _recordCurrentSearchIntent();
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (context) =>
                                StoreDetailsScreen(store: store),
                          ),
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
                        onPressed: () => _loadStores(nextPage: true),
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
    final intent = UnifiedSearchQuery.parse(_activeSearchText ?? '').intent;
    final label =
        _categoryLabel ?? _categoryOptionFor(intent.categoryConfig)?.label;
    if (label != null) return 'لا توجد نتائج ضمن فئة $label حالياً';
    if (_areaLabel != null) return 'لا توجد متاجر في $_areaLabel حالياً';
    return 'لا توجد متاجر مطابقة حالياً';
  }

  bool get _hasPositiveAlternateAreaFacet {
    return hasPositiveAlternateAreaFacet(
      _facets.areas,
      selectedAreaId: _locationState.areaId,
    );
  }

  Widget _filteredEmptyState() {
    return Column(
      children: [
        EmptyState(
          title: _emptyFilteredTitle(),
          message: _areaLabel != null
              ? 'جرّب البحث في كل مناطق المدينة أو إزالة فلتر الفئة.'
              : 'جرّب تغيير كلمة البحث أو إزالة فلتر الفئة.',
          icon: Icons.storefront_outlined,
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          alignment: WrapAlignment.center,
          children: [
            if (_areaLabel != null && _hasPositiveAlternateAreaFacet)
              FilledButton.tonalIcon(
                onPressed: _clearAreaForEmptyState,
                icon: const Icon(Icons.public_outlined),
                label: const Text('البحث في كل مناطق المدينة'),
              ),
            if (_categoryId != null)
              OutlinedButton.icon(
                onPressed: _clearCategoryForEmptyState,
                icon: const Icon(Icons.category_outlined),
                label: const Text('إزالة فلتر الفئة'),
              ),
            if (_hasPositiveAlternateAreaFacet &&
                storesAreaFilterEnabled(
                  nearbyActive: _nearbyPosition != null,
                  normalAreaFacetsReady: _normalAreaFacetsReady,
                ))
              OutlinedButton.icon(
                onPressed: _pickArea,
                icon: const Icon(Icons.place_outlined),
                label: const Text('تغيير المنطقة'),
              ),
            if (_hasActiveSearch && !_hasPositiveAlternateAreaFacet)
              FilledButton.tonalIcon(
                onPressed: _clearSearch,
                icon: const Icon(Icons.close),
                label: const Text('مسح البحث'),
              ),
            TextButton.icon(
              onPressed: () =>
                  Navigator.of(context).pushNamed(AppRoutes.requestStore),
              icon: const Icon(Icons.storefront_outlined),
              label: const Text('اقتراح متجر'),
            ),
          ],
        ),
      ],
    );
  }
}

MockStore _storeWithCategoryLabel(MockStore store, String label) {
  return MockStore(
    id: store.id,
    name: store.name,
    category: label,
    area: store.area,
    branches: store.branches,
    hasActiveDeals: store.hasActiveDeals,
    logoImageUrl: store.logoImageUrl,
    logoThumbnailUrl: store.logoThumbnailUrl,
    coverImageUrl: store.coverImageUrl,
    coverCardImageUrl: store.coverCardImageUrl,
    activeOfferCount: store.activeOfferCount,
    phone: store.phone,
    whatsapp: store.whatsapp,
    address: store.address,
    latitude: store.latitude,
    longitude: store.longitude,
    nearestBranchId: store.nearestBranchId,
    distanceKm: store.distanceKm,
    shareUrl: store.shareUrl,
  );
}

class _StoreListCard extends StatelessWidget {
  const _StoreListCard({
    required this.store,
    required this.activeDealsCount,
    required this.showDistance,
    required this.onOpen,
  });

  final MockStore store;
  final int activeDealsCount;
  final bool showDistance;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final coverUrl = _preferredImageUrl(
      store.coverCardImageUrl,
      store.coverImageUrl,
    );
    final distance = showDistance ? formatDistanceKm(store.distanceKm) : null;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onOpen,
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.line),
            boxShadow: [
              BoxShadow(
                color: AppColors.blue.withAlpha(14),
                blurRadius: 14,
                offset: const Offset(0, 7),
              ),
            ],
          ),
          child: Column(
            children: [
              if (coverUrl != null) _StoreListCardCover(url: coverUrl),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  StoreLogoAvatar(
                    storeName: store.name,
                    imageUrl: _preferredImageUrl(
                      store.logoThumbnailUrl,
                      store.logoImageUrl,
                    ),
                    size: 56,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          store.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style:
                              Theme.of(context).textTheme.titleMedium?.copyWith(
                                    fontWeight: FontWeight.w900,
                                  ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          '${store.category} • ${store.area}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style:
                              Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: AppColors.muted,
                                    fontWeight: FontWeight.w700,
                                  ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Icon(
                              Icons.local_offer_outlined,
                              size: 16,
                              color: activeDealsCount > 0
                                  ? AppColors.red
                                  : AppColors.muted,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              _activeDealsLabel(activeDealsCount),
                              style: Theme.of(context)
                                  .textTheme
                                  .labelMedium
                                  ?.copyWith(
                                    color: activeDealsCount > 0
                                        ? AppColors.red
                                        : AppColors.muted,
                                    fontWeight: FontWeight.w800,
                                  ),
                            ),
                          ],
                        ),
                        if (distance != null) ...[
                          const SizedBox(height: 5),
                          Row(
                            children: [
                              const Icon(
                                Icons.near_me_outlined,
                                size: 15,
                                color: AppColors.muted,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                distance,
                                style: Theme.of(context)
                                    .textTheme
                                    .labelMedium
                                    ?.copyWith(
                                      color: AppColors.muted,
                                      fontWeight: FontWeight.w800,
                                    ),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_left, color: AppColors.muted),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FavoriteActionButton(
                    type: FavoriteTargetType.store,
                    id: store.id,
                  ),
                  OutlinedButton.icon(
                    onPressed: () => showShareStoreSheet(context, store),
                    icon: const Icon(Icons.share_outlined, size: 18),
                    label: const Text('مشاركة'),
                  ),
                  OutlinedButton.icon(
                    onPressed: onOpen,
                    icon: const Icon(Icons.open_in_new, size: 18),
                    label: const Text('فتح'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StoreListCardCover extends StatefulWidget {
  const _StoreListCardCover({required this.url});

  final String url;

  @override
  State<_StoreListCardCover> createState() => _StoreListCardCoverState();
}

class _StoreListCardCoverState extends State<_StoreListCardCover> {
  var _failed = false;

  @override
  Widget build(BuildContext context) {
    if (_failed) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: SizedBox(
          height: 68,
          width: double.infinity,
          child: Image.network(
            widget.url,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) setState(() => _failed = true);
              });
              return const SizedBox.shrink();
            },
          ),
        ),
      ),
    );
  }
}

String? _preferredImageUrl(String? preferred, String? fallback) {
  if (preferred?.trim().isNotEmpty ?? false) return preferred;
  if (fallback?.trim().isNotEmpty ?? false) return fallback;
  return null;
}

class _StoreStateMessage extends StatelessWidget {
  const _StoreStateMessage({
    required this.message,
    this.onRetry,
    this.compact = false,
  });

  final String message;
  final VoidCallback? onRetry;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: compact ? null : 160,
      padding: compact ? const EdgeInsets.only(bottom: 10) : null,
      alignment: Alignment.center,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.muted,
                  fontWeight: FontWeight.w800,
                ),
          ),
          if (onRetry != null) ...[
            const SizedBox(height: 8),
            TextButton(
              onPressed: onRetry,
              child: const Text('إعادة المحاولة'),
            ),
          ],
        ],
      ),
    );
  }
}

String _activeDealsLabel(int count) {
  if (count == 0) return 'لا توجد عروض نشطة';
  return arabicCount(count, offerCountForms);
}
