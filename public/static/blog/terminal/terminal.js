(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const body = document.body;
  const items = [...document.querySelectorAll('.post-list-item')];
  const buttons = [...document.querySelectorAll('[data-filter-tag]')];
  const tracks = $('.tracks');
  const motion = $('#motion');
  const view = $('#view');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!items.length) return;

  let raised = null;
  let pinned = false;
  let queued = true;
  let paused = reduced.matches;
  const running = new Set();
  const getSetting = key => {
    try { return localStorage.getItem('terminal.' + key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem('terminal.' + key, value); } catch { /* Browsing privately */ }
  };
  function stopWalking() {
    running.forEach(animation => animation.cancel());
    running.clear();
    document.querySelectorAll('.ghost').forEach(node => node.remove());
    items.forEach(item => item.classList.remove('walking'));
  }
  function setPause(value) {
    paused = value;
    if (paused) stopWalking();
    body.classList.toggle('paused', paused);
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
  }
  setPause(reduced.matches || getSetting('paused') === 'true');
  motion.onclick = () => {
    setPause(!paused);
    remember('paused', String(paused));
  };
  reduced.addEventListener('change', e => setPause(e.matches || getSetting('paused') === 'true'));

  function setupRecordings() {
    const strip = $('#films');
    if (!strip) return;
    const controls = $('.film-controls');
    const [previous,next] = controls.querySelectorAll('button');
    const cards = [...strip.querySelectorAll('.film')];
    const update = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      controls.hidden = max < 2;
      previous.disabled = strip.scrollLeft < 2;
      next.disabled = strip.scrollLeft >= max-2;
    };
    function move(direction) {
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      strip.scrollBy({left:direction * step, behavior:paused?'instant':'smooth'});
    }
    if (cards.length > 1) {
      previous.onclick = () => move(-1);
      next.onclick = () => move(1);
      strip.addEventListener('scroll',update,{passive:true});
      new ResizeObserver(update).observe(strip);
      update();
    }

    // Downloads and sandboxed previews can lack an HTTP referrer. Use the
    // direct watch link there, and for visitors who disable JavaScript.
    if (!['http:', 'https:'].includes(location.protocol) || window.origin === 'null') return;
    cards.forEach(card => {
      const link = card.querySelector('.play-talk');
      link.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const old = strip.querySelector('iframe');
        if (old) {
          old.parentElement.querySelector('.play-talk').hidden = false;
          old.remove();
        }
        const frame = document.createElement('iframe');
        frame.title = card.querySelector('h3').textContent;
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.src = `https://www.youtube-nocookie.com/embed/${card.dataset.video}?autoplay=1&playsinline=1`;
        link.hidden = true;
        link.after(frame);
        card.scrollIntoView({block:'nearest',inline:'nearest',behavior:paused?'instant':'smooth'});
        frame.focus({preventScroll:true});
      });
    });
  }
  setupRecordings();

  // The placard is a normal link. The character is a separate touch / keyboard toggle.
  function lower() {
    clearTimeout(hoverTimer);
    if (!raised) return;
    raised.classList.remove('raised');
    raised.querySelector('button').setAttribute('aria-expanded', 'false');
    raised = null;
    pinned = false;
  }
  function lift(item, pin=false) {
    if (!queued || item.hidden) return;
    lower();
    raised = item;
    pinned = pin;
    const sign = item.querySelector('a');
    item.classList.add('raised');
    item.querySelector('button').setAttribute('aria-expanded', 'true');
    if (pin) sign.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }
  let hoverTimer;
  items.forEach(item => {
    const character = item.querySelector('button');
    const placard = item.querySelector('a');
    for (const target of [character, placard]) {
      target.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || !queued || raised === item || pinned || running.size) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (target.matches(':hover') && !pinned && !running.size) lift(item);
        }, 140);
      });
    }
    item.addEventListener('pointerleave', () => {
      clearTimeout(hoverTimer);
      if (raised === item && !pinned) lower();
    });
    character.onclick = () => {
      if (item === raised && pinned) lower();
      else lift(item,true);
    };
    placard.addEventListener('focus', e => {
      if (e.target.matches(':focus-visible')) lift(item,true);
    });
    placard.addEventListener('transitionend', e => {
      if (e.propertyName === 'grid-template-rows' && raised === item && pinned)
        placard.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    item.addEventListener('focusout', e => {
      if (raised === item && !item.contains(e.relatedTarget)) lower();
    });
  });
  document.addEventListener('click', e => {
    if (raised && !raised.contains(e.target)) lower();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lower(); });

  // Keep chronological DOM and tab order. Only the visual grid snakes back and forth.
  function layout() {
    if (!queued) {
      tracks.replaceChildren();
      return;
    }
    const cols = Number(getComputedStyle(body).getPropertyValue('--cols'));
    const visible = items.filter(item => !item.hidden);
    const ends = [];
    visible.forEach((item,i) => {
      const row = Math.floor(i / cols);
      const reverse = row % 2 === 1;
      const column = reverse ? cols - i % cols : i % cols + 1;
      item.style.setProperty('--column',column);
      item.style.setProperty('--row',row+1);
      item.classList.toggle('reverse',reverse);
      if (i % cols === 0) ends.push(item);
    });
    const positions = ends.map(el => el.offsetTop + el.offsetHeight - 7);
    const extra = $('.lounge');
    const free = (cols - visible.length % cols) % cols;
    if (extra) {
      extra.hidden = !free;
      extra.style.bottom = 'calc(var(--rail) + 11px)';
      extra.style.width = (100 * free / cols - 2) + '%';
      extra.style.left = ends.length % 2 ? 'auto' : '0';
      extra.style.right = ends.length % 2 ? '0' : 'auto';
    }
    // A preview resizes the row every frame. Keep the moving belts running.
    if (tracks.childElementCount !== positions.length) {
      tracks.replaceChildren(...positions.map((_,i) => {
        const belt = document.createElement('div');
        belt.className = i%2 ? 'belt reverse' : 'belt';
        if (i < positions.length-1) belt.append(document.createElement('i'));
        return belt;
      }));
    }
    positions.forEach((y,i) => {
      const belt = tracks.children[i];
      belt.style.top = y + 'px';
      if (belt.firstChild) belt.firstChild.style.height = positions[i+1]-y+'px';
    });
  }
  function changeView(value) {
    stopWalking();
    lower();
    queued = value;
    body.classList.toggle('queue', queued);
    view.querySelector('span').textContent = queued ? 'List view' : 'Queue view';
    layout();
  }
  view.onclick = () => {
    changeView(!queued);
    remember('view', queued ? 'queue' : 'list');
  };

  function walk(element, keyframes, duration, delay, done) {
    const anim = element.animate(keyframes, {
      duration,delay,fill:'backwards',easing:'cubic-bezier(.28,.06,.28,1)'
    });
    running.add(anim);
    anim.onfinish = () => {running.delete(anim);done();};
  }
  // Exit copies cannot steal focus, block a click, or change document width.
  function leave(item,rect,index) {
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const left = item.classList.contains('reverse');
    const ghost = item.querySelector('button').cloneNode(true);
    ghost.classList.add('ghost','walking');
    ghost.setAttribute('aria-hidden','true');
    ghost.inert = true;
    ghost.querySelector('svg').style.transform = left ? 'scaleX(-1)' : 'none';
    Object.assign(ghost.style, {left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
    body.append(ghost);
    const distance = left ? -rect.right-15 : innerWidth-rect.left+15;
    walk(ghost,[{transform:'translate(0,0)'},{transform:'translate(0,10px)',offset:.12},
      {transform:`translate(${distance}px,10px)`}],480+Math.abs(distance)*.44,index*32,()=>ghost.remove());
  }
  function filter(tag) {
    lower();
    stopWalking();
    const animated = queued && !paused && !!Element.prototype.animate;
    const before = new Map();
    if (animated) items.filter(el=>!el.hidden).forEach(el=>{
      before.set(el,el.querySelector('button').getBoundingClientRect());
    });
    let exits = 0;
    const visible = [];
    items.forEach(item => {
      const hide = tag !== 'all' && !item.dataset.tags.split(',').includes(tag);
      if (hide && before.has(item)) leave(item,before.get(item),exits++);
      item.hidden = hide;
      if (!hide) visible.push(item);
    });
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterTag===tag)));
    $('.sr').textContent = visible.length + ' pieces of writing';
    layout();
    if (!animated) return;
    visible.forEach((item,i) => {
      const old = before.get(item);
      const now = item.querySelector('button').getBoundingClientRect();
      const x = old ? old.left - now.left : (item.classList.contains('reverse') ? innerWidth-now.left : -now.right);
      const y = old ? old.top - now.top : 0;
      if ((!x && !y) || (now.top>innerHeight && (!old || old.top>innerHeight))) return;
      item.classList.add('walking');
      walk(item,[{transform:`translate(${x}px,${y}px)`,opacity:old?1:0},
        {transform:'translate(0,0)',opacity:1}],460,Math.min(i,6)*36+(exits?190:0),
        ()=>item.classList.remove('walking'));
    });
  }
  buttons.forEach(button => {button.onclick = () => filter(button.dataset.filterTag);});
  $('.filters').hidden = false;
  $('.actions').hidden = false;
  // Simple always uses the list. Preserve the visitor's separate Factory layout.
  function syncTheme() {
    changeView(!document.documentElement.classList.contains('simple') &&
      getSetting('view') !== 'list' && !!$('.passenger svg'));
  }
  syncTheme();
  document.addEventListener('themechange', syncTheme);
  new ResizeObserver(() => layout()).observe($('.post-list'));
  let lastWidth = innerWidth;
  window.addEventListener('resize', () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    lower();
    stopWalking();
    layout();
  });
})();
