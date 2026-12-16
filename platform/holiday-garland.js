(() => {
  const garland = document.querySelector('.holiday-garland');
  if (!garland) return;

  const warm = garland.classList.contains('holiday-garland--warm');
  const storageKey = warm ? 'holidayLights.plate' : 'holidayLights.kitchen';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 699px)');
  const modes = ['twinkle', 'wave', 'party', 'steady'];
  const labels = {
    ru: ['Переключить гирлянду', 'Мерцание', 'Волна', 'Праздничный', 'Постоянный свет'],
    'sr-Latn': ['Promeni režim lampica', 'Svetlucanje', 'Talas', 'Praznični', 'Stalno svetlo'],
    en: ['Switch lights', 'Twinkle', 'Wave', 'Festive', 'Steady']
  };

  // Bulb centres in the original 2x WebP artwork, followed by the glow colour.
  const colors = { y: '#ffbf39', b: '#51baff', g: '#37d6ad', r: '#ff5262', p: '#ff8cd6' };
  const desktopBulbs = warm ? [
    [88,35,'y'], [211,42,'b'], [339,44,'y'], [451,42,'r'], [579,34,'y'],
    [696,30,'y'], [813,41,'g'], [935,48,'y'], [1064,52,'b'], [1175,52,'y'],
    [1304,49,'r'], [1426,42,'y'], [1543,32,'y'], [1660,39,'g'], [1788,45,'y'],
    [1900,47,'b'], [2028,46,'y'], [2150,41,'r'], [2268,33,'y']
  ] : [
    [52,36,'y'], [135,42,'r'], [225,42,'b'], [298,39,'g'], [388,31,'p'],
    [461,36,'y'], [540,45,'g'], [624,49,'r'], [714,49,'p'], [787,45,'b'],
    [876,34,'y'], [951,38,'r'], [1029,43,'b'], [1112,46,'g'], [1202,45,'p'],
    [1274,43,'y'], [1363,36,'g'], [1440,28,'r'], [1516,37,'p'], [1599,44,'b'],
    [1688,49,'y'], [1760,50,'r'], [1850,48,'b'], [1933,43,'g'], [2011,36,'p'],
    [2086,36,'y'], [2176,42,'g'], [2248,44,'r'], [2338,41,'p'], [2422,35,'b'],
    [2492,29,'y'], [2575,39,'r'], [2665,44,'b'], [2738,44,'g'], [2828,37,'p']
  ];
  const mobileBulbs = warm ? [
    [66,32,'y'], [145,38,'b'], [229,36,'y'], [300,26,'r'], [375,32,'y'],
    [453,42,'y'], [531,43,'g'], [609,35,'y']
  ] : [
    [41,31,'y'], [101,35,'r'], [166,31,'b'], [217,23,'g'], [273,32,'p'],
    [331,38,'y'], [389,40,'g'], [449,36,'r'], [512,27,'p'], [556,31,'b'],
    [621,35,'y'], [680,35,'r'], [737,30,'b']
  ];

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'holiday-garland__button';
  button.innerHTML = `
    <span class="holiday-garland__lights" aria-hidden="true"></span>
    <span class="holiday-garland__switch" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
        <path d="M8 1.5V8M4.5 4a5.6 5.6 0 1 0 7 0"/>
      </svg>
    </span>
    <span class="holiday-garland__label" aria-hidden="true"></span>`;
  const lights = button.querySelector('.holiday-garland__lights');
  const label = button.querySelector('.holiday-garland__label');

  function drawLights() {
    const bulbs = mobile.matches ? mobileBulbs : desktopBulbs;
    const width = lights.clientWidth;
    // The warm artwork stretches once. The kitchen artwork tiles from the switch.
    if (!width) return;
    const tile = warm ? width : (mobile.matches ? 390 : 1440);
    const scale = warm ? width / (mobile.matches ? 678 : 2360) : .5;
    const fragment = document.createDocumentFragment();
    let i = 0;
    for (let start = width - Math.ceil(width / tile) * tile; start < width; start += tile) {
      for (const [x, y, color] of bulbs) {
        const left = start + x * scale;
        if (left < -15) continue;
        const bulb = document.createElement('span');
        bulb.className = 'holiday-garland__bulb';
        bulb.style.left = left + 'px';
        bulb.style.top = (y / 2 + (warm ? 2 : 0)) + 'px';
        bulb.style.setProperty('--light', colors[color]);
        // Offset adjacent bulbs by a twelfth of a cycle for a left-to-right wave.
        bulb.style.setProperty('--twinkle', -Math.random() * 6 + 's');
        bulb.style.setProperty('--drift', Math.random() + 's');
        bulb.style.setProperty('--wave', `calc(var(--period) * ${(i % 12) / 12 - 1})`);
        bulb.style.setProperty('--party', i % 4 < 2 ? '0s' : 'calc(var(--period) * -.5)');
        fragment.append(bulb);
        i++;
      }
    }
    lights.replaceChildren(fragment);
  }

  function updateLabel() {
    const [action, ...names] = labels[document.documentElement.lang] || labels.ru;
    label.textContent = names[modes.indexOf(garland.dataset.mode)];
    button.title = action + ' · ' + label.textContent;
    button.setAttribute('aria-label', button.title);
  }

  function restoreMode() {
    let saved;
    try { saved = localStorage.getItem(storageKey); } catch {}
    garland.dataset.mode = reduced.matches ? 'steady' : modes.includes(saved) ? saved : 'twinkle';
    updateLabel();
  }

  function sparkle(event) {
    const bounds = button.getBoundingClientRect();
    const x = Math.max(30, Math.min(bounds.width - 30, event.clientX - bounds.left));
    const y = event.clientY - bounds.top;
    for (const [dx, dy] of [[-19,-10], [-9,14], [3,-17], [16,9], [20,-6]]) {
      const star = document.createElement('span');
      star.className = 'holiday-garland__spark';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '✦';
      star.style.left = (x - 8) + 'px';
      star.style.top = (y - 8) + 'px';
      button.append(star);
      star.animate([
        { transform: 'scale(.3)', opacity: 0 },
        { opacity: 1, offset: .25 },
        { transform: `translate(${dx}px, ${dy}px) scale(.65)`, opacity: 0 }
      ], 620).onfinish = () => star.remove();
    }
  }

  let firstClick = true;
  button.addEventListener('click', event => {
    const mode = modes[(modes.indexOf(garland.dataset.mode) + 1) % modes.length];
    garland.dataset.mode = mode;
    try { localStorage.setItem(storageKey, mode); } catch {}
    updateLabel();
    label.getAnimations().forEach(animation => animation.cancel());
    label.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 1350);
    if (firstClick && event.detail && !reduced.matches) sparkle(event);
    firstClick = false;
  });

  restoreMode();
  garland.append(button);
  reduced.addEventListener('change', restoreMode);
  new MutationObserver(updateLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  new ResizeObserver(drawLights).observe(lights);
  new IntersectionObserver(([entry]) => {
    garland.classList.toggle('is-paused', !entry.isIntersecting);
  }).observe(button);
})();
