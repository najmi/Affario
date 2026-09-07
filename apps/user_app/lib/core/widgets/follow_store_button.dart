import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../mock_data/mock_models.dart';
import '../state/followed_stores_repository.dart';

class FollowStoreButton extends StatefulWidget {
  const FollowStoreButton({
    super.key,
    required this.store,
    this.repository,
  });

  final MockStore store;
  final FollowedStoresRepository? repository;

  @override
  State<FollowStoreButton> createState() => _FollowStoreButtonState();
}

class _FollowStoreButtonState extends State<FollowStoreButton> {
  late final FollowedStoresRepository _repository =
      widget.repository ?? FollowedStoresRepository.instance;
  late final Future<void> _loadFuture = _repository.load();

  @override
  void initState() {
    super.initState();
    _repository.addListener(_onChanged);
  }

  @override
  void dispose() {
    _repository.removeListener(_onChanged);
    super.dispose();
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<void>(
      future: _loadFuture,
      builder: (context, _) {
        final followed = _repository.isFollowed(widget.store.id);
        return OutlinedButton.icon(
          key: ValueKey('follow-store-${widget.store.id}'),
          onPressed: () {
            if (followed) {
              unawaited(_repository.unfollow(widget.store.id));
            } else {
              unawaited(_repository.follow(widget.store));
            }
          },
          icon: Icon(
            followed ? Icons.check_circle : Icons.add_circle_outline,
          ),
          label: Text(followed ? '✓ متابَع' : 'متابعة'),
          style: OutlinedButton.styleFrom(
            foregroundColor: followed ? Colors.green.shade700 : AppColors.blue,
            backgroundColor:
                followed ? Colors.green.withAlpha(18) : Colors.transparent,
            side: BorderSide(
              color: followed ? Colors.green.shade600 : AppColors.line,
            ),
          ),
        );
      },
    );
  }
}
