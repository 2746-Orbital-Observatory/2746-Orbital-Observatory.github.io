/* Native immersive VR adapter for the existing Three.js r180 observatory.
 * No network, recording, tracking storage, or automatic session request. */
(function (root) {
  'use strict';
  const MODE = 'immersive-vr';
  const OPTIONS = {requiredFeatures:['local-floor'], optionalFeatures:['bounded-floor']};
  const safePoint = (x,z,stations) => Number.isFinite(x)&&Number.isFinite(z)&&
    Math.hypot(x,z)>=4.35&&Math.hypot(x,z)<=12.85&&
    stations.every(s=>Math.hypot(x-s.point.x,z-s.point.z)>=1.35);
  const turnStep = (axis,latched) => Math.abs(axis)<.28 ? {step:0,latched:false} :
    !latched&&Math.abs(axis)>.72 ? {step:-Math.sign(axis)*Math.PI/6,latched:true} : {step:0,latched};
  function createSessionControl({xr, button, status, renderer, onBegin, onEnd}) {
    let session=null, starting=false, supported=false, begun=false, generation=0;
    const show=(label,detail,enabled)=>{button.textContent=label;button.disabled=!enabled;button.title=detail;status.textContent=detail;};
    async function probe(){
      const n=++generation;if(starting||session)return;
      if(!xr||!renderer){supported=false;show('VR unavailable','A compatible WebXR headset and 3D browser are required.',false);return;}
      try{const ok=await xr.isSessionSupported(MODE);if(n!==generation||starting||session)return;
        supported=!!ok;show(ok?'Enter VR':'VR unavailable',ok?'Start immersive VR with a headset.':'No immersive VR headset is available. Desktop and phone controls still work.',ok);
      }catch{if(n===generation){supported=false;show('VR unavailable','Immersive VR is not available in this browser.',false);}}
    }
    function ended(){
      if(!session&&!starting&&!begun)return;
      session=null;starting=false;
      if(begun){begun=false;onEnd();}
      show('Enter VR','VR ended. Desktop controls restored.',supported);
    }
    async function stop(){
      if(!session)return;
      try{await session.end();}catch{show('Exit VR','Use the headset system menu to exit VR.',true);}
    }
    async function activate(){
      if(session){if(!starting)await stop();return;}
      if(!supported||starting)return;
      starting=true;++generation;show('Starting VR…','Waiting for your headset.',false);
      let requested=null;
      try{
        // Call directly inside the actual click; do not await another operation first.
        requested=await xr.requestSession(MODE,OPTIONS);
        session=requested;session.addEventListener('end',()=>queueMicrotask(ended),{once:true});
        renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
        begun=true;onBegin(requested);
        await renderer.xr.setSession(requested);
        if(session===requested){starting=false;show('Exit VR','Use the in-world menu or headset system menu to leave VR.',true);}
      }catch{
        if(requested){try{await requested.end();}catch{}}
        ended();show('Enter VR','VR could not start. Desktop controls are still available; retry when your headset is ready.',supported);
      }
    }
    button.addEventListener('click',activate);
    xr?.addEventListener?.('devicechange',probe);
    renderer?.xr.addEventListener('sessionend',ended);
    probe();
    return {probe,stop,activate,get active(){return begun},get session(){return session}};
  }

  function install(options) {
    const {renderer,scene,camera,stations,guides,targets,constructors,desktop} = options;
    const button=document.getElementById('world-vr'),status=document.getElementById('world-vr-status');
    if(!button||!status)return null;
    if(!renderer){createSessionControl({xr:null,button,status,renderer:null});return null;}
    const {Group,Vector3,Raycaster,Plane,Mesh,PlaneGeometry,CylinderGeometry,Material,CanvasTexture,ColorSpace}=constructors;
    const rig=new Group(),panel=new Group(),raycaster=new Raycaster(),floor=new Plane(new Vector3(0,1,0),0);
    const look=new Vector3(),origin=new Vector3(),direction=new Vector3(),hitPoint=new Vector3();
    const menuTargets=[],controllers=[];let turnLatch=new WeakMap();
    let menuStation=null,pendingStation=null,latestHead={x:0,z:0},menuTexture=null;
    const color=0x9ff6d7;
    function resetHead(){latestHead={x:0,z:0};}
    function headWorld(){
      const c=Math.cos(rig.rotation.y),s=Math.sin(rig.rotation.y);
      return {x:rig.position.x+latestHead.x*c+latestHead.z*s,z:rig.position.z-latestHead.x*s+latestHead.z*c};
    }
    function relocate(x,z){
      if(!safePoint(x,z,stations))return false;
      const c=Math.cos(rig.rotation.y),s=Math.sin(rig.rotation.y);
      rig.position.x=x-latestHead.x*c-latestHead.z*s;
      rig.position.z=z+latestHead.x*s-latestHead.z*c;
      return true;
    }
    function snap(delta){
      const h=headWorld();rig.rotation.y+=delta;
      const c=Math.cos(rig.rotation.y),s=Math.sin(rig.rotation.y);
      rig.position.x=h.x-latestHead.x*c-latestHead.z*s;
      rig.position.z=h.z+latestHead.x*s-latestHead.z*c;
    }
    function guideTexture(title,lines){
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=640;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#0c1929';ctx.fillRect(0,0,1024,640);
      ctx.strokeStyle='#9ff6d7';ctx.lineWidth=5;ctx.strokeRect(10,10,1004,620);
      ctx.fillStyle='#9ff6d7';ctx.font='bold 38px system-ui';ctx.fillText(title,38,58,948);
      ctx.fillStyle='#eef9ff';ctx.font='29px system-ui';let y=112;
      for(const text of lines){let line='';for(const word of text.split(/\s+/)){const n=line?line+' '+word:word;if(ctx.measureText(n).width>936&&line){ctx.fillText(line,38,y);y+=37;line=word;}else line=n;}if(line){ctx.fillText(line,38,y);y+=42;}if(y>475)break;}
      ctx.fillStyle='#16394a';ctx.fillRect(38,514,290,86);ctx.fillRect(367,514,290,86);ctx.fillRect(696,514,290,86);
      ctx.fillStyle='#b9f8e7';ctx.font='bold 27px system-ui';ctx.textAlign='center';
      ctx.fillText(menuStation?'Open in 2D':'Close menu',183,567);
      ctx.fillText(menuStation?'Close guide':'Back to deck',512,567);ctx.fillText('Exit VR',841,567);
      const tex=new CanvasTexture(canvas);tex.colorSpace=ColorSpace;return tex;
    }
    const panelMat=new Material({color:0xffffff});
    const panelMesh=new Mesh(new PlaneGeometry(2.2,1.375),panelMat);panel.add(panelMesh);
    panelMesh.userData.xrMenu=true;menuTargets.push(panelMesh);panel.visible=false;scene.add(panel);
    function showMenu(station=null){
      menuStation=station;
      const h=headWorld(),yaw=rig.rotation.y;
      // Use current tracked head orientation without moving the viewer.
      camera.getWorldDirection(look);look.y=0;
      if(look.lengthSq()<.01)look.set(-Math.sin(yaw),0,-Math.cos(yaw));else look.normalize();
      panel.position.set(h.x+look.x*1.8,1.65,h.z+look.z*1.8);
      panel.rotation.y=Math.atan2(h.x-panel.position.x,h.z-panel.position.z);
      panel.visible=true;
      const g=station&&guides[station.id];
      const lines=g?[g.goal,...g.steps.map(([label,desc])=>label+': '+desc),'Open research exits VR to the original interactive station.']:
        ['Point the controller at the deck floor and press trigger to teleport.','Point at a station screen to travel there and open its guide.','Thumbstick left/right turns 30 degrees. Grip opens this menu.','Stay within your real-world play area.'];
      menuTexture?.dispose();menuTexture=guideTexture(g?station.title:'VR Observatory',lines);panelMat.map=menuTexture;panelMat.needsUpdate=true;
    }
    function stationSelect(station){
      if(!station)return;
      const h=headWorld();
      if(Math.hypot(h.x-station.point.x,h.z-station.point.z)>3.05){
        const x=7.35*Math.cos(station.angle),z=7.35*Math.sin(station.angle);
        if(!relocate(x,z))return;
      }
      desktop.select(station);showMenu(station);
    }
    function controllerSelect(controller){
      if(!control.active||!controller.visible)return;
      rig.updateMatrixWorld(true);panel.updateMatrixWorld(true);
      controller.getWorldPosition(origin);direction.set(0,0,-1).transformDirection(controller.matrixWorld);raycaster.set(origin,direction);
      const menuHit=panel.visible&&raycaster.intersectObjects(menuTargets,false)[0];
      const stationHit=raycaster.intersectObjects(targets,false)[0];
      if(menuHit&&(!stationHit||menuHit.distance<=stationHit.distance)){
        const uv=menuHit.uv;if(!uv||uv.y>.20)return;
        if(uv.x>.67){control.stop();return;}
        if(uv.x<.33&&menuStation){pendingStation=menuStation;control.stop();return;}
        panel.visible=false;return;
      }
      if(stationHit){stationSelect(stationHit.object.userData.station);return;}
      if(raycaster.ray.intersectPlane(floor,hitPoint)&&direction.y<-.10&&origin.distanceTo(hitPoint)<16){
        if(relocate(hitPoint.x,hitPoint.z))panel.visible=false;
      }
    }
    for(let i=0;i<2;i++){
      const controller=renderer.xr.getController(i),beam=new Mesh(new CylinderGeometry(.006,.006,3,6),new Material({color}));
      beam.rotation.x=Math.PI/2;beam.position.z=-1.5;beam.visible=false;controller.add(beam);
      controller.addEventListener('connected',()=>{beam.visible=true});
      controller.addEventListener('disconnected',()=>{beam.visible=false});
      controller.addEventListener('select',()=>controllerSelect(controller));
      controller.addEventListener('squeeze',()=>{if(control.active)showMenu()});
      rig.add(controller);controllers.push(controller);
    }
    const control=createSessionControl({xr:navigator.xr,button,status,renderer,onBegin(){
      desktop.begin();resetHead();pendingStation=null;menuStation=null;panel.visible=false;
      const pose=desktop.pose();rig.position.set(pose.x,0,pose.z);rig.rotation.set(0,pose.yaw,0);
      camera.position.set(0,0,0);camera.rotation.set(0,0,0);
      scene.add(rig);rig.add(camera);rig.updateMatrixWorld(true);
      turnLatch=new WeakMap();
    },onEnd(){
      const h=headWorld(),yaw=rig.rotation.y;rig.remove(camera);scene.remove(rig);panel.visible=false;menuStation=null;resetHead();
      desktop.end(safePoint(h.x,h.z,stations)?h:null,yaw);
      if(pendingStation){const selected=pendingStation;pendingStation=null;desktop.open(selected);}
    }});
    let openingGuide=false;
    function update(_time,frame){
      if(!control.active||!frame)return;
      const ref=renderer.xr.getReferenceSpace(),p=ref&&frame.getViewerPose(ref);
      if(!p)return;
      latestHead={x:p.transform.position.x,z:p.transform.position.z};
      // Display controls once only, after a valid tracked frame.
      if(!openingGuide){openingGuide=true;showMenu();}
      for(const source of control.session?.inputSources||[]){
        const axes=source.gamepad?.axes;
        if(!axes?.length)continue;
        const axis=axes.length>=4?axes[2]:axes[0],result=turnStep(axis,turnLatch.get(source)||false);
        turnLatch.set(source,result.latched);if(result.step)snap(result.step);
      }
    }
    renderer.xr.addEventListener('sessionend',()=>{openingGuide=false;});
    return {get active(){return control.active},update,stop:control.stop};
  }
  const api={install,createSessionControl,safePoint,turnStep};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ObservatoryXR=api;
})(typeof globalThis!=='undefined'?globalThis:this);
