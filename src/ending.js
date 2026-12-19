import {FIRST_COACH,DOOR_OFFSET} from './locomotive.js';
// The final train is independent of the dilemma train. The platform remains
// real while the player decides, with no time limit and no moral score.
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>v*v*(3-2*v);
export const PLATFORM_TRAIN_Z=5;
export const BOARDING_Z=PLATFORM_TRAIN_Z-FIRST_COACH-DOOR_OFFSET;
const CLOSE_MS=850,STOW_MS=750,WAIT_MS=CLOSE_MS+STOW_MS;
export function boardingAccess(phase,state){
 if(phase==='station')return {door:1,steps:1};
 if(phase!=='reflection'||!state||state.stage==='complete')return null;
 if(state.choice!=='stay')return {door:1,steps:1};
 if(state.elapsed>=WAIT_MS)return null;
 return {door:1-ease(clamp(state.elapsed/CLOSE_MS)),
         steps:1-ease(clamp((state.elapsed-CLOSE_MS)/STOW_MS))};
}
export const ENDING_DURATION=Object.freeze({board:4600,stay:6200});

export function beginEnding(){
 return {stage:'choice',choice:null,elapsed:0};
}
export function chooseEnding(state,choice){
 if(state?.stage!=='choice'||!Object.hasOwn(ENDING_DURATION,choice))return state;
 return {stage:'transition',choice,elapsed:0};
}
export function advanceEnding(state,dt,{skip=false,reduced=false}={}){
 if(state?.stage!=='transition')return state;
 const duration=ENDING_DURATION[state.choice];
 const elapsed=skip||reduced?duration:Math.min(duration,state.elapsed+Math.max(0,Number.isFinite(dt)?dt:0));
 return {...state,elapsed,stage:elapsed===duration?'complete':'transition'};
}
// Preserve the stationary train throughout the open question. Remaining on
// the platform moves it down the actual rails, then fog hides it at distance.
// Boarding instead approaches the existing train and fades the view away.
export function platformTrain(phase,state){
 if(phase==='station')return {z:PLATFORM_TRAIN_Z,alpha:1};
 if(phase!=='reflection'||!state)return null;
 if(state.stage==='choice')return {z:PLATFORM_TRAIN_Z,alpha:1};
 if(state.stage==='complete')return null;
 if(state.choice==='board')return {z:PLATFORM_TRAIN_Z,alpha:1};
 const u=clamp((state.elapsed-WAIT_MS)/(ENDING_DURATION.stay-WAIT_MS));
 const z=PLATFORM_TRAIN_Z+106*u*u;
 const alpha=1-ease(clamp((z-66)/45));
 return {z,alpha};
}
export function endingPresentation(state){
 if(state?.stage==='complete')return {progress:1,fade:1,approach:1};
 if(state?.stage!=='transition')return {progress:0,fade:0,approach:0};
 const u=clamp(state.elapsed/ENDING_DURATION[state.choice]);
 return state.choice==='board'
 ?{progress:u,fade:ease(clamp((u-.65)/.33)),approach:ease(clamp((u-.12)/.86))}
 :{progress:u,fade:ease(clamp((u-.79)/.21)),approach:0};
}
// Two concrete details from the preceding dilemmas tie the return ticket to
// the player's own journey. Neither ending declares their decisions correct.
export function endingQuestion(answers){
 const lost=!!answers[3]?.pull, uncertain=!!answers[2]?.pull;
 return [
  lost?'Your bag is gone. A ticket waits on the bench.':'Your bag waits beside the bench. A ticket lies on the seat.',
  uncertain?'The inquiry is still open. There are questions no one can answer.':'The evidence survives. The truth is still waiting to be heard.',
  'On the reverse, in your handwriting: “You made your choices. You had your reasons. Would you make them again?”'
 ];
}
export function endingWords(choice,answers){
 const lost=!!answers[3]?.pull;
 const echo=(answers[0]?.pull?'The older passenger':'The younger passenger')+' and '+(answers[1]?.pull?'five strangers':'the person you love')+' will have another morning. You remember the others, too.';
 if(choice==='board')return {
  title:'What you carry',echo,
  moment:lost?'As the doors close, the worker lifts a hand. You lift yours.':'Your keys knock against the carriage wall as you put your bag down.',
  reflection:answers[1]?.pull?'In the dark glass you see the kitchen again. You reach across to turn the blue cup by its handle.':'You rehearse the first thing you’ll say when you get home. Then you start again.',
  closing:'Between two clicks of the wheels, you hear the clock tick.'
 };
 return {
  title:'What remains',echo,
  moment:'You watch the last train recede into the mist.',
  reflection:lost?'The worker sits beside you and unscrews the flask. You pass the lid back and forth until the tea is gone.':'You sit beside the worker’s flask. By the time you wrap your hands around it, the metal is cold.',
  closing:''
 };
}

// Face the near end of the stopped train before stepping up the platform.
// Preserve any completed turns in the angle so the camera never unwinds them.
export function boardingPose(start,progress){
 const u=clamp(progress),walk=ease(clamp((u-.12)/.86));
 const x=start.x+(2.36-start.x)*ease(clamp((u-.32)/.66));
 const door=BOARDING_Z;
 const z=start.z+(door-.06-start.z)*walk;
 const aim=Math.atan2(1.26-x,door-z);
 const delta=Math.atan2(Math.sin(aim-start.a),Math.cos(aim-start.a));
 return {x,z,a:start.a+delta*ease(clamp(u/.37))};
}

export function minuteBeat(ms,reduced=false){
 const roll=clamp((ms-4200)/860);
 return {depart:ms>=4200,offset:reduced?Number(roll>=.5):ease(roll),finished:roll===1};
}
