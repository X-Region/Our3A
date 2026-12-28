import {buildSync} from 'esbuild'
import {copyFileSync} from 'node:fs'
buildSync({entryPoints:['benchmarks/studio.js'],bundle:true,format:'esm',outfile:'dist/studio.js',minify:true})
copyFileSync('benchmarks/studio.html','dist/studio.html')
