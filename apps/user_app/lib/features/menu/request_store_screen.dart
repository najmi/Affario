import 'package:flutter/material.dart';
import '../../core/api/api_client.dart';
import '../../core/api/public_api_models.dart';
import '../../core/api/public_api_service.dart';

class RequestStoreScreen extends StatefulWidget {
  const RequestStoreScreen({super.key, this.api});
  final PublicApiService? api;
  @override
  State<RequestStoreScreen> createState() => _RequestStoreScreenState();
}

class _RequestStoreScreenState extends State<RequestStoreScreen> {
  late final PublicApiService _api;
  final _form = GlobalKey<FormState>();
  final _store = TextEditingController(),
      _phone = TextEditingController(),
      _whatsapp = TextEditingController(),
      _contact = TextEditingController(),
      _branches = TextEditingController(),
      _address = TextEditingController(),
      _instagram = TextEditingController(),
      _facebook = TextEditingController(),
      _maps = TextEditingController(),
      _notes = TextEditingController(),
      _submitter = TextEditingController(),
      _submitterPhone = TextEditingController();
  List<Category> _categories = [];
  List<PublicCity> _cities = [];
  String? _categoryId, _cityId, _areaId, _error;
  bool _loading = true, _submitting = false, _done = false;
  @override
  void initState() {
    super.initState();
    _api = widget.api ?? PublicApiService();
    _load();
  }

  Future<void> _load() async {
    try {
      final r =
          await Future.wait([_api.fetchCategories(), _api.fetchLocations()]);
      if (mounted)
        setState(() {
          _categories = (r[0] as ApiEnvelope<List<Category>>)
              .data
              .where((x) => x.isActive)
              .toList();
          _cities = (r[1] as ApiEnvelope<PublicLocationCatalog>).data.cities;
          _loading = false;
        });
    } catch (_) {
      if (mounted)
        setState(() => _error = 'تعذر تحميل بيانات النموذج. حاول لاحقاً.');
    }
  }

