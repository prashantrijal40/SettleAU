import 'package:settleau_mobile/models/listing_model.dart';

/// Status values returned by the backend (free-text on the model, in
/// practice these are the canonical ones the admin tools use).
enum ApplicationStatus { pending, accepted, rejected, withdrawn, unknown }

extension ApplicationStatusX on ApplicationStatus {
  String get label => switch (this) {
        ApplicationStatus.pending => 'Pending',
        ApplicationStatus.accepted => 'Accepted',
        ApplicationStatus.rejected => 'Rejected',
        ApplicationStatus.withdrawn => 'Withdrawn',
        ApplicationStatus.unknown => 'Unknown',
      };

  static ApplicationStatus fromApi(String? raw) {
    switch ((raw ?? '').toLowerCase()) {
      case 'pending':
        return ApplicationStatus.pending;
      case 'accepted':
        return ApplicationStatus.accepted;
      case 'rejected':
        return ApplicationStatus.rejected;
      case 'withdrawn':
        return ApplicationStatus.withdrawn;
      default:
        return ApplicationStatus.unknown;
    }
  }
}

/// Unified application record covering both Job and Room sides. Mirrors
/// what `_serialize_job_app` and `_serialize_room_app` return on the
/// backend.
class Application {
  Application({
    required this.id,
    required this.listingType,
    required this.appliedAt,
    required this.status,
    this.applicantId,
    this.applicantName,
    this.applicantEmail,
    this.applicantIsVerified = false,
    this.listingId,
    this.listingSlug,
    this.listingTitle,
    this.coverLetter,
    this.message,
    this.resumeUrl,
    this.phone,
    this.contactEmail,
    this.yearsExperience,
    this.availableStart,
    this.occupation,
    this.monthlyIncome,
    this.moveInDate,
  });

  final int id;
  final ListingType listingType;
  final DateTime appliedAt;
  final ApplicationStatus status;

  // Applicant — present on received-applications views, absent on
  // my-application (the user is themselves).
  final int? applicantId;
  final String? applicantName;
  final String? applicantEmail;
  final bool applicantIsVerified;

  // Listing snapshot — present on received-applications views.
  final int? listingId;
  final String? listingSlug;
  final String? listingTitle;

  // Job
  final String? coverLetter;
  final String? resumeUrl;
  final String? yearsExperience;
  final DateTime? availableStart;

  // Room
  final String? message;
  final String? occupation;
  final String? monthlyIncome;
  final DateTime? moveInDate;

  // Shared
  final String? phone;
  final String? contactEmail;

  String get pathId =>
      (listingSlug != null && listingSlug!.isNotEmpty)
          ? listingSlug!
          : (listingId?.toString() ?? '');

  Application copyWith({ApplicationStatus? status}) {
    return Application(
      id: id,
      listingType: listingType,
      appliedAt: appliedAt,
      status: status ?? this.status,
      applicantId: applicantId,
      applicantName: applicantName,
      applicantEmail: applicantEmail,
      applicantIsVerified: applicantIsVerified,
      listingId: listingId,
      listingSlug: listingSlug,
      listingTitle: listingTitle,
      coverLetter: coverLetter,
      message: message,
      resumeUrl: resumeUrl,
      phone: phone,
      contactEmail: contactEmail,
      yearsExperience: yearsExperience,
      availableStart: availableStart,
      occupation: occupation,
      monthlyIncome: monthlyIncome,
      moveInDate: moveInDate,
    );
  }

  factory Application.fromJson(Map<String, dynamic> json, ListingType type) {
    DateTime parseDate(dynamic v) {
      if (v is String && v.isNotEmpty) {
        return DateTime.tryParse(v) ?? DateTime.now();
      }
      return DateTime.now();
    }

    DateTime? parseOptionalDate(dynamic v) {
      if (v is String && v.isNotEmpty) return DateTime.tryParse(v);
      return null;
    }

    return Application(
      id: json['id'] as int,
      listingType: type,
      appliedAt: parseDate(json['applied_at']),
      status: ApplicationStatusX.fromApi(json['status'] as String?),
      applicantId: json['applicant_id'] as int?,
      applicantName: json['applicant_name'] as String?,
      applicantEmail: json['applicant_email'] as String?,
      applicantIsVerified: json['applicant_is_verified'] as bool? ?? false,
      listingId: json['listing_id'] as int?,
      listingSlug: json['listing_slug'] as String?,
      listingTitle: json['listing_title'] as String?,
      coverLetter: json['cover_letter'] as String?,
      message: json['message'] as String?,
      resumeUrl: json['resume_url'] as String?,
      phone: json['phone'] as String?,
      contactEmail: json['contact_email'] as String?,
      yearsExperience: json['years_experience'] as String?,
      availableStart: parseOptionalDate(json['available_start']),
      occupation: json['occupation'] as String?,
      monthlyIncome: json['monthly_income'] as String?,
      moveInDate: parseOptionalDate(json['move_in_date']),
    );
  }
}
