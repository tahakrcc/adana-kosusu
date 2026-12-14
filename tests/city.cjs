const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=f=>fs.readFileSync(__dirname+'/../assets/'+f+'.js','utf8');
const questions=vm.runInNewContext(code('quiz')+';questions01');
assert.equal(questions.length,50);assert.equal(new Set(questions.map(q=>q[0])).size,50);
for(const [q,a,b,c,img] of questions){
 assert.equal(new Set([a,b,c]).size,3);if(img)assert(fs.existsSync('assets/'+img+(img==='kurus'?'.png':'.jpg')))
}
const draw=vm.runInNewContext(code('quiz')+';sampleQuiz01');
for(let round=0;round<1000;round++){
 const quiz=draw();
 assert.equal(quiz.length,10);
 assert.equal(new Set(quiz.map(row=>row[0])).size,10);
 assert.equal(quiz.filter(row=>row[4]).length,1);
 assert(!quiz.some(row=>/oyun|zıpla|vitamin bombası|karakter|koşucu|parkur|portakal pilot/i.test(row[0])));
}
const {newCourse,zones}=vm.runInNewContext(['citrus','transit-v2','transit','course'].map(code).join('\n')+';({newCourse,zones})',{window:{},foods:['kebap','şalgam','şırdan','bici','muzlu süt']});
assert.equal(zones.length,17);
for(let j=1;j<=80;j++){
 const old=newCourse(j,7);old.extend(3400,[]);
 assert(old.exits.flat().every(i=>i<11));
 assert(old.shows.every(s=>!['rain','slipper','drum'].includes(s.kind)));
 const a=newCourse(j),b=newCourse(j);a.extend(3400,[]);b.extend(3400,[]);
 assert.deepEqual(a.exits,b.exits);assert.deepEqual(a.shows,b.shows);
}
console.log('50 quiz questions, 17 zones, v7 compatibility and deterministic v8 routes OK')
