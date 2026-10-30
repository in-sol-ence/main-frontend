import assert from 'node:assert/strict';
import {vectorRoute, searchTopic, vectorQuestions, lessons, workedSteps, bloomSteps, spreadSteps, practiceQuestions, lessonClips, lessonClipUrl} from '../../dist/site/demo-engine.js';

assert.equal(vectorRoute([0,1,0,0]),'extension');
assert.equal(vectorRoute([0,1,0,1]),'magnitude');
assert.equal(vectorRoute([0,1,1,0]),'addition');
assert.equal(vectorRoute([1,1,0,0]),'components');
assert.equal(vectorRoute([0,0,1,0]),'components');
assert.equal(vectorRoute([3,3,3,3]),'components');
for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
  const route=vectorRoute([a,b,c,d]);
  const expected=a!==0||b!==1?'components':c!==0?'addition':d!==0?'magnitude':'extension';
  assert.equal(route,expected);
  assert.ok(lessons[route].check.choices[lessons[route].check.correct]);
}
assert.equal(searchTopic('What is Bloom’s two sigma problem?'),'bloom');
assert.equal(searchTopic('Bloom\'s two-sigma problem'),'bloom');
assert.equal(searchTopic('Explain 2 sigma'),'bloom');
assert.equal(searchTopic('Help with vectors'),'vectors');
assert.equal(searchTopic('a vector'),'vectors');
assert.equal(searchTopic('unsupported subject'),null);
assert.equal(searchTopic('<script>alert(1)</script>'),null);
assert.equal(searchTopic(''),null);
assert.equal(vectorQuestions.length,4);
for(const route of Object.keys(lessons)){
  assert.equal(workedSteps[route].length,3);
  assert.ok(workedSteps[route].every(step=>step.title&&step.text&&step.math));
  const practice=practiceQuestions[route];
  assert.ok(practice.choices[practice.correct]&&practice.hint&&practice.explanation);
}
assert.equal(practiceQuestions.components.choices[practiceQuestions.components.correct],'2 left, 3 up');
assert.equal(practiceQuestions.addition.choices[practiceQuestions.addition.correct],'(3, 1)');
assert.equal(practiceQuestions.magnitude.choices[practiceQuestions.magnitude.correct],String(Math.hypot(5,12)));
assert.equal(practiceQuestions.extension.choices[practiceQuestions.extension.correct],'(1, 4)');
assert.equal(practiceQuestions.bloom.choices[practiceQuestions.bloom.correct],`${(65-50)/5} standard deviations`);
assert.equal(bloomSteps.length,3);
assert.equal(spreadSteps.length,2);
console.log('PASS: 256 diagnostic routes, worked-step coverage, route-specific practice arithmetic, hints and search routing.');

for(const clip of Object.values(lessonClips)){
  assert.ok(clip.end>clip.start&&clip.end-clip.start<=30);
  assert.match(clip.id,/^[A-Za-z0-9_-]{11}$/);
  assert.ok(clip.watchFor&&clip.takeaway&&clip.choices[clip.correct]);
  const url=new URL(lessonClipUrl(clip));
  assert.equal(url.hostname,'www.youtube-nocookie.com');
  assert.equal(Number(url.searchParams.get('start')),Math.floor(clip.start));
  assert.equal(Number(url.searchParams.get('end')),Math.ceil(clip.end));
  assert.equal(url.searchParams.get('enablejsapi'),'1');
  assert.equal(url.searchParams.get('autoplay'),'0');
  assert.equal(url.searchParams.get('cc_load_policy'),'1');
}
console.log('PASS: sentence-aligned excerpts, retrieval questions, privacy-enhanced embeds and captions.');
