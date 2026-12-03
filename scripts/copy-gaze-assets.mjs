import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
await mkdir('public/vendor', {recursive:true});
await cp('node_modules/webgazer/dist/webgazer.js','public/vendor/webgazer.js');
await cp('node_modules/webgazer/dist/mediapipe','public/vendor/mediapipe',{recursive:true});

// WebGazer's legacy warning omits other secure loopback hosts.
const path='public/vendor/webgazer.js';
let bundle=await readFile(path,'utf8');
bundle=bundle.replace('"localhost"!==window.location.hostname','!["localhost","127.0.0.1","[::1]"].includes(window.location.hostname)');
// Enable MediaPipe's 478-point attention/iris model. Guard the pinned bundle
// signature so dependency updates cannot silently turn iris tracking off.
const config='runtime:"mediapipe",solutionPath:BP.faceMeshSolutionPath';
if(!bundle.includes(config))throw new Error('WebGazer detector signature changed: review the iris-model patch.');
bundle=bundle.replace(config,'runtime:"mediapipe",refineLandmarks:true,maxFaces:1,solutionPath:BP.faceMeshSolutionPath');
await writeFile(path,bundle);
await cp('node_modules/webgazer/LICENSE.md','public/vendor/WebGazer-LICENSE.md');
