const fs = require('fs');
const babel = require('@babel/core');
const traverse = require('@babel/traverse').default;

const code = fs.readFileSync('src/screens/TespitTutanagiScreen.js', 'utf-8');
const ast = babel.parseSync(code, {
  presets: ['@babel/preset-react'],
  filename: 'TespitTutanagiScreen.js'
});

const globals = new Set([
  'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'require', 'module', 'exports', 'window', 'document', 'navigator', 'Promise', 'Date', 'String', 'Number', 'Boolean', 'Array', 'Object', 'Math', 'JSON', 'Error', 'FormData', 'fetch', 'alert'
]);

traverse(ast, {
  Identifier(path) {
    if (path.isReferencedIdentifier()) {
      if (!path.scope.hasBinding(path.node.name) && !globals.has(path.node.name)) {
        console.log('Undefined identifier:', path.node.name, 'at line', path.node.loc.start.line);
      }
    }
  }
});
