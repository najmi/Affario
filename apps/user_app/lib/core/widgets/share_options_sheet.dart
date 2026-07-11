import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../app/theme/app_colors.dart';
import '../utils/external_action_helper.dart';
import '../mock_data/mock_models.dart';

void showShareDealSheet(BuildContext context, MockDeal deal) {
  showShareOptionsSheet(
    context,
    title: '\u0634\u0627\u0631\u0643 \u0627\u0644\u0639\u0631\u0636',
    shareText:
        '\u0634\u0648\u0641 \u0627\u0644\u0639\u0631\u0636 \u0647\u0630\u0627 \u0639\u0644\u0649 Affario\n'
        '${deal.title}\n'
        '\u0641\u064a ${deal.storeName} - ${deal.area}\n'
        '${deal.endsIn}',
    link: ExternalActionHelper.publicShareLink(
      deal.shareUrl,
      '/deals/${deal.id}',
    ),
    copySnackbar:
        '\u062a\u0645 \u0646\u0633\u062e \u0631\u0627\u0628\u0637 \u0627\u0644\u0639\u0631\u0636',
  );
}

void showShareStoreSheet(BuildContext context, MockStore store) {
  showShareOptionsSheet(
    context,
    title: '\u0634\u0627\u0631\u0643 \u0627\u0644\u0645\u062a\u062c\u0631',
    shareText:
        '\u0634\u0648\u0641 \u0639\u0631\u0648\u0636 ${store.name} \u0639\u0644\u0649 Affario\n'
        '${store.category} - ${store.area}',
    link: ExternalActionHelper.publicShareLink(
      store.shareUrl,
      '/stores/${store.id}',
    ),
    copySnackbar:
        '\u062a\u0645 \u0646\u0633\u062e \u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u062a\u062c\u0631',
  );
}

void showShareAffarioSheet(BuildContext context) {
  showShareOptionsSheet(
    context,
    title: '\u0634\u0627\u0631\u0643 Affario',
    shareText:
        '\u062e\u0644\u064a \u0623\u0635\u062f\u0642\u0627\u0621\u0643 \u064a\u0643\u062a\u0634\u0641\u0648\u0627 \u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0642\u0631\u064a\u0628\u0629 \u0645\u0646\u0647\u0645',
    link: 'https://affario.ly',
    copySnackbar:
        '\u062a\u0645 \u0646\u0633\u062e \u0631\u0627\u0628\u0637 Affario',
    includeMessenger: false,
  );
}

void showShareOptionsSheet(
  BuildContext context, {
  required String title,
  required String shareText,
  required String link,
  required String copySnackbar,
  bool includeMessenger = true,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    isDismissible: true,
    enableDrag: true,
    useRootNavigator: true,
    backgroundColor: Colors.transparent,
    builder: (sheetContext) {
      return SafeArea(
        top: false,
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(sheetContext).height * 0.86,
          ),
          child: Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(18, 10, 18, 22),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 44,
                      height: 5,
                      decoration: BoxDecoration(
                        color: AppColors.line,
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    title,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          color: AppColors.ink,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.line),
                    ),
                    child: Text(
                      '$shareText\n$link',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: AppColors.ink,
                            height: 1.45,
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  _ShareOption(
                    icon: Icons.chat_outlined,
                    label: '\u0648\u0627\u062a\u0633\u0627\u0628',
                    onTap: () => _shareViaWhatsApp(
                      context,
                      sheetContext,
                      '$shareText\n$link',
                    ),
                  ),
                  _ShareOption(
                    icon: Icons.facebook,
                    label: '\u0641\u064a\u0633\u0628\u0648\u0643',
                    onTap: () => _shareViaFacebook(
                      context,
                      sheetContext,
                      link,
                    ),
                  ),
                  if (includeMessenger)
                    _ShareOption(
                      icon: Icons.forum_outlined,
                      label: '\u0645\u0627\u0633\u0646\u062c\u0631',
                      onTap: () => _showPendingShare(context, sheetContext),
                    ),
                  _ShareOption(
                    icon: Icons.link,
                    label:
                        '\u0646\u0633\u062e \u0627\u0644\u0631\u0627\u0628\u0637',
                    onTap: () async {
                      // TODO: Replace mock copy/share flow with native share integration later.
                      await Clipboard.setData(ClipboardData(text: link));
                      if (!context.mounted) return;
                      Navigator.of(sheetContext).pop();
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(copySnackbar)),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    },
  );
}

void _showPendingShare(BuildContext context, BuildContext sheetContext) {
  // TODO: Replace this mock action with native WhatsApp/Facebook/Messenger share.
  Navigator.of(sheetContext).pop();
  ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(
      content: Text(
        '\u0633\u064a\u062a\u0645 \u0641\u062a\u062d \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0644\u0627\u062d\u0642\u0627\u064b',
      ),
    ),
  );
}

Future<void> _shareViaWhatsApp(
  BuildContext context,
  BuildContext sheetContext,
  String text,
) async {
  Navigator.of(sheetContext).pop();
  await ExternalActionHelper.openExternalUrl(
    context,
    url: Uri.https('wa.me', '/', {'text': text}).toString(),
    fallback:
        '\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0648\u0627\u062a\u0633\u0627\u0628 \u062d\u0627\u0644\u064a\u0627\u064b',
  );
}

Future<void> _shareViaFacebook(
  BuildContext context,
  BuildContext sheetContext,
  String link,
) async {
  Navigator.of(sheetContext).pop();
  await ExternalActionHelper.openExternalUrl(
    context,
    url: Uri.https('www.facebook.com', '/sharer/sharer.php', {'u': link})
        .toString(),
    fallback:
        '\u0633\u064a\u062a\u0645 \u062a\u0641\u0639\u064a\u0644 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0639\u0628\u0631 \u0647\u0630\u0647 \u0627\u0644\u0642\u0646\u0627\u0629 \u0644\u0627\u062d\u0642\u0627\u064b',
  );
}

class _ShareOption extends StatelessWidget {
  const _ShareOption({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: CircleAvatar(
        backgroundColor: AppColors.blue.withAlpha(16),
        child: Icon(icon, color: AppColors.blue),
      ),
      title: Text(
        label,
        style: const TextStyle(fontWeight: FontWeight.w800),
      ),
      trailing: const Icon(Icons.chevron_left),
      onTap: onTap,
    );
  }
}
