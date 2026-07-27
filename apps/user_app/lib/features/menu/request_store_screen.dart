import 'package:flutter/material.dart';

import '../../core/models/category_display_config.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/empty_state.dart';

class RequestStoreScreen extends StatefulWidget {
  const RequestStoreScreen({super.key});

  @override
  State<RequestStoreScreen> createState() => _RequestStoreScreenState();
}

class _RequestStoreScreenState extends State<RequestStoreScreen> {
  final _storeNameController = TextEditingController();
  final _notesController = TextEditingController();

  String? _selectedCity;
  String? _selectedArea;
  String? _selectedCategory;
  bool _submitted = false;
  String? _storeNameError;
  String? _cityError;
  String? _areaError;
  String? _categoryError;

  @override
  void dispose() {
    _storeNameController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  List<String> get _availableAreas =>
      _selectedCity == _tripoli ? _tripoliAreas : _otherCityAreas;

  void _onCityChanged(String? value) {
    if (value == null || value == _selectedCity) return;
    setState(() {
      _selectedCity = value;
      _selectedArea = null;
      _cityError = null;
      _areaError = null;
    });
  }

  void _submit() {
    final storeName = _storeNameController.text.trim();
    setState(() {
      _storeNameError = storeName.isEmpty
          ? '\u064a\u0631\u062c\u0649 \u0625\u062f\u062e\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u062a\u062c\u0631'
          : null;
      _cityError = _selectedCity == null ? 'يرجى اختيار المدينة' : null;
      _areaError = _selectedArea == null ||
              _selectedArea == _tripoliAreas.first ||
              _selectedArea == _otherCityAreas.first
          ? 'يرجى اختيار المنطقة'
          : null;
      _categoryError = _selectedCategory == null ? 'يرجى اختيار الفئة' : null;
      if (_storeNameError == null &&
          _cityError == null &&
          _areaError == null &&
          _categoryError == null) {
        _submitted = true;
      }
    });
  }

  void _resetForm() {
    setState(() {
      _submitted = false;
      _storeNameError = null;
      _cityError = null;
      _areaError = null;
      _categoryError = null;
      _storeNameController.clear();
      _notesController.clear();
      _selectedCity = null;
      _selectedArea = null;
      _selectedCategory = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('اقترح متجر')),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          if (_submitted)
            EmptyState(
              title: 'تم حفظ الاقتراح محلياً',
              message:
                  'سيتم إرسال اقتراحات المتاجر إلى الخادم عند تفعيل هذه الخدمة لاحقاً.',
              icon: Icons.check_circle_outline,
              actionLabel: 'العودة للرئيسية',
              onAction: () => Navigator.of(context).popUntil(
                (route) => route.isFirst,
              ),
              secondaryActionLabel: 'اقتراح متجر آخر',
              onSecondaryAction: _resetForm,
            )
          else ...[
            const AppSectionHeader(title: 'تبي عروض من متجر معين؟'),
            const SizedBox(height: 8),
            const Text(
              'شاركنا اسم المتجر وبعض التفاصيل الأساسية وسنراجع الاقتراح لاحقاً. هذه شاشة تجريبية حالياً.',
            ),
            const SizedBox(height: 16),
            _TextInputField(
              controller: _storeNameController,
              label: 'اسم المتجر *',
              hint: 'مثال: متجر Affario التجريبي',
              errorText: _storeNameError,
              onChanged: (_) {
                if (_storeNameError != null) {
                  setState(() => _storeNameError = null);
                }
              },
            ),
            _DropdownField(
              label: 'المدينة *',
              value: _selectedCity,
              items: _cities,
              onChanged: _onCityChanged,
              errorText: _cityError,
            ),
            _DropdownField(
              label: 'المنطقة *',
              value: _selectedArea,
              items: _availableAreas,
              onChanged: (value) {
                if (value == null) return;
                setState(() {
                  _selectedArea = value;
                  _areaError = null;
                });
              },
              errorText: _areaError,
            ),
            _DropdownField(
              label: 'الفئة *',
              value: _selectedCategory,
              items: _suggestStoreCategories,
              onChanged: (value) {
                if (value == null) return;
                setState(() {
                  _selectedCategory = value;
                  _categoryError = null;
                });
              },
              errorText: _categoryError,
            ),
            _TextInputField(
              controller: _notesController,
              label: 'ملاحظات',
              hint: _selectedArea == 'أخرى'
                  ? 'اكتب المنطقة أو أي تفاصيل تساعدنا'
                  : 'أي تفاصيل إضافية اختيارية',
              maxLines: 4,
            ),
            const SizedBox(height: 8),
            FilledButton(
              // TODO: Connect to backend suggested-store requests in a later sprint.
              onPressed: _submit,
              child: const Text('حفظ الاقتراح كتجربة'),
            ),
          ],
        ],
      ),
    );
  }
}

class _DropdownField extends StatelessWidget {
  const _DropdownField({
    required this.label,
    required this.value,
    required this.items,
    required this.onChanged,
    this.errorText,
  });

  final String label;
  final String? value;
  final List<String> items;
  final ValueChanged<String?> onChanged;
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: DropdownButtonFormField<String>(
        value: value,
        isExpanded: true,
        items: [
          for (final item in items)
            DropdownMenuItem<String>(
              value: item,
              child: Text(
                item,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
        ],
        onChanged: onChanged,
        decoration: InputDecoration(
          labelText: label,
          errorText: errorText,
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
        ),
      ),
    );
  }
}

class _TextInputField extends StatelessWidget {
  const _TextInputField({
    required this.controller,
    required this.label,
    this.hint,
    this.maxLines = 1,
    this.errorText,
    this.onChanged,
  });

  final TextEditingController controller;
  final String label;
  final String? hint;
  final int maxLines;
  final String? errorText;
  final ValueChanged<String>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: controller,
        onChanged: onChanged,
        maxLines: maxLines,
        decoration: InputDecoration(
          labelText: label,
          hintText: hint,
          errorText: errorText,
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
        ),
      ),
    );
  }
}

const _tripoli = 'طرابلس';

const _cities = [
  _tripoli,
  'بنغازي',
  'مصراتة',
  'الزاوية',
  'سبها',
  'زليتن',
  'الخمس',
  'البيضاء',
  'طبرق',
  'درنة',
  'أخرى',
];

const _tripoliAreas = [
  'غير محدد',
  'بن عاشور',
  'حي الأندلس',
  'قرجي',
  'قرقارش',
  'زاوية الدهماني',
  'النوفليين',
  'الظهرة',
  'المدينة القديمة',
  'فشلوم',
  'سوق الجمعة',
  'تاجوراء',
  'عين زارة',
  'صلاح الدين',
  'الهضبة',
  'أبوسليم',
  'السراج',
  'غوط الشعال',
  'جنزور',
  'طريق المطار',
  'أخرى',
];

const _otherCityAreas = [
  'غير محدد',
  'وسط المدينة',
  'منطقة تجارية',
  'أخرى',
];

final _suggestStoreCategories = affarioCategoryVisuals
    .where((category) => category.key != 'all')
    .map((category) => category.label)
    .toList(growable: false);
