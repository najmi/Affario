import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:affario_user_app/core/models/category_display_config.dart';
import 'package:affario_user_app/core/widgets/category_card.dart';
import 'package:affario_user_app/features/home/home_category_icon.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('every category has a bundled SVG that decodes successfully', () async {
    expect(affarioCategoryVisuals.length, 20);
    for (final visual in affarioCategoryVisuals) {
      final asset = HomeCategoryIcon.assetFor(visual.key);
      expect(asset, endsWith('.svg'));
      final source = await rootBundle.loadString(asset!);
      final picture = await vg.loadPicture(SvgStringLoader(source), null);
      expect(picture.size.isEmpty, isFalse, reason: visual.key);
      picture.picture.dispose();
    }
    expect(HomeCategoryIcon.assetFor('unknown'), isNull);
    expect(HomeCategoryIcon.assetFor('../cafes'), isNull);
  });

  testWidgets('approved SVG is visible by default without covering count',
      (tester) async {
    var taps = 0;
    await tester.pumpWidget(MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          body: Center(
            child: SizedBox(
              width: 82,
              height: 88,
              child: CategoryCard(
                category: const MockCategory(
                  name: 'مقاهي',
                  icon: 'cafes',
                  colorValue: 0xFFEEF3FF,
                  activeOffersCount: 7,
                ),
                compact: true,
                flat: true,
                selected: true,
                onTap: () => taps++,
                iconOverride: const HomeCategoryIcon(
                  categoryKey: 'cafes',
                  fallback: Icon(Icons.local_cafe_outlined),
                ),
              ),
            ),
          ),
        ),
      ),
    ));
    await tester.pumpAndSettle();
    expect(find.byType(SvgPicture), findsOneWidget);
    expect(find.byType(Image), findsNothing);
    expect(find.byIcon(Icons.local_cafe_outlined), findsNothing);
    expect(tester.takeException(), isNull);
    final icon = tester.getRect(find.byKey(
      const ValueKey('home-category-icon-cafes'),
    ));
    final count = tester.getRect(find.byKey(
      const ValueKey('category-count-cafes'),
    ));
    expect(icon.size, const Size(38, 38));
    expect(icon.intersect(count).isEmpty, isTrue);
    expect(find.text('7'), findsOneWidget);
    await tester.tap(find.text('مقاهي'));
    expect(taps, 1);
  });

  testWidgets('unknown category keeps its original fallback', (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: HomeCategoryIcon(
        categoryKey: 'unknown',
        fallback: Icon(Icons.help_outline),
      ),
    ));
    expect(find.byIcon(Icons.help_outline), findsOneWidget);
    expect(find.byType(SvgPicture), findsNothing);
  });
}
