// Verify the immutable bytes expected by the offline install. Use --refresh
// only when deliberately building a new release, then update its revision.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const worker=new URL('./sw.js',import.meta.url),source=await readFile(worker,'utf8');
const match=source.match(/const hashes=(\{[^\n]*\});/);
assert(match,'Worker integrity manifest must be present');
const current=JSON.parse(match[1]),next={};
for(const f of Object.keys(current))next[f]=createHash('sha256').update(await readFile(new URL('./'+f,import.meta.url))).digest('hex');
if(process.argv.includes('--refresh'))await writeFile(worker,source.replace(match[0],'const hashes='+JSON.stringify(next)+';'));
else assert.deepEqual(next,current,'bundled file differs from the offline manifest');
console.log(Object.keys(next).length,'Sand Flow resources with byte-exact offline integrity');
