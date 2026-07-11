import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/constants/app_strings.dart';
import '../../core/models/category_display_config.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/storage/home_category_store.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/category_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/home_deal_card.dart';
import '../../core/widgets/smart_chip.dart';
import '../deals/deal_details_sheet.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _api = PublicApiService();
  final _refreshThrottle = RefreshThrottle();
  final _categoryStore = createHomeCategoryStore();
  final _categoryScrollController = ScrollController();
  final _cityState = SelectedCityState.instance;

  bool _loading = true;
  String? _error;
  String? _selectedCategoryKey;
  List<MockCategory> _categories = const [];
  List<MockDeal> _offers = const [];
  List<MockDeal> _homeOffers = const [];
  List<_BannerItem> _banners = _educationalBanners;

  @override
  void initState() {
    super.initState();
    _cityState.restore();
    _restoreCategoryAndLoadHome();
  }

  @override
  void dispose() {
    _categoryScrollController.dispose();
    _api.close();
    super.dispose();
  }

  Future<void> _loadHome() async {
    await _loadHomeData(resetSelection: true);
  }

  Future<void> _restoreCategoryAndLoadHome() async {
    final savedCategoryKey = await _categoryStore.readSelectedCategoryKey();
    await _loadHomeData(resetSelection: true);
    if (!mounted || savedCategoryKey == null) return;

    _HomeCategoryItem? restoredCategory;
    for (final category in _buildHomeCategoryItems(_categories)) {
      if (category.key == savedCategoryKey) {
        restoredCategory = category;
        break;
      }
    }

    if (restoredCategory == null) {
      await _categoryStore.clearSelectedCategoryKey();
      return;
    }
    await _selectCategory(restoredCategory, persist: false);
  }

  Future<void> _refreshHome() async {
    if (_selectedCategoryKey == null) {
      await _loadHomeData(resetSelection: false);
      return;
    }
    _HomeCategoryItem? selectedCategory;
    for (final category in _buildHomeCategoryItems(_categories)) {
      if (category.key == _selectedCategoryKey) {
        selectedCategory = category;
        break;
      }
    }
    if (selectedCategory == null) {
      await _loadHomeData(resetSelection: false);
      return;
    }
    await _selectCategory(selectedCategory);
  }

  Future<void> _loadHomeData({required bool resetSelection}) async {
    setState(() {
      _loading = true;
      _error = null;
      if (resetSelection) _selectedCategoryKey = null;
    });
    try {
      final response = await _api.fetchHome();
      final offersResponse = await _api.fetchOffers();
      final home = response.data;
      final homeOffers =
          offersResponse.data.items.map(offerToMock).toList(growable: false);
      if (!mounted) return;
      setState(() {
        _categories = home.categories
            .asMap()
            .entries
            .map((entry) => categoryToMock(entry.value, entry.key))
            .toList(growable: false);
        _offers = homeOffers;
        _homeOffers = homeOffers;
        _banners = _bannersFromHero(home.hero);
        _loading = false;
      });
    } catch (_) {
      await _loadHomeFallback(resetSelection: resetSelection);
    }
  }

  Future<void> _loadHomeFallback({required bool resetSelection}) async {
    try {
      final categoriesResponse = await _api.fetchCategories();
      final offersResponse = await _api.fetchOffers();
      if (!mounted) return;
      setState(() {
        _categories = categoriesResponse.data
            .asMap()
            .entries
            .map((entry) => categoryToMock(entry.value, entry.key))
            .toList(growable: false);
        _offers =
            offersResponse.data.items.map(offerToMock).toList(growable: false);
        _homeOffers = _offers;
        if (resetSelection) _selectedCategoryKey = null;
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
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
      if (_homeOffers.isNotEmpty) {
        _offers = _homeOffers;
        _loading = false;
      } else {
        _loading = true;
      }
    });
    _scrollCategoriesToStart();
    if (_homeOffers.isNotEmpty) return;
    try {
      final response = await _api.fetchOffers();
      if (!mounted) return;
      setState(() {
        _offers = response.data.items.map(offerToMock).toList(growable: false);
        _homeOffers = _offers;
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

  Future<void> _pickHomeCity() async {
    final city = await showModalBottomSheet<String>(
      context: context,
      isDismissible: true,
      enableDrag: true,
      builder: (context) => _HomeCityPickerSheet(selectedCity: _cityState.city),
    );
    if (!mounted || city == null) return;
    _cityState.setCity(city);
  }

  Future<void> _selectCategory(
    _HomeCategoryItem category, {
    bool persist = true,
  }) async {
    if (persist) {
      await _categoryStore.writeSelectedCategoryKey(category.key);
    }
    setState(() {
      _selectedCategoryKey = category.key;
      _loading = category.backendCategoryId != null;
      if (category.backendCategoryId == null) _offers = const [];
      _error = null;
    });
    final backendCategoryId = category.backendCategoryId;
    if (backendCategoryId == null) return;
    try {
      final response = await _api.fetchOffers(categoryId: backendCategoryId);
      if (!mounted) return;
      setState(() {
        _offers = response.data.items.map(offerToMock).toList(growable: false);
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

  void _showFilterPlaceholder() {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
            '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u0641\u0644\u0627\u062a\u0631 \u0641\u064a \u0627\u0644\u0645\u0631\u062d\u0644\u0629 \u0627\u0644\u0642\u0627\u062f\u0645\u0629'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final categoryItems = _buildHomeCategoryItems(_categories);

    return RefreshIndicator(
      onRefresh: () => _refreshThrottle.run(_refreshHome),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(18, 16, 18, 26),
        children: [
          AnimatedBuilder(
            animation: _cityState,
            builder: (context, _) => _HomeHeader(
              city: _cityState.city,
              onCityTap: _pickHomeCity,
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: Text(
                  '\u0645\u0627\u0630\u0627 \u062a\u0631\u064a\u062f \u0627\u0644\u0622\u0646\u061f',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        color: AppColors.blueDark,
                        fontWeight: FontWeight.w900,
                        height: 1.1,
                      ),
                ),
              ),
              Flexible(
                child: TextButton(
                  onPressed: _selectAllCategories,
                  child: const Text(
                    '\u0639\u0631\u0636 \u0643\u0644 \u0627\u0644\u0641\u0626\u0627\u062a',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 112,
            child: Directionality(
              textDirection: TextDirection.rtl,
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final visibleCards = constraints.maxWidth < 380 ? 4.05 : 4.45;
                  final cardWidth = ((constraints.maxWidth - 32) / visibleCards)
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
          const SizedBox(height: 18),
          _CampaignBannerCarousel(items: _banners),
          const SizedBox(height: 16),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                SmartChip(
                    label: '\u0642\u0631\u064a\u0628 \u0645\u0646\u0643',
                    selected: true,
                    onTap: _showFilterPlaceholder),
                const SizedBox(width: 8),
                SmartChip(
                    label:
                        '\u062c\u062f\u064a\u062f \u0627\u0644\u064a\u0648\u0645',
                    onTap: _showFilterPlaceholder),
                const SizedBox(width: 8),
                SmartChip(
                    label:
                        '\u0627\u0644\u0623\u0643\u062b\u0631 \u0634\u064a\u0648\u0639\u0627\u064b',
                    onTap: _showFilterPlaceholder),
                const SizedBox(width: 8),
                SmartChip(
                    label:
                        '\u064a\u0646\u062a\u0647\u064a \u0627\u0644\u064a\u0648\u0645',
                    onTap: _showFilterPlaceholder),
              ],
            ),
          ),
          const SizedBox(height: 20),
          const AppSectionHeader(
            title:
                '\u0639\u0631\u0648\u0636 \u0645\u0645\u064a\u0632\u0629 \u0644\u0643',
            actionLabel: '\u0639\u0631\u0636 \u0627\u0644\u0643\u0644',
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
          else if (_offers.isEmpty)
            EmptyState(
              title: _selectedCategoryKey == null
                  ? 'لا توجد عروض حالياً'
                  : 'لا توجد عروض مطابقة حالياً',
              message: _selectedCategoryKey == null
                  ? 'جرّب تحديث الصفحة أو العودة لاحقاً.'
                  : 'جرّب إزالة الفلاتر أو عرض كل العروض',
              icon: Icons.local_offer_outlined,
              actionLabel:
                  _selectedCategoryKey == null ? 'إعادة المحاولة' : 'عرض الكل',
              onAction: _selectedCategoryKey == null
                  ? _loadHome
                  : _selectAllCategories,
            )
          else
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: SizedBox(
                width: 342,
                height: 226,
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
                        width: 166,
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
              ),
            ),
        ],
      ),
    );
  }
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
  List<MockCategory> backendCategories,
) {
  return [
    for (final config in affarioCategoryVisuals)
      _HomeCategoryItem(
        key: config.key,
        backendCategoryId: config.key == 'all'
            ? null
            : _findBackendCategoryId(config, backendCategories),
        category: MockCategory(
          name: config.label,
          icon: config.key,
          colorValue: config.iconColor.toARGB32(),
        ),
      ),
  ];
}

String? _findBackendCategoryId(
  CategoryDisplayConfig config,
  List<MockCategory> backendCategories,
) {
  for (final category in backendCategories) {
    final normalizedName = normalizeCategoryText(category.name);
    final normalizedIcon = normalizeCategoryText(category.icon);
    for (final alias in [config.label, config.key, ...config.aliases]) {
      final normalizedAlias = normalizeCategoryText(alias);
      if (normalizedAlias.isEmpty) continue;
      if (normalizedName.contains(normalizedAlias) ||
          normalizedAlias.contains(normalizedName) ||
          normalizedIcon.contains(normalizedAlias)) {
        return category.id;
      }
    }
  }
  return null;
}

class _HomeHeader extends StatelessWidget {
  const _HomeHeader({
    required this.city,
    required this.onCityTap,
  });

  final String city;
  final VoidCallback onCityTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 88,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned(
            left: 0,
            child: _SoftIconButton(
              icon: Icons.notifications_none_rounded,
              tooltip: '\u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a',
              onPressed: () {},
            ),
          ),
          Positioned(
            right: 0,
            child: _SoftIconButton(
              icon: Icons.search_rounded,
              tooltip: '\u0627\u0644\u0628\u062d\u062b',
              onPressed: () =>
                  Navigator.of(context).pushNamed(AppRoutes.search),
            ),
          ),
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                AppStrings.appName,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: AppColors.blue,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0,
                    ),
              ),
              const SizedBox(height: 2),
              InkWell(
                borderRadius: BorderRadius.circular(999),
                onTap: onCityTap,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: AppColors.line),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.place_outlined,
                        color: AppColors.muted,
                        size: 17,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        city,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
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
            color: AppColors.blue.withAlpha(18),
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.blue.withAlpha(22)),
          ),
          child: Icon(icon, color: AppColors.blue, size: 23),
        ),
      ),
    );
  }
}

