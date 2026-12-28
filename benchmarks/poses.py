from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess
out=Path('dist/previews')
out.mkdir(exist_ok=True)

subprocess.run(['node','-e',"require('esbuild').buildSync({entryPoints:['benchmarks/poses.js'],bundle:true,outfile:'dist/poses.js'})"],check=True)
Path('dist/poses.html').write_text('<script type=module src=/poses.js></script>')
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1500,height=410))
 p.on('pageerror',lambda e:print(e))
 p.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4173/poses.html')
 p.wait_for_function("document.title.length>0")
 print(p.title())
 assert p.title()=='passed'
 for i in ['rest','aim','run','reload','seat','jump','hit','down','duck','roll']:
  p.locator('#'+i).screenshot(path=out/(i+'.png'))
 b.close()
for name in ['poses.html','poses.js']:Path('dist/'+name).unlink()

