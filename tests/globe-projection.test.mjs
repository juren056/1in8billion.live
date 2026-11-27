import test from 'node:test';
import assert from 'node:assert/strict';
import {projectDot} from '../site/js/globe.js';
test('cached star projection preserves the original spherical geometry across cameras and poles',()=>{
 let seed=71831;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 for(let i=0;i<5000;i++){
  const lat=(random()-.5)*Math.PI,lon=(random()*2-1)*Math.PI,lat0=i<4?(i%2?-.5:.5)*Math.PI:(random()-.5)*Math.PI,lon0=(random()*2-1)*Math.PI,cl=Math.cos(lat);
  const dot=[lat,lon,.5,cl*Math.cos(lon),cl*Math.sin(lon),Math.sin(lat)],camera=[Math.sin(lat0),Math.cos(lat0),Math.sin(lon0),Math.cos(lon0)];
  const expected=[cl*Math.sin(lon-lon0),Math.sin(lat0)*cl*Math.cos(lon-lon0)-Math.cos(lat0)*Math.sin(lat),Math.sin(lat0)*Math.sin(lat)+Math.cos(lat0)*cl*Math.cos(lon-lon0)];
  const actual=projectDot(dot,camera);for(let axis=0;axis<3;axis++)assert(Math.abs(actual[axis]-expected[axis])<1e-12,'projection changed at sample '+i+' axis '+axis);
  assert(Math.abs(actual.reduce((n,x)=>n+x*x,0)-1)<1e-12,'unit sphere changed');
 }
});
