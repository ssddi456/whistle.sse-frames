const path = require('path');
const fs = require('fs');

class InlineHtmlPlugin {
  apply(compiler) {
    compiler.hooks.afterEmit.tap('InlineHtmlPlugin', (compilation) => {
      const outputPath = compilation.outputOptions.path;
      const htmlPath = path.join(outputPath, 'res-tab.html');
      const jsPath = path.join(outputPath, 'res-tab.js');
      const mapPath = jsPath + '.map';

      let html = fs.readFileSync(htmlPath, 'utf-8');
      const js = fs.readFileSync(jsPath, 'utf-8');

      html = html.replace(
        /<script defer src="res-tab\.js"><\/script>/,
        '<script>' + js + '</script>'
      );
      fs.writeFileSync(htmlPath, html, 'utf-8');
      // 清理独立的 js 和 map 文件
      fs.unlinkSync(jsPath);
      if (fs.existsSync(mapPath)) fs.unlinkSync(mapPath);
    });
  }
}

/** @type {import('@rspack/cli').Configuration} */
module.exports = {
  mode: 'production',
  entry: './src/res-tab.ts',
  output: {
    path: path.resolve(__dirname, 'public'),
    filename: 'res-tab.js',
    clean: false,
  },
  resolve: {
    extensions: ['.ts', '.js'],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: {
          loader: 'builtin:swc-loader',
          options: {
            jsc: { parser: { syntax: 'typescript' } },
          },
        },
        type: 'javascript/auto',
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
        type: 'javascript/auto',
      },
    ],
  },
  devtool: false,
  plugins: [
    new (require('@rspack/core')).HtmlRspackPlugin({
      template: './src/res-tab.html',
      filename: 'res-tab.html',
      inject: 'body',
      minify: false,
    }),
    new InlineHtmlPlugin(),
  ],
};
