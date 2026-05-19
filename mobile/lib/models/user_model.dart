/// Authenticated user as returned by `GET /api/profile/`.
class AppUser {
  AppUser({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.displayName,
    this.location,
    this.phoneNumber,
    this.contactEmail,
    this.companyName,
    this.showEmail = false,
    this.showPhone = false,
    this.isContactEmailVerified = false,
    this.isStaff = false,
  });

  final int id;
  final String email;
  final String firstName;
  final String lastName;
  final String displayName;
  final String? location;
  final String? phoneNumber;
  final String? contactEmail;
  final String? companyName;
  final bool showEmail;
  final bool showPhone;
  final bool isContactEmailVerified;
  final bool isStaff;

  String get fullName {
    final parts = [firstName, lastName].where((s) => s.trim().isNotEmpty);
    return parts.isEmpty ? displayName : parts.join(' ');
  }

  String get initials {
    final source = displayName.trim().isNotEmpty ? displayName : email;
    final tokens = source
        .split(RegExp(r'\s+|@'))
        .where((t) => t.isNotEmpty)
        .toList();
    if (tokens.isEmpty) return '?';
    if (tokens.length == 1) return tokens.first.substring(0, 1).toUpperCase();
    return (tokens[0].substring(0, 1) + tokens[1].substring(0, 1)).toUpperCase();
  }

  factory AppUser.fromJson(Map<String, dynamic> json) {
    return AppUser(
      id: json['id'] as int,
      email: (json['email'] ?? '') as String,
      firstName: (json['first_name'] ?? '') as String,
      lastName: (json['last_name'] ?? '') as String,
      displayName: (json['display_name'] ?? json['email'] ?? '') as String,
      location: json['location'] as String?,
      phoneNumber: json['phone_number'] as String?,
      contactEmail: json['contact_email'] as String?,
      companyName: json['company_name'] as String?,
      showEmail: json['show_email'] as bool? ?? false,
      showPhone: json['show_phone'] as bool? ?? false,
      isContactEmailVerified: json['is_contact_email_verified'] as bool? ?? false,
      isStaff: json['is_staff'] as bool? ?? false,
    );
  }
}
