import 'dart:io';

import 'package:dio/dio.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/utils/api_endpoints.dart';

enum ListingsFilter { all, jobs, rooms }

/// Payload for creating a new listing. Either `salaryRange` + `jobType` +
/// `requirements` (when [type] is [ListingType.job]) or `pricePerWeek` +
/// `roomType` + `amenities` (when [type] is [ListingType.room]) must be
/// provided. Validation is left to the caller — the repository assumes the
/// shape is correct and just maps it onto the multipart body.
class NewListingDraft {
  NewListingDraft({
    required this.type,
    required this.title,
    required this.description,
    required this.location,
    this.coverImage,
    this.galleryImages = const [],
    this.salaryRange,
    this.jobType,
    this.requirements,
    this.pricePerWeek,
    this.roomType,
    this.amenities,
  });

  final ListingType type;
  final String title;
  final String description;
  final String location;
  final File? coverImage;
  final List<File> galleryImages;

  // Job
  final String? salaryRange;
  final String? jobType; // 'FT' | 'PT' | 'CT' | 'CS'
  final String? requirements;

  // Room
  final double? pricePerWeek;
  final String? roomType; // 'ST' | 'SH' | 'PR'
  final String? amenities;
}

class ListingsRepository {
  ListingsRepository({required Dio dio}) : _dio = dio;

  final Dio _dio;

  /// Fetches the unified feed (`/api/listings/`) and filters client-side
  /// when the user picks Jobs or Rooms only. The backend returns the full
  /// dataset in one shot — small enough for now; pagination can be wired
  /// when the dataset grows.
  Future<List<Listing>> fetchListings({
    ListingsFilter filter = ListingsFilter.all,
    String? location,
  }) async {
    try {
      final query = <String, dynamic>{};
      if (location != null && location.trim().isNotEmpty) {
        query['location'] = location.trim();
      }

      final res = await _dio.get<dynamic>(
        ApiEndpoints.listings,
        queryParameters: query.isEmpty ? null : query,
      );

      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load listings. Please try again.',
          statusCode: status,
        );
      }

      final raw = res.data as List;
      final all = raw
          .whereType<Map>()
          .map((m) => Listing.fromJson(Map<String, dynamic>.from(m)))
          .toList();

