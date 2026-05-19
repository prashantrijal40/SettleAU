/// In-app notification — comes back from `GET /api/notifications/` and is
/// also the shape pushed through the `notification_event` over the
/// notifications WebSocket.
class AppNotification {
  AppNotification({
    required this.id,
    required this.message,
    required this.createdAt,
    this.targetUrl,
  });

  /// Socket-pushed notifications don't carry a stable id yet (the
  /// backend's consumer doesn't include it), so we synthesise a
  /// negative one client-side to keep [id] non-nullable without colliding
  /// with REST-fetched rows.
  final int id;
  final String message;
  final String? targetUrl;
  final DateTime createdAt;

  bool get isSocketSynthetic => id < 0;

  factory AppNotification.fromJson(Map<String, dynamic> json) {
    DateTime parse(dynamic v) {
      if (v is String && v.isNotEmpty) {
        return DateTime.tryParse(v) ?? DateTime.now();
      }
      return DateTime.now();
    }

    return AppNotification(
      id: (json['id'] as int?) ?? -DateTime.now().microsecondsSinceEpoch,
      message: (json['message'] ?? '') as String,
      targetUrl: json['target_url'] as String?,
      createdAt: parse(json['created_at']),
    );
  }

  /// Build an [AppNotification] from a socket envelope where the server
  /// doesn't include an id or created_at.
  factory AppNotification.fromSocket(Map<String, dynamic> json) {
    return AppNotification(
      id: -DateTime.now().microsecondsSinceEpoch,
      message: (json['message'] ?? '') as String,
      targetUrl: json['target_url'] as String?,
      createdAt: DateTime.now(),
    );
  }

  String get timeAgo {
    final diff = DateTime.now().difference(createdAt);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inHours < 1) return '${diff.inMinutes}m ago';
    if (diff.inDays < 1) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return '${(diff.inDays / 7).floor()}w ago';
  }
}
