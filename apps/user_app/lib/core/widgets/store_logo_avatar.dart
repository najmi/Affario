import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../api/image_url_helper.dart';

class StoreLogoAvatar extends StatelessWidget {
  const StoreLogoAvatar({
    super.key,
    required this.storeName,
    this.imageUrl,
    this.size = 26,
    this.imageProvider,
  });

  final String storeName;
  final String? imageUrl;
  final double size;
  final ImageProvider<Object>? imageProvider;

  @override
  Widget build(BuildContext context) {
    final resolvedUrl = ImageUrlHelper.resolve(imageUrl);
    return Semantics(
      container: true,
      excludeSemantics: true,
      image: true,
      label: 'شعار متجر $storeName',
      child: ClipOval(
        child: SizedBox(
          width: size,
          height: size,
          child: resolvedUrl == null
              ? _fallback()
              : Image(
                  image: imageProvider ?? NetworkImage(resolvedUrl),
                  fit: BoxFit.cover,
                  loadingBuilder: (context, child, progress) =>
                      progress == null ? child : _fallback(),
                  errorBuilder: (_, __, ___) => _fallback(),
                ),
        ),
      ),
    );
  }

  Widget _fallback() => ColoredBox(
        color: AppColors.blue.withAlpha(18),
        child: Center(
          child: Text(
            storeName.trim().isEmpty ? '?' : storeName.trim().substring(0, 1),
            maxLines: 1,
            overflow: TextOverflow.clip,
            style: TextStyle(
              color: AppColors.blue,
              fontWeight: FontWeight.w900,
              fontSize: size * .42,
            ),
          ),
        ),
      );
}
