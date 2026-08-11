import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_models.dart'
    show Category, PublicArea, PublicCity, PublicLocationCatalog;
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/models/category_display_config.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/storage/home_category_store.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/category_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/home_deal_card.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/widgets/store_logo_avatar.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    this.onOpenOffers,
    this.onOpenOffersTab,
    this.onOpenFavoritesTab,
    this.onOpenStoresTab,
    this.publicApiService,
    this.initialBannerPage = 0,
  });

  final void Function({
    String? categoryId,
    String? categoryLabel,
    String? sort,
    bool? createdToday,
    bool? endingToday,
    bool? categoryWasSpecified,
  })? onOpenOffers;
  final VoidCallback? onOpenOffersTab;
  final VoidCallback? onOpenFavoritesTab;
  final VoidCallback? onOpenStoresTab;
  final PublicApiService? publicApiService;
  final int initialBannerPage;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  static const _contentInset = 18.0;
  static const _homeAccent = Color(0xFF0F766E);
  late final PublicApiService _api;
  late final bool _ownsApi;
  final _refreshThrottle = RefreshThrottle();
  final HomeCategoryStore _categoryStore = createHomeCategoryStore();
  final _categoryScrollController = ScrollController();
  final _cityState = SelectedCityState.instance;

  bool _loading = true;
  String? _error;
  String? _selectedCategoryKey;
  String _sort = 'latest';
  List<Category> _backendCategories = const [];
  List<MockDeal> _offers = const [];
  List<MockStore> _homeStores = const [];
  int _offersTotal = 0;
  final List<_BannerItem> _banners = _imageBanners;
  String? _lastLocationRequestKey;
  int _requestGeneration = 0;
  bool _locationScreenOpen = false;
  bool _bannerAssetsPrecached = false;
  bool _notificationSnackBarVisible = false;

  @override
  void initState() {
    super.initState();
    _api = widget.publicApiService ?? PublicApiService();
    _ownsApi = widget.publicApiService == null;
    _cityState.addListener(_onLocationChanged);
    _cityState.restore();
    _cityState.loadCatalog().catchError((_) {});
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
    _cityState.removeListener(_onLocationChanged);
    _categoryScrollController.dispose();
    if (_ownsApi) _api.close();
    super.dispose();
  }

  void _onLocationChanged() {
    if (!mounted) return;
    final key = '${_cityState.cityId ?? ''}|${_cityState.areaId ?? ''}';
    if (key == _lastLocationRequestKey) return;
    _lastLocationRequestKey = key;
    _refreshHome();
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

  Future<void> _loadHomeData({required bool resetSelection}) async {
    final generation = ++_requestGeneration;
    final cityId = _cityState.cityId;
    final areaId = _cityState.areaId;
    final selectedKey = resetSelection ? null : _selectedCategoryKey;
    _lastLocationRequestKey = '${cityId ?? ''}|${areaId ?? ''}';

    setState(() {
      _loading = true;
      _error = null;
      if (resetSelection) _selectedCategoryKey = null;
    });

    try {
      final homeResponse = await _api.fetchHome(cityId: cityId, areaId: areaId);
      if (!mounted || generation != _requestGeneration) return;

      final categories = homeResponse.data.categories;
      String? selectedCategoryId;
      if (selectedKey != null) {
        for (final category in _buildHomeCategoryItems(categories)) {
          if (category.key == selectedKey) {
            selectedCategoryId = category.backendCategoryId;
            break;
          }
        }
      }

      final offersResponse = await _api.fetchOffers(
        categoryId: selectedCategoryId,
        cityId: cityId,
        areaId: areaId,
        sort: _sort,
        page: 1,
      );
      if (!mounted || generation != _requestGeneration) return;

      setState(() {
        _backendCategories = categories;
        _offers = _filterOffersForArea(
          offersResponse.data.items.map(offerToMock),
        );
        _homeStores = homeResponse.data.stores.map(storeSummaryToMock).toList(
              growable: false,
            );
        _offersTotal = offersResponse.data.pagination.total;
        _selectedCategoryKey = selectedCategoryId == null ? null : selectedKey;
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _error =
            '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
      });
    }
  }

  Future<void> _selectAllCategories() async {
    await _categoryStore.clearSelectedCategoryKey();
    setState(() {
      _selectedCategoryKey = null;
      _error = null;
      _loading = true;
    });
    _scrollCategoriesToStart();
    await _reloadHomeOffers();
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
      _loading = category.backendCategoryId != null;
      if (category.backendCategoryId == null) {
        _offers = const [];
        _offersTotal = 0;
      }
      _error = null;
    });
    final backendCategoryId = category.backendCategoryId;
    if (backendCategoryId == null) return;
    try {
      final response = await _api.fetchOffers(
        categoryId: backendCategoryId,
        cityId: cityId,
        areaId: areaId,
        sort: _sort,
        page: 1,
      );
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _offers = _filterOffersForArea(response.data.items.map(offerToMock));
        _offersTotal = response.data.pagination.total;
        _loading = false;
      });
    } on ApiException {
      if (!mounted) return;
      setState(() {
        _error =
            '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
      });
    }
  }

  Future<void> _reloadHomeOffers() async {
    final generation = ++_requestGeneration;
    final selectedCategory = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    setState(() {
      _loading = true;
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
      });
    } on ApiException {
      if (!mounted || generation != _requestGeneration) return;
      setState(() {
        _error =
            '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062d\u0627\u0648\u0644 \u0644\u0627\u062d\u0642\u0627\u064b';
        _loading = false;
      });
    }
  }

  void _toggleHomeSort(String sort) {
    setState(() => _sort = _sort == sort ? 'latest' : sort);
    _reloadHomeOffers();
  }

  void _showNoNotificationsMessage() {
    if (_notificationSnackBarVisible) return;
    _notificationSnackBarVisible = true;
    ScaffoldMessenger.of(context)
        .showSnackBar(
          const SnackBar(content: Text('لا توجد إشعارات حاليًا')),
        )
        .closed
        .whenComplete(() => _notificationSnackBarVisible = false);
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
    for (final category in _buildHomeCategoryItems(_backendCategories)) {
      if (category.key == key) return category;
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
      sort: _sort,
      createdToday: false,
      endingToday: false,
      categoryWasSpecified: true,
    );
  }

  void _openStores() => widget.onOpenStoresTab?.call();

  String get _offersSectionTitle {
    final selectedCategory = _selectedCategoryKey == null
        ? null
        : _homeCategoryForKey(_selectedCategoryKey!);
    return selectedCategory == null
        ? 'أحدث العروض'
        : 'عروض ${selectedCategory.category.name}';
  }

  int get _offersSectionCount {
    return _offersTotal;
  }

  String get _offersSectionCountLabel {
    return '$_offersSectionCount';
  }

  @override
  Widget build(BuildContext context) {
    final categoryItems = _buildHomeCategoryItems(_backendCategories);
    final homeStores = _homeStores.take(6).toList(growable: false);

    return DecoratedBox(
      decoration: const BoxDecoration(color: Color(0xFFFAFBFA)),
      child: RefreshIndicator(
        onRefresh: () => _refreshThrottle.run(_refreshHome),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding:
              const EdgeInsets.fromLTRB(_contentInset, 12, _contentInset, 26),
          children: [
            AnimatedBuilder(
              animation: _cityState,
              builder: (context, _) => _HomeHeader(
                location: _cityState.locationLabel,
                onLocationTap: _pickHomeLocation,
                onNotificationsTap: _showNoNotificationsMessage,
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: Text(
                    '\u0627\u0633\u062a\u0643\u0634\u0641 \u0627\u0644\u0639\u0631\u0648\u0636',
                    maxLines: 1,
                    softWrap: false,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: AppColors.blueDark,
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          height: 1.1,
                          letterSpacing: -0.1,
                        ),
                  ),
                ),
                TextButton(
                  onPressed: _selectAllCategories,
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
            const SizedBox(height: 7),
            SizedBox(
              height: 102,
              child: Directionality(
                textDirection: TextDirection.rtl,
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final visibleCards =
                        constraints.maxWidth < 380 ? 4.05 : 4.45;
                    final cardWidth =
                        ((constraints.maxWidth - 32) / visibleCards)
                            .clamp(78.0, 88.0);

                    return ListView.separated(
                      controller: _categoryScrollController,
                      scrollDirection: Axis.horizontal,
                      itemCount: categoryItems.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 10),
                      itemBuilder: (context, index) {
                        final item = categoryItems[index];
                        final isAll = index == 0;
                        return SizedBox(
                          width: cardWidth,
                          child: CategoryCard(
                            category: item.category,
                            compact: true,
                            flat: true,
                            selected: isAll
                                ? _selectedCategoryKey == null
                                : item.key == _selectedCategoryKey,
                            onTap: isAll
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
            const SizedBox(height: 13),
            _CampaignBannerCarousel(
              items: _banners,
              onAction: _handleBannerAction,
              initialPage: widget.initialBannerPage,
            ),
            const SizedBox(height: 13),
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
                  const SizedBox(width: 8),
                  _HomeSortChip(
                      label:
                          '\u0627\u0644\u0623\u0643\u062b\u0631 \u0634\u064a\u0648\u0639\u0627\u064b',
                      selected: _sort == 'popular',
                      onTap: () => _toggleHomeSort('popular')),
                ],
              ),
            ),
            const SizedBox(height: 16),
            AppSectionHeader(
              title: _offersSectionTitle,
              countLabel: _offersSectionCountLabel,
              actionLabel: 'عرض الكل',
              onAction: _openAllOffers,
            ),
            const SizedBox(height: 12),
            if (_loading)
              const _HomeStateMessage(
                message:
                    '\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0648\u0636...',
              )
            else if (_error != null)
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
              LayoutBuilder(
                builder: (context, constraints) {
                  final cardWidth = ((constraints.maxWidth - 10) / 2)
                      .clamp(148.0, 166.0)
                      .toDouble();
                  final cardHeight = HomeDealCard.heightForWidth(
                    context,
                    cardWidth,
                  );

                  return SizedBox(
                    width: constraints.maxWidth,
                    height: cardHeight,
                    child: Directionality(
                      textDirection: TextDirection.rtl,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: EdgeInsets.zero,
                        clipBehavior: Clip.hardEdge,
                        itemCount: _offers.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 10),
                        itemBuilder: (context, index) {
                          final deal = _offers[index];
                          return SizedBox(
                            width: cardWidth,
                            height: cardHeight,
                            child: HomeDealCard(
                              deal: deal,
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
                  );
                },
              ),
            if (!_loading && _error == null && homeStores.isNotEmpty) ...[
              const SizedBox(height: 24),
              AppSectionHeader(
                title: 'اكتشف المتاجر',
                actionLabel: 'عرض الكل',
                onAction: _openStores,
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 180,
                child: Directionality(
                  textDirection: TextDirection.rtl,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: homeStores.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (context, index) => SizedBox(
                      width: 128,
                      child: _HomeStoreCard(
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
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _HomeStoreCard extends StatelessWidget {
  const _HomeStoreCard({required this.store, required this.onTap});

  final MockStore store;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final coverUrl = _preferredStoreImageUrl(
      store.coverCardImageUrl,
      store.coverImageUrl,
    );
    return Material(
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
                            store.category,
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
                          if (store.activeOfferCount > 0) ...[
                            const SizedBox(height: 2),
                            Row(
                              children: [
                                const Icon(
                                  Icons.local_offer_outlined,
                                  size: 13,
                                  color: AppColors.red,
                                ),
                                const SizedBox(width: 3),
                                Text(
                                  '${store.activeOfferCount} عروض',
                                  style: Theme.of(context)
                                      .textTheme
                                      .labelSmall
                                      ?.copyWith(
                                        color: AppColors.red,
                                        fontWeight: FontWeight.w800,
                                      ),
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
            ],
          ),
        ),
      ),
    );
  }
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

List<_HomeCategoryItem> _buildHomeCategoryItems(
  List<Category> backendCategories,
) {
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
    if (backendCategory.activeOffersCount <= 0) continue;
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
  });

  final String location;
  final VoidCallback onLocationTap;
  final VoidCallback onNotificationsTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 46,
      child: Directionality(
        textDirection: TextDirection.ltr,
        child: Row(
          children: [
            _SoftIconButton(
              icon: Icons.notifications_none_rounded,
              tooltip: '\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a',
              onPressed: onNotificationsTap,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Directionality(
                textDirection: TextDirection.rtl,
                child: InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: onLocationTap,
                  child: Container(
                    height: 46,
                    padding: const EdgeInsets.symmetric(horizontal: 11),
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
                          size: 17,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            location,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontWeight: FontWeight.w800),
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
            const SizedBox(width: 8),
            _SoftIconButton(
              icon: Icons.search_rounded,
              tooltip: '\u0627\u0644\u0628\u062d\u062b',
              onPressed: () =>
                  Navigator.of(context).pushNamed(AppRoutes.search),
            ),
          ],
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
          width: 46,
          height: 46,
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.line),
          ),
          child: Icon(icon, color: _HomeScreenState._homeAccent, size: 22),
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
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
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