      return switch (filter) {
        ListingsFilter.all => all,
        ListingsFilter.jobs => all.where((l) => l.isJob).toList(),
        ListingsFilter.rooms => all.where((l) => l.isRoom).toList(),
      };
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<Listing> fetchOne({
    required ListingType type,
    required String idOrSlug,
  }) async {
    try {
      final path = type == ListingType.job
          ? ApiEndpoints.jobDetail(idOrSlug)
          : ApiEndpoints.roomDetail(idOrSlug);
      final res = await _dio.get<Map<String, dynamic>>(path);
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data == null) {
        throw ApiException(
          message: status == 404
              ? 'This listing is no longer available.'
              : 'Could not load this listing.',
          statusCode: status,
        );
      }
      // Single-resource endpoints don't include `type`; inject for parsing.
      final data = Map<String, dynamic>.from(res.data!);
      data['type'] = type.apiValue;
      return Listing.fromJson(data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Creates a job or room listing with optional cover image + gallery.
  /// Backend expects `multipart/form-data` and reads gallery files via
  /// `request.FILES.getlist('images')`.
  Future<Listing> createListing(NewListingDraft draft) async {
    try {
      final formMap = <String, dynamic>{
        'title': draft.title,
        'description': draft.description,
        'location': draft.location,
      };

      if (draft.type == ListingType.job) {
        formMap['salary_range'] = draft.salaryRange ?? '';
        formMap['job_type'] = draft.jobType ?? 'FT';
        formMap['requirements'] = draft.requirements ?? '';
      } else {
        formMap['price_per_week'] = draft.pricePerWeek?.toString() ?? '0';
        formMap['room_type'] = draft.roomType ?? 'PR';
        formMap['amenities'] = draft.amenities ?? '';
      }

      if (draft.coverImage != null) {
        formMap['cover_image'] = await MultipartFile.fromFile(
          draft.coverImage!.path,
          filename: draft.coverImage!.path.split('/').last,
        );
      }

      // Gallery images: every file is appended under the same `images` key
      // — DRF unpacks them via getlist('images').
      if (draft.galleryImages.isNotEmpty) {
        formMap['images'] = [
          for (final f in draft.galleryImages)
            await MultipartFile.fromFile(
              f.path,
              filename: f.path.split('/').last,
            ),
        ];
      }

      final formData = FormData.fromMap(formMap, ListFormat.multiCompatible);

      final path = draft.type == ListingType.job
          ? ApiEndpoints.jobs
          : ApiEndpoints.rooms;

      final res = await _dio.post<Map<String, dynamic>>(
        path,
        data: formData,
      );
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data == null) {
        throw ApiException(
          message: 'Could not publish your listing.',
          statusCode: status,
        );
      }

      final data = Map<String, dynamic>.from(res.data!);
      data['type'] = draft.type.apiValue;
      return Listing.fromJson(data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<List<Listing>> fetchSavedListings() async {
    try {
      final res = await _dio.get<dynamic>(ApiEndpoints.mySaved);
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load your saved listings.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => Listing.fromJson(Map<String, dynamic>.from(m)))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<List<Listing>> fetchMyListings() async {
    try {
      final res = await _dio.get<dynamic>(ApiEndpoints.myListings);
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data is! List) {
        throw ApiException(
          message: 'Could not load your listings.',
          statusCode: status,
        );
      }
      return (res.data as List)
          .whereType<Map>()
          .map((m) => Listing.fromJson(Map<String, dynamic>.from(m)))
          .toList();
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Partial update of a listing. Backend ViewSets are ModelViewSets so
  /// PATCH is supported. Gallery additions are NOT processed by the
  /// backend on update — only text fields + cover_image. Pass
  /// [clearCoverImage] = true to remove the existing cover (sends the
  /// sentinel `null` string the serializer recognises).
  Future<Listing> updateListing({
    required ListingType type,
    required String idOrSlug,
    required NewListingDraft draft,
    bool clearCoverImage = false,
  }) async {
    try {
      final formMap = <String, dynamic>{
        'title': draft.title,
        'description': draft.description,
        'location': draft.location,
      };

      if (type == ListingType.job) {
        formMap['salary_range'] = draft.salaryRange ?? '';
        formMap['job_type'] = draft.jobType ?? 'FT';
        formMap['requirements'] = draft.requirements ?? '';
      } else {
        formMap['price_per_week'] = draft.pricePerWeek?.toString() ?? '0';
        formMap['room_type'] = draft.roomType ?? 'PR';
        formMap['amenities'] = draft.amenities ?? '';
      }

      if (draft.coverImage != null) {
        formMap['cover_image'] = await MultipartFile.fromFile(
          draft.coverImage!.path,
          filename: draft.coverImage!.path.split('/').last,
        );
      } else if (clearCoverImage) {
        formMap['cover_image'] = 'null';
      }

      final body = FormData.fromMap(formMap, ListFormat.multiCompatible);

      final path = type == ListingType.job
          ? ApiEndpoints.jobDetail(idOrSlug)
          : ApiEndpoints.roomDetail(idOrSlug);

      final res = await _dio.patch<Map<String, dynamic>>(path, data: body);
      final status = res.statusCode ?? 0;
      if (status >= 400 || res.data == null) {
        throw ApiException(
          message: 'Could not update your listing.',
          statusCode: status,
        );
      }
      final data = Map<String, dynamic>.from(res.data!);
      data['type'] = type.apiValue;
      return Listing.fromJson(data);
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  Future<void> deleteListing({
    required ListingType type,
    required String idOrSlug,
  }) async {
    try {
      final path = type == ListingType.job
          ? ApiEndpoints.jobDetail(idOrSlug)
          : ApiEndpoints.roomDetail(idOrSlug);
      final res = await _dio.delete<dynamic>(path);
      final status = res.statusCode ?? 0;
      if (status >= 400 && status != 404) {
        throw ApiException(
          message: 'Could not delete this listing.',
          statusCode: status,
        );
      }
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }

  /// Returns the new saved-state.
  Future<bool> toggleSaved(Listing listing) async {
    try {
      final res = await _dio.post<dynamic>(
        ApiEndpoints.toggleSaved(listing.type.apiValue, listing.pathId),
      );
      final status = res.statusCode ?? 0;
      if (status >= 400) {
        throw ApiException(
          message: 'Could not update your saved list.',
          statusCode: status,
        );
      }
      // 201 on save, 200 on unsave per backend.
      return status == 201;
    } on DioException catch (e) {
      throw mapDioError(e);
    }
  }
}
