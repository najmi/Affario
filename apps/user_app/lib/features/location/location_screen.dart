import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/public_api_models.dart' show PublicArea, PublicCity;
import '../../core/state/selected_city_state.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/utils/arabic_count.dart';

class LocationScreen extends StatefulWidget {
  const LocationScreen({super.key});

  @override
  State<LocationScreen> createState() => _LocationScreenState();
}

class _LocationScreenState extends State<LocationScreen> {
  final _locationState = SelectedCityState.instance;
  bool _loading = true;
  bool _showZeroCountCities = false;
  bool _showZeroCountAreas = false;

  @override
  void initState() {
    super.initState();
    _initialize();
  }

  Future<void> _initialize() async {
    await _locationState.restore();
    try {
      await _locationState.loadCatalog();
    } catch (_) {}
    if (!mounted) return;
    setState(() => _loading = false);
  }

  PublicCity? _selectedCity() {
    final cityId = _locationState.cityId;
    if (cityId == null) return null;
    for (final city in _locationState.cities) {
      if (city.id == cityId) return city;
    }
    return null;
  }

  void _selectCity(PublicCity city) {
    _locationState.setCity(city.name, id: city.id);
  }

  void _selectArea(PublicArea area) {
    _locationState.setArea(
      area.name,
      id: area.id,
      parentCityId: _locationState.cityId,
    );
  }

  List<PublicCity> _visibleCities() {
    final selectedCityId = _locationState.cityId;
    return _visibleByAvailability(
      _locationState.cities,
      (city) => city.activeOffersCount,
      (city) => city.id == selectedCityId,
      _showZeroCountCities,
    );
  }

  List<PublicCity> _hiddenCities() => _hiddenByAvailability(
        _locationState.cities,
        (city) => city.activeOffersCount,
        (city) => city.id == _locationState.cityId,
      );

  List<PublicArea> _visibleAreas(List<PublicArea> areas) =>
      _visibleByAvailability(
        areas,
        (area) => area.activeOffersCount,
        (area) => area.id == _locationState.areaId,
        _showZeroCountAreas,
      );

  List<PublicArea> _hiddenAreas(List<PublicArea> areas) =>
      _hiddenByAvailability(
        areas,
        (area) => area.activeOffersCount,
        (area) => area.id == _locationState.areaId,
      );

  String _availabilityLabel(int count) =>
      count == 0 ? 'لا توجد عروض حالياً' : arabicCount(count, offerCountForms);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('اختر مدينتك')),
      body: AnimatedBuilder(
        animation: _locationState,
        builder: (context, _) {
          final selectedCity = _selectedCity();
          final areas = selectedCity?.areas ?? const <PublicArea>[];
          final visibleCities = _visibleCities();
          final hiddenCities = _hiddenCities();
          final visibleAreas = _visibleAreas(areas);
          final hiddenAreas = _hiddenAreas(areas);

          return ListView(
            padding: const EdgeInsets.all(18),
            children: [
              const AppSectionHeader(title: 'اختر مدينتك'),
              const SizedBox(height: 8),
              const Text(
                'اختر المدينة أولاً ثم المنطقة الأقرب لك. تحديد الموقع عبر GPS سيتم تفعيله لاحقاً.',
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                        content: Text('سيتم تفعيل هذه الميزة لاحقاً')),
                  );
                },
                icon: const Icon(Icons.my_location),
                label: const Text('تحديد الموقع سيتوفر لاحقاً'),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  const Expanded(child: Divider()),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Text(
                      'أو اختر يدوياً',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.muted,
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                  ),
                  const Expanded(child: Divider()),
                ],
              ),
              const SizedBox(height: 16),
              Text(
                'المدينة',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 8),
              if (_loading && _locationState.cities.isEmpty)
                const Center(child: CircularProgressIndicator())
              else
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final city in visibleCities)
                      ChoiceChip(
                        label: Text(
                            '${city.name} — ${_availabilityLabel(city.activeOffersCount)}'),
                        selected: _locationState.cityId == city.id,
                        onSelected: (_) => _selectCity(city),
                      ),
                    if (hiddenCities.isNotEmpty && !_showZeroCountCities)
                      ActionChip(
                        label: const Text('عرض مدن أخرى'),
                        onPressed: () =>
                            setState(() => _showZeroCountCities = true),
                      ),
                  ],
                ),
              const SizedBox(height: 18),
              Text(
                'المنطقة',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: 8),
              if (selectedCity == null)
                const Text('اختر المدينة أولاً', textAlign: TextAlign.center)
              else if (areas.isEmpty)
                const Text(
                  'لا توجد مناطق متاحة لهذه المدينة حالياً',
                  textAlign: TextAlign.center,
                )
              else
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ChoiceChip(
                      label: _locationChoiceLabel(
                        context,
                        label: 'كل المناطق',
                        count: selectedCity.activeOffersCount,
                      ),
                      selected: _locationState.areaId == null,
                      onSelected: (_) => _locationState.setArea(null),
                    ),
                    for (final area in visibleAreas)
                      ChoiceChip(
                        label: _locationChoiceLabel(
                          context,
                          label: area.name,
                          count: area.activeOffersCount,
                        ),
                        selected: _locationState.areaId == area.id,
                        onSelected: (_) => _selectArea(area),
                      ),
                    if (hiddenAreas.isNotEmpty && !_showZeroCountAreas)
                      ActionChip(
                        label: const Text('عرض مناطق أخرى'),
                        onPressed: () =>
                            setState(() => _showZeroCountAreas = true),
                      ),
                  ],
                ),
              const SizedBox(height: 18),
              FilledButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('متابعة'),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _locationChoiceLabel(
    BuildContext context, {
    required String label,
    required int count,
  }) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label),
        const SizedBox(width: 5),
        Text(
          '$count',
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: AppColors.muted,
                fontWeight: FontWeight.w800,
              ),
        ),
      ],
    );
  }
}

List<T> _visibleByAvailability<T>(
  List<T> items,
  int Function(T item) countOf,
  bool Function(T item) isSelected,
  bool showZeroCount,
) =>
    [
      ...items.where((item) => countOf(item) > 0),
      ...items.where(
        (item) => countOf(item) == 0 && (showZeroCount || isSelected(item)),
      ),
    ];

List<T> _hiddenByAvailability<T>(
  List<T> items,
  int Function(T item) countOf,
  bool Function(T item) isSelected,
) =>
    items.where((item) => countOf(item) == 0 && !isSelected(item)).toList();
