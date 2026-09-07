import 'package:flutter/material.dart';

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

  static String offers(int count) =>
      '$count ${count == 1 ? '\u0639\u0631\u0636' : '\u0639\u0631\u0648\u0636'}';
  static String stores(int count) =>
      '$count ${count == 1 ? '\u0645\u062a\u062c\u0631' : '\u0645\u062a\u0627\u062c\u0631'}';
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
