let apiReady;
function loadAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!apiReady)apiReady=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    const script=document.createElement('script');
    const timeout=setTimeout(()=>{apiReady=null;script.remove();reject(new Error('YouTube timed out.'));},12000);
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);previous?.();resolve(window.YT);};
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=()=>{clearTimeout(timeout);apiReady=null;script.remove();reject(new Error('YouTube could not load.'));};
    document.head.append(script);
  });
  return apiReady;
}

// The IFrame API supports fractional speech boundaries; URL parameters only support integers.
export async function createClipPlayer(frame,clip,isCurrent){
  frame.inert=true;
  const YT=await loadAPI();
  if(!isCurrent())return null;
  return new YT.Player(frame,{events:{onReady:event=>{
    if(!isCurrent()){event.target.destroy();return;}
    event.target.cueVideoById({videoId:clip.id,startSeconds:clip.start,endSeconds:clip.end});
  },onStateChange:event=>{
    if(event.data===5&&isCurrent())frame.inert=false;
  }}});
}
