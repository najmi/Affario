import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_service.dart';
import '../../core/api/public_browsing_adapters.dart';
import '../../core/models/category_display_config.dart';
import '../../core/models/search_intent.dart';
import '../../core/mock_data/mock_models.dart';
import '../../core/utils/pilot_area_filter.dart';
import '../../core/utils/refresh_throttle.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/favorite_action_button.dart';
import '../../core/widgets/filter_pill.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../../core/widgets/smart_chip.dart';
import 'store_details_screen.dart';

class StoresListScreen extends StatefulWidget {
  const StoresListScreen({super.key});

  @override
  State<StoresListScreen> createState() => _StoresListScreenState();
}

class _StoresListScreenState extends State<StoresListScreen> {
  final _api = PublicApiService();
  final _refreshThrottle = RefreshThrottle();
  final _searchController = TextEditingController();

  Timer? _searchDebounce;
  bool _loading = true;
  String? _error;
  String? _categoryId;
  String? _categoryLabel;
  String? _areaLabel;
  List<CategoryFilterOption> _categoryOptions = const [];
  List<MockStore> _stores = const [];

  @override
  void initState() {
    super.initState();
    _loadStores();
  }

  @override
  void dispose() {
    _searchDebounce?.cancel();
    _searchController.dispose();
    _api.close();
    super.dispose();
  }

