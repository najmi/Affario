import 'api_client.dart';

class UserAlert {
  const UserAlert({
    required this.id,
    required this.type,
    required this.title,
    required this.createdAt,
    required this.read,
    this.body,
    this.entityType,
    this.entityId,
  });

  static const newOfferFromFollowedStore = 'followed_store_new_offer';
  static const favoriteOfferEnding = 'favorite_offer_ending';

  final String id;
  final String type;
  final String title;
  final String? body;
  final String? entityType;
  final String? entityId;
  final DateTime createdAt;
  final bool read;

  bool get opensOffer => entityType == 'offer' && (entityId ?? '').isNotEmpty;

  UserAlert copyWith({bool? read}) => UserAlert(
        id: id,
        type: type,
        title: title,
        body: body,
        entityType: entityType,
        entityId: entityId,
        createdAt: createdAt,
        read: read ?? this.read,
      );

  static UserAlert? fromJson(Object? value) {
    if (value is! Map) return null;
    final id = value['id'];
    final title = value['title'];
    if (id is! String || title is! String) return null;
    return UserAlert(
      id: id,
      type: value['type'] is String ? value['type'] as String : '',
      title: title,
      body: value['body'] is String ? value['body'] as String : null,
      entityType:
          value['entityType'] is String ? value['entityType'] as String : null,
      entityId:
          value['entityId'] is String ? value['entityId'] as String : null,
      createdAt: DateTime.tryParse('${value['createdAt']}') ?? DateTime.now(),
      read: value['read'] == true,
    );
  }
}

class UserAlertsPage {
  const UserAlertsPage({required this.unreadCount, required this.alerts});

  final int unreadCount;
  final List<UserAlert> alerts;
}

class UserAlertsApiService {
  UserAlertsApiService({ApiClient? client}) : _client = client ?? ApiClient();

  final ApiClient _client;

  Future<UserAlertsPage> inbox(String accessToken) async {
    final envelope = await _client.get(
      '/users/me/notifications',
      headers: _headers(accessToken),
      parser: (json) {
        final map = json is Map ? json : const {};
        final alerts = map['alerts'] is List
            ? (map['alerts'] as List)
                .map(UserAlert.fromJson)
                .whereType<UserAlert>()
                .toList(growable: false)
            : const <UserAlert>[];
        return UserAlertsPage(
          unreadCount: _int(map['unreadCount']),
          alerts: alerts,
        );
      },
    );
    return envelope.data;
  }

  Future<int> unreadCount(String accessToken) async {
    final envelope = await _client.get(
      '/users/me/notifications/unread-count',
      headers: _headers(accessToken),
      parser: (json) => _int(json is Map ? json['unreadCount'] : null),
    );
    return envelope.data;
  }

  Future<int> markRead(String accessToken, String alertId) async {
    final envelope = await _client.post(
      '/users/me/notifications/${Uri.encodeComponent(alertId)}/read',
      headers: _headers(accessToken),
      parser: (json) => _int(json is Map ? json['unreadCount'] : null),
    );
    return envelope.data;
  }

  Future<void> markAllRead(String accessToken) async {
    await _client.post(
      '/users/me/notifications/read-all',
      headers: _headers(accessToken),
      parser: (_) => null,
    );
  }

  void close() => _client.close();

  static Map<String, String> _headers(String token) => {
        'Authorization': 'Bearer $token',
      };

  static int _int(Object? value) =>
      value is int ? value : int.tryParse('$value') ?? 0;
}
