class Listing {
  final int id;
  final String title;
  final String? slug;
  final String description;
  final String location;
  final String? coverImage;
  final DateTime createdAt;
  final bool isActive;
  final String type; // 'job' or 'room'
  
  // Job specific fields
  final String? salaryRange;
  final String? jobType;
  
  // Room specific fields
  final double? pricePerWeek;
  final String? roomType;

  Listing({
    required this.id,
    required this.title,
    this.slug,
    required this.description,
    required this.location,
    this.coverImage,
    required this.createdAt,
    required this.isActive,
    required this.type,
    this.salaryRange,
    this.jobType,
    this.pricePerWeek,
    this.roomType,
  });

  factory Listing.fromJson(Map<String, dynamic> json) {
    return Listing(
      id: json['id'],
      title: json['title'],
      slug: json['slug'],
      description: json['description'],
      location: json['location'],
      coverImage: json['cover_image'],
      createdAt: DateTime.parse(json['created_at']),
      isActive: json['is_active'] ?? true,
      type: json['type'] ?? 'job',
      salaryRange: json['salary_range'],
      jobType: json['job_type'],
      pricePerWeek: json['price_per_week'] != null 
          ? double.tryParse(json['price_per_week'].toString()) 
          : null,
      roomType: json['room_type'],
    );
  }
}
