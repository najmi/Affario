const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', 'apps', 'user_app', 'lib');
const markers = [
  ['replacement character', /\uFFFD/],
  ['common mojibake', /\u00C3\u0098|\u00C3\u0099|\u00C3\u0192|\u00C3\u201A|\u00D8|\u00D9/],
  ['unexpected control character', /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/],
];
const findings = [];

function scan(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      scan(fullPath);
      continue;
    }
    if (!entry.isFile() || path.extname(entry.name) !== '.dart') continue;
    fs.readFileSync(fullPath, 'utf8').split(/\r?\n/).forEach((line, index) => {
      for (const [label, pattern] of markers) {
        const match = pattern.exec(line);
        if (match) findings.push(`${path.relative(process.cwd(), fullPath)}:${index + 1}:${match.index + 1}: ${label}`);
      }
    });
  }
}

scan(root);
if (findings.length) {
  console.error('User App text corruption detected:');
  console.error(findings.join('\n'));
  process.exit(1);
}
console.log('User App text-corruption scan passed.');
