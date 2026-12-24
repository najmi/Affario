import 'package:flutter/material.dart';
import '../../core/utils/arabic_count.dart';

class SearchResultTotal extends StatelessWidget {
  const SearchResultTotal(
      {super.key, required this.count, required this.stores});

  final int count;
  final bool stores;

  @override
  Widget build(BuildContext context) => Text(
        stores
            ? SearchArabicCountFormatter.stores(count)
            : SearchArabicCountFormatter.offers(count),
        textDirection: TextDirection.rtl,
        style: Theme.of(context).textTheme.labelLarge,
      );
}

class SearchArabicCountFormatter {
  const SearchArabicCountFormatter._();

  static String offers(int count) => arabicCount(count, offerCountForms);
  static String stores(int count) => arabicCount(count, storeCountForms);
}

class SearchQueryResultSummary extends StatelessWidget {
  const SearchQueryResultSummary({
    super.key,
    required this.offers,
    required this.stores,
  });

  final int offers;
  final int stores;

  @override
  Widget build(BuildContext context) => Text(
        '${SearchArabicCountFormatter.offers(offers)} • '
        '${SearchArabicCountFormatter.stores(stores)}',
        textDirection: TextDirection.rtl,
        style: Theme.of(context).textTheme.labelLarge,
      );
}
