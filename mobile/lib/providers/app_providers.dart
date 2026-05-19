import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/core/api/dio_client.dart';
import 'package:settleau_mobile/core/social/social_auth_service.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';
import 'package:settleau_mobile/repositories/applications_repository.dart';
import 'package:settleau_mobile/repositories/auth_repository.dart';
import 'package:settleau_mobile/repositories/chat_repository.dart';
import 'package:settleau_mobile/repositories/listings_repository.dart';
import 'package:settleau_mobile/repositories/notifications_repository.dart';

/// Singleton-ish providers for cross-cutting infrastructure. Repositories
/// depend on these so we never reach for global state from UI code.

final tokenStorageProvider = Provider<TokenStorage>((ref) => TokenStorage());

/// Forward-declared so the auth controller can call `signOut()` from
/// inside the auth interceptor without importing the controller back here.
final _authFailureSinkProvider = Provider<void Function()?>((_) => null);

final dioProvider = Provider<Dio>((ref) {
  final storage = ref.watch(tokenStorageProvider);
  return buildDioClient(
    storage: storage,
    onAuthFailure: () => ref.read(_authFailureSinkProvider)?.call(),
  );
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    dio: ref.watch(dioProvider),
    storage: ref.watch(tokenStorageProvider),
  );
});

final listingsRepositoryProvider = Provider<ListingsRepository>((ref) {
  return ListingsRepository(dio: ref.watch(dioProvider));
});

final applicationsRepositoryProvider = Provider<ApplicationsRepository>((ref) {
  return ApplicationsRepository(dio: ref.watch(dioProvider));
});

final chatRepositoryProvider = Provider<ChatRepository>((ref) {
  return ChatRepository(dio: ref.watch(dioProvider));
});

final notificationsRepositoryProvider = Provider<NotificationsRepository>((ref) {
  return NotificationsRepository(dio: ref.watch(dioProvider));
});

final socialAuthServiceProvider = Provider<SocialAuthService>((ref) {
  return SocialAuthService();
});
