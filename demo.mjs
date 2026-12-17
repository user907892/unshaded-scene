import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const scene=[
  'Nina: I just think that we should talk about why you sold the piano.',
  'Jules: It was taking up half of the room.',
  'Nina: I just think you could have called me first.',
  'Jules: You changed your number.'
].join('\n');
const rpc=(id,method,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params});
const input=[
  rpc(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'demo',version:'1.0.0'}}),
  rpc(undefined,'notifications/initialized',{}),
  rpc(2,'tools/call',{name:'unshaded_scene_check',arguments:{scene,cut:25}})
].join('\n')+'\n';
const file=fileURLToPath(new URL('./unshaded-scene.mjs',import.meta.url));
const child=spawnSync(process.execPath,[file],{input,timeout:5000,encoding:'utf8'});
if(child.status!==0)throw Error('Local checker failed to start');
const output=JSON.parse(child.stdout.trim().split('\n').at(-1));
console.log(scene+'\n');
console.log(JSON.stringify(JSON.parse(output.result.content[0].text),null,2));
