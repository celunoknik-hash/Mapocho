(() => {
  const data = window.mapochoPress;
  const byId = id => document.getElementById('press-' + id);
  const player = byId('video');
  const picker = byId('window');
  const names = ['Blusa turquesa','Mujer del atril','Barba central','Documentos','Fondo derecho','Canoso','Barba derecha','Fondo izquierdo','Fondo central'];
  const letters = 'ABCDEFGHI';
  const metrics = ['Cierre ocular','Mandíbula','Cejas','Giro relativo','Rotación Ry'];
  const chapters = [
    [0,'Antes de la pregunta','Las autoridades están reunidas frente al atril. El plano general permite seguir a varias personas.'],
    [40.6,'Durante la pregunta','La periodista pregunta por los análisis del agua, la duración de la emergencia y la persistencia de los derrames.'],
    [63,'Pausa de 17 segundos','Varias personas giran la cabeza y se escuchan voces en segundo plano.'],
    [80.4,'Durante la respuesta','La ministra pide que el superintendente responda sobre los monitoreos y la descarga.'],
    [97,'Después de responder','El superintendente de Medio Ambiente toma la palabra.']
  ];
  let official, person, track, samples, lastFrame = -1, lastRow, lastChapter;
  const stamp = t => {
    const s = Math.round(t + (official ? 1610.32 : 0));
    return String(Math.floor(s / 60)).padStart(2,'0') + ':' + String(s % 60).padStart(2,'0');
  };
  const interval = r => stamp(r.start) + ' a ' + stamp(r.end);
  const phase = t => chapters.findLastIndex(([start]) => t + (official ? 0 : 40) >= start);
  function go(t,play=false) {
    player.currentTime = t;
    render(t,true);
    if (play) player.play().catch(() => { /* Reproducción manual disponible. */ });
  }
  function review(t) {
    go(t,true);
    if (matchMedia('(max-width: 820px)').matches) byId('stage').scrollIntoView({block:'nearest'});
  }
  function button(title,action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label',title);
    b.addEventListener('click',action);
    return b;
  }
  const people = names.map((name,i) => {
    const b = button(letters[i]+' · '+name+(i===1?' · SENAPRED':' · CHV'),()=>selectFace(i));
    const img = document.createElement('img');
    img.src='./prensa/'+letters[i]+'.jpg';
    img.alt='';
    b.append(img,letters[i]);
    byId('people').append(b);
    return b;
  });
  const boxes = names.map((name,i) => {
    const b=button('Seguir '+name,()=>choose(official,i,player.currentTime));
    const label=document.createElement('span');
    label.textContent=letters[i];
    b.append(label);
    byId('boxes').append(b);
    return b;
  });
  const gaze=byId('gaze').getContext('2d');
  const wave=byId('wave').firstElementChild.getContext('2d');
  const base=document.createElement('canvas');
  base.width=1200;base.height=62;
  let mode='pause', audioRows=[], directions=[];
  const toggles=[...document.querySelectorAll('[data-gaze]')];
  toggles.forEach(btn=>btn.onclick=()=>{
    mode=btn.dataset.gaze;
    if(mode==='off'||mode==='pause')turns.checked=mode==='pause';
    toggles.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    byId('guide').hidden=mode==='off';
    paintGaze(presented);
  });
  function selectFace(i){
    if(mode==='off'||!track||(mode==='pause'&&phase(player.currentTime)!==2))return choose(i===1,i);
    const playing=!player.paused;
    const time=player.currentTime-(official?40:0);
    if(official&&i===1)return;
    choose(false,i,time>=0&&time<57?time:undefined);
    if(playing)player.play().catch(()=>{});
  }
  const zoom=byId('eyes').getContext('2d');
  const overlay=byId('iris-check');
  let presented=0;
  function eyeFrame(seconds){
    // First SENAPRED display PTS is 1001/30000. Frame k in the original
    // matches frame k-1 of the edit, so the two offsets cancel in mediaTime.
    const sample=Math.max(0,Math.min(directions.length-1,seconds*(official?10000/1001:10)));
    const i=Math.floor(sample), f=sample-i;
    return people.map((_,k)=>{
      const a=directions[i]?.[k], b=directions[i+1]?.[k];
      const closest=f<.5?a:b;
      if(!closest?.[4])return null;
      if(!a||!b||Math.hypot(a[0]-b[0],a[1]-b[1])>24)return closest;
      const blend=Math.hypot(a[2]-b[2],a[3]-b[3])<28&&
        Math.hypot(a[2],a[3])>=10&&Math.hypot(b[2],b[3])>=10;
      return closest.map((n,k)=>!blend&&(k===2||k===3)?n:a[k]+f*(b[k]-a[k]));
    });
  }
  function magnify(r){
    const w=zoom.canvas.width,h=zoom.canvas.height;
    zoom.clearRect(0,0,w,h);
    const face=track[Math.round(presented*(official?10000/1001:10))];
    if(player.readyState<2||(!r&&!face)){
      zoom.fillStyle='#b9ccdc';
      zoom.font='24px sans-serif';
      zoom.textAlign='center';
      zoom.fillText('Sin lectura de ambos ojos',w/2,h/2+8);
      return;
    }
    const [x,y,,,,lx,ly,rx,ry]=r||[face[0],face[1]-face[3]*.12];
    const span=r?Math.max(54,Math.hypot(rx-lx,ry-ly)*1.98):face[2]*1.18;
    const s=w/span;
    const left=x-span/2,top=y-h/(2*s);
    const sx=player.videoWidth/1920,sy=player.videoHeight/1080;
    zoom.drawImage(player,left*sx,top*sy,span*sx,h/s*sy,0,0,w,h);
    if(!r||!overlay.checked)return;
    for(const [ix,iy] of [[lx,ly],[rx,ry]]){
      zoom.beginPath();
      zoom.arc((ix-left)*s,(iy-top)*s,19,0,Math.PI*2);
      zoom.lineWidth=6;zoom.strokeStyle='#08101bbc';zoom.stroke();
      zoom.lineWidth=3;zoom.strokeStyle='#65ffde';zoom.stroke();
    }
  }
  function presentEyes(time){
    presented=time;
    if(mode!=='off'&&track)paintGaze(time);
  }
  if(player.requestVideoFrameCallback){
    const onFrame=(_,meta)=>{
      player.requestVideoFrameCallback(onFrame);
      if(!player.seeking)presentEyes(meta.mediaTime);
    };
    player.requestVideoFrameCallback(onFrame);
  }
  overlay.onchange=()=>paintGaze(presented);
  for(const [id,step] of [['prev-eye',-.1],['next-eye',.1]]){
    byId(id).onclick=()=>{
      player.pause();
      go(Math.min(track.length/10-.04,Math.max(0,player.currentTime+step)));
    };
  }
  // Positions of heads annotated on the two 600 px wide previews. Time is
  // relative to the CHV clip. Each camera has its own framing and occlusions.
  const turns=byId('turns');
  const turnPositions={
    sen:{
      A:[[24,90,67],[26,99,65],[27.5,105,65],[28,105,65],[28.5,101,65],[31,100,65],[34,106,67],[36,100,67],[37,117,68],[38,128,68],[39.5,131,68],[40.4,110,67]],
      B:[[23,205,51],[24,205,51],[24.5,205,53],[25,208,50],[25.5,225,53],[26,252,46],[27,265,45],[27.5,249,50],[27.75,245,51],[28,245,51],[28.2,248,50],[28.5,258,45],[29,232,46],[30,228,47],[31,218,48],[32,212,49],[33,215,47],[34.5,224,44],[36,217,46],[39,220,47],[39.5,211,50],[40,230,45],[40.4,265,46]],
      C:[[31.5,260,62],[32.5,262,60],[33,256,61],[33.7,253,61],[33.95,249,61]],
      D:[[23.65,368,70],[24,385,70],[25,398,70],[26,405,69],[26.5,405,67],[27,384,69],[27.5,369,68],[28,382,67],[28.5,413,69],[29,417,67],[30,396,68],[31,409,71],[32,401,71],[33,390,70],[34,388,70],[35,380,70],[37,375,72],[39,377,68],[39.5,382,69],[40.4,410,66]],
      F:[[24,501,43],[25,494,43],[26.5,491,43],[27.5,476,46],[28,476,46],[28.5,476,46],[29.5,483,45],[30,486,47],[30.5,500,45],[31,511,46],[32,508,44],[32.5,497,42],[33,491,44],[35,490,44],[37,484,45],[39.5,503,43]],
      J:[[30.4,575,44],[31.1,566,46],[32.3,563,46]]
    },
    chv:{
      A:[[24,50,64],[25,55,65],[26,58,66],[27,68,67],[27.5,89,65],[28,97,65],[29,89,68],[30,104,67],[31,96,68],[32,112,68],[33,119,67],[34,129,65],[35,140,64],[36,118,64],[37,139,60],[38,163,65],[39.4,164,66],[40.4,172,65]],
      B:[[23,198,47],[24,198,47],[24.5,198,48],[25,198,46],[25.5,209,46],[26,234,43],[27,255,43],[27.5,249,41],[28,258,37],[28.5,276,39],[29,261,41],[30,270,39],[31,263,40],[32,264,39],[33,282,37],[34,285,36],[35,291,35],[36,279,34],[37,282,37],[38,286,36],[39.5,272,35],[40,279,39],[40.4,318,40]],
      C:[[30,359,55],[31,368,56],[32,385,54],[33,384,55],[34,363,54],[35,354,53],[36,352,52],[37,363,51],[38,366,55],[39.5,364,52]],
      D:[[23.65,365,64],[24,386,62],[25,405,62],[26,415,64],[26.5,417,65],[27,405,64],[27.5,416,64],[28,448,61],[28.5,466,59],[29,488,58],[29.5,504,60],[30,493,60],[30.5,502,60],[31,525,60],[32,542,64],[33,538,62],[34,536,61],[35,546,63],[36,536,64],[37,541,64],[38,551,62],[39.5,571,58],[40.4,595,61]],
      F:[[24,494,34],[25,486,34],[26,482,34],[27,495,35],[28,543,33],[29,536,35],[29.5,556,32],[30,577,34]]
    }
  };
  // A pair denotes a possible orientation, not an observed fixation.
  const scenes=[
    [23,23.75,[],'Termina la pregunta. Aún no hay un giro claro hacia otra persona.'],
    [23.75,24.5,['DB'],'D gira hacia el sector de B.'],
    [24.5,26.18,['BD','DB','AB'],'B y D giran uno hacia el otro. A se orienta hacia el centro.'],
    [26.18,27.03,['DF','FD','BF','AB'],'D gira hacia el lado de F. B también se orienta hacia ese sector.'],
    [27.03,27.5,['FB','AB','DB'],'D vuelve hacia el centro. B empieza a cambiar de orientación.'],
    [27.5,28.27,['BA','AB','DB','FB'],'B gira a la izquierda, hacia el sector de A. I también está en esa dirección, en segunda fila. D y F se orientan hacia el centro.'],
    [28.27,28.63,['AB','FB'],'B vuelve al frente mientras A y F siguen orientados hacia el centro.'],
    [28.63,30.05,['BF','FB','AB'],'B gira hacia el sector de F. D está cerca de esa misma dirección.'],
    [30.05,30.85,['AB','BF'],'F cambia de lado. A sigue orientada hacia B.'],
    [30.85,32.25,['FJ','JF','DB','BD'],'F gira hacia el hombre con gafas del extremo derecho. B y D se orientan hacia el centro.'],
    [32.25,33.95,['DC','CD','AB'],'D se vuelve hacia el sector de C y hace un gesto con la mano. B comienza a girar hacia atrás.'],
    [33.95,39.25,['BC','CB','AB','DC'],'B se vuelve hacia la fila posterior, donde está C. A y D se orientan hacia esa zona.'],
    [39.25,39.8,['AB','DB'],'B se vuelve hacia el frente y se acerca al atril. A y D siguen orientados hacia esa zona.'],
    [39.8,40.4,['AB'],'A sigue orientada hacia el atril mientras B se prepara para responder.']
  ];
  function headAt(id,t){
    const keys=turnPositions[official?'sen':'chv'][id];
    if(!keys||t<keys[0][0]||t>keys.at(-1)[0])return null;
    const i=keys.findIndex(a=>a[0]>=t);
    const b=keys[i],a=keys[i-1]||b;
    const f=(t-a[0])/(b[0]-a[0]||1);
    return [(a[1]+f*(b[1]-a[1]))*3.2,(a[2]+f*(b[2]-a[2])+(official?25:55))*1080/338];
  }
  const headName=k=>k==='J'?'Hombre con gafas':k+' · '+names[letters.indexOf(k)];
  function headLines(t){
    const scene=scenes.find(([a,b])=>a<=t&&t<b);
    const id=letters[person];
    const pairs=scene?scene[2].slice():[];
    if(t>=29.25&&t<29.98)pairs.push('DF');
    const visible=pairs.filter(pair=>mode!=='one'||pair[0]===id);
    const notes=[];

    const used=new Set();
    const lines=[];
    for(const pair of visible){
      const [from,to]=pair;
      const a=headAt(from,t),b=headAt(to,t);
      if(!a||!b)continue;
      const chosen=from===id;
      const reverse=visible.includes(to+from);
      const dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(dist<100)continue;
      used.add(from);used.add(to);
      if(!reverse||from<to)notes.push(from+(reverse?' ↔ ':' → ')+(to==='J'?'gafas':to));
      lines.push({a,b,dist,chosen,reverse});
    }
    for(const {a,b,dist,chosen,reverse} of lines.sort((l,r)=>l.chosen-r.chosen)){
      const color=chosen?'#65ffde':'#ffd271';
      gaze.save();
      gaze.translate(...a);
      gaze.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
      const offset=reverse?12:0;
      for(const edge of [true,false]){
        gaze.fillStyle=gaze.strokeStyle=edge?'#061525':color;
        gaze.lineWidth=(edge?9:5)*(gaze.canvas.clientWidth<500?1.3:1);
        gaze.setLineDash([21,12]);gaze.beginPath();
        gaze.moveTo(20,offset);gaze.lineTo(dist-48,offset);gaze.stroke();
        gaze.setLineDash([]);gaze.beginPath();gaze.arc(20,offset,edge?10:7,0,2*Math.PI);gaze.fill();
        gaze.beginPath();gaze.arc(dist-34,offset,14,0,2*Math.PI);gaze.stroke();
      }
      gaze.restore();
    }
    gaze.save();
    gaze.textAlign='center';gaze.font='bold 32px monospace';gaze.lineWidth=7;gaze.strokeStyle='#061525';
    for(const k of used){
      if(!official&&data.tracks[letters.indexOf(k)]?.[Math.floor(t*10)])continue;
      const [x,y]=headAt(k,t);
      gaze.fillStyle=k===id?'#65ffde':'#ffd271';
      const label=k==='J'?'Gafas':k;
      gaze.strokeText(label,x,y-83);gaze.fillText(label,x,y-83);
    }
    gaze.restore();
    const target=pairs.find(pair=>pair[0]===id)?.[1];
    const ambiguous=t>=27.5&&t<28.27&&id==='B';
    const msg=ambiguous?'B · Posible giro hacia A o I':target?'Posible orientación de '+id+' hacia '+headName(target):id+' · Sin destinatario claro';
    const other=scene&&((official&&t>=33.95&&t<39.25)||(!official&&t>=30.85&&t<32.25));
    byId('turn-detail').textContent=(scene?scene[3]:'Giro en transición o sin destinatario claro.')+(other?(official?' C está oculto en esta toma. Revisa CHV.':' El hombre con gafas queda fuera del encuadre. Revisa SENAPRED.'):'');
    byId('turn-pairs').textContent=notes.length?notes.join('   ·   '):'Sin conexión visible en esta toma';
    byId('direction').textContent=msg;
    byId('turn-badge').textContent=lines.length?'Giro de cabeza · Hipótesis':'Sin conexión clara en esta toma';
    return lines.length;
  }
  turns.onchange=()=>{
    if(!turns.checked&&mode==='pause'){toggles.find(b=>b.dataset.gaze==='off').click();return;}
    if(turns.checked&&(presented-(official?40:0)<23||presented-(official?40:0)>=40.4)){
      inspectTurn(25.5,official);
    }else if(turns.checked&&mode==='off')byId('turn-all').click();
    else paintGaze(presented);
  };
  function inspectTurn(sec,sen){
    player.pause();
    turns.checked=true;
    byId('turn-all').click();
    if(official!==sen)choose(sen,sen?1:person,sec+(sen?40:0));
    else go(sec+(sen?40:0));
    byId('stage').scrollIntoView({block:'nearest'});
  }
  for(const [seconds,sen,label] of [[25.5,true,'B y D'],[26.5,true,'D y F'],[27.9,false,'B y A'],[29.5,true,'B hacia F'],[31.5,true,'F y gafas'],[32.6,false,'D y C'],[35.5,false,'B y C'],[27.94,true,'1:07,94 · B y A']]){
    const b=button('Revisar '+label+' en '+(sen?'SENAPRED':'CHV'),()=>inspectTurn(seconds,sen));
    b.textContent=label;
    byId('turn-links').append(b);
  }
  function paintGaze(time){
    gaze.clearRect(0,0,1920,1080);
    const sec=time-(official?40:0);
    const heads=mode!=='off'&&turns.checked&&sec>=23&&sec<40.4;
    byId('turn-report').hidden=byId('turn-badge').hidden=!heads;
    byId('eye-key').hidden=heads;
    byId('guide').hidden=mode==='off'||(mode==='pause'&&!heads);
    if(byId('guide').hidden)return;
    let count=0,summary='Sin señal en este instante';
    const frame=eyeFrame(time);
    magnify(frame[person]);
    if(heads&&headLines(sec))return;
    for(const k of [...people.keys()].filter(k=>k!==person).concat(person)){
      const selected=k===person;
      const r=frame[k];
      if(!r?.[4]||(!selected&&mode==='one'))continue;
      count++;
      const [x,y,dx,dy]=r;
      const size=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx);
      const label=size<10?'Sin desvío claro':[ 'Derecha','Abajo a la derecha','Abajo','Abajo a la izquierda','Izquierda','Arriba a la izquierda','Arriba','Arriba a la derecha' ][(Math.round(angle*4/Math.PI)+8)%8];
      if(selected)summary=label+' · estimación ocular';
      gaze.save();
      gaze.translate(x,y);
      gaze.rotate(angle);
      // Intersect the projected ray with the frame, without assuming a depth.
      const tx=dx===0?Infinity:((dx>0?gaze.canvas.width:0)-x)/dx;
      const ty=dy===0?Infinity:((dy>0?gaze.canvas.height:0)-y)/dy;
      const length=size<10?0:Math.max(0,Math.min(tx,ty)*size);
      gaze.globalAlpha=selected?1:.72;
      const scale=gaze.canvas.clientWidth<500?1.45:1;
      gaze.lineCap='round';gaze.lineJoin='round';
      for(const edge of [true,false]){
        const color=edge?'#08101bd9':selected?'#65ffde':'#ffd271';
        gaze.strokeStyle=gaze.fillStyle=color;
        gaze.lineWidth=scale*((selected?4:2.5)+(edge?3:0));

        gaze.beginPath();
        if(size<10)gaze.arc(0,0,22,0,2*Math.PI);
        else{gaze.moveTo(0,0);gaze.lineTo(length,0)}
        gaze.stroke();

        if(size>=10){
          gaze.beginPath();gaze.arc(length,0,scale*((selected?12:9)+(edge?3:0)),0,2*Math.PI);gaze.fill();
        }
        gaze.beginPath();gaze.arc(0,0,(selected?7:5)+(edge?2:0),0,2*Math.PI);gaze.fill();
      }
      gaze.restore();
      if(official&&mode!=='one'&&!selected){
        gaze.font='bold '+Math.round(26*scale)+'px monospace';
        gaze.textAlign='center';
        gaze.lineWidth=6;gaze.strokeStyle='#08101b';gaze.fillStyle='#ffd271';
        gaze.strokeText(letters[k],x,y-51);gaze.fillText(letters[k],x,y-51);
      }
    }
    if(heads&&count)byId('turn-badge').textContent='Solo señal ocular · Sin destinatario claro';
    byId('direction').textContent=letters[person]+' · '+summary+(mode!=='one'?' · '+count+' de 9 con señal':'');
  }
  function prepareSignals(){
    const src=window.pressSignals[official?'sen':'chv'];
    audioRows=src.audio;directions=src.gaze;
    const c=base.getContext('2d');
    c.clearRect(0,0,1200,62);
    c.fillStyle='#6bcbbd';
    audioRows.forEach(([,db],j)=>{
      const h=Math.max(1,Math.min(30,(db+58)*.64));
      c.fillRect(j*1200/audioRows.length,31-h,1200/audioRows.length,h*2);
    });
    const median=arr=>{
      arr.sort((a,b)=>a-b);
      return Math.round((arr[Math.floor((arr.length-1)/2)]+arr[Math.floor(arr.length/2)])/2);
    };
    const steps=official?[0,1,2,3,4]:[1,2,3];
    byId('acoustic').replaceChildren(...steps.map(i=>{
      const start=chapters[i][0]-(official?0:40);
      const end=(chapters[i+1]?.[0]??120)-(official?0:40);
      const part=audioRows.slice(Math.round(start*10),Math.round(end*10));
      const tones=part.map(r=>r[0]).filter(Boolean);
      const coverage=tones.length/part.length;
      const b=button('Escuchar '+chapters[i][1],()=>review(start));
      b.dataset.index=i;
      b.innerHTML='<strong>'+['Antes','Pregunta','Pausa','Respuesta','Después'][i]+'</strong><span>'+
        (coverage>=.25?'≈ '+median(tones)+' Hz':'Tono N/D')+'</span><span>'+median(part.map(r=>r[1]))+' dBFS</span><small>Cobertura '+Math.round(coverage*100)+' %</small>';
      return b;
    }));
  }
  byId('wave').onclick=e=>{
    const rect=wave.canvas.getBoundingClientRect();
    go(e.detail?Math.max(0,Math.min(.999,(e.clientX-rect.left)/rect.width))*track.length/10:0);
  };
  function paintSignals(j,chapter){

    const [hz,db]=audioRows[j]||[];
    byId('hz').textContent=hz?'Tono ≈ '+hz+' Hz':'Tono N/D';
    byId('db').textContent=db==null?'Nivel N/D':db+' dBFS';
    wave.clearRect(0,0,1200,62);wave.drawImage(base,0,0);
    const x=j*1200/track.length;
    wave.fillStyle='#10243099';wave.fillRect(x,0,1200-x,62);
    wave.fillStyle='#ffda87';wave.fillRect(x,0,5,62);
    for(const b of byId('acoustic').children)b.setAttribute('aria-current',String(Number(b.dataset.index)===chapter));
  }
  function drawCharts() {
    byId('traces').replaceChildren();
    metrics.slice(0,official?4:5).forEach((label,k)=>{
      const b=button(label+' · Selecciona un instante',e=>{
        const bounds=b.querySelector('svg').getBoundingClientRect();
        if (!e.detail) return go(Math.max(0,track.findIndex(r=>r?.[4+k]!=null))/10);
        go(Math.max(0,Math.min(.999,(e.clientX-bounds.left)/bounds.width))*track.length/10);
      });
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 '+track.length+' 32');
      svg.setAttribute('preserveAspectRatio','none');
      let path='',connected=false;
      track.forEach((r,j)=>{
        const n=r?.[k+4];
        if (n==null) { connected=false; return; }
        const y=k<3?30-28*n:16-n*(k===3?19:.16);
        path+=(connected?'L':'M')+j+','+Math.min(31,Math.max(1,y)).toFixed(1)+(connected?'':'h1');
        connected=true;
      });
      svg.innerHTML='<path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/><line y2="32" stroke="white" vector-effect="non-scaling-stroke"/>';
      b.append(label,svg,document.createElement('b'));
      byId('traces').append(b);
    });
  }
  const match = () => window.mapochoMatch[letters[person]];
  const relative = seconds => seconds - (official ? 40 : 0);
  const secondsLabel = n => n.toLocaleString('es-CL') + ' s';
  document.querySelector('.toStages').onclick=()=>{
    document.getElementById('stageTitle').focus({preventScroll:true});
    document.querySelector('.stages').scrollIntoView({block:'center'});
  };
  function buildComparison() {
    const rows=match();
    const primary=rows[0];
    const title=byId('match-title');
    title.textContent=letters[person]+' · '+names[person]+' · Comparación de cámaras';
    byId('match-summary').textContent=person===1?
      'Pregunta · ≈84 lpm en 22 segundos, confianza muy baja. El resultado se mantiene al quitar un segundo de cada extremo, pero desaparece al quitar dos. Ninguno de los tramos cortos lo confirma.':
      primary.pulse?'Pregunta · ≈'+primary.pulse+' lpm en 22 segundos, confianza muy baja. Revisa los intervalos más cortos para ver cómo cambia el resultado.':
      'Pregunta · Sin estimación conjunta para los 22 segundos. La tabla permite revisar si hubo coincidencias más breves.';
    byId('pause-note').hidden=person!==1;
    const body=byId('match-body');
    body.replaceChildren();
    rows.forEach((r,i)=>{
      const tr=document.createElement('tr');
      const label=i===0?'Tramo común*':i<4?'Pregunta':'Pausa';
      const name=label+' · '+r.start+' a '+secondsLabel(r.end);
      const jump=button('Ver '+name,()=>review(r.start+(official?40:0)));
      jump.textContent=name;
      tr.insertCell().append(jump);
      for (const view of [r.sen,r.chv]) {
        const cell=tr.insertCell();
        cell.textContent=view.hz?view.hz.join(' / '):'N/D';
        const small=document.createElement('small');
        small.textContent='Cobertura '+view.cov.toLocaleString('es-CL')+' %';
        cell.append(small);
      }
      const result=tr.insertCell();
      result.textContent=r.pulse?'≈'+r.pulse+' lpm':'N/D';
      const why=document.createElement('small');
      why.textContent=r.pulse?'Muy baja':!r.sen.hz||!r.chv.hz?'Falta señal':'Sin acuerdo';
      result.append(why);
      body.append(tr);
    });
    // Percentiles of the absolute yaw-proxy changes over the last two seconds.
    const change=track.map((r,j)=>{
      if(r?.[7]==null || j<19)return null;
      let count=0,sum=0;
      for(let k=j-18;k<=j;k++){
        const a=track[k-1]?.[7], b=track[k]?.[7];
        if(a!=null&&b!=null){count++;sum+=Math.abs(a-b)}
      }
      return count>=15?sum/count:null;
    });
    const valid=change.filter(v=>v!==null).sort((a,b)=>a-b);
    movement=change.map(n=>n===null||valid.length<30?'N/D':n<=valid[Math.floor(valid.length/3)]?'Bajo':n<=valid[Math.floor(2*valid.length/3)]?'Medio':'Alto');
  }
  let movement=[];
  function displayMatch(t,j) {
    const s=relative(t),rows=match();
    const inQuestion=s>=1&&s<23;
    const active=rows.findLastIndex(r=>r.start<=s&&s<r.end);
    const full=inQuestion?rows[0]:null;
    const local=rows[active];
    const estimate=full?.pulse?full:local;
    const output=byId('joint');
    output.hidden=active<0;
    if(active>=0){
      output.textContent=estimate.pulse?'Ambas cámaras · ≈'+estimate.pulse+' lpm · confianza muy baja ('+estimate.start+' a '+secondsLabel(estimate.end)+' de CHV)':
        'Ambas cámaras · '+(estimate.chv.hz&&estimate.sen.hz?'sin acuerdo':'señal insuficiente');
    }
    const swap=byId('swap');
    swap.hidden=person!==1||s<0||s>=57;
    swap.textContent=official?'Mismo instante en CHV':'Mismo instante en SENAPRED';
    byId('movement').textContent=movement[j]??'N/D';
    Array.from(byId('match-body').rows).forEach((tr,k)=>tr.classList.toggle('is-now',active===k));
  }
  byId('swap').onclick=()=>{
    const s=relative(player.currentTime);
    const playing=!player.paused;
    choose(!official,1,official?s:s+40);
    if(playing)player.play().catch(()=>{});
  };

  function chapterList() {
    const section=byId('chapters');
    section.replaceChildren();
    const entries=official?chapters.map(([start,title],i)=>{
      const group=samples.filter(r=>phase(r.start)===i);
      const hit=group.find(r=>r.pulse);
      if(i===1&&match()[0].pulse)return {start:41,title,hit:match()[0],info:'Ambas cámaras · confianza muy baja'};
      if(i===2)return {start,title,info:'Sin acuerdo entre cámaras'};
      return {start:hit?.start??group[0]?.start??start,title,hit,
        info:group.length?(hit?'1 de '+group.length+' intervalos':'Sin estimación en '+group.length+' intervalos'):'Seguimiento interrumpido'};
    }):samples.map(r=>({start:r.start,title:phase(r.start)===1?'Pregunta':chapters[phase(r.start)][1],hit:r.pulse?r:null,
      info:r.artifact?'Posible artefacto':r.pulse?'Baja confianza':r.coverage<90?'Cobertura insuficiente':'Sin concordancia'}));
    entries.forEach(({title,start,hit,info},i)=>{
      const timing=official?stamp(chapters[i][0])+' a '+stamp(chapters[i+1]?.[0]??120):interval(samples[i]);
      const b=button(title+' · '+timing,()=>review(start));
      b.innerHTML='<time>'+timing+'</time><span>'+title+'</span><strong>'+(hit?'≈'+hit.pulse+' lpm':'N/D')+'</strong><small>'+info+'</small>';
      section.append(b);
    });
    byId('period-title').textContent=(official?'Etapas de la conferencia':'Intervalos de CHV')+' · '+names[person];
    byId('explain').textContent=official?
      'La estimación de la pregunta combina 22 segundos de ambas cámaras y tiene confianza muy baja. Las otras cifras usan ocho segundos de SENAPRED y tienen confianza baja. Elige una etapa para revisar su candidato o el primer tramo disponible. Los tiempos son los de SENAPRED.':
      'Tiempos del recorte de CHV. La pregunta comienza antes de que se vea el grupo. Selecciona B para consultar el tramo previo de SENAPRED.';
  }
  const cuts=[
    ['A','Intervención previa','19:50',224,62],
    ['B0','Intervención previa','14:03',202,54],
    ['B1','Inicio de respuesta','28:11',210,73],
    ['B2','Final de respuesta','28:18',184,54],
    ['C','Después de la respuesta','28:29',128,53],
    ['D','Antes · primera parte','26:50',193,66],
    ['D2','Antes · segunda parte','27:18',169,65]
  ];
  const voice=byId('solo');
  voice.onplay=()=>player.pause();
  player.addEventListener('play',()=>voice.pause());
  function gazeSummary(start,end){
    const sen=window.pressSignals.sen.gaze.slice(Math.round(start*10),Math.round(end*10));
    const chv=start>=40&&end<=97?window.pressSignals.chv.gaze.slice(Math.round((start-40)*10),Math.round((end-40)*10)):[];
    const count=frames=>frames.filter(frame=>frame[person]?.[4]).length;
    const rows=count(chv)>count(sen)?chv:sen;
    const n=[0,0,0,0,0];
    for(const frame of rows){
      const r=frame[person];
      if(!r?.[4])continue;
      const [,,x,y]=r;
      n[Math.hypot(x,y)<10?0:Math.abs(x)>=Math.abs(y)?(x<0?1:2):(y<0?3:4)]++;
    }
    const total=n.reduce((s,v)=>s+v,0);
    const most=Math.max(...n);
    const dir=['Sin desvío claro','Izquierda','Derecha','Arriba','Abajo'][n.indexOf(most)];
    return [total<rows.length*.25?'Sin señal suficiente':most>total/2?dir:'Variable',Math.round(100*total/rows.length),rows===sen?'SEN':'CHV'];
  }
  function voiceSummary(){
    voice.pause();
    voice.removeAttribute('src');
    voice.load();
    const id=letters[person],clips=cuts.filter(r=>r[0][0]===id);
    byId('voice-title').textContent=id+' · '+names[person]+' · Voz, pulso y mirada';
    byId('clip-player').hidden=!clips.length;
    byId('voice-info').textContent=!clips.length?
      'Sin intervención individual distinguible en los tramos revisados. Las voces de fondo no se asignan a este perfil.':
      person===1?'La intervención de las 14:03 pertenece a un momento anterior de la conferencia. En los segundos previos a la pregunta habla D y la pregunta la hace una periodista. Durante la pausa se superponen voces.':
      'Fragmentos en los que predomina la voz de esta persona en el atril. Los tiempos corresponden a la conferencia de SENAPRED.';
    const list=byId('clips');
    list.replaceChildren();
    function pick(i,play){
      player.pause();
      voice.src='./prensa/voz-'+clips[i][0]+'.mp3';
      voice.setAttribute('aria-label',names[person]+' · '+clips[i][1]);
      [...list.children].forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
      if(play)voice.play().catch(()=>{});
    }
    clips.forEach(([,title,time,hz,cov],i)=>{
      const b=button('Escuchar '+title+' · '+time,()=>pick(i,true));
      b.innerHTML='<span>▷ '+title+'</span><b>≈ '+hz+' Hz</b><small>'+time+' · Tono detectable '+cov+' %</small>';
      list.append(b);
    });
    if(clips.length)pick(0,false);
    const periods=[[0,40.6,'Antes'],[40.6,63,'Pregunta'],[63,80.4,'Pausa'],[80.4,97,'Respuesta'],[97,120,'Después']];
    const body=byId('joint-rows');
    body.replaceChildren();
    periods.forEach(([start,end,label],i)=>{
      const [dir,coverage,camera]=gazeSummary(start,end);
      const entry=body.insertRow();
      const add=(v,note)=>{
        const cell=entry.insertCell();
        cell.textContent=v;
        if(note){const detail=document.createElement('small');detail.textContent=note;cell.append(detail)}
      };
      const clock=s=>new Date(Math.round(1610.32+s)*1000).toISOString().slice(14,19);
      add(label,clock(start)+' a '+clock(end));
      const spoken=clips.filter(([key])=>(i===0&&key[0]==='D')||(i===3&&/^B[12]$/.test(key))||(i===4&&key==='C'));
      add(spoken.length?spoken.map(r=>r[3]).join(' / ')+' Hz':'N/D',spoken.length?spoken.length===2?'Dos fragmentos':'Un fragmento':i===2?'Voces mezcladas':i===1?'Pregunta externa':'Sin voz atribuible');
      const pulses=[];
      if(i===1&&match()[0].pulse)pulses.push(match()[0].pulse+' · ambas');
      for(const [rows,offset,cam] of [[data.sen,0,'SEN'],[data.chv,40,'CHV']]){
        const hits=rows.filter(r=>r.id===id&&r.pulse&&!r.artifact&&r.start+offset>=start&&r.end+offset<=end);
        if(hits.length)pulses.push(hits.map(r=>r.pulse).join(' / ')+' · '+cam);
      }
      add(pulses.length?pulses.join(' | '):'N/D',pulses.length?'Confianza muy baja':'');
      add(dir,camera+' · '+coverage+' %');
    });
    byId('voice-limit').textContent=person===1?
      'Estrés y nerviosismo indeterminados. Durante la pregunta hay un candidato de pulso, pero no una voz atribuible a B. En la respuesta, el tono cambia entre los dos cortes y las cámaras discrepan sobre el pulso. La intervención anterior no establece su nivel de reposo.':
      'Estrés y nerviosismo indeterminados. La dirección de la mirada, el pulso estimado y los cambios al hablar pueden tener distintas causas. No hay una medición de referencia que permita asignar un nivel personal.';
  }
  byId('to-voice').onclick=()=>{
    byId('voice-title').focus({preventScroll:true});
    byId('profile').scrollIntoView({block:'start'});
  };
  function choose(source,i,t) {
    const changed=source!==official;
    official=source;
    person=i;
    samples=(official?data.sen:data.chv).filter(r=>r.id===letters[i]);
    track=official?data.official:data.tracks[i];
    if (changed) {
      player.pause();
      player.removeAttribute('poster');
      player.preload='metadata';
      player.src=official?'./prensa/conferencia.mp4':'./prensa/chv.mp4';
      player.setAttribute('aria-label',official?'SENAPRED · Dos minutos de conferencia':'CHV · Recorte de 57 segundos');
    }
    byId('origin').href='https://www.youtube.com/watch?v='+(official?'Tj19apqkyMI':'eUz-zSFvwUY&t=253');
    byId('origin').textContent=official?'Ver en SENAPRED ↗':'Ver en CHV ↗';
    byId('sen').setAttribute('aria-pressed',official);
    byId('chv').setAttribute('aria-pressed',!official);
    people.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    byId('name').textContent=letters[i]+' · '+names[i];
    byId('compare').textContent=i===1?
      'En la respuesta, SENAPRED dio un candidato de 57 lpm y CHV de 66 lpm en ventanas desplazadas un segundo. Las cámaras y el encuadre difieren. Estos datos no confirman un cambio de pulso.':
      i===2?'En una prueba adicional de CHV entre 00:06 y 00:16,67, los cuatro picos fueron 60, 61, 60 y 58 ciclos/min. El candidato de 60 lpm tuvo baja confianza. La potencia mínima del 18 % quedó por debajo del 30 % exigido en esa prueba.':'Los intervalos varían según la visibilidad del rostro. N/D indica que no se dispone de una estimación en ese tramo.';
    picker.replaceChildren(new Option('Fuera de los intervalos analizados',''));
    picker.options[0].disabled=true;
    samples.forEach((r,k)=>picker.add(new Option(interval(r)+(r.pulse?' · ≈'+r.pulse+' lpm · baja confianza':''),k)));
    voiceSummary();
    prepareSignals();
    buildComparison();
    document.getElementById('stageTitle').textContent='Movimiento del rostro · '+letters[i]+' · '+names[i];
    const labels=['Antes','Pregunta','Después · Pausa','Después · Respuesta'];
    const fmt=n=>n.toLocaleString('es-CL',{minimumFractionDigits:1});
    byId('stages').replaceChildren(...window.mapochoEtapas[i].map(([value,cov],k)=>{
      const tile=document.createElement('article');
      const duration=chapters[k+1][0]-chapters[k][0];
      tile.innerHTML='<h4>'+labels[k]+'</h4><span>'+fmt(duration)+' s</span>'+
        '<b>'+(value==null?'Sin datos suficientes':'≈ '+fmt(value)+' %')+'</b>'+
        '<progress aria-label="Movimiento en porcentaje de altura facial" max="6" value="'+(value??0)+'"></progress>'+
        '<small>Cobertura '+cov+' %</small>';
      return tile;
    }));
    chapterList();
    drawCharts();
    lastRow=lastChapter=lastFrame=-1;
    const target=t??(official?41:Math.max(4,(samples.find(r=>r.pulse)??samples[0]).start));
    if (changed || t==null) go(target);
    else render(target,true);
  }
  function showSignal(r) {
    picker.value=r?String(samples.indexOf(r)):'';
    byId('pulse').textContent=r?.pulse?'≈'+r.pulse+' lpm':'N/D';
    byId('quality').textContent=r?.pulse?'Confianza baja · '+interval(r)+' · '+r.count+' de 4 métodos':
      r?.artifact?'Posible artefacto. Pico excluido.':!r?'Sin estimación para este instante.':r.coverage<90?'Cobertura insuficiente.':'Los métodos no coinciden lo suficiente.';
    byId('coverage').textContent=r?'Cobertura '+r.coverage.toLocaleString('es-CL')+' %':'';
    byId('bars').replaceChildren();
    ['POS','CHROM','PhysNet','PhysFormer'].forEach((label,k)=>{
      const bar=document.createElement('div'),meter=document.createElement('progress'),value=document.createElement('b');
      meter.setAttribute('aria-label',label);
      meter.max=180;
      meter.value=r?.peaks[k]??0;
      value.textContent=r?.peaks[k]??'N/D';
      bar.append(label,meter,value);
      byId('bars').append(bar);
    });
    byId('status').textContent=r?'Picos de señal en ciclos por minuto. No equivalen a latidos confirmados.':'Selecciona un intervalo para comparar los cuatro métodos.';
  }
  byId('present').onchange=()=>{
    byId('screen').hidden=!byId('present').checked;
    render(player.currentTime,true);
  };
  function presentation(t,chapter,row){
    const sec=official?t:t+40;
    const id=letters[person];
    const clip=[['B1',80.45,84.41],['B2',87.59,96.46],['C',98.5,119.66],['D',0,22.66],['D2',27.88,33.51]]
      .find(([key,a,b])=>key[0]===id&&sec>=a&&sec<b);
    const tone=clip?cuts.find(c=>c[0]===clip[0])[3]:null;
    const joint=match().find(r=>r.pulse&&relative(t)>=r.start&&relative(t)<r.end);
    const rate=joint?.pulse||(row?.artifact?null:row?.pulse);
    byId('screen-name').textContent=id+' · '+names[person]+' / '+['Antes','Pregunta','Pausa','Respuesta','Después'][chapter];
    byId('screen-data').textContent='Pulso '+(rate?'≈ '+rate+' lpm':'N/D')+' · Tono del corte '+(tone?'≈ '+tone+' Hz':'N/D');
  }
  function render(t,force=false) {
    if (!track) return;
    const j=Math.min(track.length-1,Math.floor(t*10+.0001));
    if(!player.requestVideoFrameCallback||force||(player.paused&&!player.seeking&&j!==lastFrame))presentEyes(t);
    if (lastFrame===j&&!force) return;
    lastFrame=j;
    const values=track[j],chapter=phase(t);
    const row=samples.findLast(r=>t>=r.start&&t<r.end);
    if (force||row!==lastRow||chapter!==lastChapter) {
      lastRow=row;lastChapter=chapter;
      byId('event').textContent=!official&&chapter===0?'Inicio del recorte':chapters[chapter][1];
      byId('note').textContent=!official&&chapter===0?'CHV muestra imágenes del río antes del plano de grupo.':chapters[chapter][2];
      showSignal(row);
      Array.from(byId('chapters').children).forEach((btn,k)=>btn.setAttribute('aria-current',String(official?chapter===k:samples[k]===row)));
    }
    if(!byId("screen").hidden)presentation(t,chapter,row);
    paintSignals(j,chapter);
    displayMatch(t,j);
    byId('clock').textContent=stamp(t);
    byId('tracking').textContent=(official?'SENAPRED':'CHV')+' · '+(values?.[4]!=null?'Seguimiento activo':values?'Sin puntos fiables':'Sin detección');
    boxes.forEach((b,k)=>{
      const pos=official?(k===1?values:null):data.tracks[k][j];
      b.hidden=!pos;
      if (!pos) return;
      const [x,y,w,h]=pos;
      b.setAttribute('aria-pressed',String(k===person));
      b.style.left=(x-w*.55)/19.2+'%';
      b.style.top=(y-h*.56)/10.8+'%';
      b.style.width=w*1.1/19.2+'%';
      b.style.height=h*1.12/10.8+'%';
    });
    Array.from(byId('traces').children).forEach((b,k)=>{
      const line=b.querySelector('line');
      line.setAttribute('x1',j);line.setAttribute('x2',j);
      const a=values?.[4+k];
      b.querySelector('b').textContent=a==null?'N/D':a.toFixed(k===4?1:2)+(k===4?'°':'');
    });
  }
  byId('sen').onclick=()=>choose(true,1);
  byId('chv').onclick=()=>choose(false,person);
  picker.onchange=()=>review(samples[Number(picker.value)].start);
  player.addEventListener('seeked',()=>render(player.currentTime,true));
  player.addEventListener('timeupdate',()=>render(player.currentTime));
  let timer;
  player.onplay=()=>{clearInterval(timer);timer=setInterval(()=>render(player.currentTime),90)};
  player.onpause=()=>{
    clearInterval(timer);
    if(!player.seeking&&player.readyState>=2)presentEyes(player.currentTime);
  };
  const videoTab = document.querySelector('[data-tab="video"]');
  videoTab.addEventListener('click',()=>{if (!track) choose(true,1)});
  function openFromUrl() {
    if (location.hash === '#video') videoTab.click();
    else if (!location.hash) document.querySelector('[data-tab="map"]').click();
  }
  document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => {
    if (btn !== videoTab) {player.pause();voice.pause()}
    if (btn === videoTab || location.hash === '#video') {
      history.replaceState(null, '', location.pathname + location.search + (btn === videoTab ? '#video' : ''));
    }
  }));
  window.addEventListener('hashchange', openFromUrl);
  if (location.hash === '#video') openFromUrl();
})();
