import 'dart:async';

import 'package:flutter/foundation.dart' hide Category;
import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_models.dart'
    show
        Category,
        PublicFacetOption,
        PaginatedResult,
        PublicArea,
        PublicCity,
        PublicLocationCatalog,
        PublicOffer,
        PublicStoreSummary;
import '../../core/widgets/smart_facet_picker_sheet.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/models/category_display_config.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/state/near_me_state.dart';
import '../../core/state/followed_stores_repository.dart';
import '../../core/state/recent_search_repository.dart';
import '../../core/state/recently_viewed_repository.dart';
import '../../core/storage/home_category_store.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/utils/distance_formatter.dart';
import '../../core/utils/offer_status_cue.dart';
import '../../core/location/user_location_service.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/affario_network_image.dart';
import '../../core/widgets/category_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/offer_impression.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/recent_search_chips.dart';
import '../../core/widgets/offer_navigation_action.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';
import '../menu/followed_stores_screen.dart';
import '../menu/recently_viewed_screen.dart';
import 'home_category_icon.dart';
import '../../core/utils/arabic_count.dart';
import '../../core/state/alerts_controller.dart';
import '../alerts/alerts_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    this.onOpenOffers,
    this.onOpenOffersTab,
    this.onOpenFavoritesTab,
    this.onOpenStoresTab,
    this.publicApiService,
    this.initialBannerPage = 0,
    this.userLocationService,
    this.followedStoresRepository,
    this.recentlyViewedRepository,
    this.recentSearchRepository,
    this.activeTabIndex,
    this.tabIndex,
  });

  final void Function({
    String? categoryId,
    String? categoryLabel,
    String? sort,
    bool? nearby,
    bool? createdToday,
    bool? endingToday,
    bool? categoryWasSpecified,
  })? onOpenOffers;
  final VoidCallback? onOpenOffersTab;
  final VoidCallback? onOpenFavoritesTab;
  final void Function(
      {String? categoryId,
      String? categoryLabel,
      bool? nearby})? onOpenStoresTab;
  final PublicApiService? publicApiService;
  final int initialBannerPage;
  final UserLocationService? userLocationService;
  final FollowedStoresRepository? followedStoresRepository;
  final RecentlyViewedRepository? recentlyViewedRepository;
  final RecentSearchRepository? recentSearchRepository;
  final ValueListenable<int>? activeTabIndex;
  final int? tabIndex;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  static const _contentInset = 18.0;
  static const _homeAccent = Color(0xFF0F766E);
  late final PublicApiService _api;
  late final bool _ownsApi;
  late final UserLocationService _userLocationService;
  late final FollowedStoresRepository _followedStores =
      widget.followedStoresRepository ?? FollowedStoresRepository.instance;
  late final RecentlyViewedRepository _recentlyViewed =
      widget.recentlyViewedRepository ?? RecentlyViewedRepository.instance;
  late final RecentSearchRepository _recentSearches =
      widget.recentSearchRepository ?? RecentSearchRepository.instance;
  final _refreshThrottle = RefreshThrottle();
  final HomeCategoryStore _categoryStore = createHomeCategoryStore();
  final _categoryScrollController = ScrollController();
  final _cityState = SelectedCityState.instance;
  final _nearMeState = NearMeState.instance;
  final _nearbyTabRefresh = NearbyTabRefreshController();

  bool _loading = true;
  bool _refreshing = false;
  String? _error;
  String? _selectedCategoryKey;
  String? _displayedHomeCategoryKey;
  String? _displayedDiscoveryNearbyCategoryKey;
  String? _displayedNearbyStoresCategoryKey;
  String _sort = 'latest';
  List<Category> _backendCategories = const [];
  List<Category> _canonicalCategories = const [];
  Map<String, int> _nearbyOfferCategoryCounts = const {};
  List<MockDeal> _discoveryOffers = const [];
  List<MockDeal> _offers = const [];
  List<MockStore> _homeStores = const [];
  int? _homeStoresTotal;
  int _discoveryOffersTotal = 0;
  int _offersTotal = 0;
  final List<_BannerItem> _banners = _imageBanners;
  String? _lastLocationRequestKey;
  int _requestGeneration = 0;
  int _nearbyRequestGeneration = 0;
  bool _locationScreenOpen = false;
  bool _bannerAssetsPrecached = false;
  bool _nearbyActive = false;
  final _locationSettingsRetry = LocationSettingsNearbyRetryController();
  UserLocationPosition? _nearbyPosition;
  List<MockDeal> _nearbyDiscoveryOffers = const [];
  List<MockDeal> _nearbyOffers = const [];
  List<MockStore> _nearbyStores = const [];
  bool _locationResolving = false;
  String? _nearbyOffersError;
  String? _nearbyStoresError;
  int _nearbyOffersTotal = 0;
  int _nearbyStoresTotal = 0;

  bool get _isNearbyActive => _nearbyActive && _nearbyPosition != null;

  String get _nearbyOfferSort =>
      homeOfferSortForRequest(nearbyActive: true, sort: _sort);

  bool get _hasExplicitMainSort => _sort != 'latest';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _api = widget.publicApiService ?? PublicApiService();
    _ownsApi = widget.publicApiService == null;
    _userLocationService = widget.userLocationService ?? UserLocationService();
    _cityState.addListener(_onLocationChanged);
    _nearMeState.addListener(_onNearMeChanged);
    widget.activeTabIndex?.addListener(_onTabVisibilityChanged);
    _followedStores.addListener(_onPersonalDataChanged);
    _recentlyViewed.addListener(_onPersonalDataChanged);
    _cityState.restore();
    _cityState.loadCatalog().catchError((_) {});
    _loadCanonicalCategories();
    _followedStores.load();
    _recentlyViewed.load();
    _recentSearches.load();
    _restoreCategoryAndLoadHome();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_bannerAssetsPrecached) return;
    _bannerAssetsPrecached = true;
    for (final banner in _imageBanners) {
      precacheImage(AssetImage(banner.assetPath), context);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _cityState.removeListener(_onLocationChanged);
    _nearMeState.removeListener(_onNearMeChanged);
    widget.activeTabIndex?.removeListener(_onTabVisibilityChanged);
    _followedStores.removeListener(_onPersonalDataChanged);
    _recentlyViewed.removeListener(_onPersonalDataChanged);
    _categoryScrollController.dispose();
    if (_ownsApi) _api.close();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed ||
        !_locationSettingsRetry.takeOnResume(
          isResolving: _locationResolving,
        )) return;
    _toggleNearby();
  }

  void _onPersonalDataChanged() {
    if (mounted) setState(() {});
  }

  void _onLocationChanged() {
    if (!mounted) return;
    final key = '${_cityState.cityId ?? ''}|${_cityState.areaId ?? ''}';
    if (key == _lastLocationRequestKey && !_isNearbyActive) return;
    _lastLocationRequestKey = key;
    if (_isNearbyActive) {
      setState(() {
        _nearbyActive = false;
        _nearbyOffers = const [];
        _nearbyStores = const [];
        _nearbyOffersError = null;
        _nearbyStoresError = null;
      });
    }
    _refreshHome();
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
    if (_nearMeState.isActive == _isNearbyActive) return;
    if (!_nearbyTabRefresh.onNearbyStateChanged(tabIsVisible: _isTabVisible))
      return;
    _applyNearMeState();
  }

  void _applyNearMeState() {
    if (!mounted) return;
    if (_nearMeState.isActive && !_isNearbyActive) {
      final position = UserLocationPosition(
        latitude: _nearMeState.latitude!,
        longitude: _nearMeState.longitude!,
      );
      setState(() {
        _nearbyActive = true;
        _nearbyPosition = position;
        _nearbyOffersError = null;
        _nearbyStoresError = null;
      });
      _reloadNearbyDiscovery();
      return;
    }
    if (!_nearMeState.isActive && _isNearbyActive) {
      setState(() {
        _nearbyActive = false;
        _nearbyPosition = null;
        _nearbyOffers = const [];
        _nearbyStores = const [];
      });
      _loadHomeData(resetSelection: false);
    }
  }

  List<MockDeal> _filterOffersForArea(Iterable<MockDeal> offers) {
    return offers.toList(growable: false);
  }

  Future<void> _loadHome() async {
    await _loadHomeData(resetSelection: true);
  }

  Future<void> _restoreCategoryAndLoadHome() async {
    final savedCategoryKey = await _categoryStore.readSelectedCategoryKey();
    await _loadHomeData(resetSelection: true);
    if (!mounted || savedCategoryKey == null) return;

    final category = _homeCategoryForKey(savedCategoryKey);
    if (category == null) {
      await _categoryStore.clearSelectedCategoryKey();
      return;
    }
    await _selectCategory(category);
  }

  Future<void> _refreshHome() async {
    await _loadHomeData(resetSelection: false);
  }

  Future<void> _loadCanonicalCategories() async {
    try {
      final response = await _api.fetchCategories();
      if (!mounted) return;
      setState(() => _canonicalCategories = response.data);
    } catch (_) {
      // Manual Home categories remain available if the canonical list fails.
    }
  }

  Future<void> _loadHomeData({required bool resetSelection}) async {
    final generation = ++_requestGeneration;
    final cityId = _cityState.cityId;
    final areaId = _cityState.areaId;
    final selectedKey = resetSelection ? null : _selectedCategoryKey;
    _lastLocationRequestKey = '${cityId ?? ''}|${areaId ?? ''}';

    setState(() {
      final hasRetainedContent = _offers.isNotEmpty || _homeStores.isNotEmpty;
      _loading = !hasRetainedContent;
      _refreshing = hasRetainedContent;
      _error = null;
      if (resetSelection) _selectedCategoryKey = null;
    });

    try {
      final homeResponse = await _api.fetchHome(cityId: cityId, areaId: areaId);
      if (!mounted || generation != _requestGeneration) return;

      final categories = homeResponse.data.categories;
      String? selectedCategoryId;
      String? selectedCategoryLabel;
      if (selectedKey != null) {
        for (final category in _buildHomeCategoryItems(categories)) {
          if (category.key == selectedKey) {
            selectedCategoryId = category.backendCategoryId;
            selectedCategoryLabel = category.category.name;
            break;
          }
        }
      }

      final discoveryResponse = await _api.fetchOffers(
        categoryId: selectedCategoryId,
        cityId: cityId,
        areaId: areaId,
        sort: 'latest',
        page: 1,
      );
      final mainResponse = _hasExplicitMainSort
          ? await _api.fetchOffers(
              categoryId: selectedCategoryId,
              cityId: cityId,
              areaId: areaId,
              sort: _sort,
              page: 1,
            )
          : discoveryResponse;
      final storesResponse = selectedCategoryId == null
          ? null
          : await _api.fetchStores(
              categoryId: selectedCategoryId,
              cityId: cityId,
              areaId: areaId,
              page: 1,
              limit: 6,
            );
      if (!mounted || generation != _requestGeneration) return;

      setState(() {
        _backendCategories = categories;
        _discoveryOffers = _filterOffersForArea(
          discoveryResponse.data.items.map(offerToMock),
        );
        _offers = _hasExplicitMainSort
            ? _filterOffersForArea(mainResponse.data.items.map(offerToMock))
            : _discoveryOffers;
        _homeStores = (storesResponse?.data.items ?? homeResponse.data.stores)
            .map(storeSummaryToMock)
            .toList(growable: false);
        _homeStoresTotal = storesResponse?.data.pagination.total ??
            homeResponse.data.storesTotal;
        _discoveryOffersTotal = discoveryResponse.data.pagination.total;
        _offersTotal = mainResponse.data.pagination.total;
        _selectedCategoryKey = selectedCategoryId == null ? null : selectedKey;
        _displayedHomeCategoryKey =
            selectedCategoryId == null ? null : selectedKey;
        _loading = false;
        _refreshing = false;
        _error = null;
      });
      _nearMeState.setCategory(
        id: selectedCategoryId,
        label: selectedCategoryLabel,
      );
    } catch (_) {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _error = _offers.isNotEmpty
            ? '\u062a\u0639\u0630\u0631 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0646\u062a\u0627\u0626\u062c. \u064a\u062a\u0645 \u0639\u0631\u0636 \u0627\u0644\u0646\u062a\u0627\u0626\u062c \u0627\u0644\u0633\u0627\u0628\u0642\u0629.'
            : '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
        _refreshing = false;
      });
    }
  }

  /// "عرض كل الفئات" opens the full list: the strip shows only a few
  /// categories at a time, and the link used to just reset to "All".
  Future<void> _openAllCategoriesSheet(List<_HomeCategoryItem> items) async {
    if (items.isEmpty) return;
    final options = [
      for (final item in items.skip(1))
        if (item.backendCategoryId != null)
          PublicFacetOption(
            id: item.key,
            name: item.category.name,
            count: item.category.activeOffersCount ?? 0,
          ),
    ];
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetContext) => SmartFacetPickerSheet(
        title: '\u0627\u062e\u062a\u0631 \u0627\u0644\u0641\u0626\u0629',
        allLabel: '\u0643\u0644 \u0627\u0644\u0641\u0626\u0627\u062a',
        allCount: items.first.category.activeOffersCount ?? 0,
        options: options,
        selectedId: _selectedCategoryKey,
        icon: Icons.category_outlined,
        onSelect: (option) {
          Navigator.of(sheetContext).pop();
          _selectCategory(items.firstWhere((item) => item.key == option.id));
        },
        onClear: () {
          Navigator.of(sheetContext).pop();
          _selectAllCategories();
        },
      ),
    );
  }

  Future<void> _selectAllCategories() async {
    await _categoryStore.clearSelectedCategoryKey();
    setState(() {
      _selectedCategoryKey = null;
      _error = null;
      _loading = false;
      _refreshing = _offers.isNotEmpty || _homeStores.isNotEmpty;
    });
    _nearMeState.setCategory();
    _scrollCategoriesToStart();
    if (_isNearbyActive) {
      await _reloadNearbyDiscovery();
    } else {
      await _loadHomeData(resetSelection: false);
    }
  }

  void _scrollCategoriesToStart() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_categoryScrollController.hasClients) return;
      _categoryScrollController.animateTo(
        0,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _pickHomeLocation() async {
    if (_locationScreenOpen) return;
    _locationScreenOpen = true;
    try {
      await Navigator.of(context).pushNamed(AppRoutes.location);
    } finally {
      if (mounted) _locationScreenOpen = false;
    }
  }

  Future<void> _selectCategory(_HomeCategoryItem category) async {
    await _categoryStore.writeSelectedCategoryKey(category.key);
    final generation = ++_requestGeneration;
    final cityId = _cityState.cityId;
    final areaId = _cityState.areaId;
    setState(() {
      _selectedCategoryKey = category.key;
      final hasRetainedContent = _isNearbyActive
          ? _nearbyOffers.isNotEmpty || _nearbyStores.isNotEmpty
          : _offers.isNotEmpty || _homeStores.isNotEmpty;
      _loading = category.backendCategoryId != null && !hasRetainedContent;
      _refreshing = category.backendCategoryId != null && hasRetainedContent;
      if (category.backendCategoryId == null) {
        _offers = const [];
        _offersTotal = 0;
        _loading = false;
        _refreshing = false;
      }
      _error = null;
    });
    _nearMeState.setCategory(
      id: category.backendCategoryId,
      label: category.category.name,
    );
    final backendCategoryId = category.backendCategoryId;
    if (backendCategoryId == null) return;
    if (_isNearbyActive) {
      await _reloadNearbyDiscovery();
      if (mounted) {
        setState(() {
          _loading = false;
          _refreshing = false;
        });
      }
      return;
    }
    try {
      final discoveryFuture = _api.fetchOffers(
        categoryId: backendCategoryId,
        cityId: cityId,
        areaId: areaId,
        sort: 'latest',
        page: 1,
      );
      final mainFuture = _hasExplicitMainSort
          ? _api.fetchOffers(
              categoryId: backendCategoryId,
              cityId: cityId,
              areaId: areaId,
              sort: _sort,
              page: 1,
            )
          : discoveryFuture;
      final storesFuture = _api.fetchStores(
        categoryId: backendCategoryId,
        cityId: cityId,
        areaId: areaId,
        page: 1,
        limit: 6,
      );
      final response = await discoveryFuture;
      final mainResponse = await mainFuture;
      final storesResponse = await storesFuture;
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _discoveryOffers =
            _filterOffersForArea(response.data.items.map(offerToMock));
        _offers = _hasExplicitMainSort
            ? _filterOffersForArea(mainResponse.data.items.map(offerToMock))
            : _discoveryOffers;
        _discoveryOffersTotal = response.data.pagination.total;
        _offersTotal = mainResponse.data.pagination.total;
        _homeStores = storesResponse.data.items
            .map(storeSummaryToMock)
            .toList(growable: false);
        _homeStoresTotal = storesResponse.data.pagination.total;
        _loading = false;
        _refreshing = false;
        _displayedHomeCategoryKey = category.key;
      });
    } on ApiException {
      if (!mounted) return;
      setState(() {
        _error = _offers.isNotEmpty
            ? '\u062a\u0639\u0630\u0631 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0646\u062a\u0627\u0626\u062c. \u064a\u062a\u0645 \u0639\u0631\u0636 \u0627\u0644\u0646\u062a\u0627\u0626\u062c \u0627\u0644\u0633\u0627\u0628\u0642\u0629.'
            : '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
        _refreshing = false;
      });
    }
  }

  Future<void> _reloadHomeOffers() async {
    final generation = ++_requestGeneration;
    if (!_hasExplicitMainSort) {
      setState(() {
        _offers = _discoveryOffers;
        _offersTotal = _discoveryOffersTotal;
        _loading = false;
        _refreshing = false;
        _error = null;
      });
      return;
    }
    final selectedCategory = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    setState(() {
      _loading = _offers.isEmpty && _homeStores.isEmpty;
      _refreshing = !_loading;
      _error = null;
    });
    try {
      final response = await _api.fetchOffers(
        categoryId: selectedCategory?.backendCategoryId,
        cityId: _cityState.cityId,
        areaId: _cityState.areaId,
        sort: _sort,
        page: 1,
      );
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _offers = _filterOffersForArea(response.data.items.map(offerToMock));
        _offersTotal = response.data.pagination.total;
        _loading = false;
        _refreshing = false;
      });
    } on ApiException {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _error = _offers.isNotEmpty
            ? '\u062a\u0639\u0630\u0631 \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0646\u062a\u0627\u0626\u062c. \u064a\u062a\u0645 \u0639\u0631\u0636 \u0627\u0644\u0646\u062a\u0627\u0626\u062c \u0627\u0644\u0633\u0627\u0628\u0642\u0629.'
            : '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
        _refreshing = false;
      });
    }
  }

  void _toggleHomeSort(String sort) {
    setState(() => _sort = _sort == sort ? 'latest' : sort);
    if (_isNearbyActive) {
      _reloadNearbyDiscovery(refreshDiscovery: false);
    } else {
      _reloadHomeOffers();
    }
  }

  Future<void> _openSearch([String? initialQuery]) async {
    final openOffers = await Navigator.of(context).pushNamed(
      AppRoutes.search,
      arguments: initialQuery,
    );
    if (!mounted || openOffers != true) return;
    widget.onOpenOffers?.call(nearby: _nearMeState.isActive);
  }

  Future<void> _toggleNearby() async {
    if (_isNearbyActive) {
      setState(() {
        _nearbyActive = false;
        _nearbyOffers = const [];
        _nearbyStores = const [];
        _nearbyOffersError = null;
        _nearbyStoresError = null;
      });
      _nearMeState.clear();
      await _loadHomeData(resetSelection: false);
      return;
    }
    if (_locationResolving) return;
    final cachedPosition = _nearbyPosition;
    if (cachedPosition != null) {
      setState(() => _locationResolving = true);
      final unavailable = await _userLocationService.checkCurrentAvailability();
      if (!mounted) return;
      if (unavailable != null) {
        setState(() => _locationResolving = false);
        _showNearbyMessage(unavailable.reason);
        return;
      }
      await _activateNearbyPosition(cachedPosition);
      return;
    }
    setState(() => _locationResolving = true);
    final result = await _userLocationService.requestCurrentLocation();
    if (!mounted) return;
    if (result case UserLocationAvailable(:final latitude, :final longitude)) {
      final position =
          UserLocationPosition(latitude: latitude, longitude: longitude);
      await _activateNearbyPosition(position);
      return;
    }
    setState(() => _locationResolving = false);
    final reason = (result as UserLocationUnavailable).reason;
    _showNearbyMessage(reason);
  }

  Future<void> _activateNearbyPosition(UserLocationPosition position) async {
    if (!mounted) return;
    setState(() {
      _locationResolving = false;
      _nearbyActive = true;
      _nearbyPosition = position;
      _nearbyOffersError = null;
      _nearbyStoresError = null;
    });
    // Publish the valid coordinates before requests complete so every primary
    // browsing surface sees the same Nearby session context immediately.
    _nearMeState.activate(
      latitude: position.latitude,
      longitude: position.longitude,
    );
    await _reloadNearbyDiscovery();
    if (!mounted || _nearbyPosition != position) return;
    if (_nearbyOffersError != null && _nearbyStoresError != null) {
      setState(() {
        _nearbyActive = false;
        _nearbyPosition = null;
        _nearbyOffers = const [];
        _nearbyStores = const [];
      });
      _nearMeState.clear();
      _showNearbyMessage(UserLocationUnavailableReason.lookupFailed);
      return;
    }
  }

  Future<void> _reloadNearbyDiscovery({bool refreshDiscovery = true}) async {
    final position = _nearbyPosition;
    if (position == null) return;
    final generation = ++_nearbyRequestGeneration;
    if (!refreshDiscovery && !_hasExplicitMainSort) {
      setState(() {
        _nearbyOffers = _nearbyDiscoveryOffers;
        _refreshing = false;
        _nearbyOffersError = null;
      });
      return;
    }
    final requestedCategoryKey = _selectedCategoryKey;
    final selectedCategory = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    setState(() {
      _refreshing = _nearbyOffers.isNotEmpty || _nearbyStores.isNotEmpty;
      _nearbyOffersError = null;
      if (refreshDiscovery) _nearbyStoresError = null;
    });
    Future<Object> capture(Future<dynamic> request) async {
      try {
        return await request;
      } catch (error) {
        return error;
      }
    }

    final discoveryRequest = refreshDiscovery
        ? capture(_api.fetchOffers(
            sort: 'nearby',
            lat: position.latitude,
            lng: position.longitude,
            nearby: true,
            categoryId: selectedCategory?.backendCategoryId,
            page: 1,
            limit: 6,
          ))
        : null;
    final mainRequest = _hasExplicitMainSort
        ? capture(_api.fetchOffers(
            sort: _nearbyOfferSort,
            lat: position.latitude,
            lng: position.longitude,
            nearby: true,
            categoryId: selectedCategory?.backendCategoryId,
            page: 1,
            limit: 6,
          ))
        : discoveryRequest;
    final storesRequest = refreshDiscovery
        ? capture(_api.fetchStores(
            lat: position.latitude,
            lng: position.longitude,
            categoryId: selectedCategory?.backendCategoryId,
            page: 1,
            limit: 6,
          ))
        : null;
    final discovery = discoveryRequest == null ? null : await discoveryRequest;
    final main = mainRequest == null ? null : await mainRequest;
    final stores = storesRequest == null ? null : await storesRequest;
    if (!mounted ||
        _nearbyPosition != position ||
        generation != _nearbyRequestGeneration) {
      return;
    }
    setState(() {
      if (discovery is ApiEnvelope<PaginatedResult<PublicOffer>>) {
        _nearbyDiscoveryOffers =
            discovery.data.items.map(offerToMock).toList(growable: false);
        _displayedDiscoveryNearbyCategoryKey = requestedCategoryKey;
      } else if (refreshDiscovery) {
        _nearbyOffersError = 'تعذر تحميل العروض القريبة حالياً.';
      }
      if (main is ApiEnvelope<PaginatedResult<PublicOffer>>) {
        _nearbyOffers = _hasExplicitMainSort
            ? main.data.items.map(offerToMock).toList(growable: false)
            : _nearbyDiscoveryOffers;
        _nearbyOffersTotal = main.data.pagination.total;
        _nearbyOfferCategoryCounts = {
          for (final category in main.data.facets.categories)
            category.id: category.count,
        };
      } else if (mainRequest != null) {
        _nearbyOffersError = 'تعذر تحميل العروض القريبة حالياً.';
      }
      if (stores is ApiEnvelope<PaginatedResult<PublicStoreSummary>>) {
        _nearbyStores =
            stores.data.items.map(storeSummaryToMock).toList(growable: false);
        _nearbyStoresTotal = stores.data.pagination.total;
        _displayedNearbyStoresCategoryKey = requestedCategoryKey;
      } else if (refreshDiscovery) {
        _nearbyStoresError = 'تعذر تحميل المتاجر القريبة حالياً.';
      }
      _refreshing = false;
    });
  }

  void _showNearbyMessage(UserLocationUnavailableReason reason) {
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
        'خدمة الموقع غير مفعّلة. فعّل الموقع لاكتشاف العروض والمتاجر القريبة منك.',
      UserLocationUnavailableReason.permissionPermanentlyDenied =>
        'صلاحية الموقع غير مفعّلة لأفاريو.',
      UserLocationUnavailableReason.permissionDenied =>
        'لم يتم منح إذن الموقع. يمكنك المحاولة لاحقاً.',
      UserLocationUnavailableReason.lookupFailed =>
        'تعذر تحديد موقعك حالياً. حاول مرة أخرى.',
    };
    final action = switch (reason) {
      _ => null,
    };
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), action: action),
    );
  }

  void _openAlerts() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const AlertsScreen()),
    );
  }

  void _handleBannerAction(_BannerAction action) {
    switch (action) {
      case _BannerAction.discover:
        widget.onOpenOffersTab?.call();
      case _BannerAction.favorites:
        widget.onOpenFavoritesTab?.call();
      case _BannerAction.nearby:
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('ميزة العروض القريبة ستتوفر قريباً'),
          ),
        );
      case _BannerAction.share:
        showShareAffarioSheet(context);
      case _BannerAction.suggestStore:
        Navigator.of(context).pushNamed(AppRoutes.requestStore);
    }
  }

  _HomeCategoryItem? _homeCategoryForKey(String key) {
    final categories = _categorySourceForCurrentLocationMode;
    for (final category in _buildHomeCategoryItems(
      categories,
      includeZeroOfferCategories: _isNearbyActive,
    )) {
      if (category.key == key) return category;
    }
    return null;
  }

  List<Category> get _categorySourceForCurrentLocationMode =>
      _isNearbyActive && _canonicalCategories.isNotEmpty
          ? _canonicalCategories
              .where(
                (category) =>
                    (_nearbyOfferCategoryCounts[category.id] ?? 0) > 0 ||
                    category.id == _selectedNearbyCategoryId,
              )
              .map(
                (category) => Category(
                  id: category.id,
                  nameAr: category.nameAr,
                  slug: category.slug,
                  icon: category.icon,
                  sortOrder: category.sortOrder,
                  isActive: category.isActive,
                  activeOffersCount:
                      _nearbyOfferCategoryCounts[category.id] ?? 0,
                ),
              )
              .toList(growable: false)
          : _backendCategories;

  String? get _selectedNearbyCategoryId {
    final key = _selectedCategoryKey;
    if (key == null) return null;
    for (final config in affarioCategoryVisuals) {
      if (config.key == key) {
        return config.key == 'all'
            ? null
            : matchingBackendCategoryId(config, _canonicalCategories);
      }
    }
    return null;
  }

  void _openAllOffers() {
    final selectedCategory = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    widget.onOpenOffers?.call(
      categoryId: selectedCategory?.backendCategoryId,
      categoryLabel: selectedCategory?.category.name,
      sort: homeViewAllOfferSort(
        nearbyActive: _isNearbyActive,
        sort: _sort,
      ),
      nearby: _isNearbyActive,
      createdToday: false,
      endingToday: false,
      categoryWasSpecified: true,
    );
  }

  void _openStores() {
    final category = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    widget.onOpenStoresTab?.call(
      categoryId: category?.backendCategoryId,
      categoryLabel: category?.category.name,
      nearby: _isNearbyActive,
    );
  }

  String get _offersSectionTitle {
    if (_isNearbyActive) {
      final category = _displayedDiscoveryNearbyCategoryKey == null
          ? null
          : _homeCategoryForKey(_displayedDiscoveryNearbyCategoryKey!);
      return nearbyOffersSectionTitle(category?.category.name);
    }
    final selectedCategory = _displayedHomeCategoryKey == null
        ? null
        : _homeCategoryForKey(_displayedHomeCategoryKey!);
    return selectedCategory == null
        ? 'أحدث العروض'
        : 'عروض ${selectedCategory.category.name}';
  }

  int get _offersSectionCount {
    return _isNearbyActive ? _nearbyOffersTotal : _offersTotal;
  }

  String get _nearbyStoresTitle {
    final category = _displayedNearbyStoresCategoryKey == null
        ? null
        : _homeCategoryForKey(_displayedNearbyStoresCategoryKey!);
    return category == null
        ? 'متاجر قريبة منك'
        : '${category.category.name} قريبة منك';
  }

  String get _nearbyOffersEmptyMessage {
    final category = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    return category == null
        ? 'لا توجد عروض قريبة متاحة حالياً.'
        : 'لا توجد عروض ${category.category.name} قريبة متاحة حالياً.';
  }

  String get _nearbyStoresEmptyMessage {
    final category = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    return category == null
        ? 'لا توجد متاجر قريبة متاحة حالياً.'
        : 'لا توجد متاجر ${category.category.name} قريبة متاحة حالياً.';
  }

  String get _offersSectionCountLabel {
    return '$_offersSectionCount';
  }

  List<Widget> _storeDiscoverySection(
    BuildContext context,
    List<MockStore> homeStores,
  ) {
    if (_isNearbyActive) {
      final showViewAll = shouldShowHomePreviewViewAll(
        total: _nearbyStoresTotal,
        rendered: _nearbyStores.length,
      );
      return [
        const SizedBox(height: 24),
        AppSectionHeader(
          title: '${_nearbyStoresTitle} ($_nearbyStoresTotal)',
          titleMaxLines: 2,
          actionLabel: showViewAll ? 'عرض الكل' : null,
          onAction: showViewAll ? _openStores : null,
        ),
        const SizedBox(height: 12),
        if (_nearbyStoresError != null && _nearbyStores.isNotEmpty)
          _HomeStateMessage(message: _nearbyStoresError!),
        if (_nearbyStoresError != null && _nearbyStores.isEmpty)
          _HomeStateMessage(message: _nearbyStoresError!)
        else if (_nearbyStores.isEmpty)
          _HomeStateMessage(message: _nearbyStoresEmptyMessage)
        else
          _storeDiscoveryStrip(
            context,
            itemCount: _nearbyStores.length,
            itemBuilder: (index) => _HomeStoreCard(
              store: _nearbyStores[index],
              distanceLabel: formatDistanceKm(
                _nearbyStores[index].distanceKm,
                compact: true,
              ),
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (context) => StoreDetailsScreen(
                    store: _nearbyStores[index],
                  ),
                ),
              ),
            ),
          ),
      ];
    }
    if (_loading ||
        (_error != null && _homeStores.isEmpty) ||
        homeStores.isEmpty) {
      return const <Widget>[];
    }
    final showViewAll = shouldShowHomePreviewViewAll(
      total: _homeStoresTotal,
      rendered: homeStores.length,
    );
    return [
      const SizedBox(height: 24),
      AppSectionHeader(
        title: _homeStoresTotal == null
            ? 'متاجر على أفاريو'
            : 'متاجر على أفاريو ($_homeStoresTotal)',
        actionLabel: showViewAll ? 'عرض الكل' : null,
        onAction: showViewAll ? _openStores : null,
      ),
      const SizedBox(height: 12),
      _storeDiscoveryStrip(
        context,
        itemCount: homeStores.length,
        itemBuilder: (index) => _HomeStoreCard(
          store: homeStores[index],
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (context) => StoreDetailsScreen(
                store: homeStores[index],
              ),
            ),
          ),
        ),
      ),
    ];
  }

  Widget _storeDiscoveryStrip(
    BuildContext context, {
    required int itemCount,
    required Widget Function(int index) itemBuilder,
  }) {
    final cardWidth =
        (MediaQuery.sizeOf(context).width * 0.37).clamp(140.0, 148.0);
    return Directionality(
      textDirection: TextDirection.rtl,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var index = 0; index < itemCount; index++) ...[
              SizedBox(width: cardWidth, child: itemBuilder(index)),
              if (index < itemCount - 1) const SizedBox(width: 10),
            ],
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final categoryItems = _buildHomeCategoryItems(
      _categorySourceForCurrentLocationMode,
      includeZeroOfferCategories: _isNearbyActive,
    );
    final homeStores = _homeStores.take(6).toList(growable: false);
    final discoveryDeals =
        _isNearbyActive ? _nearbyDiscoveryOffers : _discoveryOffers;
    final mainDeals = _isNearbyActive ? _nearbyOffers : _offers;
    final personalized = personalizedHomeContent(
      offers: mainDeals,
      followedStores: _followedStores.followedStores,
      recentlyViewed: _recentlyViewed.items,
    );
    final discoveryPresentation = partitionHomeOffers(
      discoveryDeals,
      identity: (deal) => deal.id,
    );
    final mainPreview = mainHomeOfferPreview(
      main: mainDeals,
      identity: (deal) => deal.id,
    );
    final showOffersViewAll = shouldShowHomePreviewViewAll(
      total: _offersSectionCount,
      rendered: mainPreview.length,
    );

    return DecoratedBox(
      decoration: const BoxDecoration(color: Color(0xFFFAFBFA)),
      child: RefreshIndicator(
        onRefresh: () => _refreshThrottle.run(_refreshHome),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding:
              const EdgeInsets.fromLTRB(_contentInset, 8, _contentInset, 26),
          children: [
            AnimatedBuilder(
              animation: _cityState,
              builder: (context, _) => _HomeHeader(
                location: _cityState.area ?? 'كل المناطق',
                onLocationTap: _pickHomeLocation,
                onNotificationsTap: _openAlerts,
                nearbyActive: _isNearbyActive,
                locationResolving: _locationResolving,
                onNearbyTap: _locationResolving ? null : _toggleNearby,
                onSearchTap: _openSearch,
              ),
            ),
            AnimatedBuilder(
              animation: _recentSearches,
              builder: (context, _) {
                if (_recentSearches.queries.isEmpty) {
                  return const SizedBox.shrink();
                }
                return Padding(
                  padding: const EdgeInsetsDirectional.only(top: 7),
                  child: RecentSearchChips(
                    queries: _recentSearches.queries,
                    maxVisible: 4,
                    onQueryTap: _openSearch,
                    onRemove: _recentSearches.remove,
                  ),
                );
              },
            ),
            const SizedBox(height: 4),
            Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  textDirection: TextDirection.rtl,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Spacer(),
                    TextButton(
                      onPressed: () => _openAllCategoriesSheet(categoryItems),
                      style: TextButton.styleFrom(
                        minimumSize: Size.zero,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 8,
                        ),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: const Text(
                        '\u0639\u0631\u0636 \u0643\u0644 \u0627\u0644\u0641\u0626\u0627\u062a',
                        maxLines: 1,
                        softWrap: false,
                        style: TextStyle(fontSize: 12.5),
                      ),
                    ),
                  ],
                ),
                SizedBox(
                  height: 88,
                  child: Directionality(
                    textDirection: TextDirection.rtl,
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        final visibleCategoryItems = categoryItems;
                        final visibleCards =
                            constraints.maxWidth < 380 ? 4.15 : 4.5;
                        final cardWidth =
                            ((constraints.maxWidth - 24) / visibleCards)
                                .clamp(72.0, 82.0);

                        return ListView.separated(
                          controller: _categoryScrollController,
                          scrollDirection: Axis.horizontal,
                          itemCount: visibleCategoryItems.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 8),
                          itemBuilder: (context, index) {
                            final item = visibleCategoryItems[index];
                            final isAll = index == 0;
                            final categoryIsAvailable =
                                isAll || item.backendCategoryId != null;
                            return SizedBox(
                              width: cardWidth,
                              child: CategoryCard(
                                category: item.category,
                                iconOverride: HomeCategoryIcon(
                                  categoryKey: item.key,
                                  fallback: Icon(
                                    categoryVisualForKey(item.key).icon,
                                    color: (isAll
                                            ? _selectedCategoryKey == null
                                            : item.key == _selectedCategoryKey)
                                        ? const Color(0xFF0F766E)
                                        : categoryVisualForKey(item.key)
                                            .iconColor,
                                    size: 24,
                                  ),
                                ),
                                compact: true,
                                flat: true,
                                selected: isAll
                                    ? _selectedCategoryKey == null
                                    : item.key == _selectedCategoryKey,
                                onTap: !categoryIsAvailable
                                    ? null
                                    : isAll
                                        ? _selectAllCategories
                                        : () => _selectCategory(item),
                              ),
                            );
                          },
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (discoveryPresentation.hero.isNotEmpty) ...[
              _HomeHeroOfferCarousel(
                key: ValueKey(
                  discoveryPresentation.hero.map((deal) => deal.id).join('|'),
                ),
                deals: discoveryPresentation.hero,
                showDistance: _isNearbyActive,
                onTap: (deal) => showPublicDealDetailsSheet(
                  context,
                  deal.id,
                  initialDeal: deal,
                ),
              ),
              const SizedBox(height: 24),
            ],
            AppSectionHeader(
              title: _isNearbyActive
                  ? '$_offersSectionTitle ($_offersSectionCount)'
                  : _offersSectionTitle,
              titleMaxLines: _isNearbyActive ? 2 : 1,
              countLabel: _isNearbyActive ? null : _offersSectionCountLabel,
              actionLabel: showOffersViewAll ? 'عرض الكل' : null,
              onAction: showOffersViewAll ? _openAllOffers : null,
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _HomeSortChip(
                      label:
                          '\u0627\u0644\u0623\u0639\u0644\u0649 \u062e\u0635\u0645\u0627\u064b',
                      selected: _sort == 'highest_discount',
                      onTap: () => _toggleHomeSort('highest_discount')),
                  const SizedBox(width: 8),
                  _HomeSortChip(
                      label:
                          '\u0627\u0644\u0623\u0642\u0631\u0628 \u0627\u0646\u062a\u0647\u0627\u0621\u064b',
                      selected: _sort == 'ending_soon',
                      onTap: () => _toggleHomeSort('ending_soon')),
                ],
              ),
            ),
            const SizedBox(height: 12),
            if (_refreshing) const _HomeRefreshProgress(),
            if (_isNearbyActive &&
                _nearbyOffersError != null &&
                _nearbyOffers.isNotEmpty)
              _HomeStateMessage(message: _nearbyOffersError!)
            else if (!_isNearbyActive && _error != null && _offers.isNotEmpty)
              _HomeStateMessage(message: _error!),
            if (_isNearbyActive &&
                _nearbyOffersError != null &&
                _nearbyOffers.isEmpty)
              _HomeStateMessage(message: _nearbyOffersError!)
            else if (_isNearbyActive && _nearbyOffers.isEmpty)
              _HomeStateMessage(message: _nearbyOffersEmptyMessage)
            else if (_loading)
              const _HomeStateMessage(
                message:
                    '\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636...',
              )
            else if (_error != null && _offers.isEmpty)
              EmptyState(
                title: _error!,
                message: 'تحقق من اتصالك ثم أعد المحاولة.',
                icon: Icons.wifi_off_outlined,
                actionLabel: 'إعادة المحاولة',
                onAction: _loadHome,
              )
            else if (_offers.isEmpty && _cityState.area != null)
              EmptyState(
                title:
                    '\u0644\u0627 \u062a\u0648\u062c\u062f \u0639\u0631\u0648\u0636 \u0641\u064a ${_cityState.area} \u062d\u0627\u0644\u064a\u0627\u064b',
                message:
                    '\u062c\u0631\u0651\u0628 \u0645\u0646\u0637\u0642\u0629 \u0623\u062e\u0631\u0649 \u0623\u0648 \u0627\u0639\u0631\u0636 \u0639\u0631\u0648\u0636 \u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0637\u0642',
                icon: Icons.location_off_outlined,
                actionLabel:
                    '\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u0646\u0637\u0642\u0629',
                onAction: _pickHomeLocation,
                secondaryActionLabel:
                    '\u0639\u0631\u0636 \u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0637\u0642',
                onSecondaryAction: () => _cityState.setArea(null),
              )
            else if (_offers.isEmpty)
              EmptyState(
                title: _selectedCategoryKey == null
                    ? 'لا توجد عروض حالياً'
                    : 'لا توجد عروض مطابقة حالياً',
                message: _selectedCategoryKey == null
                    ? 'جرّب تحديث الصفحة أو العودة لاحقاً.'
                    : 'جرّب إزالة الفلاتر أو عرض كل العروض',
                icon: Icons.local_offer_outlined,
                actionLabel: _selectedCategoryKey == null
                    ? 'إعادة المحاولة'
                    : 'عرض الكل',
                onAction: _selectedCategoryKey == null
                    ? _loadHome
                    : _selectAllCategories,
              )
            else
              Column(
                children: List.generate(
                  mainPreview.length,
                  (index) {
                    final deal = mainPreview[index];
                    return Padding(
                      padding: EdgeInsets.only(
                        bottom: index == mainPreview.length - 1 ? 0 : 9,
                      ),
                      child: _HomeMainOfferRow(
                        key: ValueKey('home-main-offer-${deal.id}'),
                        deal: deal,
                        showDistance: _isNearbyActive,
                        onTap: () => showPublicDealDetailsSheet(
                          context,
                          deal.id,
                          initialDeal: deal,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ..._storeDiscoverySection(context, homeStores),
            if (personalized != null) ...[
              const SizedBox(height: 22),
              _PersonalizedHomeSection(content: personalized),
            ],
            const SizedBox(height: 24),
            _CampaignBannerCarousel(
              items: _banners,
              onAction: _handleBannerAction,
              initialPage: widget.initialBannerPage,
            ),
          ],
        ),
      ),
    );
  }
}

enum PersonalizedHomeSectionKind {
  followedOffers,
  recentlyViewed,
  followedShortcut,
}

class PersonalizedHomeContent {
  const PersonalizedHomeContent._({
    required this.kind,
    this.offers = const [],
    this.recentlyViewed = const [],
    this.recentTotal = 0,
  });

  final PersonalizedHomeSectionKind kind;
  final List<MockDeal> offers;
  final List<RecentlyViewedItem> recentlyViewed;
  final int recentTotal;
}

PersonalizedHomeContent? personalizedHomeContent({
  required Iterable<MockDeal> offers,
  required Iterable<FollowedStore> followedStores,
  required Iterable<RecentlyViewedItem> recentlyViewed,
}) {
  final followedIds = followedStores.map((store) => store.id).toSet();
  final followedOffers = offers
      .where((offer) =>
          offer.storeId != null && followedIds.contains(offer.storeId))
      .take(3)
      .toList(growable: false);
  if (followedOffers.isNotEmpty) {
    return PersonalizedHomeContent._(
      kind: PersonalizedHomeSectionKind.followedOffers,
      offers: followedOffers,
    );
  }
  final allRecent = recentlyViewed.toList(growable: false);
  final recent = allRecent.take(4).toList(growable: false);
  if (recent.isNotEmpty) {
    return PersonalizedHomeContent._(
      kind: PersonalizedHomeSectionKind.recentlyViewed,
      recentlyViewed: recent,
      recentTotal: allRecent.length,
    );
  }
  if (followedIds.isNotEmpty) {
    return const PersonalizedHomeContent._(
      kind: PersonalizedHomeSectionKind.followedShortcut,
    );
  }
  return null;
}

class _PersonalizedHomeSection extends StatelessWidget {
  const _PersonalizedHomeSection({required this.content});

  final PersonalizedHomeContent content;

  @override
  Widget build(BuildContext context) {
    switch (content.kind) {
      case PersonalizedHomeSectionKind.followedOffers:
        return _PersonalizedOfferSection(offers: content.offers);
      case PersonalizedHomeSectionKind.recentlyViewed:
        return _RecentlyViewedHomeSection(
          items: content.recentlyViewed,
          total: content.recentTotal,
        );
      case PersonalizedHomeSectionKind.followedShortcut:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const AppSectionHeader(title: 'من متاجر تتابعها'),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const FollowedStoresScreen(),
                ),
              ),
              icon: const Icon(Icons.storefront_outlined),
              label: const Text('عرض المتاجر المتابَعة'),
            ),
          ],
        );
    }
  }
}

