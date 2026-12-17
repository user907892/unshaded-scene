import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const run=(name,input='')=>{
  const child=spawnSync(process.execPath,[file(name)],{input,encoding:'utf8',timeout:5000});
  assert.equal(child.status,0);
  return child.stdout.trim();
};
const rpc=(id,method,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params});
function ask(method,params) {
  const input=[rpc(1,'initialize',{protocolVersion:'2025-11-25',clientInfo:{name:'test',version:'1'},capabilities:{}}),
    rpc(undefined,'notifications/initialized',{}),rpc(2,method,params)].join('\n')+'\n';
  const lines=run('./unshaded-scene.mjs',input).split('\n');
  assert.equal(lines.length,2);
  assert.equal(JSON.parse(lines[0]).result.protocolVersion,'2025-11-25');
  return JSON.parse(lines[1]);
}
const check=args=>ask('tools/call',{name:'unshaded_scene_check',arguments:args}).result;
test('demo includes budget, longest line and repeated phrase',()=>{
  const p=JSON.parse(run('./demo.mjs').split('\n\n').at(-1));
  assert.deepEqual([p.words,p.targetWords,p.longestLine,p.longestWords],[34,26,1,13]);
  assert.deepEqual(p.repeatedOpeningLines,[[1,3]]);
});
test('schema matches the published server',()=>{
  assert.deepEqual(ask('tools/list',{}).result,JSON.parse(readFileSync(file('./scene-tool.json'),'utf8')));
});
test('preserve line numbers without echoing the excerpt',()=>{
  const out=check({scene:"Nina: Don’t touch that.\n\nJules: Don’t touch that piano.",cut:0});
  assert.doesNotMatch(JSON.stringify(out),/piano/);
  const p=JSON.parse(out.content[0].text);
  assert.deepEqual([p.words,p.targetWords,p.longestLine],[7,7,3]);
  assert.deepEqual(p.repeatedOpeningLines,[[1,3]]);
});
test('unsupported tools and bad arguments fail',()=>{
  assert.equal(ask('tools/call',{name:'other'}).error.code,-32602);
  for(const args of [{scene:' '},{scene:'word',cut:76},{scene:'a'.repeat(12001)},{scene:'ok',extra:true}])assert.equal(check(args).isError,true);
});
