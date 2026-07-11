import 'package:affario_user_app/core/api/api_client.dart';
import 'package:affario_user_app/core/api/image_url_helper.dart';
import 'package:affario_user_app/core/api/public_api_models.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  test('image URL helper resolves only safe public URLs', () {
    expect(
      ImageUrlHelper.resolve(
        '/uploads/offer.webp',
        baseUrl: 'http://localhost:3000',
      ),
      'http://localhost:3000/uploads/offer.webp',
    );
    expect(ImageUrlHelper.resolve('https://cdn.example/image.jpg'),
        'https://cdn.example/image.jpg');
    expect(ImageUrlHelper.resolve('C:\\uploads\\secret.jpg'), isNull);
    expect(ImageUrlHelper.resolve(''), isNull);
  });

  test('public models tolerate missing optional fields', () {
    final offer = PublicOffer.fromJson({'id': 'offer-1', 'title': 'Offer'});
    final store = PublicStore.fromJson({'id': 'store-1', 'nameAr': 'Store'});

    expect(offer.imageUrl, isNull);
    expect(offer.popularity, 0);
    expect(store.branches, isEmpty);
    expect(store.offers, isEmpty);
  });

  test('API client parses the Affario envelope and requestId', () async {
    final client = ApiClient(
      httpClient: MockClient(
        (_) async => http.Response(
          '{"success":true,"data":{"id":"offer-1","title":"Offer"},'
          '"requestId":"request-1"}',
          200,
        ),
      ),
    );

    final response = await client.get(
      '/public/offers/offer-1',
      parser: PublicOffer.fromJson,
    );

    expect(response.data.id, 'offer-1');
    expect(response.requestId, 'request-1');
    client.close();
  });
}
