import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

import '../mock_data/mock_models.dart';
import '../utils/contact_click_reporter.dart';
import '../utils/share_content.dart';

const _configuredAppShareUrl = String.fromEnvironment('AFFARIO_PUBLIC_APP_URL');

// Offers and stores without their own public link fall back to the app link.
void showShareDealSheet(BuildContext context, MockDeal deal) {
  ContactClickReporter.recordOffer(deal.id, ContactClickReporter.share);
  _share(context, offerShareContent(deal, fallbackUrl: _configuredAppShareUrl));
}

void showShareStoreSheet(BuildContext context, MockStore store) {
  ContactClickReporter.recordStore(store.id, ContactClickReporter.share);
  _share(
    context,
    storeShareContent(store, fallbackUrl: _configuredAppShareUrl),
  );
}

void showShareAffarioSheet(BuildContext context) {
  _share(context, appShareContent(configuredUrl: _configuredAppShareUrl));
}

Future<void> _share(BuildContext context, ShareContent content) async {
  try {
    await Share.share(content.text, subject: content.subject);
  } catch (_) {
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('تعذر فتح المشاركة حالياً')),
    );
  }
}
