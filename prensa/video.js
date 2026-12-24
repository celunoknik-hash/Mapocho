(() => {
  const byId = id => document.getElementById('press-' + id);
  const player = byId('video');
  const picker = byId('window');
  const chapters = [
    [0, 'Antes de la pregunta', 'Las autoridades están reunidas frente al atril. El plano general permite seguir a varias personas.'],
    [40.6, 'La pregunta de la periodista', 'Pregunta por los resultados de los análisis del agua, la duración de la emergencia y la persistencia de los derrames.'],
    [63, 'La pausa de 17 segundos', 'Varias personas giran la cabeza y se escuchan voces en segundo plano.'],
    [80.4, 'La respuesta en el atril', 'La ministra de Medio Ambiente pide que el superintendente responda sobre los monitoreos y la descarga.'],
    [97, 'Cambio de portavoz', 'El superintendente de Medio Ambiente toma la palabra.']
  ];
  const windows = [
  {
    "start": 0,
    "coverage": 100.0,
    "peaks": [
      61,
      60,
      84,
      76
    ]
  },
  {
    "start": 8,
    "coverage": 100.0,
    "peaks": [
      82,
      82,
      67,
      64
    ]
  },
  {
    "start": 16,
    "coverage": 100.0,
    "peaks": [
      59,
      68,
      61,
      151
    ]
  },
  {
    "start": 24,
    "coverage": 100.0,
    "peaks": [
      77,
      52,
      63,
      158
    ]
  },
  {
    "start": 32,
    "coverage": 100.0,
    "peaks": [
      95,
      94,
      50,
      45
    ]
  },
  {
    "start": 41,
    "coverage": 100.0,
    "peaks": [
      66,
      62,
      75,
      110
    ]
  },
  {
    "start": 49,
    "coverage": 100.0,
    "peaks": [
      68,
      118,
      52,
      132
    ]
  },
  {
    "start": 55,
    "coverage": 100.0,
    "peaks": [
      79,
      78,
      97,
      56
    ]
  },
  {
    "start": 81,
    "coverage": 66.2,
    "peaks": [
      63,
      90,
      101,
      100
    ]
  },
  {
    "start": 89,
    "coverage": 95.0,
    "peaks": [
      54,
      57,
      58,
      117
    ]
  },
  {
    "start": 100,
    "coverage": 100.0,
    "peaks": [
      95,
      45,
      92,
      94
    ]
  },
  {
    "start": 108,
    "coverage": 100.0,
    "peaks": [
      76,
      79,
      67,
      123
    ]
  }
];
  const clock = time => {
    const seconds = Math.round(time + 1610.32);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  };
  function seek(time) {
    if (matchMedia('(max-width: 820px)').matches) {
      player.scrollIntoView({block: 'nearest'});
    }
    player.currentTime = time;
    render(time);
    player.play().catch(() => { /* Los controles nativos permiten reanudar. */ });
  }
  const buttons = chapters.map(([time, title]) => {
    const button = document.createElement('button');
    const badge = document.createElement('time');
    badge.textContent = clock(time);
    button.append(badge, title);
    button.addEventListener('click', () => seek(time));
    byId('chapters').append(button);
    return button;
  });
  picker.add(new Option('Sin intervalo en este instante', ''));
  picker.options[0].disabled = true;
  windows.forEach(({start}, i) => picker.add(new Option(clock(start) + ' a ' + clock(start + 8), i)));
  picker.addEventListener('change', () => seek(windows[Number(picker.value)].start));
  let lastChapter = -1;
  let lastWindow = -2;
  function render(t) {
    const chapter = chapters.findLastIndex(([start]) => t >= start);
    byId('clock').textContent = clock(t);
    if (chapter !== lastChapter) {
      lastChapter = chapter;
      buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === chapter)));
      byId('event').textContent = chapters[chapter][1];
      byId('note').textContent = chapters[chapter][2];
    }
    const index = windows.findLastIndex(({start}) => t >= start && t < start + 8);
    if (index === lastWindow) return;
    lastWindow = index;
    const data = windows[index];
    picker.value = data ? String(index) : '';
    byId('coverage').textContent = data ? 'Cobertura ' + data.coverage.toLocaleString('es-CL') + ' %' : '';
    byId('bars').replaceChildren();
    ['POS','CHROM','PhysNet','PhysFormer'].forEach((method, i) => {
      const row = document.createElement('div');
      const meter = document.createElement('progress');
      meter.max = 180;
      meter.value = data ? data.peaks[i] : 0;
      meter.setAttribute('aria-label', method);
      const value = document.createElement('b');
      value.textContent = data ? data.peaks[i] : 'N/D';
      row.append(method, meter, value);
      byId('bars').append(row);
    });
    byId('status').textContent = data ? 'Frecuencias de señal, sin validación cardíaca.' : 'No hay datos en este instante. Selecciona otro intervalo.';
  }
  player.addEventListener('timeupdate', () => render(player.currentTime));
  render(0);
  const videoTab = document.querySelector('[data-tab="video"]');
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
