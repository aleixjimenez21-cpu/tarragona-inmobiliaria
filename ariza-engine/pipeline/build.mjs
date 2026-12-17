import * as esbuild from 'esbuild';
const entry = process.argv[2] || 'src/runtime/main.ts';
const out = process.argv[3] || 'dist/runtime.js';
await esbuild.build({ entryPoints: [entry], bundle: true, outfile: out, format: 'iife', target: 'chrome120', minify: false, logLevel: 'warning' });
console.log('built', out);
