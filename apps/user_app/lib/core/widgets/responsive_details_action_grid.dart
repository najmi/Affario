import 'package:flutter/material.dart';

class ResponsiveDetailsActionGrid extends StatelessWidget {
  const ResponsiveDetailsActionGrid({
    super.key,
    required this.children,
  });

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        const spacing = 8.0;
        final textScale = MediaQuery.textScalerOf(context)
            .scale(1)
            .clamp(1.0, 1.2)
            .toDouble();
        final minimumActionWidth = 128 * textScale;
        final threeColumnsWidth = (minimumActionWidth * 3) + (spacing * 2);
        final columns = constraints.maxWidth >= threeColumnsWidth ? 3 : 2;
        final itemWidth =
            (constraints.maxWidth - (spacing * (columns - 1))) / columns;

        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          textDirection: Directionality.of(context),
          children: [
            for (final child in children)
              SizedBox(width: itemWidth, child: child),
          ],
        );
      },
    );
  }
}
