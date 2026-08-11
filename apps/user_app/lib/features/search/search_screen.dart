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
import '../../core/state/selected_city_state.dart';
import '../../core/utils/pilot_area_filter.dart';
import '../../core/widgets/category_card.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/scroll_to_top_button.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/store_card.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';
import 'search_result_heading.dart';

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

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _locationState = SelectedCityState.instance;
  final _api = PublicApiService();
  final _searchController = TextEditingController();
  final _searchFocusNode = FocusNode();
  final _offersScrollController = ScrollController();
  final _storesScrollController = ScrollController();
  final _offersPagination = PaginationState<MockDeal>(idOf: (deal) => deal.id);
  final _storesPagination =
      PaginationState<MockStore>(idOf: (store) => store.id);

  Timer? _debounce;
  String? _error;
  String _query = '';
  int _selectedResultTab = 0;
  bool _showScrollToTop = false;
  List<MockCategory> _categories = const [];
  List<CategoryFilterOption> _categoryOptions = const [];

  @override
  void initState() {
    super.initState();
    _offersScrollController.addListener(_onOffersScroll);
    _storesScrollController.addListener(_onStoresScroll);
    _loadCategories();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchFocusNode.dispose();
    _offersScrollController.dispose();
    _storesScrollController.dispose();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  static const _prefetchThreshold = 600.0;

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

  void _startSearch(String value) {
    final query = value.trim();
    _offersPagination.reset();
    _storesPagination.reset();
    final activeController = _selectedResultTab == 0
        ? _offersScrollController
        : _storesScrollController;
    if (activeController.hasClients) activeController.jumpTo(0);
    setState(() {
      _query = query;
      _error = null;
    });
    if (!UnifiedSearchQuery.parse(query).isMeaningful) return;
    _loadOffers(query);
    _loadStores(query);
  }

  Future<void> _loadOffers(String value, {bool nextPage = false}) async {
    final generation = _offersPagination.generation;
    if (!_offersPagination.begin(
        requestGeneration: generation, initial: !nextPage)) return;
    if (mounted) setState(() {});
    final unifiedQuery = UnifiedSearchQuery.parse(value);
    final intent = unifiedQuery.intent;
    final categoryOption = _categoryOptionFor(intent.categoryConfig);
    final request = UnifiedSearchRequestBuilder.build(unifiedQuery,
        categoryIntentMapped:
            intent.categoryConfig == null || categoryOption != null,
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
          cityId: request.cityId,
          areaId: request.areaId,
          minDiscount: request.minDiscount,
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
      if (mounted) setState(() {});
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
    final intent = unifiedQuery.intent;
    final categoryOption = _categoryOptionFor(intent.categoryConfig);
    final request = UnifiedSearchRequestBuilder.build(unifiedQuery,
        categoryIntentMapped:
            intent.categoryConfig == null || categoryOption != null,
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
          cityId: request.cityId,
          areaId: request.areaId,
          hasOfferMinDiscount: request.minDiscount,
          page: nextPage ? _storesPagination.page + 1 : 1,
          limit: _storesPagination.limit);
      final label = categoryOption?.label;
      final effectiveArea = unifiedQuery.area;
      final items = unifiedQuery.cityQuery
          .filterStores(response.data.items
              .map(storeSummaryToMock)
              .map((store) =>
                  label == null ? store : _storeWithCategoryLabel(store, label))
              .toList(growable: false))
          .where((store) =>
              effectiveArea == null ||
              matchesPilotArea(store.area, effectiveArea) ||
              matchesPilotArea(store.address, effectiveArea))
          .toList(growable: false);
      _storesPagination.complete(
          requestGeneration: generation,
          responsePage: response.data.pagination.page,
          responseTotal: response.data.pagination.total,
          responseItems: items);
      if (mounted) setState(() {});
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

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _startSearch(value);
    });
  }

  void _clearSearch() {
    _searchController.clear();
    _startSearch('');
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

  @override
  Widget build(BuildContext context) {
    final hasQuery = _isMeaningfulSearch(_query.trim()) ||
        (UnifiedSearchQuery.parse(_query).cityQuery.city != null &&
            _query.trim().isNotEmpty);

    return Scaffold(
      appBar: AppBar(title: const Text('البحث')),
      body: DefaultTabController(
        length: 2,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 18, 18, 10),
              child: TextField(
                controller: _searchController,
                focusNode: _searchFocusNode,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onChanged: _onSearchChanged,
                onSubmitted: _startSearch,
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
              animation: _locationState,
              builder: (context, _) => SearchLocationContextBanner(
                location: SearchLocationContext.fromState(_locationState),
              ),
            ),
            if (!hasQuery)
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(18, 8, 18, 96),
                  children: [
                    _PreSearch(
                      categories: _categories,
                      onSuggestionTap: (value) {
                        _searchController.text = value;
                        _startSearch(value);
                      },
                      onCategoryTap: (category) {
                        _searchController.text = category.name;
                        _startSearch(category.name);
                      },
                    ),
                  ],
                ),
              )
            else ...[
              Material(
                color: Colors.white,
                child: TabBar(
                  onTap: (index) {
                    setState(() => _selectedResultTab = index);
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
              Expanded(
                child: Stack(
                  children: [
                    _SearchResultTabs(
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
      ),
    );
  }
}

class SearchLocationContextBanner extends StatelessWidget {
  const SearchLocationContextBanner({super.key, required this.location});

  final SearchLocationContext location;

  @override
  Widget build(BuildContext context) {
    final label = location.label;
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

MockStore _storeWithCategoryLabel(MockStore store, String label) {
  return MockStore(
    id: store.id,
    name: store.name,
    category: label,
    area: store.area,
    branches: store.branches,
    hasActiveDeals: store.hasActiveDeals,
    logoImageUrl: store.logoImageUrl,
    coverImageUrl: store.coverImageUrl,
    activeOfferCount: store.activeOfferCount,
    phone: store.phone,
    whatsapp: store.whatsapp,
    address: store.address,
    latitude: store.latitude,
    longitude: store.longitude,
    shareUrl: store.shareUrl,
  );
}

class _PreSearch extends StatelessWidget {
  const _PreSearch({
    required this.categories,
    required this.onSuggestionTap,
    required this.onCategoryTap,
  });

  final List<MockCategory> categories;
  final ValueChanged<String> onSuggestionTap;
  final ValueChanged<MockCategory> onCategoryTap;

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
        const SizedBox(height: 18),
        _SuggestionSection(
          title: 'اقتراحات بحث',
          items: const ['مطاعم', 'صيدلية', 'قهوة'],
          onSuggestionTap: onSuggestionTap,
        ),
        const SizedBox(height: 18),
        if (categories.isNotEmpty) ...[
          Text(
            'فئات مقترحة',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.blueDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 130,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (context, index) {
                final category = categories[index];
                return SizedBox(
                  width: 122,
                  child: CategoryCard(
                    category: category,
                    onTap: () => onCategoryTap(category),
                  ),
                );
              },
            ),
          ),
        ],
      ],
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
  });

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
    return TabBarView(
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
          emptyMessage: 'لا توجد عروض مطابقة',
          itemBuilder: (context, deal) => DealCard(
            deal: deal,
            onTap: () =>
                showPublicDealDetailsSheet(context, deal.id, initialDeal: deal),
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
          emptyMessage: 'لا توجد متاجر مطابقة',
          itemBuilder: (context, store) => StoreCard(
            store: store,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (context) => StoreDetailsScreen(store: store),
              ),
            ),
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
  final Widget Function(BuildContext context, T item) itemBuilder;

  @override
  Widget build(BuildContext context) {
    if (initialLoading)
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
