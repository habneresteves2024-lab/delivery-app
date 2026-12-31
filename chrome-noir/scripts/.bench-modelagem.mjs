import {bundle} from '@remotion/bundler'; import {renderFrames, selectComposition, openBrowser} from '@remotion/renderer'; import {mkdtempSync, rmSync} from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const outDir = mkdtempSync(path.join(os.tmpdir(), 'cn-bench-'));
const browserExecutable='/opt/pw-browsers/chromium_headless_shell', chromiumOptions={gl:'swangle'};
const serveUrl = await bundle({entryPoint: path.resolve('src/demos/.entry-modelagem.jsx'), outDir, enableCaching:false});
const b = await openBrowser('chrome',{logLevel:'error',browserExecutable,chromiumOptions});
for (const id of process.argv.slice(2)) { const composition = await selectComposition({serveUrl,id,puppeteerInstance:b,browserExecutable,chromiumOptions,logLevel:'error'});
 let last=Date.now(); const ts=[];
 await renderFrames({serveUrl,composition,inputProps:{},puppeteerInstance:b,browserExecutable,chromiumOptions,concurrency:1,scale:1,imageFormat:'jpeg',jpegQuality:90,outputDir:null,logLevel:'error',frameRange:[0,+(process.env.LAST??9)],onStart(){last=Date.now()},onFrameBuffer(){},onFrameUpdate(){ts.push(Date.now()-last);last=Date.now()}});
 console.log(id, 'first', ts[0], 'median', ts.slice(1).sort((a,b)=>a-b)[4], ts.join(' ')); }
await b.close({silent:true}); rmSync(outDir,{recursive:true,force:true}); process.exit(0);
