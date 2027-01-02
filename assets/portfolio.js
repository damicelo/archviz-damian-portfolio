(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const cards = all('.card'), filters = all('[data-filter]'), pages = one('.pages');
  const dialog = one('dialog'), rail = one('.rail'), stage = one('.stage');
  const work = one('#work'), menu = one('.menu'), nav = one('nav');
  const heroSlides = all('[data-hero]'), scene = one('.landscape'), caption = one('.location');
  const select = (buttons, active) => buttons.forEach(b => b.setAttribute('aria-pressed', b === active));
  const cardFor = key => cards.find(c => c.dataset.key === key);
  const pageSize = 8;
  let filter = 'all', page = 1, hero = 0, current, photos = [], position = 0;

  function setMenu(show) {
    menu.setAttribute('aria-expanded', show);
    nav.classList.toggle('open', show);
  }
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {setMenu(false);menu.focus();}
    if (!dialog.open) return;
    if (e.key === 'ArrowLeft') show(position - 1);
    if (e.key === 'ArrowRight') show(position + 1);
  });

  function swipe(el, move) {
    let start;
    el.addEventListener('touchstart', e => {start = e.touches.length === 1 ? e.touches[0] : null;}, {passive:true});
    el.addEventListener('touchend', e => {
      if (!start) return;
      const x = e.changedTouches[0].clientX - start.clientX;
      const y = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(x)>45 && Math.abs(x)>Math.abs(y)*1.5) move(x<0 ? 1 : -1);
      start = null;
    }, {passive:true});
  }
  function changeHero(n) {
    hero = (n + heroSlides.length) % heroSlides.length;
    const choice = heroSlides[hero], card = cardFor(choice.dataset.hero);
    const photo = card.querySelector('img').cloneNode();
    photo.loading = 'eager';
    photo.sizes = '(max-width: 1000px) 1100px, 100vw';
    photo.style.opacity = 0;
    photo.onload = () => {
      if (choice !== heroSlides[hero]) return;
      const old = scene.lastElementChild;
      scene.append(photo);
      scene.dataset.cover=choice.dataset.hero;
      requestAnimationFrame(() => requestAnimationFrame(() => {photo.style.opacity=1;}));
      setTimeout(() => old.remove(), 800);
      caption.href = card.href;
      caption.querySelector('span').textContent = card.querySelector('strong').textContent + ' · ' + card.querySelector('small').textContent.split(' · ').pop();
      caption.dataset.key = choice.dataset.hero;
    };
    select(heroSlides,choice);
    photo.onerror = () => {photo.onerror=null;photo.removeAttribute('srcset');photo.src=card.dataset.photos.split(' ')[0];};
  }
  heroSlides.forEach((b,i) => b.onclick = () => changeHero(i));
  swipe(one('.hero'), step => changeHero(hero+step));

  function render(type, n) {
    filter=type;
    select(filters, filters.find(b => b.dataset.filter === type));
    const matches=cards.filter(c => type==='all' || c.dataset.types.split(' ').includes(type));
    const count=Math.ceil(matches.length/pageSize);
    page=Math.max(1,Math.min(n,count));
    // Split the last two pages if a single card would be left alone.
    const orphan=count>1 && matches.length%pageSize===1;
    const start=(page-1)*pageSize-(orphan && page===count ? 3 : 0);
    const end=page*pageSize-(orphan && page===count-1 ? 3 : 0);
    const visible=matches.slice(start,end);
    cards.forEach(c => c.hidden = !visible.includes(c));
    pages.replaceChildren();
    if (count < 2) return;
    for(let i=1;i<=count;i++) {
      const b=document.createElement('button');
      b.textContent=i;
      if (i===page) b.setAttribute('aria-current','page');
      b.onclick=()=> {
        render(filter,i);
        work.scrollIntoView();
        one('.pages [aria-current]').focus({preventScroll:true});
      };
      pages.append(b);
    }
  }
  filters.forEach(b => b.onclick = () => render(b.dataset.filter,1));

  function show(n) {
    position=(n+photos.length)%photos.length;
    const src=photos[position];
    const image=new Image();
    image.alt=current.querySelector('img').alt+' · '+(position+1);
    image.src=src;
    stage.querySelector('img')?.remove();
    stage.prepend(image);
    one('.full').href=src;
    one('.links span').textContent=(position+1)+' / '+photos.length;
    select([...rail.children],rail.children[position]);
  }
  function openProject(card) {
    current=card;
    photos=card.dataset.photos.split(' ');
    one('#galleryTitle').textContent=card.querySelector('strong').textContent;
    one('.bar small').textContent=card.querySelector('small').textContent;
    const link=one('.detail');
    link.hidden=!card.dataset.cta;
    link.textContent=card.dataset.cta;
    link.href=card.href;
    link.target=card.origin===location.origin?'_self':'_blank';
    link.rel='noopener';
    rail.replaceChildren();
    rail.hidden=photos.length===1;
    all('.stage button').forEach(b=>b.hidden=rail.hidden);
    if (!rail.hidden) photos.forEach((url,i)=>{
      const b=document.createElement('button');
      const img=new Image();
      img.src=url;
      img.alt=one('#galleryTitle').textContent+' · '+(i+1);
      b.append(img);
      b.onclick=()=>show(i);
      rail.append(b);
    });
    show(0);
    if (!dialog.open) dialog.showModal();
  }
  const route=()=>{
    const hash=location.hash.slice(1);
    const target=cardFor(hash.replace(/^project-/,''));
    if(target) {openProject(target);return;}
    if(dialog.open) dialog.close();
    if(['interiors','concepts','glamping-stays'].includes(hash)){
      render(hash==='interiors'?'interior':'resort',1);
      work.scrollIntoView();
    }
    if(['process','recognition'].includes(hash)){
      document.getElementById(hash).open=true;
      document.getElementById(hash).scrollIntoView();
    }
  };
  function visit(e,key){
    if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    history.pushState({gallery:true},'', '#project-'+key);
    openProject(cardFor(key));
  }
  caption.onclick=e=>visit(e,caption.dataset.key||'gorenjska');
  cards.forEach(c=>c.onclick=e=>visit(e,c.dataset.key));
  one('.back').onclick=()=>show(position-1);
  one('.next').onclick=()=>show(position+1);
  swipe(stage, step=>show(position+step));
  one('.close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if (!location.hash.startsWith('#project-')) return;
    if (history.state?.gallery) history.back();
    else history.replaceState(null,'',location.pathname+location.search);
  });
  window.addEventListener('hashchange',route);
  render('all',1);
  route();
})();