  Future<void> _loadStores() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await _ensureCategoryOptions();
      final searchIntent = SearchIntent.parse(_activeSearchText ?? '');
      final categoryOption = _categoryId == null
          ? _categoryOptionFor(searchIntent.categoryConfig)
          : null;
      final effectiveCategoryId = _categoryId ?? categoryOption?.categoryId;
      final effectiveCategoryLabel = _categoryLabel ?? categoryOption?.label;
      final categoryMapped =
          searchIntent.categoryConfig == null || categoryOption != null;
      final response = await _api.fetchStores(
        q: searchIntent.hasStructuredSearch && categoryMapped
            ? searchIntent.searchText
            : _activeSearchText,
        categoryId: effectiveCategoryId,
      );
      if (!mounted) return;
      setState(() {
        _stores = response.data.items
            .map(storeSummaryToMock)
            .where((store) => _areaLabel == null
                ? true
                : matchesPilotArea(store.area, _areaLabel!) ||
                    matchesPilotArea(store.address, _areaLabel!))
            .map((store) => effectiveCategoryLabel == null
                ? store
                : _storeWithCategoryLabel(store, effectiveCategoryLabel))
            .toList(growable: false);
        _loading = false;
      });
    } catch (_) {
      await _loadStoresFromHomeFallback();
    }
  }

  Future<void> _loadStoresFromHomeFallback() async {
    if (_activeSearchText != null ||
        _categoryId != null ||
        _areaLabel != null) {
      if (!mounted) return;
      setState(() {
        _error = 'تعذر تحميل المتاجر حالياً';
        _loading = false;
      });
      return;
    }

    try {
      final response = await _api.fetchHome();
      if (!mounted) return;
      setState(() {
        _stores = response.data.stores
            .map(storeSummaryToMock)
            .toList(growable: false);
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'تعذر تحميل المتاجر حالياً';
        _loading = false;
      });
    }
  }

  String? get _activeSearchText {
    final text = _searchController.text.trim();
    return text.length >= 2 ? text : null;
  }

  bool get _hasActiveSearch => _activeSearchText != null;
  bool get _hasActiveFilters => _categoryId != null || _areaLabel != null;
  bool get _hasActiveQueryIntent =>
      SearchIntent.parse(_activeSearchText ?? '').hasStructuredSearch;

  void _onSearchChanged(String value) {
    _searchDebounce?.cancel();
    _searchDebounce = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      _loadStores();
    });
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
          title: 'اختر فئة المتجر',
          options: options,
          selectedCategoryId: _categoryId,
          selectedCategoryLabel: _categoryLabel,
          onSelect: (category) {
            Navigator.of(context).pop();
            setState(() {
              _categoryId = category.categoryId;
              _categoryLabel = category.label;
            });
            _loadStores();
          },
          onClear: () {
            Navigator.of(context).pop();
            setState(() {
              _categoryId = null;
              _categoryLabel = null;
            });
            _loadStores();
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
          _loadStores();
        },
        onClear: () {
          Navigator.of(context).pop();
          setState(() => _areaLabel = null);
          _loadStores();
        },
      ),
    );
  }

  void _clearSearch() {
    _searchController.clear();
    _loadStores();
  }

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _categoryId = null;
      _categoryLabel = null;
      _areaLabel = null;
    });
    _loadStores();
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

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: () => _refreshThrottle.run(_loadStores),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
        children: [
          const AppSectionHeader(title: 'المتاجر'),
          const SizedBox(height: 12),
          TextField(
            controller: _searchController,
            textInputAction: TextInputAction.search,
            onChanged: _onSearchChanged,
            onSubmitted: (_) => _loadStores(),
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
              border:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
            ),
          ),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                SmartChip(label: 'قريب منك', onTap: _showDeferredFilter),
                const SizedBox(width: 8),
                SmartChip(label: 'لديه عروض', onTap: _showDeferredFilter),
                const SizedBox(width: 8),
                SmartChip(label: 'مميز', onTap: _showDeferredFilter),
                const SizedBox(width: 8),
                SmartChip(label: 'الأكثر متابعة', onTap: _showDeferredFilter),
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
            const _StoreStateMessage(message: 'جاري تحميل المتاجر...')
          else if (_error != null)
            _StoreStateMessage(message: _error!, onRetry: _loadStores)
          else if (_stores.isEmpty)
            EmptyState(
              title: _hasActiveSearch || _hasActiveFilters
                  ? _emptyFilteredTitle()
                  : 'لا توجد متاجر حالياً',
              message: _hasActiveSearch || _hasActiveFilters
                  ? 'جرّب تغيير كلمة البحث أو إزالة الفلاتر'
                  : 'تابع لاحقاً، سنعرض المتاجر المتاحة هنا.',
              icon: Icons.storefront_outlined,
              actionLabel:
                  _hasActiveSearch || _hasActiveFilters || _hasActiveQueryIntent
                      ? 'إزالة الفلاتر'
                      : 'اقتراح متجر',
              onAction: _hasActiveSearch ||
                      _hasActiveFilters ||
                      _hasActiveQueryIntent
                  ? _clearFilters
                  : () =>
                      Navigator.of(context).pushNamed(AppRoutes.requestStore),
            )
          else
            ..._stores.map(
              (store) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: _StoreListCard(
                  store: store,
                  activeDealsCount: store.activeOfferCount,
                  onOpen: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (context) => StoreDetailsScreen(store: store),
                      ),
                    );
                  },
                ),
              ),
            ),
        ],
      ),
    );
  }

  String _emptyFilteredTitle() {
    final intent = SearchIntent.parse(_activeSearchText ?? '');
    final label =
        _categoryLabel ?? _categoryOptionFor(intent.categoryConfig)?.label;
    if (label != null) return 'لا توجد نتائج ضمن فئة $label حالياً';
    if (_areaLabel != null) return 'لا توجد متاجر في $_areaLabel حالياً';
    return 'لا توجد متاجر مطابقة حالياً';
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

class _StoreListCard extends StatelessWidget {
  const _StoreListCard({
    required this.store,
    required this.activeDealsCount,
    required this.onOpen,
  });

  final MockStore store;
  final int activeDealsCount;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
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
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: AppColors.blue.withAlpha(18),
                    backgroundImage: store.logoImageUrl == null
                        ? null
                        : NetworkImage(store.logoImageUrl!),
                    child: store.logoImageUrl == null
                        ? Text(
                            store.name.isEmpty
                                ? '?'
                                : store.name.substring(0, 1),
                            style: const TextStyle(
                              color: AppColors.blue,
                              fontWeight: FontWeight.w900,
                            ),
                          )
                        : null,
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

class _StoreStateMessage extends StatelessWidget {
  const _StoreStateMessage({required this.message, this.onRetry});

  final String message;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 160,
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
  if (count == 1) return 'عرض واحد';
  return '$count عروض';
}
