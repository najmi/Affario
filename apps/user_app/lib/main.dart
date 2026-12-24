import 'package:flutter/material.dart';

import 'app/affario_app.dart';
import 'core/state/alerts_controller.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  AlertsController.instance.start();
  runApp(const AffarioApp());
}
