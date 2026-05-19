import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/screens/applications/application_form_screen.dart';
import 'package:settleau_mobile/utils/theme.dart';

Listing _stub(ListingType type) => Listing(
      id: 1,
      type: type,
      title: type == ListingType.job ? 'Barista' : 'Studio in CBD',
      description: 'Some description',
      location: 'Sydney, NSW',
      gallery: const [],
      createdAt: DateTime.now(),
    );

void main() {
  testWidgets('Job application form renders job-specific fields', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          home: Scaffold(
            body: ApplicationFormScreen(listing: _stub(ListingType.job)),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Apply for this job'), findsOneWidget);
    expect(find.text('Cover letter'), findsOneWidget);
    expect(find.text('Available start date'), findsOneWidget);
    expect(find.text('Resume (optional)'), findsOneWidget);
    expect(find.text('Message to landlord'), findsNothing);
  });

  testWidgets('Room application form renders room-specific fields', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          home: Scaffold(
            body: ApplicationFormScreen(listing: _stub(ListingType.room)),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Apply for this room'), findsOneWidget);
    expect(find.text('Message to landlord'), findsOneWidget);
    expect(find.text('Move-in date'), findsOneWidget);
    expect(find.text('Cover letter'), findsNothing);
  });
}
