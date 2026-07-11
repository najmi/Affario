import 'package:flutter/material.dart';

class AffarioNetworkImage extends StatelessWidget {
  const AffarioNetworkImage({
    super.key,
    required this.imageUrl,
    required this.fallback,
    this.fit = BoxFit.cover,
  });

  final String? imageUrl;
  final Widget fallback;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    final url = imageUrl?.trim();
    if (url == null || url.isEmpty) {
      return fallback;
    }

    return Image.network(
      url,
      width: double.infinity,
      height: double.infinity,
      fit: fit,
      webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
      errorBuilder: (_, __, ___) => fallback,
    );
  }
}
