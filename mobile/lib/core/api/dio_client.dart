import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:settleau_mobile/config/env.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/auth_interceptor.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';

/// Build a configured Dio instance pointed at the backend.
///
/// The returned client transparently attaches the JWT, refreshes once on
/// 401, normalises DioExceptions into [ApiException], and logs requests
/// in debug builds only.
Dio buildDioClient({
  required TokenStorage storage,
  void Function()? onAuthFailure,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: Env.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      sendTimeout: const Duration(seconds: 30),
      headers: {
        'Accept': 'application/json',
      },
      validateStatus: (status) => status != null && status < 500,
    ),
  );

  // Plain Dio used only for token refresh + interceptor-driven retries,
  // so the AuthInterceptor itself isn't re-entered.
  final refreshDio = Dio(
    BaseOptions(
      baseUrl: Env.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      headers: {'Accept': 'application/json'},
    ),
  );

  dio.interceptors.add(
    AuthInterceptor(
      storage: storage,
      refreshDio: refreshDio,
      tokenRefreshPath: '/token/refresh/',
      onAuthFailure: onAuthFailure,
    ),
  );

  if (kDebugMode) {
    dio.interceptors.add(LogInterceptor(
      requestBody: true,
      responseBody: true,
      requestHeader: false,
      responseHeader: false,
      logPrint: (line) => debugPrint(line.toString()),
    ));
  }

  return dio;
}

/// Convert a DioException into our domain-level [ApiException]. Repositories
/// call this in their catch blocks so UI never touches Dio types.
ApiException mapDioError(DioException err) {
  final response = err.response;
  final status = response?.statusCode;

  if (err.type == DioExceptionType.connectionTimeout ||
      err.type == DioExceptionType.sendTimeout ||
      err.type == DioExceptionType.receiveTimeout) {
    return ApiException(message: 'The network is slow. Please try again.');
  }
  if (err.type == DioExceptionType.connectionError) {
    return ApiException(
      message:
          "Can't reach the server. Check your internet connection and try again.",
    );
  }

  final data = response?.data;
  if (data is Map<String, dynamic>) {
    final detail = data['detail'] ?? data['error'] ?? data['message'];
    final fieldErrors = <String, List<String>>{};
    data.forEach((key, value) {
      if (value is List) {
        fieldErrors[key] = value.map((v) => v.toString()).toList();
      } else if (value is String && key != 'detail' && key != 'error' && key != 'message') {
        fieldErrors[key] = [value];
      }
    });
    return ApiException(
      message: (detail ?? _firstFieldError(fieldErrors) ?? 'Something went wrong.').toString(),
      statusCode: status,
      fieldErrors: fieldErrors,
    );
  }

  return ApiException(
    message: status == null ? 'Something went wrong.' : 'Request failed ($status).',
    statusCode: status,
  );
}

String? _firstFieldError(Map<String, List<String>> errors) {
  if (errors.isEmpty) return null;
  final first = errors.entries.first;
  return first.value.isNotEmpty ? first.value.first : null;
}
