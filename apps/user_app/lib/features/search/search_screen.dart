import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/api/public_api_models.dart';
import '../../core/models/category_display_config.dart';
import '../../core/search/unified_search.dart';
import '../../core/search/pagination_state.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/near_me_state.dart';
import '../../core/state/recent_search_repository.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/location/user_location_service.dart';
import '../../core/utils/pilot_area_filter.dart';
import '../../core/widgets/category_card.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/scroll_to_top_button.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/recent_search_chips.dart';
import '../../core/widgets/store_card.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/smart_facet_picker_sheet.dart';
import 'search_result_total.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';
import 'search_result_heading.dart';
import 'search_no_results_suggestions.dart';

class SearchLocationContext {
  const SearchLocationContext({
    this.city,
    this.area,
    this.cityId,
    this.areaId,
  });

  final String? city;
  final String? area;
  final String? cityId;
  final String? areaId;

  bool get hasSpecificLocation => cityId != null || areaId != null;

  String? get label {
    if (!hasSpecificLocation)
      return '\u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0637\u0642';
    final cityLabel = city?.trim();
    final areaLabel = area?.trim();
    if (cityLabel == null || cityLabel.isEmpty) return null;
    if (areaLabel == null || areaLabel.isEmpty) return cityLabel;
    return '$cityLabel / $areaLabel';
  }

  factory SearchLocationContext.fromState(SelectedCityState state) {
    return SearchLocationContext(
      city: state.city,
      area: state.area,
      cityId: state.cityId,
      areaId: state.areaId,
    );
  }
}

String searchNoResultsTitle(SearchLocationContext location) {
  final area = location.area?.trim();
  if (location.areaId != null && area != null && area.isNotEmpty) {
    return '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0641\u064a $area';
  }
  final city = location.city?.trim();
  if (location.cityId != null && city != null && city.isNotEmpty) {
    return '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0641\u064a $city';
  }
  return '\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0645\u0637\u0627\u0628\u0642\u0629';
}

bool shouldShowLocationSpecificNoResults({
  required bool offersLoading,
  required bool storesLoading,
  required bool offersEmpty,
  required bool storesEmpty,
  required String? error,
}) {
  return !offersLoading &&
      !storesLoading &&
      offersEmpty &&
      storesEmpty &&
      error == null;
}

int searchResultTabForContext({
  required int offersTotal,
  required int storesTotal,
  required int currentTab,
  required bool userSelectedTab,
}) {
  if (userSelectedTab) return currentTab;
  return offersTotal == 0 && storesTotal > 0 ? 1 : 0;
}

List<MockCategory> availableSearchLandingCategories(
  List<MockCategory> categories,
  List<PublicSearchCategoryAvailability> availability,
) {
  final byCategoryId = {
    for (final item in availability) item.categoryId: item,
  };
  return categories.where((category) {
    final id = category.id;
    return id != null && (byCategoryId[id]?.hasContent ?? false);
  }).toList(growable: false);
}

class SearchScreen extends StatefulWidget {
  const SearchScreen({
    super.key,
    this.initialQuery,
    this.recentSearchRepository,
  });

