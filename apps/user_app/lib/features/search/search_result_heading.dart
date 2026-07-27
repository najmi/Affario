import 'package:flutter/material.dart';

class SearchResultHeading extends StatelessWidget {
  const SearchResultHeading(
      {super.key, required this.label, required this.count});
  final String label;
  final int count;
  @override
  Widget build(BuildContext context) => Text(
        '$label · $count',
        textDirection: TextDirection.rtl,
        style: Theme.of(context)
            .textTheme
            .titleMedium
            ?.copyWith(fontWeight: FontWeight.w900),
      );
}

class SearchResultLabels {
  static const offers = 'العروض';
  static const stores = 'المتاجر';
}