class _PersonalizedOfferSection extends StatelessWidget {
  const _PersonalizedOfferSection({required this.offers});

  final List<MockDeal> offers;

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const AppSectionHeader(title: 'من متاجر تتابعها'),
          const SizedBox(height: 9),
          SizedBox(
            height: 122,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: offers.length,
              separatorBuilder: (_, __) => const SizedBox(width: 9),
              itemBuilder: (context, index) {
                final offer = offers[index];
                return _PersonalizedTile(
                  title: offer.title,
                  subtitle: offer.storeName,
                  imageUrl: offer.imageUrl,
                  badge: offer.discountLabel,
                  onTap: () => showPublicDealDetailsSheet(
                    context,
                    offer.id,
                    initialDeal: offer,
                  ),
                );
              },
            ),
          ),
        ],
      );
}

class _RecentlyViewedHomeSection extends StatelessWidget {
  const _RecentlyViewedHomeSection({required this.items, required this.total});

  final List<RecentlyViewedItem> items;
  final int total;

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppSectionHeader(
            title: 'شوهد مؤخراً',
            actionLabel: total > items.length ? 'عرض الكل' : null,
            onAction: total > items.length
                ? () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const RecentlyViewedScreen(),
                      ),
                    )
                : null,
          ),
          const SizedBox(height: 9),
          SizedBox(
            height: 122,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(width: 9),
              itemBuilder: (context, index) {
                final item = items[index];
                return _PersonalizedTile(
                  title: item.title,
                  subtitle: item.secondaryLabel ?? '',
                  imageUrl: item.imageUrl,
                  badge: item.discountLabel,
                  onTap: () {
                    if (item.type == RecentlyViewedType.offer) {
                      showPublicDealDetailsSheet(context, item.id);
                    } else {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => StoreDetailsScreen(
                            store: item.toStoreSnapshot(),
                          ),
                        ),
                      );
                    }
                  },
                );
              },
            ),
          ),
        ],
      );
}

