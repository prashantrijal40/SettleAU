import 'dart:io';

import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/models/application_model.dart';
import 'package:settleau_mobile/models/listing_model.dart';

/// Payload for creating a new application. Job vs room is determined by
/// [listingType] and the relevant fields are sent — the others are ignored.
class NewApplicationDraft {
  NewApplicationDraft({
    required this.listingType,
    this.coverLetter,
    this.message,
    this.phone,
    this.contactEmail,
    this.yearsExperience,
    this.availableStart,
    this.resume,
    this.occupation,
    this.monthlyIncome,
    this.moveInDate,
  });

  final ListingType listingType;

  // Job
  final String? coverLetter;
  final String? yearsExperience;
  final DateTime? availableStart;
  final File? resume;

  // Room
  final String? message;
  final String? occupation;
  final String? monthlyIncome;
  final DateTime? moveInDate;

  // Shared
  final String? phone;
  final String? contactEmail;
}

class ApplicationsRepository {
  ApplicationsRepository({required Dio dio}) : _dio = dio;
  final Dio _dio;

  String _path(ListingType type, String idOrSlug, String suffix) {
    final base = type == ListingType.job ? 'jobs' : 'rooms';
    return '/$base/$idOrSlug/$suffix/';
  }

  /// `null` = no application yet. Throws on transport / unexpected errors.
  Future<Application?> fetchMyApplication({
    required ListingType type,
    required String idOrSlug,
  }) async {
    try {
      final res = await _dio.get<dynamic>(_path(type, idOrSlug, 'my-application'));
      final status = res.statusCode ?? 0;
      if (status == 404) return null;
      if (status >= 400 || res.data is! Map) {
        throw ApiException(
          message: 'Could not load your application status.',
          statusCode: status,
        );
      }
      return Application.fromJson(Map<String, dynamic>.from(res.data as Map), type);
    } on DioException catch (e) {
      // 404 from `validateStatus` cap is unlikely (we set <500), but a true
      // network 404 wraps as DioException — treat it as "no application".
      if (e.response?.statusCode == 404) return null;
      throw mapDioError(e);
    }
  }

  Future<void> apply({
    required ListingType type,
    required String idOrSlug,
    required NewApplicationDraft draft,
  }) async {
    try {
      final formMap = <String, dynamic>{
        if (draft.phone != null && draft.phone!.isNotEmpty) 'phone': draft.phone,
        if (draft.contactEmail != null && draft.contactEmail!.isNotEmpty)
          'contact_email': draft.contactEmail,
      };

      if (type == ListingType.job) {
        if (draft.coverLetter != null) formMap['cover_letter'] = draft.coverLetter;
        if (draft.yearsExperience != null && draft.yearsExperience!.isNotEmpty) {
          formMap['years_experience'] = draft.yearsExperience;
        }
        if (draft.availableStart != null) {
          formMap['available_start'] = _isoDate(draft.availableStart!);
        }
        if (draft.resume != null) {
          formMap['resume'] = await MultipartFile.fromFile(
            draft.resume!.path,
            filename: draft.resume!.path.split('/').last,
          );
        }
      } else {
        if (draft.message != null) formMap['message'] = draft.message;
        if (draft.occupation != null && draft.occupation!.isNotEmpty) {
          formMap['occupation'] = draft.occupation;
        }
        if (draft.monthlyIncome != null && draft.monthlyIncome!.isNotEmpty) {
          formMap['monthly_income'] = draft.monthlyIncome;
        }
        if (draft.moveInDate != null) {
          formMap['move_in_date'] = _isoDate(draft.moveInDate!);
        }
      }

      // Resume forces multipart; otherwise plain JSON works too. Use
      // multipart unconditionally for consistency with backend expectations.
      final body = FormData.fromMap(formMap);

      final res = await _dio.post<Map<String, dynamic>>(
        _path(type, idOrSlug, 'apply'),
        data: body,
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        // Backend uses { "detail": "..." } for both 400 (already applied) and similar.
        throw _fromResponse(res, fallback: 'Could not submit your application.');
      }
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Owner-only. Returns all applications received against a listing the
  /// caller owns. 403 from the backend bubbles as ApiException.
  Future<List<Application>> fetchReceived({
    required ListingType type,
    required String idOrSlug,
  }) async {
    try {
      final res = await _dio.get<dynamic>(_path(type, idOrSlug, 'applications'));
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: status == 404
              ? 'Listing not found or you are not the owner.'
              : 'Could not load applications.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => Application.fromJson(Map<String, dynamic>.from(m), type))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<void> updateStatus({
    required int applicationId,
    required ListingType type,
    required ApplicationStatus newStatus,
  }) async {
    if (newStatus == ApplicationStatus.unknown) {
      throw ApiException(message: 'Unknown application status.');
    }
    try {
      final path = type == ListingType.job
          ? '/applications/$applicationId/status/'
          : '/room-applications/$applicationId/status/';
      final res = await _dio.put<dynamic>(
        path,
        data: {'status': newStatus.label}, // backend stores raw string
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw ApiException(
          message: 'Could not update application status.',
          statusCode: status,
        );
      }
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<void> withdraw({
    required ListingType type,
    required String idOrSlug,
  }) async {
    try {
      final res = await _dio.delete<dynamic>(_path(type, idOrSlug, 'my-application'));
      final status = res.statusCode ?? 0;
      if (status == 404) return; // already gone
      if (status >= 400) {
        throw ApiException(
          message: 'Could not withdraw your application.',
          statusCode: status,
        );
      }
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) return;
      throw mapDioError(e);
    }
  }

  String _isoDate(DateTime date) {
    final y = date.year.toString().padLeft(4, '0');
    final m = date.month.toString().padLeft(2, '0');
    final d = date.day.toString().padLeft(2, '0');
    return '$y-$m-$d';
  }

  ApiException _fromResponse(Response<dynamic> res, {required String fallback}) {
    final data = res.data;
    if (data is Map) {
      final detail = data['detail'] ?? data['error'] ?? data['message'];
      if (detail != null) {
        return ApiException(
          message: detail.toString(),
          statusCode: res.statusCode,
        );
      }
    }
    return ApiException(message: fallback, statusCode: res.statusCode);
  }
}
