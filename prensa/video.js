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
    const b = button(letters[i]+' · '+name+(i===1?' · SENAPRED':' · CHV'),()=>choose(i===1,i));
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
  function chapterList() {
    const section=byId('chapters');
    section.replaceChildren();
    const entries=official?chapters.map(([start,title],i)=>{
      const group=samples.filter(r=>phase(r.start)===i);
      const hit=group.find(r=>r.pulse);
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
      'Confianza baja. Cada cifra corresponde a un único intervalo de ocho segundos. Elige una etapa para revisar su candidato o el primer tramo disponible. Los tiempos son los de SENAPRED.':
      'Tiempos del recorte de CHV. La pregunta comienza antes de que se vea el grupo. Selecciona B para consultar el tramo previo de SENAPRED.';
  }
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
    chapterList();
    drawCharts();
    lastRow=lastChapter=lastFrame=-1;
    const target=t??(samples.find(r=>r.pulse)??samples[0]).start;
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
  function render(t,force=false) {
    if (!track) return;
    const j=Math.min(track.length-1,Math.floor(t*10+.0001));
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
  player.onpause=()=>clearInterval(timer);
  const videoTab = document.querySelector('[data-tab="video"]');
  videoTab.addEventListener('click',()=>{if (!track) choose(true,1)});
  function openFromUrl() {
    if (location.hash === '#video') videoTab.click();
    else if (!location.hash) document.querySelector('[data-tab="map"]').click();
  }
  document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => {
    if (btn !== videoTab) player.pause();
    if (btn === videoTab || location.hash === '#video') {
      history.replaceState(null, '', location.pathname + location.search + (btn === videoTab ? '#video' : ''));
    }
  }));
  window.addEventListener('hashchange', openFromUrl);
  if (location.hash === '#video') openFromUrl();
})();
