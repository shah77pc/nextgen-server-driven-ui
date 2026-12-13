import 'package:flutter_test/flutter_test.dart';

import 'package:nextgen_client/main.dart';

void main() {
  testWidgets('app builds and shows an empty scene', (tester) async {
    await tester.pumpWidget(const NextGenApp(connectToServer: false));
    expect(find.byType(NextGenApp), findsOneWidget);
  });
}
