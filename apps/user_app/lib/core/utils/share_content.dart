import '../mock_data/mock_models.dart';
import 'arabic_count.dart';

class ShareContent {
  const ShareContent({
    required this.subject,
    required this.text,
    this.publicUrl,
  });

  final String subject;
  final String text;
  final String? publicUrl;
}

ShareContent offerShareContent(MockDeal deal, {String? fallbackUrl}) {
  final lines = <String>['عرض ${deal.title.trim()}'];
  final discount = _clean(deal.discountLabel);
  final store = _clean(deal.storeName);
  if (discount != null && store != null) {
    lines.add('خصم $discount لدى $store');
  } else if (store != null) {
    lines.add('لدى $store');
  } else if (discount != null) {
    lines.add('خصم $discount');
  }

  final branch =
      deal.branchScopedBranchId == null ? null : _clean(deal.offerBranchName);
  final location = _firstNonEmpty([
    deal.offerBranchAddress,
    deal.locationAddress,
    deal.area,
  ]);
  if (branch != null) lines.add('فرع $branch');
  if (location != null) lines.add('في $location');

  final expiry = _clean(deal.endsIn);
  if (expiry != null) lines.add(expiry);
  lines.add('اكتشفه على أفاريو');
  final publicUrl =
      safePublicShareUrl(deal.shareUrl) ?? safePublicShareUrl(fallbackUrl);
  _appendPublicUrl(lines, publicUrl);
  return ShareContent(
    subject: 'عرض من أفاريو',
    text: lines.join('\n'),
    publicUrl: publicUrl,
  );
}

ShareContent storeShareContent(MockStore store, {String? fallbackUrl}) {
  final lines = <String>[store.name.trim()];
  final category = _clean(store.category);
  final location = _firstNonEmpty([store.address, store.area]);
  if (category != null && location != null) {
    lines.add('$category في $location');
  } else if (category != null) {
    lines.add(category);
  } else if (location != null) {
    lines.add('في $location');
  }
  if (store.activeOfferCount > 0)
    lines.add(_activeOffersLabel(store.activeOfferCount));
  lines.add('اكتشف المتجر على أفاريو');
  final publicUrl =
      safePublicShareUrl(store.shareUrl) ?? safePublicShareUrl(fallbackUrl);
  _appendPublicUrl(lines, publicUrl);
  return ShareContent(
    subject: 'متجر على أفاريو',
    text: lines.join('\n'),
    publicUrl: publicUrl,
  );
}

ShareContent appShareContent({String? configuredUrl}) {
  final lines = <String>[
    'أفاريو',
    'اكتشف العروض والمتاجر القريبة منك بسهولة.',
  ];
  final publicUrl = safePublicShareUrl(configuredUrl);
  _appendPublicUrl(lines, publicUrl);
  return ShareContent(
    subject: 'اكتشف أفاريو',
    text: lines.join('\n'),
    publicUrl: publicUrl,
  );
}

String? safePublicShareUrl(String? value) {
  final raw = _clean(value);
  if (raw == null) return null;
  final uri = Uri.tryParse(raw);
  if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) return null;
  final host = uri.host.toLowerCase();
  if (host == 'localhost' ||
      host.endsWith('.localhost') ||
      host == '127.0.0.1' ||
      host == '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      RegExp(r'^172\.(1[6-9]|2\d|3[01])\.').hasMatch(host)) {
    return null;
  }
  return uri.toString();
}

void _appendPublicUrl(List<String> lines, String? link) {
  if (link != null) lines.add(link);
}

String _activeOffersLabel(int count) {
  return 'لديه ${arabicCount(count, offerCountForms)} حالياً';
}

String? _firstNonEmpty(Iterable<String?> values) {
  for (final value in values) {
    final clean = _clean(value);
    if (clean != null) return clean;
  }
  return null;
}

String? _clean(String? value) {
  final clean = value?.trim();
  return clean == null || clean.isEmpty ? null : clean;
}

/// The message a customer sends a store from an offer. It names Affario in
/// Arabic and adds the offer's public link, which WhatsApp shows as a preview
/// card, so the merchant can tell where the customer came from.
String offerWhatsAppMessage(MockDeal deal) {
  final title = deal.title.trim();
  final store = _clean(deal.storeName);
  final lines = <String>[
    store == null
        ? 'مرحباً، رأيت عرض «$title» على أفاريو وأريد الاستفسار عنه.'
        : 'مرحباً، رأيت عرض «$title» لدى $store على أفاريو وأريد الاستفسار عنه.',
  ];
  final publicUrl = safePublicShareUrl(deal.shareUrl);
  if (publicUrl != null) lines.add(publicUrl);
  return lines.join('\n');
}

/// The message a customer sends a store from its page on Affario.
String storeWhatsAppMessage(MockStore store) {
  final lines = <String>[
    'مرحباً، وصلت إلى ${store.name.trim()} عبر أفاريو وأريد الاستفسار عن عروضكم.',
  ];
  final publicUrl = safePublicShareUrl(store.shareUrl);
  if (publicUrl != null) lines.add(publicUrl);
  return lines.join('\n');
}
