import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('mobile motion stays active across OS changes without disabling desktop preferences',()=>{
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');
 const ctx={touchDevice:{matches:true},motionPreference:{matches:true},reduced:true,
   document:{body:{classList:{toggle(name,on){assert.equal(name,'reduced');ctx.cssReduced=on}}}}};
 runInNewContext(game.slice(game.indexOf('function syncMotion()'),game.indexOf('motionPreference.addEventListener')),ctx);
 for(const [touch,preference,expected] of [[true,true,false],[true,false,false],[false,false,false],[false,true,true],[true,true,false]]){
  ctx.touchDevice.matches=touch;ctx.motionPreference.matches=preference;ctx.syncMotion();
  assert.equal(ctx.reduced,expected);
  assert.equal(ctx.cssReduced,expected);
 }
 assert.doesNotMatch(css,/prefers-reduced-motion/);
});
