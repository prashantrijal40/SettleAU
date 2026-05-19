import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/models/chat_model.dart';

class ChatRepository {
  ChatRepository({required Dio dio}) : _dio = dio;
  final Dio _dio;

  Future<List<ChatSummary>> fetchMyChats() async {
    try {
      final res = await _dio.get<dynamic>('/chat/my-chats/');
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load your conversations.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => ChatSummary.fromJson(Map<String, dynamic>.from(m)))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Returns the message history for a room, oldest first. Empty list when
  /// the chat hasn't started yet (backend returns []).
  Future<List<ChatMessage>> fetchHistory(String roomName) async {
    try {
      final res = await _dio.get<dynamic>('/chat/$roomName/history/');
      final status = res.statusCode ?? 0;
      if (status == 403) {
        throw ApiException(
          message: 'You do not have permission to view this conversation.',
          statusCode: status,
        );
      }
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load chat history.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => ChatMessage.fromJson(Map<String, dynamic>.from(m)))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }
}
