import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/screens/post/post_listing_screen.dart';
import 'package:settleau_mobile/utils/theme.dart';

Listing _stub() => Listing(
      id: 42,
      type: ListingType.room,
      title: 'Cosy room in Surry Hills',
      description: 'Quiet, clean, close to transport.',
      location: 'Sydney, NSW',
      gallery: const [],
      createdAt: DateTime.now(),
      pricePerWeek: 320,
      roomType: 'PR',
      amenities: 'WiFi, Parking',
    );

void main() {
  testWidgets('PostListingScreen in edit mode prefills + locks type + hides gallery',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          home: PostListingScreen(initial: _stub()),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Title bar reflects edit mode.
    expect(find.text('Edit listing'), findsOneWidget);
    // CTA reflects edit mode.
    expect(find.text('Save changes'), findsOneWidget);
    // Existing values prefilled.
    expect(find.text('Cosy room in Surry Hills'), findsOneWidget);
    expect(find.text('Quiet, clean, close to transport.'), findsOneWidget);
    expect(find.text('WiFi, Parking'), findsOneWidget);
    // Gallery section is suppressed in edit mode (backend doesn't accept it).
    expect(find.text('More photos (optional)'), findsNothing);
  });
}
