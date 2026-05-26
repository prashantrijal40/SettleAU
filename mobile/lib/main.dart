import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/utils/theme.dart';

void main() {
  runApp(
    const ProviderScope(
      child: SettleAUApp(),
    ),
  );
}

class SettleAUApp extends ConsumerWidget {
  const SettleAUApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(goRouterProvider);
    return MaterialApp.router(
      title: 'SettleAU',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      routerConfig: router,
    );
  }
}
