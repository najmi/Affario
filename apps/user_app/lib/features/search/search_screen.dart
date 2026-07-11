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
import '../../core/widgets/category_card.dart';
import '../../core/widgets/deal_card.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/store_card.dart';
import '../deals/deal_details_sheet.dart';
import '../stores/store_details_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _api = PublicApiService();
  final _searchController = TextEditingController();

  Timer? _debounce;
  bool _loading = false;
  String? _error;
  String _query = '';
  List<MockDeal> _deals = const [];
  List<MockStore> _stores = const [];
  List<MockCategory> _categories = const [];
  List<CategoryFilterOption> _categoryOptions = const [];

  @override
  void initState() {
    super.initState();
    _loadCategories();
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  Future<void> _loadCategories() async {
    try {
      final response = await _api.fetchCategories();
      if (!mounted) return;
      setState(() {
        _categoryOptions = buildCategoryFilterOptions(response.data);
        _categories = affarioCategoryVisuals
            .skip(1)
            .map(
              (config) => MockCategory(
                name: config.label,
                icon: config.key,
                colorValue: config.iconColor.toARGB32(),
              ),
            )
            .toList(growable: false);
      });
    } catch (_) {
      // Categories are helpful suggestions only; search should still work.
    }
  }

  Future<void> _search(String value) async {
    final query = value.trim();
    final cityQuery = CitySearchQuery.parse(query);
    final searchIntent = SearchIntent.parse(cityQuery.searchText ?? '');
    final categoryOption = _categoryOptionFor(searchIntent.categoryConfig);
    final effectiveCategoryLabel = categoryOption?.label;
    final categoryMapped =
        searchIntent.categoryConfig == null || categoryOption != null;
    setState(() {
      _query = query;
      _error = null;
    });

    if (!_isMeaningfulSearch(cityQuery.searchText ?? '') &&
        cityQuery.city == null &&
        !searchIntent.hasStructuredSearch) {
      setState(() {
        _loading = false;
        _deals = const [];
        _stores = const [];
      });
      return;
    }

    setState(() => _loading = true);
    try {
      final offersResponse = await _api.fetchOffers(
        q: searchIntent.hasStructuredSearch && categoryMapped
            ? searchIntent.searchText
            : cityQuery.searchText,
        categoryId: categoryOption?.categoryId,
        limit: 20,
      );
      final storesResponse = await _api.fetchStores(
        q: searchIntent.hasStructuredSearch && categoryMapped
            ? searchIntent.searchText
            : cityQuery.searchText,
        categoryId: categoryOption?.categoryId,
        limit: 20,
      );
      if (!mounted) return;
      setState(() {
        _deals = searchIntent.filterDealsByDiscount(
          cityQuery
              .filterDeals(
                offersResponse.data.items
                    .map(offerToMock)
                    .toList(growable: false),
              )
              .map((deal) => effectiveCategoryLabel == null
                  ? deal
                  : _dealWithCategoryLabel(deal, effectiveCategoryLabel))
              .toList(growable: false),
        );
        _stores = cityQuery.filterStores(
          storesResponse.data.items
              .map(storeSummaryToMock)
              .map((store) => effectiveCategoryLabel == null
                  ? store
                  : _storeWithCategoryLabel(store, effectiveCategoryLabel))
              .toList(growable: false),
        );
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'تعذر تحميل نتائج البحث حالياً';
        _loading = false;
      });
    }
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _search(value);
    });
  }

  void _clearSearch() {
    _searchController.clear();
    _search('');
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
    final hasQuery = _isMeaningfulSearch(_query.trim());
    final parsedQuery = CitySearchQuery.parse(_query.trim());
    final hasCityOnlyQuery =
        parsedQuery.city != null && _query.trim().isNotEmpty;
    final hasResults = _deals.isNotEmpty || _stores.isNotEmpty;

    return Scaffold(
      appBar: AppBar(title: const Text('البحث')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
        children: [
          TextField(
            controller: _searchController,
            autofocus: false,
            textInputAction: TextInputAction.search,
            onChanged: _onSearchChanged,
            onSubmitted: _search,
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
          const SizedBox(height: 18),
          if (!hasQuery && !hasCityOnlyQuery)
            _PreSearch(
              categories: _categories,
              onSuggestionTap: (value) {
                _searchController.text = value;
                _search(value);
              },
              onCategoryTap: (category) {
                _searchController.text = category.name;
                _search(category.name);
              },
            )
          else if (_loading)
            const _SearchStateMessage(message: 'جاري البحث...')
          else if (_error != null)
            EmptyState(
              title: _error!,
              message: 'تأكد من اتصال التطبيق بالخادم ثم أعد المحاولة.',
              icon: Icons.wifi_off_outlined,
              actionLabel: 'إعادة المحاولة',
              onAction: () => _search(_searchController.text),
            )
          else if (!hasResults)
            EmptyState(
              title: 'لا توجد نتائج مطابقة حالياً',
              message: 'جرّب تغيير كلمة البحث أو إزالة الفلاتر',
              icon: Icons.search_off,
              actionLabel: 'عرض الكل',
              onAction: _clearSearch,
              secondaryActionLabel: 'اقتراح متجر',
              onSecondaryAction: () =>
                  Navigator.of(context).pushNamed(AppRoutes.requestStore),
            )
          else
            _SearchResults(deals: _deals, stores: _stores),
        ],
      ),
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

class _SearchResults extends StatelessWidget {
  const _SearchResults({
    required this.deals,
    required this.stores,
  });

  final List<MockDeal> deals;
  final List<MockStore> stores;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'عروض',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: 10),
        if (deals.isEmpty)
          const _SearchStateMessage(message: 'لا توجد عروض مطابقة')
        else
          for (final deal in deals)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: DealCard(
                deal: deal,
                onTap: () => showPublicDealDetailsSheet(
                  context,
                  deal.id,
                  initialDeal: deal,
                ),
              ),
            ),
        const SizedBox(height: 12),
        Text(
          'متاجر',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: 10),
        if (stores.isEmpty)
          const _SearchStateMessage(message: 'لا توجد متاجر مطابقة')
        else
          for (final store in stores)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: StoreCard(
                store: store,
                onTap: () {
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
