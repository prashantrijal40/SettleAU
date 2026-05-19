import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';
import 'package:settleau_mobile/models/user_model.dart';
import 'package:settleau_mobile/utils/api_endpoints.dart';

class AuthTokens {
  const AuthTokens({required this.access, required this.refresh});
  final String access;
  final String refresh;
}

class AuthRepository {
  AuthRepository({required Dio dio, required TokenStorage storage})
      : _dio = dio,
        _storage = storage;

  final Dio _dio;
  final TokenStorage _storage;

  Future<({AuthTokens tokens, AppUser user})> login({
    required String email,
    required String password,
  }) async {
    try {
      final tokenRes = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.tokenObtain,
        data: {'email': email, 'password': password},
        options: Options(extra: {'skipAuth': true}),
      );

      final status = tokenRes.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(tokenRes, fallback: 'Invalid email or password.');
      }

      final access = tokenRes.data?['access'] as String?;
      final refresh = tokenRes.data?['refresh'] as String?;
      if (access == null || refresh == null) {
        throw ApiException(message: 'Server returned an unexpected response.');
      }

      await _storage.save(access: access, refresh: refresh);
      final user = await fetchProfile();
      return (tokens: AuthTokens(access: access, refresh: refresh), user: user);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<AppUser> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
  }) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.register,
        data: {
          'email': email,
          'password': password,
          'first_name': firstName,
          'last_name': lastName,
          'display_name': '$firstName $lastName'.trim().isEmpty
              ? email.split('@').first
              : '$firstName $lastName'.trim(),
        },
        options: Options(extra: {'skipAuth': true}),
      );

      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(res, fallback: 'Could not create your account.');
      }

      // Backend returns the user but no token; perform an immediate login.
      final loginResult = await login(email: email, password: password);
      return loginResult.user;
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// PUT /api/profile/. Backend echoes only `{status, is_contact_email_verified}`,
  /// so we re-fetch the full profile afterwards to get all fields back.
  Future<AppUser> updateProfile({
    String? firstName,
    String? lastName,
    String? displayName,
    String? location,
    String? phoneNumber,
    String? contactEmail,
    String? companyName,
    bool? showEmail,
    bool? showPhone,
  }) async {
    try {
      final body = <String, dynamic>{};
      void put(String key, Object? value) {
        if (value == null) return;
        body[key] = value;
      }

      put('first_name', firstName);
      put('last_name', lastName);
      put('display_name', displayName);
      put('location', location);
      put('phone_number', phoneNumber);
      put('contact_email', contactEmail);
      put('company_name', companyName);
      put('show_email', showEmail);
      put('show_phone', showPhone);

      final res = await _dio.put<Map<String, dynamic>>(
        ApiEndpoints.profile,
        data: body,
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(res, fallback: 'Could not update your profile.');
      }
      return await fetchProfile();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Exchanges a Google or Facebook OAuth access token for a SettleAU
  /// JWT pair. Backend creates the user on first sign-in (auto-verified)
  /// and reuses the existing one on subsequent sign-ins matched by email.
  Future<({AuthTokens tokens, AppUser user})> socialLogin({
    required String provider, // 'google' | 'facebook'
    required String accessToken,
  }) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.socialLogin,
        data: {'provider': provider, 'access_token': accessToken},
        options: Options(extra: {'skipAuth': true}),
      );

      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(res, fallback: 'Social sign-in failed.');
      }

      final access = res.data?['access'] as String?;
      final refresh = res.data?['refresh'] as String?;
      if (access == null || refresh == null) {
        throw ApiException(message: 'Server returned an unexpected response.');
      }

      await _storage.save(access: access, refresh: refresh);
      final user = await fetchProfile();
      return (tokens: AuthTokens(access: access, refresh: refresh), user: user);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<AppUser> fetchProfile() async {
    try {
      final res = await _dio.get<Map<String, dynamic>>(ApiEndpoints.profile);
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data == null) {
        throw _fromResponse(res, fallback: 'Could not load your profile.');
      }
      return AppUser.fromJson(res.data!);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<String> requestPasswordReset(String email) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.passwordReset,
        data: {'email': email},
        options: Options(extra: {'skipAuth': true}),
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(res, fallback: 'Could not send reset link.');
      }
      return (res.data?['message'] as String?) ??
          'If an account exists with this email, a password reset link has been sent.';
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<String> confirmPasswordReset({
    required String uidb64,
    required String token,
    required String newPassword,
  }) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.passwordResetConfirm,
        data: {'uidb64': uidb64, 'token': token, 'new_password': newPassword},
        options: Options(extra: {'skipAuth': true}),
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw _fromResponse(res, fallback: 'Reset link is invalid or expired.');
      }
      return (res.data?['message'] as String?) ?? 'Password updated.';
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<void> logout() async {
    await _storage.clear();
  }

  Future<bool> hasStoredSession() async {
    final access = await _storage.readAccess();
    return access != null && access.isNotEmpty;
  }

  ApiException _fromResponse(Response<dynamic> res, {required String fallback}) {
    final data = res.data;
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
        message: (detail ?? _firstFieldError(fieldErrors) ?? fallback).toString(),
        statusCode: res.statusCode,
        fieldErrors: fieldErrors,
      );
    }
    return ApiException(message: fallback, statusCode: res.statusCode);
  }

  String? _firstFieldError(Map<String, List<String>> errors) {
    if (errors.isEmpty) return null;
    final first = errors.entries.first;
    return first.value.isNotEmpty ? first.value.first : null;
  }
}