  PublicCity? get _city =>
      _cities.where((x) => x.id == _cityId).cast<PublicCity?>().firstOrNull;
  bool get _practical => [
        _address,
        _phone,
        _whatsapp,
        _contact,
        _instagram,
        _facebook,
        _maps,
        _notes
      ].any((c) => c.text.trim().isNotEmpty);
  String? _required(String? v) =>
      v == null || v.isEmpty ? 'هذا الحقل مطلوب' : null;
  Future<void> _submit() async {
    if (!(_form.currentState?.validate() ?? false) || !_practical) {
      setState(() =>
          _error = 'يرجى إضافة وسيلة تواصل أو تفاصيل مفيدة واحدة على الأقل.');
      return;
    }
    setState(() {
      _submitting = true;
      _error = null;
    });
    final p = <String, Object?>{
      'storeName': _store.text.trim(),
      'categoryId': _categoryId!,
      'cityId': _cityId!,
      'areaId': _areaId!
    };
    void add(String k, TextEditingController c) {
      if (c.text.trim().isNotEmpty) p[k] = c.text.trim();
    }

    add('phone', _phone);
    add('whatsapp', _whatsapp);
    add('contactPersonName', _contact);
    add('address', _address);
    add('instagramUrl', _instagram);
    add('facebookUrl', _facebook);
    add('googleMapsUrl', _maps);
    add('notes', _notes);
    add('submitterName', _submitter);
    add('submitterPhone', _submitterPhone);
    if (_branches.text.trim().isNotEmpty)
      p['branchCount'] = int.tryParse(_branches.text.trim());
    try {
      await _api.submitStoreSuggestion(p);
      if (mounted) setState(() => _done = true);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = _suggestionErrorMessage(e));
    } catch (_) {
      if (mounted)
        setState(() => _error = 'تعذر الاتصال بالخادم. حاول لاحقاً.');
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  String _suggestionErrorMessage(ApiException error) {
    if (error.statusCode == 429) {
      return 'تم إرسال عدة اقتراحات مؤخراً. يرجى المحاولة لاحقاً.';
    }
    if (error.code == 'NETWORK_ERROR' || error.code == 'TIMEOUT') {
      return 'تعذر الاتصال بالخادم. حاول لاحقاً.';
    }
    if (error.statusCode != 400) return 'تعذر إرسال الاقتراح. حاول لاحقاً.';

    final details = error.details.join(' ').toLowerCase();
    String? mappedDetailMessage;
    if (details.contains('submitterphone')) {
      mappedDetailMessage = 'يرجى إدخال رقم هاتفك بشكل صحيح أو تركه فارغاً.';
    } else if (details.contains('whatsapp')) {
      mappedDetailMessage = 'يرجى إدخال رقم واتساب صحيح.';
    } else if (details.contains('phone')) {
      mappedDetailMessage = 'يرجى إدخال رقم هاتف متجر ليبي صحيح.';
    } else if (details.contains('branchcount')) {
      mappedDetailMessage = 'عدد الفروع يجب أن يكون رقماً صحيحاً أكبر من صفر.';
    } else if (details.contains('facebookurl')) {
      mappedDetailMessage = 'يرجى إدخال رابط Facebook صحيح.';
    } else if (details.contains('instagramurl')) {
      mappedDetailMessage = 'يرجى إدخال رابط Instagram صحيح.';
    } else if (details.contains('googlemapsurl')) {
      mappedDetailMessage = 'يرجى إدخال رابط Google Maps صحيح.';
    } else if (details.contains('storename')) {
      mappedDetailMessage = 'يرجى إدخال اسم متجر صحيح.';
    } else if (details.contains('cityid') ||
        details.contains('areaid') ||
        details.contains('categoryid')) {
      mappedDetailMessage = 'يرجى التحقق من اختيار الفئة والمدينة والمنطقة.';
    }
    if (mappedDetailMessage != null) return mappedDetailMessage;

    final message = error.message.toLowerCase();
    if (message.contains('phone') || message.contains('whatsapp')) {
      return 'يرجى التحقق من رقم الهاتف أو الواتساب.';
    }
    if (message.contains('url') ||
        message.contains('instagram') ||
        message.contains('facebook') ||
        message.contains('maps')) {
      return 'يرجى التحقق من رابط فيسبوك أو إنستغرام أو الخرائط.';
    }
    if (message.contains('branch')) return 'يرجى إدخال عدد فروع صحيح.';
    if (message.contains('store') ||
        message.contains('city') ||
        message.contains('area') ||
        message.contains('category')) {
      return 'يرجى التحقق من اسم المتجر والفئة والمدينة والمنطقة.';
    }
    if (RegExp(r'[\u0600-\u06ff]').hasMatch(error.message) &&
        error.message.length <= 160) {
      return error.message;
    }
    return 'يرجى التحقق من بيانات الاقتراح وإضافة وسيلة تواصل أو تفاصيل مفيدة.';
  }

  @override
  Widget build(BuildContext c) {
    if (_done)
      return Scaffold(
          appBar: AppBar(title: const Text('اقترح متجراً')),
          body: Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.check_circle_outline, size: 56),
            const Text('شكراً لمساعدتنا في إضافة المزيد من المتاجر',
                textAlign: TextAlign.center),
            const Padding(
                padding: EdgeInsets.all(12),
                child: Text('تم استلام اقتراحك وسيقوم فريق أفاريو بمراجعته.',
                    textAlign: TextAlign.center)),
            TextButton(
                onPressed: () => Navigator.pop(c), child: const Text('العودة'))
          ])));
    return Scaffold(
        appBar: AppBar(title: const Text('اقترح متجراً')),
        body: _loading
            ? const Center(child: CircularProgressIndicator())
            : Form(
                key: _form,
                child: ListView(padding: const EdgeInsets.all(16), children: [
                  const Text('بيانات المتجر',
                      style:
                          TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                  _field(_store, 'اسم المتجر *'),
                  _drop(
                      'الفئة *',
                      _categoryId,
                      _categories
                          .map((x) => DropdownMenuItem(
                              value: x.id, child: Text(x.nameAr)))
                          .toList(),
                      (v) => setState(() => _categoryId = v)),
                  _drop(
                      'المدينة *',
                      _cityId,
                      _cities
                          .map((x) => DropdownMenuItem(
                              value: x.id, child: Text(x.name)))
                          .toList(),
                      (v) => setState(() {
                            _cityId = v;
                            _areaId = null;
                          })),
                  _drop(
                      'المنطقة *',
                      _areaId,
                      (_city?.areas ?? [])
                          .map((x) => DropdownMenuItem(
                              value: x.id, child: Text(x.name)))
                          .toList(),
                      (v) => setState(() => _areaId = v)),
                  _field(_phone, 'رقم هاتف المتجر', type: TextInputType.phone),
                  _field(_whatsapp, 'واتساب المتجر', type: TextInputType.phone),
                  _field(_contact, 'اسم الشخص المسؤول'),
                  _field(_branches, 'عدد الفروع', type: TextInputType.number),
                  const Text('معلومات إضافية',
                      style:
                          TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  _field(_address, 'العنوان'),
                  _field(_facebook, 'رابط Facebook', type: TextInputType.url),
                  _field(_instagram, 'رابط Instagram', type: TextInputType.url),
                  _field(_maps, 'رابط Google Maps', type: TextInputType.url),
                  _field(_notes, 'ملاحظة قصيرة', lines: 3),
                  const Text('بياناتك (اختيارية)',
                      style:
                          TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  _field(_submitter, 'اسمك'),
                  _field(_submitterPhone, 'رقم هاتفك',
                      type: TextInputType.phone),
                  if (_error != null)
                    Padding(
                        padding: const EdgeInsets.all(8),
                        child: Text(_error!,
                            style: const TextStyle(color: Colors.red))),
                  FilledButton(
                      onPressed: _submitting ? null : _submit,
                      child: _submitting
                          ? const CircularProgressIndicator()
                          : const Text('إرسال الاقتراح'))
                ])));
  }

  Widget _field(TextEditingController x, String l,
          {TextInputType? type, int lines = 1}) =>
      Padding(
          padding: const EdgeInsets.only(top: 10),
          child: TextFormField(
              controller: x,
              keyboardType: type,
              maxLines: lines,
              validator: l.endsWith('*')
                  ? (v) =>
                      v == null || v.trim().isEmpty ? 'هذا الحقل مطلوب' : null
                  : null,
              decoration: InputDecoration(
                  labelText: l, border: const OutlineInputBorder())));
  Widget _drop(String l, String? v, List<DropdownMenuItem<String>> items,
          ValueChanged<String?> changed) =>
      Padding(
          padding: const EdgeInsets.only(top: 10),
          child: DropdownButtonFormField<String>(
              value: v,
              isExpanded: true,
              items: items,
              onChanged: changed,
              validator: (_) => _required(v),
              decoration: InputDecoration(
                  labelText: l, border: const OutlineInputBorder())));
}

extension<T> on Iterable<T> {
  T? get firstOrNull => isEmpty ? null : first;
}
