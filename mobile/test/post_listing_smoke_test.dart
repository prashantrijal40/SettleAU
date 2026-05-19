import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:settleau_mobile/screens/post/post_listing_screen.dart';
import 'package:settleau_mobile/utils/theme.dart';

void main() {
  testWidgets('PostListingScreen renders both Job and Room form variants',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          home: const PostListingScreen(),
        ),
      ),
    );

    // Default selection is Job — Job-specific fields should be present.
    expect(find.text('Salary range'), findsOneWidget);
    expect(find.text('Job type'), findsOneWidget);
    expect(find.text('Requirements'), findsOneWidget);
    expect(find.text('Price per week (AUD)'), findsNothing);

    // Switch to Room and verify Room-specific fields take over.
    await tester.tap(find.text('Room'));
    await tester.pumpAndSettle();
    expect(find.text('Price per week (AUD)'), findsOneWidget);
    expect(find.text('Room type'), findsOneWidget);
    expect(find.text('Amenities'), findsOneWidget);
    expect(find.text('Salary range'), findsNothing);
  });
}