  final String? initialQuery;
  final RecentSearchRepository? recentSearchRepository;

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen>
    with SingleTickerProviderStateMixin {
  final _locationState = SelectedCityState.instance;
  final _nearMeState = NearMeState.instance;
  late final RecentSearchRepository _recentSearches =
      widget.recentSearchRepository ?? RecentSearchRepository.instance;
  final _api = PublicApiService();
  final _searchController = TextEditingController();
  final _searchFocusNode = FocusNode();
  final _offersScrollController = ScrollController();
  final _storesScrollController = ScrollController();
  final _offersPagination = PaginationState<MockDeal>(idOf: (deal) => deal.id);
  final _storesPagination =
      PaginationState<MockStore>(idOf: (store) => store.id);
  final _userLocationService = UserLocationService();
  late final TabController _resultTabController;

  Timer? _debounce;
  String? _error;
  String _query = '';
  int _selectedResultTab = 0;
  bool _showScrollToTop = false;
  List<MockCategory> _categories = const [];
  List<CategoryFilterOption> _categoryOptions = const [];
  List<PublicSearchCategoryAvailability> _categoryAvailability = const [];
  List<PublicSearchAreaAvailability> _areaAvailability = const [];
  PublicFacets _offerFacets = const PublicFacets();
  PublicFacets _storeFacets = const PublicFacets();
  String? _selectedCategoryId;
  String? _selectedCategoryLabel;
  int _availabilityGeneration = 0;
  bool _availabilityLoading = false;
  bool _availabilityFailed = false;
  bool _nearbyResolving = false;
  bool _ignoreQueryCategoryFilter = false;
  bool _showAllResults = false;
  String? _committedSearchQuery;
  String? _recordedZeroResultQuery;
  bool _resultTabManuallySelected = false;

  @override
  void initState() {
    super.initState();
    _resultTabController = TabController(length: 2, vsync: this);
    _offersScrollController.addListener(_onOffersScroll);
    _storesScrollController.addListener(_onStoresScroll);
    _nearMeState.addListener(_onSpatialContextChanged);
    _locationState.addListener(_onSpatialContextChanged);
    _recentSearches.load();
    _loadCategories();
    _loadCategoryAvailability();
    final initialQuery = widget.initialQuery?.trim();
    if (initialQuery != null && initialQuery.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _searchController.text = initialQuery;
        _commitSearch(initialQuery);
      });
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _nearMeState.removeListener(_onSpatialContextChanged);
    _locationState.removeListener(_onSpatialContextChanged);
    _searchFocusNode.dispose();
    _resultTabController.dispose();
    _offersScrollController.dispose();
    _storesScrollController.dispose();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  static const _prefetchThreshold = 600.0;

  void _onSpatialContextChanged() {
    if (!mounted) return;
    if (UnifiedSearchQuery.parse(_query).isMeaningful ||
        _selectedCategoryId != null ||
        _showAllResults) {
      _startSearch(
        _query,
        ignoreQueryCategoryFilter: _ignoreQueryCategoryFilter,
        showAllResults: _showAllResults,
      );
    } else {
      _loadCategoryAvailability();
      setState(() {});
    }
  }

  void _onOffersScroll() {
    _handleScroll(_offersScrollController);
    if (_offersScrollController.hasClients &&
        _offersScrollController.position.extentAfter <= _prefetchThreshold &&
        _query.isNotEmpty) {
      _loadOffers(_query, nextPage: true);
    }
  }

  void _onStoresScroll() {
    _handleScroll(_storesScrollController);
    if (_storesScrollController.hasClients &&
        _storesScrollController.position.extentAfter <= _prefetchThreshold &&
        _query.isNotEmpty) {
      _loadStores(_query, nextPage: true);
    }
  }

  void _handleScroll(ScrollController controller) {
    if (!controller.hasClients || controller != _activeScrollController) return;
    final shouldShow = controller.offset >= scrollToTopThreshold;
    if (shouldShow == _showScrollToTop) return;
    setState(() => _showScrollToTop = shouldShow);
  }

  ScrollController get _activeScrollController => _selectedResultTab == 0
      ? _offersScrollController
      : _storesScrollController;

  void _updateScrollToTopVisibility() {
    final controller = _activeScrollController;
    if (!controller.hasClients) return;
    final shouldShow = controller.offset >= scrollToTopThreshold;
    if (shouldShow == _showScrollToTop) return;
    setState(() => _showScrollToTop = shouldShow);
  }

  void _animateToTop() {
    final controller = _activeScrollController;
    if (!controller.hasClients || controller.offset <= 0) return;
    controller.animateTo(
      0,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeOutCubic,
    );
  }

  void _startSearch(
    String value, {
    bool ignoreQueryCategoryFilter = false,
    bool committed = false,
    bool showAllResults = false,
  }) {
    final query = value.trim();
    _offersPagination.reset(retainItems: _offersPagination.items.isNotEmpty);
    _storesPagination.reset(retainItems: _storesPagination.items.isNotEmpty);
    final activeController = _selectedResultTab == 0
        ? _offersScrollController
        : _storesScrollController;
    if (activeController.hasClients) activeController.jumpTo(0);
    setState(() {
      _query = query;
      _error = null;
      _ignoreQueryCategoryFilter = ignoreQueryCategoryFilter;
      _showAllResults = showAllResults;
      _committedSearchQuery = committed ? query : null;
      _recordedZeroResultQuery = null;
      _offerFacets = const PublicFacets();
      _storeFacets = const PublicFacets();
      _selectedResultTab = 0;
      _resultTabManuallySelected = false;
    });
    if (_resultTabController.index != 0) _resultTabController.animateTo(0);
    _loadCategoryAvailability(query);
    if (!UnifiedSearchQuery.parse(query).isMeaningful &&
        _selectedCategoryId == null &&
        !showAllResults) {
      return;
    }
    _loadOffers(query);
    _loadStores(query);
  }

  Future<void> _loadOffers(String value, {bool nextPage = false}) async {
    final generation = _offersPagination.generation;
    if (!_offersPagination.begin(
        requestGeneration: generation, initial: !nextPage)) return;
    if (mounted) setState(() {});
    final unifiedQuery = UnifiedSearchQuery.parse(value);
    final nearbyActive = _nearMeState.isActive;
    final nearbyLatitude = _nearMeState.latitude;
    final nearbyLongitude = _nearMeState.longitude;
    final intent = unifiedQuery.intent;
    final categoryOption = _effectiveCategoryOption(intent.categoryConfig);
    final request = UnifiedSearchRequestBuilder.build(unifiedQuery,
        categoryIntentMapped: _selectedCategoryId != null ||
            (!_ignoreQueryCategoryFilter &&
                (intent.categoryConfig == null || categoryOption != null)),
        catalog: _locationState.cities.isEmpty
            ? null
            : PublicLocationCatalog(cities: _locationState.cities),
        sharedCityId: _locationState.cityId,
        sharedAreaId: _locationState.areaId);
    if (intent.hasInvalidDiscountPercent) {
      _offersPagination.complete(
          requestGeneration: generation,
          responsePage: 1,
          responseTotal: 0,
          responseItems: const []);
      if (mounted) setState(() {});
      return;
    }
    try {
      final response = await _api.fetchOffers(
          q: request.text,
          categoryId: categoryOption?.categoryId,
          cityId: nearbyActive ? null : request.cityId,
          areaId: nearbyActive ? null : request.areaId,
          minDiscount: request.minDiscount,
          lat: nearbyActive ? nearbyLatitude : null,
          lng: nearbyActive ? nearbyLongitude : null,
          nearby: nearbyActive,
          sort: nearbyActive ? 'nearby' : null,
          page: nextPage ? _offersPagination.page + 1 : 1,
          limit: _offersPagination.limit);
      final label = categoryOption?.label;
      final effectiveArea = unifiedQuery.area;
      final items = unifiedQuery.cityQuery
          .filterDeals(
              response.data.items.map(offerToMock).toList(growable: false))
          .where((deal) =>
              effectiveArea == null ||
              matchesPilotArea(deal.area, effectiveArea) ||
              matchesPilotArea(deal.locationAddress, effectiveArea))
          .map((deal) =>
              label == null ? deal : _dealWithCategoryLabel(deal, label))
          .toList(growable: false);
      _offersPagination.complete(
          requestGeneration: generation,
          responsePage: response.data.pagination.page,
          responseTotal: response.data.pagination.total,
          responseItems: items);
      if (mounted) {
        setState(() => _offerFacets = response.data.facets);
      }
      _maybeAutoSelectStores();
      _recordGeneralZeroResultIfReady(value, generation);
    } catch (error) {
      _offersPagination.fail(requestGeneration: generation, error: error);
      if (mounted && !nextPage) setState(() => _error = 'تعذر تحميل النتائج');
    }
  }

  Future<void> _loadStores(String value, {bool nextPage = false}) async {
    final generation = _storesPagination.generation;
    if (!_storesPagination.begin(
        requestGeneration: generation, initial: !nextPage)) return;
    if (mounted) setState(() {});
    final unifiedQuery = UnifiedSearchQuery.parse(value);
    final nearbyActive = _nearMeState.isActive;
    final nearbyLatitude = _nearMeState.latitude;
    final nearbyLongitude = _nearMeState.longitude;
    final intent = unifiedQuery.intent;
    final categoryOption = _effectiveCategoryOption(intent.categoryConfig);
    final request = UnifiedSearchRequestBuilder.build(unifiedQuery,
        categoryIntentMapped: _selectedCategoryId != null ||
            (!_ignoreQueryCategoryFilter &&
                (intent.categoryConfig == null || categoryOption != null)),
        catalog: _locationState.cities.isEmpty
            ? null
            : PublicLocationCatalog(cities: _locationState.cities),
        sharedCityId: _locationState.cityId,
        sharedAreaId: _locationState.areaId);
    if (intent.hasInvalidDiscountPercent) {
      _storesPagination.complete(
          requestGeneration: generation,
          responsePage: 1,
          responseTotal: 0,
          responseItems: const []);
      if (mounted) setState(() {});
      return;
    }
    try {
      final response = await _api.fetchStores(
          q: request.text,
          categoryId: categoryOption?.categoryId,
          cityId: nearbyActive ? null : request.cityId,
          areaId: nearbyActive ? null : request.areaId,
          hasOfferMinDiscount: request.minDiscount,
          lat: nearbyActive ? nearbyLatitude : null,
          lng: nearbyActive ? nearbyLongitude : null,
          page: nextPage ? _storesPagination.page + 1 : 1,
          limit: _storesPagination.limit);
      final label = categoryOption?.label;
      final items = unifiedQuery.cityQuery.filterStores(response.data.items
          .map(storeSummaryToMock)
          .map((store) =>
              label == null ? store : _storeWithCategoryLabel(store, label))
          .toList(growable: false));
      _storesPagination.complete(
          requestGeneration: generation,
          responsePage: response.data.pagination.page,
          responseTotal: response.data.pagination.total,
          responseItems: items);
      if (mounted) {
        setState(() => _storeFacets = response.data.facets);
      }
      _maybeAutoSelectStores();
      _recordGeneralZeroResultIfReady(value, generation);
    } catch (error) {
      _storesPagination.fail(requestGeneration: generation, error: error);
      if (mounted && !nextPage) setState(() => _error = 'تعذر تحميل النتائج');
    }
  }

  Future<void> _loadCategories() async {
    try {
      final response = await _api.fetchCategories();
      if (!mounted) return;
      setState(() {
        _categoryOptions = buildCategoryFilterOptions(response.data);
        _categories = _categoryOptions
            .map(
              (option) => MockCategory(
                id: option.categoryId,
                name: option.label,
                icon: option.config.key,
                colorValue: option.config.iconColor.toARGB32(),
              ),
            )
            .toList(growable: false);
      });
    } catch (_) {
      // Categories are helpful suggestions only; search should still work.
    }
  }

  void _maybeAutoSelectStores() {
    if (!mounted ||
        _offersPagination.isInitialLoading ||
        _storesPagination.isInitialLoading ||
        _error != null) {
      return;
    }
    final selectedTab = searchResultTabForContext(
      offersTotal: _offersPagination.total,
      storesTotal: _storesPagination.total,
      currentTab: _selectedResultTab,
      userSelectedTab: _resultTabManuallySelected,
    );
    if (selectedTab == _selectedResultTab) return;
    setState(() {
      _selectedResultTab = selectedTab;
    });
    _resultTabController.animateTo(selectedTab);
  }

  Future<void> _loadCategoryAvailability([String? value]) async {
    final generation = ++_availabilityGeneration;
    final nearby = _nearMeState.isActive;
    final unifiedQuery = UnifiedSearchQuery.parse(value ?? _query);
    final categoryOption = _effectiveCategoryOption(
      unifiedQuery.intent.categoryConfig,
    );
    final request = UnifiedSearchRequestBuilder.build(
      unifiedQuery,
      categoryIntentMapped: _selectedCategoryId != null ||
          (!_ignoreQueryCategoryFilter &&
              (unifiedQuery.intent.categoryConfig == null ||
                  categoryOption != null)),
      catalog: _locationState.cities.isEmpty
          ? null
          : PublicLocationCatalog(cities: _locationState.cities),
      sharedCityId: _locationState.cityId,
      sharedAreaId: _locationState.areaId,
    );
    if (mounted) {
      setState(() {
        _availabilityLoading = true;
        _availabilityFailed = false;
      });
    }
    try {
      final response = await _api.fetchSearchCategoryAvailability(
        cityId: nearby ? null : _locationState.cityId,
        areaId: nearby ? null : _locationState.areaId,
        lat: nearby ? _nearMeState.latitude : null,
        lng: nearby ? _nearMeState.longitude : null,
        q: request.text,
        categoryId: categoryOption?.categoryId,
        minDiscount: request.minDiscount,
      );
      if (!mounted || generation != _availabilityGeneration) return;
      setState(() {
        _categoryAvailability = response.data.categories;
        _areaAvailability = response.data.areas;
        _availabilityLoading = false;
      });
    } catch (_) {
      if (!mounted || generation != _availabilityGeneration) return;
      setState(() {
        _categoryAvailability = const [];
        _areaAvailability = const [];
        _availabilityLoading = false;
        _availabilityFailed = true;
      });
    }
  }

  Future<void> _toggleNearby() async {
    if (_nearMeState.isActive) {
      _nearMeState.clear();
      return;
    }
    setState(() => _nearbyResolving = true);
    final result = await _userLocationService.requestCurrentLocation();
    if (!mounted) return;
    setState(() => _nearbyResolving = false);
    if (result case UserLocationAvailable(:final latitude, :final longitude)) {
      _nearMeState.activate(latitude: latitude, longitude: longitude);
      return;
    }
    final reason = (result as UserLocationUnavailable).reason;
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

  Future<void> _pickArea() async {
    if (_nearMeState.isActive) return;
    final city = _locationState.cities
        .where((candidate) => candidate.id == _locationState.cityId)
        .firstOrNull;
    if (city == null || city.areas.isEmpty || _availabilityLoading) return;
    final availability = {
      for (final item in _areaAvailability) item.areaId: item,
    };
    final options = city.areas
        .where((area) => availability[area.id]?.hasContent ?? false)
        .map((area) => PublicFacetOption(
              id: area.id,
              name: area.name,
              count: availability[area.id]!.combinedCount,
            ))
        .toList(growable: false);
    if (options.isEmpty) return;
    await showModalBottomSheet<void>(
      context: context,
      builder: (context) => SmartFacetPickerSheet(
        title: 'اختر المنطقة',
        allLabel: 'كل المناطق',
        allCount: options.fold(0, (total, item) => total + item.count),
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

  Future<void> _pickCategory() async {
    final availability = {
      for (final item in _categoryAvailability) item.categoryId: item,
    };
    final options = _categoryOptions
        .where((option) => availability[option.categoryId]?.hasContent ?? false)
        .map((option) => PublicFacetOption(
              id: option.categoryId,
              name: option.label,
              count: (availability[option.categoryId]?.offerCount ?? 0) +
                  (availability[option.categoryId]?.storeCount ?? 0),
            ))
        .toList(growable: false);
    if (options.isEmpty) return;
    await showModalBottomSheet<void>(
      context: context,
      builder: (context) => SmartFacetPickerSheet(
        title: 'اختر الفئة',
        allLabel: 'كل الفئات',
        allCount: options.fold(0, (total, item) => total + item.count),
        options: options,
        selectedId: _selectedCategoryId,
        icon: Icons.category_outlined,
        onSelect: (category) {
          Navigator.of(context).pop();
          setState(() {
            _selectedCategoryId = category.id;
            _selectedCategoryLabel = category.name;
          });
          _startSearch(_query,
              ignoreQueryCategoryFilter: _ignoreQueryCategoryFilter);
        },
        onClear: () {
          Navigator.of(context).pop();
          setState(() {
            _selectedCategoryId = null;
            _selectedCategoryLabel = null;
          });
          _startSearch(_query,
              ignoreQueryCategoryFilter: _ignoreQueryCategoryFilter);
        },
      ),
    );
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _startSearch(value);
    });
  }

  void _commitSearch(String value) {
    final query = value.trim();
    _recentSearches.record(query);
    _startSearch(query, committed: true);
  }

  void _recordGeneralZeroResultIfReady(String query, int generation) {
    if (_committedSearchQuery != query || _recordedZeroResultQuery == query) {
      return;
    }
    if (generation != _offersPagination.generation ||
        generation != _storesPagination.generation ||
        _offersPagination.isInitialLoading ||
        _storesPagination.isInitialLoading ||
        _offersPagination.items.isNotEmpty ||
        _storesPagination.items.isNotEmpty ||
        _error != null) {
      return;
    }
    _recordedZeroResultQuery = query;
    unawaited(_recordZeroResult(query, 'GENERAL'));
  }

  Future<void> _recordZeroResult(String query, String scope) async {
    try {
      await _api.recordSearchZeroResult(query: query, scope: scope);
    } catch (_) {
      // Analytics must never affect search results.
    }
  }

  void _recordCurrentQueryIntent() {
    _recentSearches.record(_searchController.text);
  }

  void _clearSearch() {
    _searchController.clear();
    setState(() {
      _selectedCategoryId = null;
      _selectedCategoryLabel = null;
      _ignoreQueryCategoryFilter = false;
    });
    _startSearch('', showAllResults: true);
  }

  bool _isMeaningfulSearch(String value) {
    if (value.isEmpty) return false;
    if (value.contains('%') || value.contains('٪')) {
      return true;
    }
    if (RegExp(r'\d').hasMatch(value) && value.length >= 2) {
      return true;
    }
    return value.length >= 2;
  }

  CategoryFilterOption? _categoryOptionFor(CategoryDisplayConfig? config) {
    if (config == null) return null;
    for (final option in _categoryOptions) {
      if (option.config.key == config.key) return option;
    }
    return null;
  }

  CategoryFilterOption? _effectiveCategoryOption(
    CategoryDisplayConfig? queryConfig,
  ) {
    if (_selectedCategoryId != null) {
      return _categoryOptions
          .where((option) => option.categoryId == _selectedCategoryId)
          .firstOrNull;
    }
    return _ignoreQueryCategoryFilter ? null : _categoryOptionFor(queryConfig);
  }

  List<MockCategory> get _availableLandingCategories {
    return availableSearchLandingCategories(_categories, _categoryAvailability);
  }

  CategoryFilterOption? get _queryCategoryOption => _categoryOptionFor(
      UnifiedSearchQuery.parse(_query).intent.categoryConfig);

  bool _relatedCategoryAvailable(CategoryFilterOption option) => [
        ..._offerFacets.categories,
        ..._storeFacets.categories
      ].any((facet) => facet.id == option.categoryId && facet.count > 0);

  bool _hasPositiveAlternateAreaFacet() {
    final selectedAreaId = _locationState.areaId;
    return [..._offerFacets.areas, ..._storeFacets.areas].any(
      (facet) =>
          facet.count > 0 &&
          (selectedAreaId == null || facet.id != selectedAreaId),
    );
  }

  void _applyNoResultsSuggestion(SearchNoResultsSuggestion suggestion) {
    switch (suggestion.kind) {
      case SearchNoResultsSuggestionKind.clearArea:
        _locationState.setArea(null);
        _startSearch(_query,
            ignoreQueryCategoryFilter: _ignoreQueryCategoryFilter);
        return;
      case SearchNoResultsSuggestionKind.clearCategory:
        if (_selectedCategoryId != null) {
          setState(() {
            _selectedCategoryId = null;
            _selectedCategoryLabel = null;
          });
          _startSearch(_query,
              ignoreQueryCategoryFilter: _ignoreQueryCategoryFilter);
        } else {
          _startSearch(_query, ignoreQueryCategoryFilter: true);
        }
        return;
      case SearchNoResultsSuggestionKind.exploreCategory:
        final category = _queryCategoryOption;
        if (category == null) return;
        _searchController.text = category.label;
        _startSearch(category.label);
        return;
      case SearchNoResultsSuggestionKind.browseAll:
        _clearSearch();
        return;
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasQuery = _showAllResults ||
        _isMeaningfulSearch(_query.trim()) ||
        (UnifiedSearchQuery.parse(_query).cityQuery.city != null &&
            _query.trim().isNotEmpty) ||
        _selectedCategoryId != null;

    return Scaffold(
      appBar: AppBar(title: const Text('البحث')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 10),
            child: TextField(
              controller: _searchController,
              focusNode: _searchFocusNode,
              autofocus: true,
              textInputAction: TextInputAction.search,
              onChanged: _onSearchChanged,
              onSubmitted: _commitSearch,
              decoration: InputDecoration(
                hintText: 'ابحث عن عرض أو متجر',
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
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
            ),
          ),
          AnimatedBuilder(
            animation: Listenable.merge([_locationState, _nearMeState]),
            builder: (context, _) => SearchLocationContextBanner(
              location: SearchLocationContext.fromState(_locationState),
              nearbyActive: _nearMeState.isActive,
            ),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(18, 0, 18, 8),
            child: Row(
              children: [
                FilterPill(
                  label: _nearbyResolving ? 'جارٍ تحديد موقعك...' : 'قريب منك',
                  icon: _nearbyResolving
                      ? Icons.hourglass_top_outlined
                      : Icons.near_me_outlined,
                  selected: _nearMeState.isActive,
                  onPressed: _nearbyResolving ? null : _toggleNearby,
                ),
                const SizedBox(width: 6),
                FilterPill(
                  label: _locationState.area ?? 'المنطقة',
                  icon: Icons.place_outlined,
                  selected: _locationState.areaId != null,
                  onPressed: _nearMeState.isActive ||
                          _locationState.cities.isEmpty ||
                          _availabilityLoading
                      ? null
                      : _pickArea,
                ),
                const SizedBox(width: 6),
                FilterPill(
                  label: _selectedCategoryLabel ?? 'الفئة',
                  icon: Icons.category_outlined,
                  selected: _selectedCategoryId != null,
                  onPressed: _availabilityLoading ? null : _pickCategory,
                ),
              ],
            ),
          ),
          if (!hasQuery)
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(18, 8, 18, 96),
                children: [
                  AnimatedBuilder(
                    animation: _recentSearches,
                    builder: (context, _) => SearchPreSearch(
                      categories: _availableLandingCategories,
                      availabilityLoading: _availabilityLoading,
                      availabilityFailed: _availabilityFailed,
                      onAvailabilityRetry: _loadCategoryAvailability,
                      recentQueries: _recentSearches.queries,
                      onSuggestionTap: (value) {
                        _searchController.text = value;
                        _startSearch(value);
                      },
                      onCategoryTap: (category) {
                        final categoryId = category.id;
                        if (categoryId == null) return;
                        setState(() {
                          _selectedCategoryId = categoryId;
                          _selectedCategoryLabel = category.name;
                        });
                        _startSearch(_query);
                      },
                      onRecentSearchTap: (value) {
                        _searchController.text = value;
                        _commitSearch(value);
                      },
                      onRecentSearchRemove: _recentSearches.remove,
                    ),
                  ),
                ],
              ),
            )
          else ...[
            Material(
              color: Colors.white,
              child: TabBar(
                controller: _resultTabController,
                onTap: (index) {
                  setState(() {
                    _selectedResultTab = index;
                    _resultTabManuallySelected = true;
                  });
                  WidgetsBinding.instance.addPostFrameCallback(
                    (_) => _updateScrollToTopVisibility(),
                  );
                },
                tabs: [
                  Tab(
                      text:
                          '${SearchResultLabels.offers} (${_offersPagination.total})'),
                  Tab(
                      text:
                          '${SearchResultLabels.stores} (${_storesPagination.total})'),
                ],
              ),
            ),
            if (!_offersPagination.isInitialLoading &&
                !_storesPagination.isInitialLoading &&
                _error == null)
              Padding(
                padding: const EdgeInsetsDirectional.fromSTEB(18, 6, 18, 0),
                child: SearchQueryResultSummary(
                  offers: _offersPagination.total,
                  stores: _storesPagination.total,
                ),
              ),
            Expanded(
              child: Stack(
                children: [
                  _SearchResultTabs(
                    tabController: _resultTabController,
                    offersController: _offersScrollController,
                    storesController: _storesScrollController,
                    deals: _offersPagination.items,
                    stores: _storesPagination.items,
                    offersLoading: _offersPagination.isInitialLoading,
                    storesLoading: _storesPagination.isInitialLoading,
                    error: _error,
                    offersLoadingMore: _offersPagination.isLoadingMore,
                    storesLoadingMore: _storesPagination.isLoadingMore,
                    offersRetry: _offersPagination.nextPageError == null
                        ? null
                        : () => _loadOffers(_query, nextPage: true),
                    storesRetry: _storesPagination.nextPageError == null
                        ? null
                        : () => _loadStores(_query, nextPage: true),
                    onRetry: () => _startSearch(_searchController.text),
                    onClear: _clearSearch,
                    location: SearchLocationContext.fromState(_locationState),
                    nearbyActive: _nearMeState.isActive,
                    smartSuggestions: buildSearchNoResultsSuggestions(
                      areaFilterActive: !_nearMeState.isActive &&
                          _hasPositiveAlternateAreaFacet(),
                      categoryFilterActive: _selectedCategoryId != null ||
                          (_queryCategoryOption != null &&
                              !_ignoreQueryCategoryFilter),
                      relatedCategory: _queryCategoryOption,
                      relatedCategoryAvailable: _queryCategoryOption == null
                          ? false
                          : _relatedCategoryAvailable(_queryCategoryOption!),
                    ),
                    onSuggestionTap: _applyNoResultsSuggestion,
                    onResultOpen: _recordCurrentQueryIntent,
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
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class SearchLocationContextBanner extends StatelessWidget {
  const SearchLocationContextBanner({
    super.key,
    required this.location,
    required this.nearbyActive,
  });

  final SearchLocationContext location;
  final bool nearbyActive;

  @override
  Widget build(BuildContext context) {
    final label = nearbyActive ? 'قريب منك' : location.label;
    if (label == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(18, 0, 18, 8),
      child: Semantics(
        label: '\u0627\u0644\u0628\u062d\u062b \u0641\u064a $label',
        child: Container(
          width: double.infinity,
          padding: const EdgeInsetsDirectional.fromSTEB(12, 8, 12, 8),
          decoration: BoxDecoration(
            color: AppColors.blueDark.withAlpha(12),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Row(
            children: [
              const Icon(Icons.location_on_outlined, size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  '\u0627\u0644\u0628\u062d\u062b \u0641\u064a: $label',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.blueDark,
                        fontWeight: FontWeight.w800,
                      ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SearchSuggestionsDisclosure extends StatelessWidget {
  const SearchSuggestionsDisclosure({super.key});

  @override
  Widget build(BuildContext context) {
    return Text(
      '\u0623\u0641\u0643\u0627\u0631 \u0639\u0627\u0645\u0629 \u0644\u0644\u0628\u062d\u062b \u0648\u0644\u0627 \u062a\u0639\u0646\u064a \u062a\u0648\u0641\u0631 \u0646\u062a\u0627\u0626\u062c \u0641\u064a \u0645\u0648\u0642\u0639\u0643.',
      style: Theme.of(context).textTheme.bodySmall?.copyWith(
            color: AppColors.muted,
            fontWeight: FontWeight.w600,
          ),
    );
  }
}

List<MockStore> storesMatchingDeals(
  List<MockStore> stores,
  List<MockDeal> deals,
) {
  final matchingStoreIds = deals
      .map((deal) => deal.storeId)
      .whereType<String>()
      .where((id) => id.isNotEmpty)
      .toSet();
  return stores
      .where((store) => matchingStoreIds.contains(store.id))
      .toList(growable: false);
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

class SearchPreSearch extends StatelessWidget {
  const SearchPreSearch({
    required this.categories,
    required this.availabilityLoading,
    required this.availabilityFailed,
    required this.onAvailabilityRetry,
    required this.recentQueries,
    required this.onSuggestionTap,
    required this.onCategoryTap,
    required this.onRecentSearchTap,
    required this.onRecentSearchRemove,
  });

  final List<MockCategory> categories;
  final bool availabilityLoading;
  final bool availabilityFailed;
  final VoidCallback onAvailabilityRetry;
  final List<String> recentQueries;
  final ValueChanged<String> onSuggestionTap;
  final ValueChanged<MockCategory> onCategoryTap;
  final ValueChanged<String> onRecentSearchTap;
  final ValueChanged<String> onRecentSearchRemove;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'ابحث عن عرض أو متجر',
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: AppColors.blueDark,
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: 6),
        Text(
          'جرّب البحث عن 50%، قهوة، مطاعم، أو اسم متجر.',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppColors.muted,
                fontWeight: FontWeight.w700,
              ),
        ),
        if (recentQueries.isNotEmpty) ...[
          const SizedBox(height: 14),
          Text(
            'عمليات البحث الأخيرة',
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  color: AppColors.blueDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 7),
          RecentSearchChips(
            queries: recentQueries,
            onQueryTap: onRecentSearchTap,
            onRemove: onRecentSearchRemove,
          ),
        ],
        const SizedBox(height: 18),
        _SuggestionSection(
          title: 'اقتراحات بحث',
          items: const ['مطاعم', 'صيدلية', 'قهوة'],
          onSuggestionTap: onSuggestionTap,
        ),
        const SizedBox(height: 18),
        if (availabilityLoading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Center(
              child: SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            ),
          )
        else if (availabilityFailed)
          TextButton.icon(
            onPressed: onAvailabilityRetry,
            icon: const Icon(Icons.refresh),
            label: const Text('إعادة تحميل الفئات'),
          )
        else if (categories.isNotEmpty) ...[
          Text(
            'تصفح الفئات',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.blueDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 10),
          SearchGenericCategoryGrid(
            categories: categories,
            onCategoryTap: onCategoryTap,
          ),
        ],
      ],
    );
  }
}

class SearchGenericCategoryGrid extends StatelessWidget {
  const SearchGenericCategoryGrid({
    super.key,
    required this.categories,
    required this.onCategoryTap,
  });

  final List<MockCategory> categories;
  final ValueChanged<MockCategory> onCategoryTap;

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      primary: false,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        mainAxisSpacing: 10,
        crossAxisSpacing: 10,
        childAspectRatio: 0.88,
      ),
      itemCount: categories.length,
      itemBuilder: (context, index) {
        final category = categories[index];
        return CategoryCard(
          category: category,
          compact: true,
          onTap: () => onCategoryTap(category),
        );
      },
    );
  }
}

class _SuggestionSection extends StatelessWidget {
  const _SuggestionSection({
    required this.title,
    required this.items,
    required this.onSuggestionTap,
  });

  final String title;
  final List<String> items;
  final ValueChanged<String>? onSuggestionTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: 4),
        const SearchSuggestionsDisclosure(),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final item in items)
              ActionChip(
                label: Text(item),
                onPressed: () => onSuggestionTap?.call(item),
              ),
          ],
        ),
      ],
    );
  }
}

class _SearchResultTabs extends StatelessWidget {
  const _SearchResultTabs({
    required this.tabController,
    required this.offersController,
    required this.storesController,
    required this.deals,
    required this.stores,
    required this.offersLoading,
    required this.storesLoading,
    required this.error,
    required this.offersLoadingMore,
    required this.storesLoadingMore,
    required this.offersRetry,
    required this.storesRetry,
    required this.onRetry,
    required this.onClear,
    required this.location,
    required this.nearbyActive,
    required this.smartSuggestions,
    required this.onSuggestionTap,
    required this.onResultOpen,
  });

  final TabController tabController;
  final ScrollController offersController;
  final ScrollController storesController;
  final List<MockDeal> deals;
  final List<MockStore> stores;
  final bool offersLoading;
  final bool storesLoading;
  final String? error;
  final bool offersLoadingMore;
  final bool storesLoadingMore;
  final VoidCallback? offersRetry;
  final VoidCallback? storesRetry;
  final VoidCallback onRetry;
  final VoidCallback onClear;
  final SearchLocationContext location;
  final bool nearbyActive;
  final List<SearchNoResultsSuggestion> smartSuggestions;
  final ValueChanged<SearchNoResultsSuggestion> onSuggestionTap;
  final VoidCallback onResultOpen;

  @override
  Widget build(BuildContext context) {
    final locationSpecificNoResults = shouldShowLocationSpecificNoResults(
      offersLoading: offersLoading,
      storesLoading: storesLoading,
      offersEmpty: deals.isEmpty,
      storesEmpty: stores.isEmpty,
      error: error,
    );
    final noResultsTitle = searchNoResultsTitle(location);
    final showSmartSuggestions = locationSpecificNoResults;
    return TabBarView(
      controller: tabController,
      physics: const NeverScrollableScrollPhysics(),
      children: [
        _SearchResultList<MockDeal>(
          controller: offersController,
          items: deals,
          initialLoading: offersLoading,
          error: error,
          loadingMore: offersLoadingMore,
          retryMore: offersRetry,
          onRetry: onRetry,
          onClear: onClear,
          locationNoResultsTitle:
              locationSpecificNoResults ? noResultsTitle : null,
          smartSuggestions: showSmartSuggestions ? smartSuggestions : const [],
          onSuggestionTap: onSuggestionTap,
          emptyMessage: 'لا توجد عروض مطابقة',
          itemBuilder: (context, deal) => DealCard(
            deal: deal,
            showDistance: nearbyActive,
            onTap: () {
              onResultOpen();
              showPublicDealDetailsSheet(context, deal.id, initialDeal: deal);
            },
          ),
        ),
        _SearchResultList<MockStore>(
          controller: storesController,
          items: stores,
          initialLoading: storesLoading,
          error: error,
          loadingMore: storesLoadingMore,
          retryMore: storesRetry,
          onRetry: onRetry,
          onClear: onClear,
          locationNoResultsTitle:
              locationSpecificNoResults ? noResultsTitle : null,
          smartSuggestions: showSmartSuggestions ? smartSuggestions : const [],
          onSuggestionTap: onSuggestionTap,
          emptyMessage: 'لا توجد متاجر مطابقة',
          itemBuilder: (context, store) => StoreCard(
            store: store,
            showDistance: nearbyActive,
            onTap: () {
              onResultOpen();
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (context) => StoreDetailsScreen(store: store),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _SearchResultList<T> extends StatelessWidget {
  const _SearchResultList({
    required this.controller,
    required this.items,
    required this.initialLoading,
    required this.error,
    required this.loadingMore,
    required this.retryMore,
    required this.onRetry,
    required this.onClear,
    required this.emptyMessage,
    this.locationNoResultsTitle,
    required this.smartSuggestions,
    required this.onSuggestionTap,
    required this.itemBuilder,
  });

  final ScrollController controller;
  final List<T> items;
  final bool initialLoading;
  final String? error;
  final bool loadingMore;
  final VoidCallback? retryMore;
  final VoidCallback onRetry;
  final VoidCallback onClear;
  final String emptyMessage;
  final String? locationNoResultsTitle;
  final List<SearchNoResultsSuggestion> smartSuggestions;
  final ValueChanged<SearchNoResultsSuggestion> onSuggestionTap;
  final Widget Function(BuildContext context, T item) itemBuilder;

  @override
  Widget build(BuildContext context) {
    if (initialLoading && items.isEmpty)
      return const _SearchStateMessage(message: 'جاري البحث...');
    if (error != null && items.isEmpty) {
      return EmptyState(
        title: error!,
        message: 'تأكد من اتصال التطبيق بالخادم ثم أعد المحاولة.',
        icon: Icons.wifi_off_outlined,
        actionLabel: 'إعادة المحاولة',
        onAction: onRetry,
      );
    }
    if (items.isEmpty) {
      if (smartSuggestions.isNotEmpty) {
        return _SmartNoResultsState(
          title: 'لم نجد نتائج تطابق بحثك.',
          suggestions: smartSuggestions,
          onSuggestionTap: onSuggestionTap,
        );
      }
      return EmptyState(
        title: locationNoResultsTitle ?? emptyMessage,
        message: 'جرّب تغيير كلمة البحث أو إزالة الفلاتر',
        icon: Icons.search_off,
        actionLabel: 'عرض الكل',
        onAction: onClear,
      );
    }
    return ListView.builder(
      controller: controller,
      padding: const EdgeInsets.fromLTRB(18, 12, 18, 96),
      itemCount: items.length + 1,
      itemBuilder: (context, index) {
        if (index < items.length) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: itemBuilder(context, items[index]),
          );
        }
        if (loadingMore) {
          return const Center(
            child: Padding(
              padding: EdgeInsets.all(12),
              child: SizedBox(
                  height: 22,
                  width: 22,
                  child: CircularProgressIndicator(strokeWidth: 2)),
            ),
          );
        }
        if (retryMore != null) {
          return Center(
              child: TextButton(
                  onPressed: retryMore, child: const Text('إعادة المحاولة')));
        }
        return const SizedBox.shrink();
      },
    );
  }
}

class _SmartNoResultsState extends StatelessWidget {
  const _SmartNoResultsState({
    required this.title,
    required this.suggestions,
    required this.onSuggestionTap,
  });

  final String title;
  final List<SearchNoResultsSuggestion> suggestions;
  final ValueChanged<SearchNoResultsSuggestion> onSuggestionTap;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
      children: [
        EmptyState(
          title: title,
          message: 'جرّب كلمة أخرى أو اختر أحد الخيارات التالية.',
          icon: Icons.search_off,
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final suggestion in suggestions)
              OutlinedButton(
                onPressed: () => onSuggestionTap(suggestion),
                child: Text(suggestion.label),
              ),
          ],
        ),
      ],
    );
  }
}

class _SearchStateMessage extends StatelessWidget {
  const _SearchStateMessage({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 22),
      alignment: Alignment.center,
      child: Text(
        message,
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: AppColors.muted,
              fontWeight: FontWeight.w800,
            ),
      ),
    );
  }
}
