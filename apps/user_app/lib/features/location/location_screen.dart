import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/state/selected_city_state.dart';
import '../../core/widgets/app_section_header.dart';

class LocationScreen extends StatefulWidget {
  const LocationScreen({super.key});

  @override
  State<LocationScreen> createState() => _LocationScreenState();
}

class _LocationScreenState extends State<LocationScreen> {
  String _selectedCity = SelectedCityState.instance.city;
  String? _selectedArea = 'قرقارش';

  static const _areasByCity = {
    'طرابلس': [
      'قرقارش',
      'حي الأندلس',
      'بن عاشور',
      'عين زارة',
      'تاجوراء',
      'سوق الجمعة',
    ],
    'بنغازي': <String>[],
    'مصراتة': <String>[],
    'الزاوية': <String>[],
    'سبها': <String>[],
  };

  List<String> get _areas => _areasByCity[_selectedCity] ?? const [];

  @override
  void initState() {
    super.initState();
    _restoreSelectedCity();
  }

  Future<void> _restoreSelectedCity() async {
    await SelectedCityState.instance.restore();
    if (!mounted) return;
    setState(() {
      _selectedCity = SelectedCityState.instance.city;
      final areas = _areasByCity[_selectedCity] ?? const <String>[];
      _selectedArea = areas.isEmpty ? null : areas.first;
    });
  }

  void _selectCity(String city) {
    setState(() {
      _selectedCity = city;
      final areas = _areasByCity[city] ?? const <String>[];
      _selectedArea = areas.isEmpty ? null : areas.first;
    });
    SelectedCityState.instance.setCity(city);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('اختر مدينتك')),
      body: ListView(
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
                  content: Text('سيتم تفعيل هذه الميزة لاحقاً'),
                ),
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
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final city in SelectedCityState.pilotCities)
                ChoiceChip(
                  label: Text(city),
                  selected: _selectedCity == city,
                  onSelected: (_) => _selectCity(city),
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
          if (_areas.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.line),
              ),
              child: const Text(
                'سيتم إضافة مناطق هذه المدينة قريباً',
                textAlign: TextAlign.center,
              ),
            )
          else
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final area in _areas)
                  ChoiceChip(
                    label: Text(area),
                    selected: _selectedArea == area,
                    onSelected: (_) => setState(() => _selectedArea = area),
                  ),
              ],
            ),
          const SizedBox(height: 18),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('متابعة'),
          ),
        ],
      ),
    );
  }
}