class _PersonalizedTile extends StatelessWidget {
  const _PersonalizedTile({
    required this.title,
    required this.subtitle,
    required this.imageUrl,
    required this.badge,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final String? imageUrl;
  final String? badge;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: 156,
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(15),
          child: InkWell(
            borderRadius: BorderRadius.circular(15),
            onTap: onTap,
            child: DecoratedBox(
              decoration: BoxDecoration(
                border: Border.all(color: AppColors.line),
                borderRadius: BorderRadius.circular(15),
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: const BorderRadius.horizontal(
                      right: Radius.circular(14),
                    ),
                    child: SizedBox(
                      width: 52,
                      height: double.infinity,
                      child: AffarioNetworkImage(
                        imageUrl: imageUrl,
                        fallback: const ColoredBox(
                          color: Color(0xFFEAF4F3),
                          child: Icon(Icons.history_outlined),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsetsDirectional.fromSTEB(8, 8, 7, 8),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (badge != null && badge!.trim().isNotEmpty)
                            Text(
                              badge!,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: AppColors.red,
                                fontSize: 11,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          Text(
                            title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context)
                                .textTheme
                                .labelLarge
                                ?.copyWith(
                                  fontWeight: FontWeight.w900,
                                ),
                          ),
                          if (subtitle.trim().isNotEmpty) ...[
                            const SizedBox(height: 3),
                            Text(
                              subtitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context)
                                  .textTheme
                                  .labelSmall
                                  ?.copyWith(
                                    color: AppColors.muted,
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
}

({List<T> hero, List<T> main}) partitionHomeOffers<T>(
  Iterable<T> offers, {
  Object? Function(T offer)? identity,
}) {
  final ordered = offers.toList(growable: false);
  final hero = ordered.take(3).toList(growable: false);
  final keyOf = identity ?? (T offer) => offer;
  final main = <T>[];
  final seen = <Object?>{};

  void addUnique(Iterable<T> candidates) {
    for (final candidate in candidates) {
      if (main.length == 4 || !seen.add(keyOf(candidate))) continue;
      main.add(candidate);
    }
  }

  addUnique(ordered.skip(hero.length));
  addUnique(hero);
  return (hero: hero, main: List.unmodifiable(main));
}

List<T> mainHomeOfferPreview<T>({
  required Iterable<T> main,
  Object? Function(T offer)? identity,
}) {
  return _uniqueMainPreview(main, identity: identity);
}

List<T> _uniqueMainPreview<T>(
  Iterable<T> offers, {
  Object? Function(T offer)? identity,
}) {
  final keyOf = identity ?? (T offer) => offer;
  final seen = <Object?>{};
  final preview = <T>[];
  for (final offer in offers) {
    if (preview.length == 4) break;
    if (seen.add(keyOf(offer))) preview.add(offer);
  }
  return List.unmodifiable(preview);
}

bool shouldShowHomePreviewViewAll({
  required int? total,
  required int rendered,
}) =>
    total != null && total > rendered;

bool shouldShowNearbyHeroDirections({
  required MockDeal deal,
  required bool nearbyActive,
}) =>
    nearbyActive && OfferNavigationAction.isAvailable(deal);

class _HomeMainOfferRow extends StatelessWidget {
  const _HomeMainOfferRow({
    super.key,
    required this.deal,
    required this.showDistance,
    required this.onTap,
  });

  final MockDeal deal;
  final bool showDistance;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    if (deal.status != null && deal.status != 'active')
      return _buildCard(context);
    return OfferImpression(offerId: deal.id, child: _buildCard(context));
  }

  Widget _buildCard(BuildContext context) {
    final distance =
        showDistance ? formatDistanceKm(deal.distanceKm, compact: true) : null;
    final navigationAction =
        showDistance && OfferNavigationAction.isAvailable(deal)
            ? OfferNavigationAction(deal: deal, compact: true)
            : null;
    final location = deal.locationAddress?.trim().isNotEmpty == true
        ? deal.locationAddress!
        : deal.area;
    final statusCue = offerStatusCue(deal);

    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: 140),
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: onTap,
            child: DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.line),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    flex: 4,
                    child: AspectRatio(
                      aspectRatio: 0.95,
                      child: ClipRRect(
                        borderRadius: const BorderRadius.horizontal(
                          right: Radius.circular(15),
                        ),
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            AffarioNetworkImage(
                              imageUrl: deal.imageUrl,
                              fallback: const _MainOfferImageFallback(),
                            ),
                            if (deal.discountLabel.trim().isNotEmpty)
                              PositionedDirectional(
                                top: 7,
                                start: 7,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: AppColors.red,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Text(
                                    deal.discountLabel,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ),
                              ),
                            if (statusCue != null)
                              PositionedDirectional(
                                bottom: 7,
                                start: 7,
                                child:
                                    _HomeMainOfferStatusBadge(cue: statusCue),
                              ),
                            PositionedDirectional(
                              top: 7,
                              end: 7,
                              child: FavoriteActionButton(
                                type: FavoriteTargetType.offer,
                                id: deal.id,
                                offer: deal,
                                compact: true,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    flex: 6,
                    child: Padding(
                      padding: const EdgeInsetsDirectional.fromSTEB(
                        10,
                        8,
                        9,
                        7,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            deal.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context)
                                .textTheme
                                .titleSmall
                                ?.copyWith(
                                  color: AppColors.ink,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w900,
                                  height: 1.13,
                                ),
                          ),
                          const SizedBox(height: 3),
                          Row(
                            children: [
                              StoreLogoAvatar(
                                storeName: deal.storeName,
                                imageUrl: deal.storeLogoThumbnailUrl ??
                                    deal.storeLogoImageUrl,
                                size: 17,
                              ),
                              const SizedBox(width: 5),
                              Expanded(
                                child: Text(
                                  deal.storeName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context)
                                      .textTheme
                                      .bodySmall
                                      ?.copyWith(
                                        color: AppColors.muted,
                                        fontWeight: FontWeight.w800,
                                      ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 3),
                          _HomeMainOfferMetadata(
                            icon: Icons.place_outlined,
                            label: location,
                            color: AppColors.muted,
                          ),
                          const SizedBox(height: 3),
                          _HomeMainOfferMetadata(
                            icon: Icons.category_outlined,
                            label: deal.category,
                            color: AppColors.muted,
                          ),
                          const SizedBox(height: 6),
                          _HomeMainOfferMetadata(
                            icon: Icons.schedule_outlined,
                            label: deal.endsIn,
                            color: AppColors.red,
                          ),
                          if (showDistance &&
                              (distance != null ||
                                  navigationAction != null)) ...[
                            const SizedBox(height: 5),
                            LayoutBuilder(
                              builder: (context, constraints) {
                                final stackMetadata = distance != null &&
                                    navigationAction != null &&
                                    constraints.maxWidth < 170;
                                final distanceMetadata = distance == null
                                    ? null
                                    : _HomeMainOfferMetadata(
                                        icon: Icons.near_me_outlined,
                                        label: distance,
                                        color: AppColors.blueDark,
                                        emphasized: true,
                                      );

                                if (stackMetadata) {
                                  return Column(
                                    mainAxisSize: MainAxisSize.min,
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      distanceMetadata!,
                                      const SizedBox(height: 2),
                                      navigationAction,
                                    ],
                                  );
                                }

                                return Row(
                                  children: [
                                    if (distanceMetadata != null)
                                      Expanded(child: distanceMetadata)
                                    else
                                      const Spacer(),
                                    if (navigationAction != null)
                                      navigationAction,
                                  ],
                                );
                              },
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _HomeMainOfferStatusBadge extends StatelessWidget {
  const _HomeMainOfferStatusBadge({required this.cue});

  final OfferStatusCue cue;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
        decoration: BoxDecoration(
          color:
              cue == OfferStatusCue.endingSoon ? AppColors.red : AppColors.blue,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          offerStatusCueLabel(cue),
          style: const TextStyle(
            color: Colors.white,
            fontSize: 10,
            fontWeight: FontWeight.w800,
          ),
        ),
      );
}

class _HomeMainOfferMetadata extends StatelessWidget {
  const _HomeMainOfferMetadata({
    required this.icon,
    required this.label,
    required this.color,
    this.emphasized = false,
  });

  final IconData icon;
  final String label;
  final Color color;
  final bool emphasized;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: color,
                    fontWeight: emphasized ? FontWeight.w900 : FontWeight.w800,
                  ),
            ),
          ),
        ],
      );
}

class _MainOfferImageFallback extends StatelessWidget {
  const _MainOfferImageFallback();

  @override
  Widget build(BuildContext context) => const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topRight,
            end: Alignment.bottomLeft,
            colors: [Color(0xFF155EEF), Color(0xFF0F766E)],
          ),
        ),
        child: Center(
          child: Icon(Icons.local_offer_outlined, color: Colors.white70),
        ),
      );
}

class _HomeHeroOfferCarousel extends StatefulWidget {
  const _HomeHeroOfferCarousel({
    super.key,
    required this.deals,
    required this.showDistance,
    required this.onTap,
  });

  final List<MockDeal> deals;
  final bool showDistance;
  final ValueChanged<MockDeal> onTap;

  @override
  State<_HomeHeroOfferCarousel> createState() => _HomeHeroOfferCarouselState();
}

class _HomeHeroOfferCarouselState extends State<_HomeHeroOfferCarousel> {
  late final PageController _controller;

  @override
  void initState() {
    super.initState();
    _controller = PageController(viewportFraction: 0.78);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 228,
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: PageView.builder(
          key: const ValueKey('home-hero-offers'),
          controller: _controller,
          padEnds: false,
          itemCount: widget.deals.length,
          itemBuilder: (context, index) => Padding(
            padding: EdgeInsetsDirectional.only(
              end: index == widget.deals.length - 1 ? 0 : 10,
            ),
            child: _HomeHeroOfferCard(
              deal: widget.deals[index],
              showDistance: widget.showDistance,
              onTap: () => widget.onTap(widget.deals[index]),
            ),
          ),
        ),
      ),
    );
  }
}

class _HomeHeroOfferCard extends StatelessWidget {
  const _HomeHeroOfferCard({
    required this.deal,
    required this.showDistance,
    required this.onTap,
  });

  final MockDeal deal;
  final bool showDistance;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    if (deal.status != null && deal.status != 'active')
      return _buildCard(context);
    return OfferImpression(offerId: deal.id, child: _buildCard(context));
  }

  Widget _buildCard(BuildContext context) {
    final distance =
        showDistance ? formatDistanceKm(deal.distanceKm, compact: true) : null;
    final showDirections = shouldShowNearbyHeroDirections(
      deal: deal,
      nearbyActive: showDistance,
    );

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.line),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Stack(
              fit: StackFit.expand,
              children: [
                AffarioNetworkImage(
                  imageUrl: deal.imageUrl,
                  fit: BoxFit.cover,
                  fallback: const _HeroOfferImageFallback(),
                ),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [Colors.transparent, Color(0xCC102A43)],
                      stops: [0.35, 1],
                    ),
                  ),
                ),
                if (deal.discountLabel.trim().isNotEmpty)
                  PositionedDirectional(
                    top: 10,
                    start: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.red,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        deal.discountLabel,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ),
                  ),
                PositionedDirectional(
                  top: 8,
                  end: 8,
                  child: FavoriteActionButton(
                    type: FavoriteTargetType.offer,
                    id: deal.id,
                    offer: deal,
                    compact: true,
                  ),
                ),
                PositionedDirectional(
                  start: 12,
                  end: 12,
                  bottom: 11,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        deal.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleSmall?.copyWith(
                              color: Colors.white,
                              fontWeight: FontWeight.w900,
                              height: 1.16,
                            ),
                      ),
                      const SizedBox(height: 5),
                      Row(
                        children: [
                          StoreLogoAvatar(
                            storeName: deal.storeName,
                            imageUrl: deal.storeLogoThumbnailUrl ??
                                deal.storeLogoImageUrl,
                            size: 19,
                          ),
                          const SizedBox(width: 5),
                          Expanded(
                            child: Text(
                              deal.storeName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context)
                                  .textTheme
                                  .bodySmall
                                  ?.copyWith(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w800,
                                  ),
                            ),
                          ),
                        ],
                      ),
                      if (distance != null || showDirections) ...[
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            if (distance != null)
                              Expanded(
                                child: Text(
                                  distance,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: Theme.of(context)
                                      .textTheme
                                      .labelSmall
                                      ?.copyWith(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w800,
                                      ),
                                ),
                              ),
                            if (distance != null && showDirections)
                              const SizedBox(width: 4),
                            if (showDirections)
                              OfferNavigationAction(
                                deal: deal,
                                compact: true,
                              ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _HeroOfferImageFallback extends StatelessWidget {
  const _HeroOfferImageFallback();

  @override
  Widget build(BuildContext context) {
    return const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [Color(0xFF155EEF), Color(0xFF0F766E)],
        ),
      ),
    );
  }
}

class _HomeStoreCard extends StatelessWidget {
  const _HomeStoreCard({
    required this.store,
    required this.onTap,
    this.distanceLabel,
  });

  final MockStore store;
  final VoidCallback onTap;
  final String? distanceLabel;

  @override
  Widget build(BuildContext context) {
    final categoryLabel = distanceLabel == null
        ? store.category
        : '${store.category} • ${store.area}';
    final coverUrl = _preferredStoreImageUrl(
      store.coverCardImageUrl,
      store.coverImageUrl,
    );
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: 170),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.line),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius:
                      const BorderRadius.vertical(top: Radius.circular(15)),
                  child: SizedBox(
                    height: 74,
                    width: double.infinity,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        coverUrl == null
                            ? const _HomeStoreCoverFallback()
                            : Image.network(
                                coverUrl,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) =>
                                    const _HomeStoreCoverFallback(),
                              ),
                        Positioned(
                          top: 6,
                          left: 6,
                          child: FavoriteActionButton(
                            type: FavoriteTargetType.store,
                            id: store.id,
                            compact: true,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(8, 5, 8, 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      StoreLogoAvatar(
                        storeName: store.name,
                        imageUrl: _preferredStoreImageUrl(
                          store.logoThumbnailUrl,
                          store.logoImageUrl,
                        ),
                        size: 28,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              store.name,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context)
                                  .textTheme
                                  .titleSmall
                                  ?.copyWith(
                                    color: AppColors.ink,
                                    fontWeight: FontWeight.w900,
                                  ),
                            ),
                            const SizedBox(height: 1),
                            Text(
                              categoryLabel,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context)
                                  .textTheme
                                  .labelSmall
                                  ?.copyWith(
                                    color: AppColors.muted,
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                            if (distanceLabel != null ||
                                store.activeOfferCount > 0 ||
                                store.branches > 1) ...[
                              const SizedBox(height: 2),
                              if (distanceLabel != null)
                                _StoreCardMetadata(
                                  icon: Icons.near_me_outlined,
                                  label: distanceLabel!,
                                  color: AppColors.blueDark,
                                ),
                              if (store.activeOfferCount > 0)
                                _StoreCardMetadata(
                                  icon: Icons.local_offer_outlined,
                                  label: arabicCount(
                                      store.activeOfferCount, offerCountForms),
                                  color: AppColors.red,
                                ),
                              if (store.branches > 1)
                                _StoreCardMetadata(
                                  icon: Icons.account_tree_outlined,
                                  label: arabicCount(
                                      store.branches, branchCountForms),
                                  color: AppColors.muted,
                                ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _StoreCardMetadata extends StatelessWidget {
  const _StoreCardMetadata({
    required this.icon,
    required this.label,
    required this.color,
  });

  final IconData icon;
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 3),
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: color,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      );
}

class _HomeStoreCoverFallback extends StatelessWidget {
  const _HomeStoreCoverFallback();

  @override
  Widget build(BuildContext context) => ColoredBox(
        color: AppColors.blue.withAlpha(18),
        child: const Center(
          child: Icon(Icons.storefront_outlined, color: AppColors.blue),
        ),
      );
}

String? _preferredStoreImageUrl(String? preferred, String? fallback) {
  if (preferred?.trim().isNotEmpty ?? false) return preferred;
  if (fallback?.trim().isNotEmpty ?? false) return fallback;
  return null;
}

class _HomeCategoryItem {
  const _HomeCategoryItem({
    required this.key,
    required this.category,
    this.backendCategoryId,
  });

  final String key;
  final MockCategory category;
  final String? backendCategoryId;
}

String homeOfferSortForRequest({
  required bool nearbyActive,
  required String sort,
}) {
  final visibleSort = _visibleOfferSort(sort);
  return nearbyActive && visibleSort == 'latest' ? 'nearby' : visibleSort;
}

String homeViewAllOfferSort({
  required bool nearbyActive,
  required String sort,
}) {
  final visibleSort = _visibleOfferSort(sort);
  return nearbyActive && visibleSort == 'latest' ? 'nearby' : visibleSort;
}

String _visibleOfferSort(String sort) => sort == 'popular' ? 'latest' : sort;

bool shouldUseCommittedMainSort({
  required String requestedSort,
  required String committedSort,
}) =>
    requestedSort != 'latest' && committedSort != 'latest';

String nearbyOffersSectionTitle(String? categoryName) {
  return categoryName == null || categoryName.trim().isEmpty
      ? 'عروض قريبة منك'
      : 'عروض ${categoryName.trim()} قريبة منك';
}

List<_HomeCategoryItem> _buildHomeCategoryItems(
  List<Category> backendCategories, {
  bool includeZeroOfferCategories = false,
}) {
  final countedCategoryIds = <String>{};
  final totalOffersCount = backendCategories.fold<int>(
    0,
    (total, category) => countedCategoryIds.add(category.id)
        ? total + category.activeOffersCount
        : total,
  );
  final items = <_HomeCategoryItem>[
    _homeCategoryItemForConfig(
      affarioCategoryVisuals.first,
      backendCategories,
      totalOffersCount,
    ),
  ];
  for (final option in buildCategoryFilterOptions(backendCategories)) {
    final backendCategory = backendCategories.firstWhere(
      (category) => category.id == option.categoryId,
    );
    if (!includeZeroOfferCategories && backendCategory.activeOffersCount <= 0)
      continue;
    items.add(
      _homeCategoryItemForConfig(
        option.config,
        backendCategories,
        totalOffersCount,
      ),
    );
  }
  return items;
}

_HomeCategoryItem _homeCategoryItemForConfig(
  CategoryDisplayConfig config,
  List<Category> backendCategories,
  int totalOffersCount,
) {
  final categoryId = config.key == 'all'
      ? null
      : matchingBackendCategoryId(config, backendCategories);
  Category? backendCategory;
  for (final category in backendCategories) {
    if (category.id == categoryId) {
      backendCategory = category;
      break;
    }
  }
  return _HomeCategoryItem(
    key: config.key,
    backendCategoryId: categoryId,
    category: MockCategory(
      name: config.label,
      icon: config.key,
      colorValue: config.iconColor.toARGB32(),
      activeOffersCount: config.key == 'all'
          ? totalOffersCount
          : backendCategory?.activeOffersCount ?? 0,
    ),
  );
}

class _HomeHeader extends StatelessWidget {
  const _HomeHeader({
    required this.location,
    required this.onLocationTap,
    required this.onNotificationsTap,
    required this.nearbyActive,
    required this.locationResolving,
    required this.onNearbyTap,
    required this.onSearchTap,
  });

  final String location;
  final VoidCallback onLocationTap;
  final VoidCallback onNotificationsTap;
  final bool nearbyActive;
  final bool locationResolving;
  final VoidCallback? onNearbyTap;
  final VoidCallback onSearchTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 38,
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: Row(
          children: [
            AnimatedBuilder(
              animation: AlertsController.instance,
              builder: (context, _) {
                final unread = AlertsController.instance.unreadCount;
                return Stack(
                  clipBehavior: Clip.none,
                  children: [
                    _SoftIconButton(
                      icon: unread > 0
                          ? Icons.notifications_active_outlined
                          : Icons.notifications_none_rounded,
                      tooltip: unread > 0
                          ? 'التنبيهات، $unread غير مقروءة'
                          : 'التنبيهات',
                      onPressed: onNotificationsTap,
                    ),
                    if (unread > 0)
                      PositionedDirectional(
                        top: -2,
                        end: -2,
                        child: Container(
                          key: const ValueKey('home-alerts-badge'),
                          constraints:
                              const BoxConstraints(minWidth: 18, minHeight: 18),
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          decoration: BoxDecoration(
                            color: AppColors.red,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(color: Colors.white, width: 1.5),
                          ),
                          alignment: Alignment.center,
                          child: Text(
                            unread > 9 ? '9+' : '$unread',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                  ],
                );
              },
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Directionality(
                textDirection: TextDirection.rtl,
                child: InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: onLocationTap,
                  child: SizedBox(
                    height: 38,
                    child: Center(
                      child: Container(
                        height: 36,
                        padding: const EdgeInsets.symmetric(horizontal: 7),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: AppColors.line),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.place_outlined,
                              color: AppColors.muted,
                              size: 16,
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                location,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800),
                              ),
                            ),
                            const SizedBox(width: 2),
                            const Icon(
                              Icons.keyboard_arrow_down_rounded,
                              color: AppColors.muted,
                              size: 18,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            _HomeNearbyControl(
              active: nearbyActive,
              resolving: locationResolving,
              onTap: onNearbyTap,
            ),
            const SizedBox(width: 6),
            _SoftIconButton(
              icon: Icons.search_rounded,
              tooltip: 'البحث',
              onPressed: onSearchTap,
            ),
          ],
        ),
      ),
    );
  }
}

class _HomeNearbyControl extends StatelessWidget {
  const _HomeNearbyControl({
    required this.active,
    required this.resolving,
    required this.onTap,
  });

  final bool active;
  final bool resolving;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    const accent = _HomeScreenState._homeAccent;
    return Semantics(
      button: true,
      enabled: !resolving,
      selected: active,
      label: resolving ? 'جارٍ تحديد موقعك...' : 'قريب منك',
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          key: const ValueKey('home-nearby-control'),
          borderRadius: BorderRadius.circular(999),
          onTap: resolving ? null : onTap,
          child: SizedBox(
            height: 38,
            child: Center(
              child: Container(
                height: 36,
                padding: const EdgeInsetsDirectional.only(start: 7, end: 8),
                decoration: BoxDecoration(
                  color: active ? accent : Colors.white,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: active ? accent : AppColors.line),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (resolving)
                      SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: active ? Colors.white : accent,
                        ),
                      )
                    else
                      Icon(
                        Icons.near_me_outlined,
                        size: 16,
                        color: active ? Colors.white : accent,
                      ),
                    const SizedBox(width: 4),
                    Text(
                      resolving ? 'جارٍ تحديد موقعك...' : 'قريب منك',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: active ? Colors.white : accent,
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _SoftIconButton extends StatelessWidget {
  const _SoftIconButton({
    required this.icon,
    required this.tooltip,
    required this.onPressed,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onPressed,
        child: Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.line),
          ),
          child: Icon(icon, color: _HomeScreenState._homeAccent, size: 20),
        ),
      ),
    );
  }
}

// ignore: unused_element
class _HomeCityPickerSheet extends StatelessWidget {
  const _HomeCityPickerSheet({
    required this.catalog,
    required this.locationState,
    required this.onSelectCity,
    required this.onSelectArea,
    required this.onClearArea,
  });

  final PublicLocationCatalog catalog;
  final SelectedCityState locationState;
  final ValueChanged<PublicCity> onSelectCity;
  final ValueChanged<PublicArea> onSelectArea;
  final VoidCallback onClearArea;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: locationState,
      builder: (context, _) {
        final selectedCity = catalog.cities
            .where((city) => city.id == locationState.cityId)
            .firstOrNull;
        final areas = selectedCity?.areas ?? const <PublicArea>[];
        return SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(18),
            shrinkWrap: true,
            children: [
              Text(
                'اختر مدينتك',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 8),
              const Text(
                'سيتم استخدام المدينة المختارة في واجهة التطبيق حالياً، وتفعيل الربط الكامل مع العروض لاحقاً.',
              ),
              const SizedBox(height: 10),
              ListTile(
                leading: const Icon(Icons.location_city_outlined),
                title: Text(selectedCity?.name ?? ''),
                trailing: TextButton(
                  onPressed: () async {
                    final city = await showModalBottomSheet<PublicCity>(
                      context: context,
                      builder: (_) => _CityPickerSheet(
                        cities: catalog.cities,
                        selectedCityId: locationState.cityId,
                      ),
                    );
                    if (city != null) onSelectCity(city);
                  },
                  child: const Text(
                      '\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u062f\u064a\u0646\u0629'),
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'اختر المنطقة',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              ListTile(
                leading: const Icon(Icons.clear),
                title: const Text('كل المناطق'),
                selected: locationState.areaId == null,
                onTap: onClearArea,
              ),
              for (final area in areas)
                ListTile(
                  leading: const Icon(Icons.place_outlined),
                  title: Text(area.name),
                  selected: locationState.areaId == area.id,
                  onTap: () => onSelectArea(area),
                ),
            ],
          ),
        );
      },
    );
  }
}

// ignore: unused_element
class _CityPickerSheet extends StatelessWidget {
  const _CityPickerSheet({required this.cities, required this.selectedCityId});

  final List<PublicCity> cities;
  final String? selectedCityId;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.all(18),
        children: [
          Text(
            '\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u062f\u064a\u0646\u0629',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w900,
                ),
          ),
          for (final city in cities)
            ListTile(
              leading: const Icon(Icons.location_city_outlined),
              title: Text(city.name),
              selected: city.id == selectedCityId,
              onTap: () => Navigator.of(context).pop(city),
            ),
        ],
      ),
    );
  }
}

class _CampaignBannerCarousel extends StatefulWidget {
  const _CampaignBannerCarousel({
    required this.items,
    required this.onAction,
    this.initialPage = 0,
  });

