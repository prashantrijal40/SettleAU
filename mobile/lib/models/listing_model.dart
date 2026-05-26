enum ListingType { job, room }

extension ListingTypeX on ListingType {
  String get apiValue => this == ListingType.job ? 'job' : 'room';
  String get label => this == ListingType.job ? 'Job' : 'Room';

  static ListingType fromApi(String val) => 
      val.toLowerCase() == 'room' ? ListingType.room : ListingType.job;
}

class ListingOwner {
  final int id;
  final String displayName;
  final bool isVerified;

  ListingOwner({
    required this.id,
    required this.displayName,
    this.isVerified = false,
  });

  factory ListingOwner.fromJson(Map<String, dynamic> json) {
    return ListingOwner(
      id: json['id'] as int,
      displayName: (json['display_name'] ?? json['email'] ?? 'User') as String,
      isVerified: (json['is_verified'] ?? false) as bool,
    );
  }
}

class Listing {
  final int id;
  final String title;
  final String? slug;
  final String description;
  final String location;
  final String? coverImage;
  final List<String> gallery;
  final DateTime createdAt;
  final bool isActive;
  final ListingType type;
  final ListingOwner? owner;
  final bool isSaved;
  
  // Job specific fields
  final String? salaryRange;
  final String? jobType;
  final String? requirements;
  
  // Room specific fields
  final double? pricePerWeek;
  final String? roomType;
  final String? amenities;

  Listing({
    required this.id,
    required this.title,
    this.slug,
    required this.description,
    required this.location,
    this.coverImage,
    this.gallery = const [],
    required this.createdAt,
    this.isActive = true,
    required this.type,
    this.owner,
    this.isSaved = false,
    this.salaryRange,
    this.jobType,
    this.requirements,
    this.pricePerWeek,
    this.roomType,
    this.amenities,
  });

  String get pathId => (slug != null && slug!.isNotEmpty) ? slug! : id.toString();
  bool get isJob => type == ListingType.job;
  bool get isRoom => type == ListingType.room;
  String get jobTypeLabel => jobType ?? 'Full-time';
  String get roomTypeLabel => roomType ?? 'Shared';
  List<String> get amenitiesList => amenities != null && amenities!.isNotEmpty
      ? amenities!.split(',').map((e) => e.trim()).toList()
      : [];

  List<String> get allImages {
    final list = <String>[];
    if (coverImage != null && coverImage!.isNotEmpty) {
      list.add(coverImage!);
    }
    list.addAll(gallery);
    return list;
  }

  factory Listing.fromJson(Map<String, dynamic> json) {
    return Listing(
      id: json['id'],
      title: json['title'],
      slug: json['slug'],
      description: json['description'],
      location: json['location'],
      coverImage: json['cover_image'],
      gallery: (json['gallery'] as List<dynamic>?)?.map((e) => e.toString()).toList() ?? const [],
      createdAt: DateTime.parse(json['created_at']),
      isActive: json['is_active'] ?? true,
      type: ListingTypeX.fromApi(json['type'] ?? 'job'),
      owner: json['owner_details'] is Map<String, dynamic>
          ? ListingOwner.fromJson(json['owner_details'] as Map<String, dynamic>)
          : null,
      isSaved: json['is_saved'] ?? false,
      salaryRange: json['salary_range'],
      jobType: json['job_type'],
      requirements: json['requirements'],
      pricePerWeek: json['price_per_week'] != null 
          ? double.tryParse(json['price_per_week'].toString()) 
          : null,
      roomType: json['room_type'],
      amenities: json['amenities'],
    );
  }
}
