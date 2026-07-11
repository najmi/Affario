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

  String _selectedCity = _cities.first;
  String _selectedArea = _tripoliAreas.first;
  String _selectedCategory = _suggestStoreCategories.first;
  bool _submitted = false;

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
      _selectedArea =
          (_selectedCity == _tripoli ? _tripoliAreas : _otherCityAreas).first;
    });
  }

  void _submit() {
    setState(() => _submitted = true);
  }

  void _resetForm() {
    setState(() {
      _submitted = false;
      _storeNameController.clear();
      _notesController.clear();
      _selectedCity = _cities.first;
      _selectedArea = _tripoliAreas.first;
      _selectedCategory = _suggestStoreCategories.first;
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
            ),
            _DropdownField(
              label: 'المدينة *',
              value: _selectedCity,
              items: _cities,
              onChanged: _onCityChanged,
            ),
            _DropdownField(
              label: 'المنطقة *',
              value: _selectedArea,
              items: _availableAreas,
              onChanged: (value) {
                if (value == null) return;
                setState(() => _selectedArea = value);
              },
            ),
            _DropdownField(
              label: 'الفئة *',
              value: _selectedCategory,
              items: _suggestStoreCategories,
              onChanged: (value) {
                if (value == null) return;
                setState(() => _selectedCategory = value);
              },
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
  });

  final String label;
  final String value;
  final List<String> items;
  final ValueChanged<String?> onChanged;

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
  });

  final TextEditingController controller;
  final String label;
  final String? hint;
  final int maxLines;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: controller,
        maxLines: maxLines,
        decoration: InputDecoration(
          labelText: label,
          hintText: hint,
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
