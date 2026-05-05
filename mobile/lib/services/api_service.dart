import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/utils/api_endpoints.dart';

class ApiService {
  static Future<List<Listing>> fetchListings({String type = 'unified'}) async {
    final url = type == 'jobs' 
        ? ApiEndpoints.jobs 
        : (type == 'rooms' ? ApiEndpoints.rooms : ApiEndpoints.unified);
    
    try {
      final response = await http.get(Uri.parse(url));
      
      if (response.statusCode == 200) {
        final List<dynamic> data = json.decode(response.body);
        return data.map((json) => Listing.fromJson(json)).toList();
      } else {
        throw Exception('Failed to load listings');
      }
    } catch (e) {
      print('Error fetching listings: $e');
      return [];
    }
  }

  static Future<Map<String, dynamic>?> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse(ApiEndpoints.login),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      );
      
      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
      return null;
    } catch (e) {
      print('Login error: $e');
      return null;
    }
  }
}
