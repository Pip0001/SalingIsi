import { readFileSync, writeFileSync } from 'node:fs'
const read = name => readFileSync('public/'+name,'utf8')
const css = '/* '+read('FONT-LICENSE.txt')+' */\n'+read('evaluasi.css').replace('jakarta.woff2','data:font/woff2;base64,'+readFileSync('public/jakarta.woff2').toString('base64'))
const js = readFileSync('shared/ux.js','utf8').replace(/^export /gm,'') + '\n' + read('evaluasi.js').replace(/^import .*$/m,'')
const file = read('evaluasi.html')
  .replace('<link rel="stylesheet" href="evaluasi.css">',()=>'<style>'+css+'</style>')
  .replace('src="logo.svg"', 'src="data:image/svg+xml;base64,'+Buffer.from(read('logo.svg')).toString('base64')+'"')
  .replace('<script type="module" src="evaluasi.js"></script>',()=>'<script type="module">'+js+'</script>')
writeFileSync(process.argv[2] || 'SalingIsi-Evaluasi.html', file)
