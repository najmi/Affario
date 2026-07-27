const pilotAreaFilterOptions = <String>[
  '\u0628\u0646 \u0639\u0627\u0634\u0648\u0631',
  '\u062d\u064a \u0627\u0644\u0623\u0646\u062f\u0644\u0633',
  '\u0642\u0631\u062c\u064a',
  '\u0642\u0631\u0642\u0627\u0631\u0634',
  '\u0632\u0627\u0648\u064a\u0629 \u0627\u0644\u062f\u0647\u0645\u0627\u0646\u064a',
  '\u0627\u0644\u0646\u0648\u0641\u0644\u064a\u064a\u0646',
  '\u0627\u0644\u0638\u0647\u0631\u0629',
  '\u0627\u0644\u0645\u062f\u064a\u0646\u0629 \u0627\u0644\u0642\u062f\u064a\u0645\u0629',
  '\u0641\u0634\u0644\u0648\u0645',
  '\u0633\u0648\u0642 \u0627\u0644\u062c\u0645\u0639\u0629',
  '\u062a\u0627\u062c\u0648\u0631\u0627\u0621',
  '\u0639\u064a\u0646 \u0632\u0627\u0631\u0629',
  '\u0635\u0644\u0627\u062d \u0627\u0644\u062f\u064a\u0646',
  '\u0627\u0644\u0647\u0636\u0628\u0629',
  '\u0623\u0628\u0648\u0633\u0644\u064a\u0645',
  '\u0627\u0644\u0633\u0631\u0627\u062c',
  '\u063a\u0648\u0637 \u0627\u0644\u0634\u0639\u0627\u0644',
  '\u062c\u0646\u0632\u0648\u0631',
  '\u0637\u0631\u064a\u0642 \u0627\u0644\u0645\u0637\u0627\u0631',
  '\u0648\u0633\u0637 \u0627\u0644\u0645\u062f\u064a\u0646\u0629',
  '\u0645\u0646\u0637\u0642\u0629 \u062a\u062c\u0627\u0631\u064a\u0629',
];

const pilotAreaCity = '\u0637\u0631\u0627\u0628\u0644\u0633';

bool isPilotAreaForCity(String area, String city) =>
    city == pilotAreaCity && pilotAreaFilterOptions.contains(area);

String? canonicalPilotArea(String? value) {
  final normalized = _normalize(value ?? '');
  if (normalized.isEmpty) return null;
  for (final area in pilotAreaFilterOptions) {
    final canonical = _normalize(area);
    final aliases = <String>{canonical};
    if (canonical.startsWith('\u062d\u064a ')) {
      aliases.add(canonical.substring(3));
    }
    if (aliases.contains(normalized)) return area;
  }
  return null;
}

String? extractPilotArea(String value) {
  final normalized = _normalize(value);
  final matches = <_AreaAlias>[];
  for (final area in pilotAreaFilterOptions) {
    final canonical = _normalize(area);
    matches.add(_AreaAlias(area, canonical));
    if (canonical.startsWith('\u062d\u064a ')) {
      matches.add(_AreaAlias(area, canonical.substring(3)));
    }
  }
  matches.sort((a, b) => b.alias.length.compareTo(a.alias.length));
  for (final match in matches) {
    if (RegExp('(^|\\s)${RegExp.escape(match.alias)}(?=\\s|\$)')
        .hasMatch(normalized)) {
      return match.area;
    }
  }
  return null;
}

String removePilotArea(String value, String area) {
  var result = _normalize(value);
  final canonical = _normalize(area);
  final aliases = <String>[canonical];
  if (canonical.startsWith('\u062d\u064a '))
    aliases.add(canonical.substring(3));
  for (final alias in aliases) {
    result = result.replaceAll(
      RegExp('(^|\\s)${RegExp.escape(alias)}(?=\\s|\$)'),
      ' ',
    );
  }
  return result.replaceAll(RegExp(r'\s+'), ' ').trim();
}

bool matchesPilotArea(String? text, String area) {
  final normalizedText = _normalize(text ?? '');
  final normalizedArea = _normalize(area);
  if (normalizedText.isEmpty || normalizedArea.isEmpty) return false;
  return normalizedText.contains(normalizedArea);
}

class _AreaAlias {
  const _AreaAlias(this.area, this.alias);

  final String area;
  final String alias;
}

String _normalize(String value) {
  return value
      .trim()
      .toLowerCase()
      .replaceAll(RegExp(r'[\u064B-\u065F\u0670]'), '')
      .replaceAll('\u0623', '\u0627')
      .replaceAll('\u0625', '\u0627')
      .replaceAll('\u0622', '\u0627')
      .replaceAll('\u0649', '\u064A')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}
