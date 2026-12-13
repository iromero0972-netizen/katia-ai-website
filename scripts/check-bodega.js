#!/usr/bin/env node
// Ensure the interactive view and UHD scene agree, including after midnight.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {create,sample}=require('../assets/bodega-charts');
const template=fs.readFileSync(__dirname+'/../assets/bodega.csv','utf8').trim().split(/\r?\n/).slice(1);
assert.deepEqual(sample,template.map(row=>row.split(',').map(Number)));
const day=create();
assert.deepEqual(day.shifts.map(s=>[s.ready,s.pending,s.used,s.minutes]),[
 [304,16,78,24],[388,52,90,84],[180,4,53,11]
]);
assert.equal(day.frame(18/23).detail,'00:00 – 01:00');
assert.equal(day.frame(1).detail,'05:00 – 06:00');
assert.equal(day.frame(8/23,0).zoneInfo,'Zona A · 6% libre');
const zero=sample.map(([start])=>[start,0,...Array(12).fill(0)]);
const busy=sample.map(([start])=>[start,9999,0,0,0,0,9998,0,0,0,100,100,100,100]);
assert.equal(create(busy,true).shifts[0].estimate,'No recent output');
assert.equal(create(zero).shifts[1].estimate,'Sin pedidos pendientes');
for(const mobile of [false,true])for(const en of [true,false])for(const rows of [sample,zero,busy]){
 const view=create(rows,en,mobile);
 const refs={};
 for(const [,key] of view.scene(0).matchAll(/data-w="([^"]+)"/g)){
  assert.ok(!refs[key]);
  refs[key]={setAttribute(name,value){assert.doesNotMatch(String(value),/NaN|Infinity|undefined/)}};
 }
 for(let n=0;n<=230;n++){
  const p=n/230;
  const r=view.paint(refs,p,-1);
  assert.equal(r.index,Math.round(p*23));
  assert.equal(refs.active.textContent,r.s.orders[r.j]);
  assert.equal(refs.val1.textContent,r.values[1]);
  assert.equal(refs.estimate.textContent,r.s.estimate);
  if(n%10===0)assert.doesNotMatch(view.scene(p),/NaN|Infinity|undefined/);
 }
}
console.log('Warehouse checks passed for both languages, sizes, and all 24 hours.');