  final List<_BannerItem> items;
  final ValueChanged<_BannerAction> onAction;
  final int initialPage;

  @override
  State<_CampaignBannerCarousel> createState() =>
      _CampaignBannerCarouselState();
}

class _CampaignBannerCarouselState extends State<_CampaignBannerCarousel> {
  late final PageController _controller;
  Timer? _timer;
  late int _page;

  @override
  void initState() {
    super.initState();
    _page = widget.initialPage.clamp(0, widget.items.length - 1).toInt();
    _controller = PageController(initialPage: _page, viewportFraction: 1.0);
    _timer = Timer.periodic(const Duration(seconds: 10), (_) {
      if (!mounted || widget.items.length < 2 || !_controller.hasClients) {
        return;
      }
      final next = (_page + 1) % widget.items.length;
      _controller.animateToPage(
        next,
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        AspectRatio(
          aspectRatio: 15 / 4,
          child: Directionality(
            textDirection: TextDirection.rtl,
            child: PageView.builder(
              key: const ValueKey('home-banner-page-view'),
              controller: _controller,
              itemCount: widget.items.length,
              onPageChanged: (value) => setState(() => _page = value),
              itemBuilder: (context, index) => _CampaignBanner(
                item: widget.items[index],
                onTap: () => widget.onAction(widget.items[index].action),
              ),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var index = 0; index < widget.items.length; index++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                width: index == _page ? 16 : 6,
                height: 6,
                margin: const EdgeInsets.symmetric(horizontal: 3),
                decoration: BoxDecoration(
                  color: index == _page
                      ? _HomeScreenState._homeAccent
                      : _HomeScreenState._homeAccent.withAlpha(42),
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
          ],
        ),
      ],
    );
  }
}

class _CampaignBanner extends StatelessWidget {
  const _CampaignBanner({required this.item, required this.onTap});

  final _BannerItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: Semantics(
        key: ValueKey('home-banner-${item.action.name}'),
        button: true,
        label: item.semanticLabel,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: onTap,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(18),
                child: Image.asset(
                  item.assetPath,
                  key: ValueKey(item.assetPath),
                  fit: BoxFit.cover,
                  width: double.infinity,
                  height: double.infinity,
                  filterQuality: FilterQuality.high,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _HomeSortChip extends StatelessWidget {
  const _HomeSortChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    const accent = _HomeScreenState._homeAccent;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Container(
          height: 34,
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 11),
          decoration: BoxDecoration(
            color: selected ? accent.withAlpha(24) : Colors.white,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: selected ? accent : AppColors.line,
              width: selected ? 1.4 : 1,
            ),
          ),
          child: Text(
            label,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: selected ? accent : AppColors.ink,
                  fontWeight: FontWeight.w800,
                ),
          ),
        ),
      ),
    );
  }
}

class _HomeRefreshProgress extends StatelessWidget {
  const _HomeRefreshProgress();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label:
          '\u062c\u0627\u0631\u064a \u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0639\u0631\u0648\u0636',
      child: const Padding(
        padding: EdgeInsets.only(bottom: 8),
        child: LinearProgressIndicator(
          key: ValueKey('home-refresh-progress'),
          minHeight: 2,
        ),
      ),
    );
  }
}

