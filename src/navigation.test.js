import test from 'node:test';
import assert from 'node:assert/strict';
import {screens,screenHash,screenFromHash} from './navigation.js';
test('every workspace has a unique, round-trippable history URL',()=>{
 const names=Object.keys(screens);assert.equal(new Set(names.map(screenHash)).size,names.length);
 for(const name of names)assert.equal(screenFromHash(screenHash(name)),name);
});
test('unknown navigation never selects a missing screen',()=>{
 for(const hash of ['','#/missing','#workspace'])assert.equal(screenFromHash(hash),'Live Analysis');
 assert.equal(screenHash('missing'),'#/live');
});
