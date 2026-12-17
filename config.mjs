import {fileURLToPath} from 'node:url';
const file=fileURLToPath(new URL('./unshaded-scene.mjs',import.meta.url));
console.log(JSON.stringify({mcpServers:{'unshaded-scene':{command:process.execPath,args:[file]}}},null,2));
