import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/public_api_service.dart';
import 'package:affario_user_app/core/widgets/offer_impression.dart';
import 'package:affario_user_app/core/widgets/deal_card.dart';
import 'package:affario_user_app/core/mock_data/mock_models.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

Future<void> sample(WidgetTester tester, [int times = 5]) async {
  for (var i = 0; i < times; i++) {
    await tester.pump(const Duration(milliseconds: 250));
  }
}

void main() {
  testWidgets(
      'application scope measures real list cards with omitted status but excludes paused cards',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    Widget page({String? status}) => OfferImpressionScope(
        session: session,
        child: MaterialApp(
            home: Center(
                child: SizedBox(
                    width: 360,
                    child: DealCard(
                        deal: MockDeal(
                      id: status == null ? 'public-list-offer' : 'paused-offer',
                      title: 'عرض',
                      storeName: 'متجر',
                      category: 'مطاعم',
                      area: 'طرابلس',
                      discountLabel: '10%',
                      endsIn: 'غدًا',
                      availabilityNote: '',
                      status: status,
                    ))))));
    await tester.pumpWidget(page());
    await sample(tester);
    expect(calls, ['public-list-offer']);
    await tester.pumpWidget(page(status: 'paused'));
    await sample(tester);
    expect(calls, ['public-list-offer']);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets(
      'duplicate cards share one attempt and a reused widget measures its new offer',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    Widget page(String id) => MaterialApp(
            home: Column(children: [
          OfferImpression(
              offerId: id,
              session: session,
              child: const SizedBox(width: 100, height: 100)),
          OfferImpression(
              offerId: id,
              session: session,
              child: const SizedBox(width: 100, height: 100)),
        ]));
    await tester.pumpWidget(page('a'));
    await sample(tester);
    expect(calls, ['a']);
    await tester.pumpWidget(page('b'));
    await sample(tester);
    expect(calls, ['a', 'b']);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets(
      'an offscreen scroll child is counted only after scrolling stops in view',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    final scroll = ScrollController();
    await tester.pumpWidget(MaterialApp(
        home: SizedBox(
            height: 300,
            child: SingleChildScrollView(
                controller: scroll,
                child: Column(children: [
                  const SizedBox(height: 800),
                  OfferImpression(
                      offerId: 'a',
                      session: session,
                      child: const SizedBox(width: 100, height: 100)),
                  const SizedBox(height: 600),
                ])))));
    await sample(tester);
    expect(calls, isEmpty);
    final motion = scroll.animateTo(700,
        duration: const Duration(seconds: 2), curve: Curves.linear);
    await sample(tester, 7);
    expect(calls, isEmpty);
    await sample(tester, 2);
    await tester.pumpAndSettle();
    await motion;
    await sample(tester);
    expect(calls, ['a']);
    await tester.pumpWidget(const SizedBox());
    scroll.dispose();
  });

  test('API sends only an offer id in the path and no identity or location',
      () async {
    final api = PublicApiService(
        client: ApiClient(httpClient: MockClient((request) async {
      expect(request.method, 'POST');
      expect(request.url.path, '/public/engagement/offers/offer-a/impression');
      expect(request.url.query, isEmpty);
      expect(request.body, '{}');
      expect(request.headers.containsKey('authorization'), isFalse);
      return http.Response('{"success":true,"data":{}}', 200);
    })));
    await api.recordOfferImpression('offer-a');
    api.close();
  });

  test('deduplicates concurrent sends, bounds memory and suppresses failures',
      () async {
    var calls = 0;
    final session = OfferImpressionSession(send: (_) async {
      calls++;
      throw StateError('offline');
    });
    await Future.wait([session.record('same'), session.record('same')]);
    expect(calls, 1);
    for (var i = 0; i < OfferImpressionSession.maxOffers + 1; i++) {
      await session.record('offer-$i');
    }
    expect(calls, OfferImpressionSession.maxOffers);
  });

  testWidgets(
      'requires one full second and does not repeat after rebuild or remount',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    Widget page() => MaterialApp(
        home: Center(
            child: OfferImpression(
                offerId: 'a',
                session: session,
                child: const SizedBox(width: 100, height: 100))));
    await tester.pumpWidget(page());
    await sample(tester, 4);
    expect(calls, isEmpty);
    await sample(tester, 1);
    expect(calls, ['a']);
    await tester.pumpWidget(page());
    await sample(tester);
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(page());
    await sample(tester);
    expect(calls, ['a']);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets(
      'ignores clipped cards and resets dwell after visibility is interrupted',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    Widget page(double top) => MaterialApp(
        home: Center(
            child: SizedBox(
                width: 100,
                height: 100,
                child: Stack(clipBehavior: Clip.hardEdge, children: [
                  Positioned(
                      top: top,
                      width: 100,
                      height: 100,
                      child: OfferImpression(
                          offerId: 'a',
                          session: session,
                          child: const ColoredBox(color: Colors.blue))),
                ]))));
    await tester.pumpWidget(page(60));
    await sample(tester);
    expect(calls, isEmpty);
    await tester.pumpWidget(page(0));
    await sample(tester, 3);
    await tester.pumpWidget(page(60));
    await sample(tester, 1);
    await tester.pumpWidget(page(0));
    await sample(tester, 4);
    expect(calls, isEmpty);
    await sample(tester, 1);
    expect(calls, ['a']);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('ignores inactive IndexedStack tabs and offstage content',
      (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    Widget page(int tab) => MaterialApp(
            home: IndexedStack(index: tab, children: [
          const SizedBox(),
          Center(
              child: OfferImpression(
                  offerId: 'tab',
                  session: session,
                  child: const SizedBox(width: 100, height: 100))),
          Offstage(
              child: OfferImpression(
                  offerId: 'offstage',
                  session: session,
                  child: const SizedBox(width: 100, height: 100))),
        ]));
    await tester.pumpWidget(page(0));
    await sample(tester);
    expect(calls, isEmpty);
    await tester.pumpWidget(page(2));
    await sample(tester);
    expect(calls, isEmpty);
    await tester.pumpWidget(page(1));
    await sample(tester);
    expect(calls, ['tab']);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('ignores a covered route and background app', (tester) async {
    final calls = <String>[];
    final session = OfferImpressionSession(send: (id) async => calls.add(id));
    final navigator = GlobalKey<NavigatorState>();
    await tester.pumpWidget(MaterialApp(
        navigatorKey: navigator,
        home: Scaffold(
            body: Center(
                child: OfferImpression(
                    offerId: 'a',
                    session: session,
                    child: const SizedBox(width: 100, height: 100))))));
    showDialog<void>(
        context: navigator.currentContext!,
        builder: (_) => const AlertDialog(content: Text('Covered')));
    await sample(tester, 8);
    expect(calls, isEmpty);
    navigator.currentState!.pop();
    await tester.pumpAndSettle();
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
    await sample(tester);
    expect(calls, isEmpty);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await sample(tester);
    expect(calls, ['a']);
    await tester.pumpWidget(const SizedBox());
  });
}
