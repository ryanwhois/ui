import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projectPoint,dragBounds,intersect,traceSignal} from './lib/inspection-canvas.ts'
const a={x:10,y:15,width:40,height:20},b={x:100,y:100,width:800,height:400}
test('inverts letterboxed coordinates',()=>{
 const p={x:30,y:20}
 assert.deepEqual(projectPoint(projectPoint(p,a,b),b,a),p)
 assert.throws(()=>projectPoint(p,{...a,width:0},b))
})
test('reverse drag clips to the visible area and rejects empty selections',()=>{
 assert.deepEqual(dragBounds({x:80,y:50},{x:0,y:0},a),a)
 assert.equal(intersect(a,b),null)
 assert.equal(dragBounds({x:30,y:20},{x:30,y:20},a),null)
})
test('missing samples do not imply continuity',()=>{
 let strokes=0,dots=0
 const ctx=new Proxy({stroke(){strokes++},arc(){dots++}}, {get:(o,k)=>o[k]??(()=>{})})
 traceSignal(ctx,[a,a,null,b,{x:NaN,y:0},a,b],'red')
 assert.deepEqual([strokes,dots],[2,1])
})
