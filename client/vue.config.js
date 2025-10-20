const path = require("path");
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  pluginOptions: {
    moment: {
      locales: [""],
    },
  },
  devServer: {
    proxy: {
      '/api': {
        target: 'https://meet.msuit.ca' 
      }
    }
  },
  outputDir: path.resolve(__dirname, '../backend/public'),
  parallel: false, // Disable thread-loader
  configureWebpack: {
    module: {
      rules: [
        {
          test: /\.ts$/,
          loader: 'ts-loader',
          options: { transpileOnly: true }
        }
      ]
    },
    plugins: [
      new MiniCssExtractPlugin()
    ]
  },
  transpileDependencies: true // Enable transpilation of dependencies
};