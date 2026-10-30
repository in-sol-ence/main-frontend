import assert from 'node:assert/strict';
import {createClipPlayer} from '../../dist/site/youtube-player.js';
import {lessonClips} from '../../dist/site/demo-engine.js';

let ready,stateChanged,loaded,destroyed=0,created=0;
const player={cueVideoById:options=>{loaded=options;},destroy:()=>{destroyed++;}};
globalThis.window={YT:{Player:function(frame,options){created++;ready=()=>options.events.onReady({target:player});stateChanged=state=>options.events.onStateChange({data:state,target:player});return player;}}};
const frame={};
await createClipPlayer(frame,lessonClips.bloom,()=>true);
assert.equal(frame.inert,true,'Play must wait until the precise excerpt is cued.');
ready();
stateChanged(5);
assert.equal(frame.inert,false,'The native player must become interactive once cued.');
assert.deepEqual(loaded,{videoId:'hJP5GqnTrNo',startSeconds:72.4,endSeconds:99.5});

await createClipPlayer(frame,lessonClips.vectors,()=>false);
assert.equal(created,1,'Cancelled requests must not create a player.');
let current=true;
await createClipPlayer(frame,lessonClips.vectors,()=>current);
current=false;ready();
assert.equal(destroyed,1,'A player becoming ready after navigation must be destroyed.');
assert.equal(loaded.videoId,'hJP5GqnTrNo','A cancelled player must not start a new video.');
delete globalThis.window;
console.log('PASS: paused cue with fractional boundaries and cancellation before/after player creation.');