class _HomeStateMessage extends StatelessWidget {
  const _HomeStateMessage({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 118,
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
        ],
      ),
    );
  }
}

enum _BannerAction { discover, nearby, favorites, share, suggestStore }

class _BannerItem {
  const _BannerItem({
    required this.assetPath,
    required this.semanticLabel,
    required this.action,
  });

  final String assetPath;
  final String semanticLabel;
  final _BannerAction action;
}

const _imageBanners = [
  _BannerItem(
    assetPath: 'assets/banners/banner_discover.png',
    semanticLabel:
        '\u0627\u0643\u062a\u0634\u0641 \u0623\u0641\u0636\u0644 \u0627\u0644\u0639\u0631\u0648\u0636 \u0648\u0627\u0644\u062a\u062e\u0641\u064a\u0636\u0627\u062a',
    action: _BannerAction.discover,
  ),
  _BannerItem(
    assetPath: 'assets/banners/banner_nearby.png',
    semanticLabel:
        '\u0639\u0631\u0648\u0636 \u0644\u0641\u062a\u0631\u0629 \u0645\u062d\u062f\u0648\u062f\u0629',
    action: _BannerAction.nearby,
  ),
  _BannerItem(
    assetPath: 'assets/banners/banner_favorites.png',
    semanticLabel:
        '\u0627\u062d\u0641\u0638 \u0639\u0631\u0648\u0636\u0643 \u0648\u0645\u062a\u0627\u062c\u0631\u0643 \u0627\u0644\u0645\u0641\u0636\u0644\u0629',
    action: _BannerAction.favorites,
  ),
  _BannerItem(
    assetPath: 'assets/banners/banner_share.png',
    semanticLabel:
        '\u0634\u0627\u0631\u0643 \u0627\u0644\u0639\u0631\u0648\u0636 \u0645\u0639 \u0623\u0635\u062f\u0642\u0627\u0626\u0643 \u0648\u0623\u062d\u0628\u0627\u0628\u0643',
    action: _BannerAction.share,
  ),
  _BannerItem(
    assetPath: 'assets/banners/banner_suggest_store.png',
    semanticLabel:
        '\u0627\u0642\u062a\u0631\u062d \u0645\u062a\u062c\u0631\u0627\u064b \u062c\u062f\u064a\u062f\u0627\u064b',
    action: _BannerAction.suggestStore,
  ),
];
