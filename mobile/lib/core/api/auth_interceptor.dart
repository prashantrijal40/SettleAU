import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';

/// Attaches the JWT access token on every request, and tries to refresh
/// once on 401 before bubbling up. If refresh fails the caller is notified
/// via [onAuthFailure] so the app can boot back to the login screen.
class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required TokenStorage storage,
    required Dio refreshDio,
    required this.tokenRefreshPath,
    this.onAuthFailure,
  })  : _storage = storage,
        _refreshDio = refreshDio;

  final TokenStorage _storage;
  final Dio _refreshDio;
  final String tokenRefreshPath;
  final void Function()? onAuthFailure;

  @override
  Future<void> onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    if (options.extra['skipAuth'] == true) {
      return handler.next(options);
    }
    final token = await _storage.readAccess();
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    final response = err.response;
    final request = err.requestOptions;
    final isUnauthorized = response?.statusCode == 401;
    final alreadyRetried = request.extra['retried'] == true;
    final isRefreshCall = request.path.contains(tokenRefreshPath);

    if (!isUnauthorized || alreadyRetried || isRefreshCall) {
      return handler.next(err);
    }

    final refresh = await _storage.readRefresh();
    if (refresh == null || refresh.isEmpty) {
      await _storage.clear();
      onAuthFailure?.call();
      return handler.next(err);
    }

    try {
      final refreshResponse = await _refreshDio.post<Map<String, dynamic>>(
        tokenRefreshPath,
        data: {'refresh': refresh},
      );
      final newAccess = refreshResponse.data?['access'] as String?;
      if (newAccess == null || newAccess.isEmpty) {
        throw DioException(requestOptions: request, response: refreshResponse);
      }
      await _storage.saveAccess(newAccess);
      request.headers['Authorization'] = 'Bearer $newAccess';
      request.extra['retried'] = true;

      final retried = await _refreshDio.fetch<dynamic>(request);
      return handler.resolve(retried);
    } catch (_) {
      await _storage.clear();
      onAuthFailure?.call();
      return handler.next(err);
    }
  }
}
