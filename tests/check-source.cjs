const fs = require('node:fs');
const path = require('node:path');
const ts = require(require.resolve('typescript', { paths: [path.join(__dirname, '../frontend')] }));
const assert = require('node:assert/strict');
const pkg = require('../frontend/package.json');
let count = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.(js|jsx)$/.test(file)) {
      const source = ts.createSourceFile(file, fs.readFileSync(file,'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.JS);
      assert.equal(source.parseDiagnostics.length, 0, file + ': syntax error');
      for (const node of source.statements) {
        if (!(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) || !node.moduleSpecifier) continue;
        const spec = node.moduleSpecifier.text;
        if (spec.startsWith('.')) {
          const target = path.resolve(path.dirname(file), spec);
          assert.ok(['','.js','.jsx','.css'].some(ext=>fs.existsSync(target+ext)), file+': missing '+spec);
        } else assert.ok(pkg.dependencies[spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/')] || pkg.devDependencies[spec], 'Missing dependency '+spec);
      }
      count++;
    }
  }
}
walk(path.join(__dirname, '../frontend/src'));
console.log(`PASS: ${count} source files parsed; relative imports and dependency declarations checked.`);
