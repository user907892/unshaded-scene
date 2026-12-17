export const sample = [
  'Nina: I just think that we should talk about why you sold the piano.',
  'Jules: It was taking up half of the room.',
  "Nina: I just think you could have called me first.",
  'Jules: You changed your number.'
].join('\n');

const tokens = s => s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? [];

export function scenePass(scene, cut = 25) {
  if (typeof scene !== 'string' || !scene.trim() || scene.length > 12000 ||
      !Number.isInteger(cut) || cut < 0 || cut > 75) throw Error('bad input');
  const rows = scene.split(/\r?\n/).map((s, i) => {
    const speech = s.match(/^\s*([\p{L}][\p{L} .’-]{0,32}):\s*(.+)$/u);
    const words = tokens(speech?.[2] || s);
    return {line:i+1, words:words.length, opening:words.slice(0,3).join(' ').toLowerCase(), dialogue:!!speech};
  }).filter(x=>x.words);
  if (!rows.length) throw Error('no words');
  const count = rows.reduce((n,row)=>n+row.words,0);
  const target = Math.max(1, Math.round(count*(1-cut/100)));
  const longest = rows.reduce((a,b)=>a.words>=b.words?a:b);
  const openings = new Map();
  for (const r of rows.filter(r=>r.words>=3)) {
    if (!openings.has(r.opening)) openings.set(r.opening,[]);
    openings.get(r.opening).push(r.line);
  }
  const repeated = [...openings.values()].filter(lines=>lines.length>1);
  return {
    words:count, targetWords:target, trimWords:count-target,
    dialogueLines:rows.filter(x=>x.dialogue).length,
    longestLine:longest.line, longestWords:longest.words, repeatedOpeningLines:repeated,
    brief:'Aim for '+target+' words, excluding speaker labels. Start with line '+longest.line+
      '. Keep the facts and distinct voices. Let one concrete detail carry the tension.'+
      (repeated.length?' Check whether the repeated openings are deliberate.':'')
  };
}
export function report(scene,cut) {
  const p=scenePass(scene,cut);
  return [
    'Unshaded • local scene check • no generation',
    p.words+' words → '+p.targetWords+' target ('+p.trimWords+' to trim).',
    p.dialogueLines+' labeled dialogue lines. Longest line '+p.longestLine+' ('+p.longestWords+' words).',
    ...p.repeatedOpeningLines.map(set=>'Same opening on lines '+set.join(', ')+'.'),
    p.brief
  ].join('\n');
}
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
const tool={
  name:'unshaded_scene_check',
  description:'Measure an English fiction excerpt locally. Counts words excluding Name: tags, locates repeated three-word openings and builds a trim brief. No model call or file access.',
  inputSchema:{type:'object',additionalProperties:false,required:['scene'],properties:{
    scene:{type:'string',minLength:1,maxLength:12000},
    cut:{type:'integer',minimum:0,maximum:75,default:25,description:'Percentage to cut'}
  }},
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
};
let ready=false,initialized=false;
function reply(id,data) {
  process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,...data})+'\n');
}
function handle(raw) {
  let m;
  try{m=JSON.parse(raw)}catch{return reply(null,{error:{code:-32700,message:'Parse error'}})}
  if(m?.jsonrpc!=='2.0'||typeof m.method!=='string')return reply(null,{error:{code:-32600,message:'Invalid request'}});
  if(m.id===undefined){
    if (m.method==='notifications/initialized' && initialized) ready=true;
    return;
  }
  if (!['string','number'].includes(typeof m.id)) return reply(null,{error:{code:-32600,message:'Invalid id'}});
  const ok=result=>reply(m.id,{result});
  const fail=(code,message)=>reply(m.id,{error:{code,message}});
  if(m.method==='initialize'){
    if(!m.params?.protocolVersion||initialized)return fail(-32602,'Invalid initialize');
    initialized=true;
    return ok({protocolVersion:versions.includes(m.params.protocolVersion)?m.params.protocolVersion:versions[0],
      capabilities:{tools:{}},serverInfo:{name:'unshaded-scene',version:'0.1.0'}});
  }
  if(m.method==='ping')return ok({});
  if(!ready)return fail(-32002,'Initialize first');
  if(m.method==='tools/list')return ok({tools:[tool]});
  if(m.method!=='tools/call')return fail(-32601,'Method not found');
  if(m.params?.name!==tool.name)return fail(-32602,'Unknown tool');
  const args=m.params.arguments;
  try{
    if(!args || Object.keys(args).some(k=>!['scene','cut'].includes(k))) throw Error();
    const analysis=scenePass(args.scene,args.cut);
    return ok({content:[{type:'text',text:JSON.stringify(analysis)}]});
  }catch{
    return ok({isError:true,content:[{type:'text',text:'Supply 1–12,000 characters of text containing words and a whole percentage from 0 to 75.'}]});
  }
}
let line='';
process.stdin.setEncoding('utf8');
for await(const chunk of process.stdin) {
  line+=chunk;
  let end;
  while((end=line.indexOf('\n'))>=0) {
    if(end>100000)process.exit(1);
    const raw=line.slice(0,end).trim();
    line=line.slice(end+1);
    if(raw)handle(raw);
  }
  if(line.length>100000)process.exit(1);
}