class _HomeCityPickerSheet extends StatelessWidget {
  const _HomeCityPickerSheet({required this.selectedCity});

  final String selectedCity;

  @override
  Widget build(BuildContext context) {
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
          for (final city in SelectedCityState.pilotCities)
            ListTile(
              leading: const Icon(Icons.location_city_outlined),
              title: Text(city),
              selected: selectedCity == city,
              onTap: () => Navigator.of(context).pop(city),
            ),
        ],
      ),
    );
  }
}

class _CampaignBannerCarousel extends StatefulWidget {
  const _CampaignBannerCarousel({required this.items});

  final List<_BannerItem> items;

  @override
  State<_CampaignBannerCarousel> createState() =>
      _CampaignBannerCarouselState();
}

class _CampaignBannerCarouselState extends State<_CampaignBannerCarousel> {
  final _controller = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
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
        SizedBox(
          height: 196,
          child: Directionality(
            textDirection: TextDirection.rtl,
            child: PageView.builder(
              controller: _controller,
              itemCount: widget.items.length,
              onPageChanged: (value) => setState(() => _page = value),
              itemBuilder: (context, index) =>
                  _CampaignBanner(item: widget.items[index]),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            for (var index = 0; index < widget.items.length; index++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                width: index == _page ? 18 : 7,
                height: 7,
                margin: const EdgeInsets.symmetric(horizontal: 3),
                decoration: BoxDecoration(
                  color: index == _page
                      ? AppColors.blue
                      : AppColors.blue.withAlpha(46),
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
  const _CampaignBanner({required this.item});

  final _BannerItem item;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(26),
        gradient: const LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [
            Color(0xFF0B3B91),
            Color(0xFF155EEF),
            Color(0xFF4F8DFF),
          ],
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.blue.withAlpha(46),
            blurRadius: 24,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            left: 0,
            top: 10,
            bottom: 10,
            child: Container(
              width: 104,
              decoration: BoxDecoration(
                color: Colors.white.withAlpha(34),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: Colors.white.withAlpha(42)),
              ),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  Container(
                    width: 66,
                    height: 66,
                    decoration: BoxDecoration(
                      color: Colors.white.withAlpha(210),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Icon(
                      Icons.local_offer_rounded,
                      color: AppColors.red,
                      size: 38,
                    ),
                  ),
                  Positioned(
                    top: 18,
                    right: 12,
                    child: Container(
                      width: 28,
                      height: 28,
                      decoration: const BoxDecoration(
                        color: AppColors.gold,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.percent_rounded,
                        size: 16,
                        color: AppColors.blueDark,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            right: -34,
            top: -42,
            child: Container(
              width: 128,
              height: 128,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withAlpha(20),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(left: 116),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppColors.gold,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    item.badge,
                    style: const TextStyle(
                      color: AppColors.blueDark,
                      fontWeight: FontWeight.w900,
                      fontSize: 12,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  item.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w900,
                        height: 1.25,
                      ),
                ),
                const SizedBox(height: 5),
                Text(
                  item.subtitle,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Colors.white.withAlpha(226),
                        fontWeight: FontWeight.w700,
                        height: 1.25,
                      ),
                ),
                const SizedBox(height: 8),
                FilledButton(
                  onPressed: () {},
                  style: FilledButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.blue,
                    minimumSize: const Size(112, 34),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                  ),
                  child: Text(
                    item.actionLabel,
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ),
              ],
            ),
          ),
        ],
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

class _BannerItem {
  const _BannerItem({
    required this.badge,
    required this.title,
    required this.subtitle,
    required this.actionLabel,
  });

  final String badge;
  final String title;
  final String subtitle;
  final String actionLabel;
}

List<_BannerItem> _bannersFromHero(Map<String, Object?>? _) {
  return _educationalBanners;
}

const _educationalBanners = [
  _BannerItem(
    badge: 'دليل سريع',
    title: 'اكتشف العروض القريبة منك',
    subtitle: 'تابع أفضل عروض المتاجر والمقاهي والخدمات في مكان واحد.',
    actionLabel: 'ابدأ التصفح',
  ),
  _BannerItem(
    badge: 'اختصر وقتك',
    title: 'اختر الفئة التي تهمك',
    subtitle: 'مقاهي، مطاعم، تسوق، صحة، جمال وأكثر... اختصر وقت البحث.',
    actionLabel: 'استكشف الفئات',
  ),
  _BannerItem(
    badge: 'مفيد لاحقاً',
    title: 'احفظ وشارك عروضك',
    subtitle: 'احفظ العروض المفضلة وشاركها مع أصدقائك بسهولة.',
    actionLabel: 'جرّب المفضلة',
  ),
];
