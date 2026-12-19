import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
test('opening quotation precedes the title, with the continuation held in a template',()=>{
 const opening=html.split('<section id="cover">')[1].split('<div id="intro">')[0];
 assert.ok(opening.includes('If I had a world of my own'));
 assert.ok(opening.includes("what it isn't - "));
 assert.ok(!opening.includes('contrariwise'));
 const close=html.split('<template id="aliceClosing">')[1].split('</template>')[0];
 assert.ok(close.includes("and contrariwise, what it is, it wouldn't be"));
 assert.ok(close.includes("And what it wouldn't be, it would, you see?"));
 assert.ok(close.includes('- Alice'));
});
test('the shared completion screen places the continuation after the clock',()=>{
 const end=code.split('function showFinale(){')[1].split('function key(')[0];
 assert.ok(end.includes('23:17')&&end.indexOf('aliceClosing')>end.indexOf('23:17'));
 assert.ok(end.indexOf('aliceClosing')<end.indexOf('Begin again'));
 assert.equal(code.match(/aliceClosing/g).length,1);
});
