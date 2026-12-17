const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
vm.runInThisContext(fs.readFileSync(require('node:path').join(__dirname,'../docs/engine.js'), 'utf8'))
const ex = {id:'chest', min:8, max:12, rir:2, step:2.5, sets:3, strategy:'load'}
const s = (kg, reps, rir=2) => ({kg,reps,rir})
const day = (...sets) => ({sets, pain:false})
const baseline = day(s(100,10),s(100,9),s(100,8))
const cap = day(s(100,12),s(100,12),s(100,12))
const ask = (index=0,today=[],history=[baseline],exercise={}) => recommend({exercise:{...ex,...exercise},index,today,history})
let tests = 0
function verify(result, kg, reps) {
  const {reason, ...rest} = result
  assert.deepEqual(rest,{kg,reps})
  assert.ok(reason && reason.length < 85, reason)
  tests++
}
verify(ask(), 102.5,10)
verify(ask(0,[],[baseline],{step:1.25}),101.25,10)
verify(ask(1),100,10)
verify(ask(2),100,9)
verify(ask(1,[s(102.5,11,3)]),102.5,10)
verify(ask(1,[s(102.5,10)]),102.5,9)
verify(ask(1,[s(102.5,9)]),100,10)
verify(ask(1,[s(102.5,8,0)]),97.5,9)
verify(ask(1,[s(97.5,8)]),97.5,8)
verify(ask(0,[],[]),null,8)
verify(ask(1,[s(45,10)],[]),45,10)
verify(ask(1,[s(45,9,0)],[]),42.5,9)
verify(ask(0,null,[{...baseline,pain:true}]),null,8)
verify(ask(1,[{...s(75,8),pain:true}]),null,8)
verify(ask(0,null,[day(null),baseline]),102.5,10)
verify(ask(0,null,[day(s(100,10,null))]),100,10)
verify(ask(0,[],[baseline],{strategy:'reps'}),100,11)
verify(ask(0,[],[cap],{strategy:'reps'}),102.5,8)
verify(ask(0,[],[cap],{strategy:'knee'}),100,12)
verify(ask(0,[],[cap],{strategy:'body'}),0,12)
verify(ask(0,[],[baseline],{strategy:'body'}),0,11)
verify(ask(0,[],[baseline],{strategy:'load',step:10}),100,11)
verify(ask(0,[],[baseline, day(s(100,11)),cap]),97.5,10)
verify(ask(0,[],[baseline, cap]),100,10)
verify(ask(2,[null,s(50,10)], [day(s(50,11))]),50,10)
verify(ask(2,[null,s(52.5,9)], [day(null,s(52.5,9))]),52.5,9)
verify(ask(0,[],[day(s(25,7,1))]),22.5,8)
verify(ask(0,[],[day(s(25,9,2))],{strategy:'knee',rir:4}),null,8)
verify(ask(0,[],[day(s(100,10,3),s(100,10,3))],{id:'barbell',max:10,rir:3,sets:2}),102.5,10)
verify(ask(0,[],[day(s(100,10,3),s(100,9,3))],{id:'barbell',max:10,rir:3,step:1.25,sets:2}),101.25,10)
console.log(tests, 'deterministic scenarios passed')
let seed=49491
const rand = n => (seed=(Math.imul(1664525,seed)+1013904223)>>>0)%n
const build = ()=>rand(9) === 0 ? null:s(5+2.5*rand(50),1+rand(14),rand(8)<7?rand(5):null)
const days = ()=> Array.from({length: rand(5)},()=>day(...Array.from({length:rand(5)},build)))
for (let i=0;i<10000;i++) {
 const n=rand(5)
 const body=rand(10)===0
 const strategy=body?'body':['load','reps','knee'][rand(3)]
 const history=days()
 const today=Array.from({length:n},build)
 const exercise={...ex,min:5+rand(4),max:9+rand(4),rir:1+rand(4),step:[.625,1.25,2.5,5,0][rand(5)],strategy}
 const input={exercise,index:n,history,today}
 const encoded=JSON.stringify(input)
 const result=recommend(input)
 assert.equal(encoded,JSON.stringify(input))
 const {kg,reps,reason}=result
 assert.ok(kg===null || (Number.isFinite(kg) && kg>=0))
 assert.ok(reps>=exercise.min && reps<=exercise.max)
 assert.ok(reason.length<85,reason)
 if(body)assert.equal(kg,0)
 const prior=history.find(x=>x.sets[n])?.sets[n]
 if(prior && strategy==='knee' && kg!==null)assert.ok(kg<=prior.kg)
 if(prior && strategy!=='body' && kg!==null)assert.ok(kg<=prior.kg+exercise.step)
 if(today.filter(Boolean).length && kg!==null)assert.ok(kg<=today.filter(Boolean).at(-1).kg)
}
console.log('10,000 randomized cases passed')
