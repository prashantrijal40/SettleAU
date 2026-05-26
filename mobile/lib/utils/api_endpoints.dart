import 'package:settleau_mobile/config/env.dart';

class ApiEndpoints {
  static String get baseUrl => Env.apiBaseUrl;
  
  static String get jobs => '$baseUrl/jobs/';
  static String get rooms => '$baseUrl/rooms/';
  static String get unified => '$baseUrl/listings/';
  static String get listings => '$baseUrl/listings/';
  static String get myListings => '$baseUrl/listings/my/';
  static String get mySaved => '$baseUrl/listings/saved/';
  
  static String get login => '$baseUrl/token/';
  static String get tokenObtain => '$baseUrl/token/';
  static String get register => '$baseUrl/register/';
  static String get socialLogin => '$baseUrl/social-login/';
  static String get profile => '$baseUrl/profile/';
  static String get passwordReset => '$baseUrl/password-reset/';
  static String get passwordResetConfirm => '$baseUrl/password-reset/confirm/';

  static String jobDetail(String idOrSlug) => '$jobs$idOrSlug/';
  static String roomDetail(String idOrSlug) => '$rooms$idOrSlug/';
  static String toggleSaved(String type, String idOrSlug) => '$baseUrl/listings/$type/$idOrSlug/save/';
}
