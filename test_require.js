require('@babel/register')({
  presets: ['@babel/preset-env', '@babel/preset-react']
});

try {
  const component = require('./src/screens/TespitTutanagiScreen.js');
  console.log("Require success!");
} catch (e) {
  console.error("Require failed:", e);
}
