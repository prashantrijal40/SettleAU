import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/models/notification_model.dart';

class NotificationsRepository {
  NotificationsRepository({required Dio dio}) : _dio = dio;
  final Dio _dio;

  /// `GET /api/notifications/` — backend returns only **unread** rows.
  Future<List<AppNotification>> fetchUnread() async {
    try {
      final res = await _dio.get<dynamic>('/notifications/');
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load notifications.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => AppNotification.fromJson(Map<String, dynamic>.from(m)))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// `POST /api/notifications/<id>/read/` — flips the row's `is_read`.
  Future<void> markRead(int id) async {
    try {
      final res = await _dio.post<dynamic>('/notifications/$id/read/');
      final status = res.statusCode ?? 0;
      if (status >= 400 && status != 404) {
        throw ApiException(
          message: 'Could not mark notification as read.',
          statusCode: status,
        );
      }
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }
}
