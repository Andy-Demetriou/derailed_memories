// Camera rotation is independent of the decision lock. Only the action that
// changes the route and walking are restricted, not looking around.
export function canTurnInPhase(phase){
  return ['explore','station','ready','deciding','committed','after'].includes(phase);
}
export function journeyAction(phase,key,{direction=0}={}){
  if((key==='a'||key==='d')&&canTurnInPhase(phase))return key==='a'?'turnLeft':'turnRight';
  switch(phase){
    case 'station':
    case 'ready':
      return key==='e'?'interact':null;
    case 'committed':
      return null; // the result is locked, but camera turns are handled above
    case 'after':
      return key==='w'?'advance':null;
    case 'deciding':
      if(key==='e')return 'interact';

      return null;
    case 'explore':
      if(key==='e')return 'interact';
      if(direction===0||direction===2){
        if(key==='w')return 'walkForward';
        if(key==='s')return 'walkBack';
      }
      return null;
    default:return null;
  }
}

// Map both layouts to the existing discrete actions.
const directions=new Map([['ArrowUp','w'],['ArrowDown','s'],['ArrowLeft','a'],['ArrowRight','d']]);
export function controlKey(key){
 if(key===' '||key==='Spacebar'||key==='Space')return 'e';
 return directions.get(key)??key.toLowerCase();
}

// Flip on release so Shift+Tab can move focus without turning the photo.
export function photoShift(){
 let pending=false;
 return {
  down(e,reading){
   if(e.key!=='Shift'||!reading||e.ctrlKey||e.altKey||e.metaKey)pending=false;
   else if(!e.repeat)pending=true;
  },
  up(e){
   if(e.key!=='Shift')return false;
   const flip=pending;
   pending=false;
   return flip;
  },
  cancel(){pending=false}
 };
}
