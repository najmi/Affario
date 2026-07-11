class ApiConfig {
  const ApiConfig._();

  static const String baseUrl = String.fromEnvironment(
    'AFFARIO_API_BASE_URL',
    defaultValue: 'http://localhost:3000',
  );

  static const String merchantPanelUrl = String.fromEnvironment(
    'AFFARIO_MERCHANT_PANEL_URL',
    defaultValue: 'http://localhost:3001',
  );

  static const Duration requestTimeout = Duration(seconds: 15);
}
