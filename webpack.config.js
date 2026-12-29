const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const TerserWebpackPlugin = require('terser-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerWebpackPlugin = require('css-minimizer-webpack-plugin');
const { loadSingles, esc } = require('./scripts/singles.js');
const { loadPrensa } = require('./scripts/prensa.js');

// Landings de singles: una página por cada singles/<slug>.md → dist/<slug>/index.html
const singles = loadSingles();

module.exports = (env, argv) => {
    // Página de prensa (dossier + preescucha del disco): prensa/config.js → dist/<slug>/index.html
    const dev = argv.mode === 'development';
    const prensa = loadPrensa(dev);

    return {
        entry: {
            main: './src/js/main.js',
            single: './src/js/single.js',
            prensa: './src/js/prensa.js',
        },
        mode: 'production',
        output: {
            // Hash del contenido en el nombre: cada deploy genera archivos nuevos y el CDN
            // no puede servir JS/CSS viejos junto con el HTML nuevo.
            filename: '[name].[contenthash:8].js',
            chunkFilename: '[name].[contenthash:8].js',
            path: path.resolve(__dirname, 'dist'),
            clean: true,
        },
        devServer: {
            static: [
                { directory: path.join(__dirname, 'dist') },
                // Audio de la página de prensa para probar en local (no se publica: ver "Prensa" en el README)
                { directory: path.join(__dirname, 'prensa-audio'), publicPath: '/prensa-audio' },
            ],
        },
        plugins: [
            new HtmlWebpackPlugin({
                template: './src/index.html',
                filename: 'index.html',
                inject: 'body',
                chunks: ['main'],
                // La home elige en el navegador el último single que ya salió (ver featuredSingle en main.js)
                singlesJson: JSON.stringify(singles.map(s => ({
                    slug: s.slug,
                    title: s.title,
                    release: s.date.iso,
                    when: s.date.short.replace(/ \d{4}$/, ''), // "22 dic"
                    art: s.art,
                    artSmall: s.artSmall,
                }))).replace(/</g, '\\u003c'),
            }),
            ...singles.map(single => new HtmlWebpackPlugin({
                template: './src/single.html',
                filename: `${single.slug}/index.html`,
                inject: 'body',
                chunks: ['single'],
                single,
                esc,
            })),
            ...(prensa ? [new HtmlWebpackPlugin({
                template: './src/prensa.html',
                filename: `${prensa.slug}/index.html`,
                inject: 'body',
                chunks: ['prensa'],
                prensa,
                esc,
            })] : []),
            new CopyWebpackPlugin({
                patterns: [
                    // Runtime de MediaPipe para el seguimiento de cara (se sirve desde el propio sitio)
                    { from: 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.*', to: 'mediapipe/wasm/[name][ext]' },
                    { from: 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.*', to: 'mediapipe/wasm/[name][ext]' },
                    { from: 'static' },
                    // Audio de las preescuchas: solo de los temas que todavía no salieron (ver preparePreview)
                    ...singles.filter(s => s.preview).map(s => ({ from: s.preview.src, to: `${s.slug}/${s.preview.file}` })),
                ]
            }),
            new MiniCssExtractPlugin({
                filename: '[name].[contenthash:8].css'
            })
        ],
        module: {
            rules: [
                {
                    test: /\.scss$/,
                    use: [
                        MiniCssExtractPlugin.loader, // Replaces 'style-loader'
                        { loader: 'css-loader', options: { url: false } }, // las url() apuntan a /img del sitio publicado
                        { loader: 'sass-loader', options: { api: 'modern' } }
                    ],
                },
            ],
        },
        // MediaPipe tiene un import() dinámico que solo usa dentro de workers; en la página carga con <script>
        ignoreWarnings: [{ module: /@mediapipe[\\/]tasks-vision/, message: /Critical dependency/ }],
        performance: {
            hints: false, // imágenes y videos estáticos pesan más que el bundle
        },
        optimization: {
            minimize: true,
            minimizer: [
                new TerserWebpackPlugin(), // Minifies JavaScript
                new CssMinimizerWebpackPlugin() // Minifies CSS
            ],
        }
    };
};
