import 'package:settleau_mobile/models/listing_model.dart';

/// One row in the Messages tab — comes back from `GET /api/chat/my-chats/`.
class ChatSummary {
  ChatSummary({
    required this.roomName,
    required this.title,
    required this.lastMessage,
    required this.lastMessageTime,
    this.lastSender,
  });

  final String roomName;
  final String title;
  final String lastMessage;
  final DateTime lastMessageTime;
  final String? lastSender;

  factory ChatSummary.fromJson(Map<String, dynamic> json) {
    DateTime parseTs(dynamic v) {
      if (v is String && v.isNotEmpty) {
        return DateTime.tryParse(v) ?? DateTime.now();
      }
      return DateTime.now();
    }

    return ChatSummary(
      roomName: (json['room_name'] ?? '') as String,
      title: (json['title'] ?? json['room_name'] ?? '') as String,
      lastMessage: (json['last_message'] ?? '') as String,
      lastMessageTime: parseTs(json['last_message_time']),
      lastSender: json['sender'] as String?,
    );
  }
}

/// One message inside a chat. Same shape returned by the history endpoint
/// and pushed over the WebSocket (sans timestamp on socket messages, which
/// the client fills in on receive).
class ChatMessage {
  ChatMessage({
    this.id,
    required this.sender,
    required this.message,
    required this.timestamp,
  });

  /// Unique server-assigned ID (DB primary key). Null only for
  /// optimistically-added messages that haven't been persisted yet.
  final int? id;
  final String sender;
  final String message;
  final DateTime timestamp;

  factory ChatMessage.fromJson(Map<String, dynamic> json) {
    DateTime parseTs(dynamic v) {
      if (v is String && v.isNotEmpty) {
        return DateTime.tryParse(v) ?? DateTime.now();
      }
      return DateTime.now();
    }

    return ChatMessage(
      id: json['id'] as int?,
      sender: (json['sender'] ?? '') as String,
      message: (json['message'] ?? '') as String,
      timestamp: parseTs(json['timestamp']),
    );
  }
}

/// Helper for building the `room_name` Django expects:
/// `{type}_{listing_id_or_slug}_user_{seeker_user_id}`.
String buildRoomName({
  required ListingType type,
  required String listingPathId,
  required int seekerUserId,
}) {
  return '${type.apiValue}_${listingPathId}_user_$seekerUserId';
}
