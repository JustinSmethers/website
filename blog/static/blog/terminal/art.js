/* Original vector puppets. All artwork is local. Only fixed SVG markup is used
   here. Titles, descriptions and URLs stay in the server-rendered HTML. */
(() => {
  'use strict';
  const ink = '#182d39', ivory = '#fff9e4', red = '#ff6847', gold = '#ffc346';
  const blue = '#599bd2', green = '#62c4a6', violet = '#ac99de', pink = '#ff9f99';
  const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const group = (transform, art, cls = '') =>
    `<g transform="${transform}" class="${cls}">${art}</g>`;
  const svg = (box, body, stroke = 3) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="${ink}" stroke="${ink}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const paint = (fill, width) => `fill="${fill}"` +
    (width === 0 ? ' stroke="none"' : width ? ` stroke-width="${width}"` : '');
  const path = (d, fill='none', w) => `<path d="${d}" ${paint(fill,w)}/>`;
  const box = (x,y,width,height,r,fill,w) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" ${paint(fill,w)}/>`;
  const oval = (x,y,rx,ry,fill=ink,w=0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint(fill,w)}/>`;
  const dot = (x,y,r,fill=ink,w=0) => oval(x,y,r,r,fill,w);
  const glint = (x,y,c=ivory) => group(`translate(${x} ${y})`,
    path('M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z',c,0));
  const eyes = (x,y,gap=23,c=ink) =>
    group('',[x-gap/2,x+gap/2].map(a=>oval(a,y,3.4,5.6,c)+dot(a+1,y-2,1,ivory)).join(''),'blink');
  const face = (x,y,gap=23) =>
    eyes(x,y,gap)+oval(x-gap/2-6,y+7,5,2.6,'#ff957b')+
    oval(x+gap/2+5,y+7,5,2.6,'#ff957b')+path(`M${x-4} ${y+5}q4 6 9 -1`,'none',2.3);
  const foot = x => group(`translate(${x} 99)`,
    path('M0 0v13','none',6)+path('M-5 11q7 -4 14 0q6 2 5 8H-6Z',ink)+
    path('M-5 17h17v2H-5Z',ivory,0),'foot');
  const cap = color => path('M22 30Q21 6 47 6Q69 4 75 26L49 31Z',color)+
    path('M44 27Q61 20 81 23Q93 29 74 31L44 31Z',ivory)+
    path('M43 8Q55 13 54 25','none',2)+dot(46,6,3,ink);
  const scarf = color => path('M29 70Q12 70 6 84L17 83L16 90Q31 85 36 75Z',color)+
    path('M27 65Q50 75 74 66L73 77Q54 84 29 76Z',color);
  const satchel = color => box(2,81,25,30,5,color,2.6)+path('M9 81v-5h11v5M3 92h23','none',2.5)+box(12,89,6,6,1,gold,2);
  const leaf = path('M50 18Q47 4 29 5Q32 18 50 18Q55 3 69 3Q65 17 50 18Z',green,2.6);
  const catHead = (fur=gold) =>
    path('M21 43L23 15Q24 11 29 14L42 23Q54 20 63 23L76 13Q81 10 81 18L82 43C96 84 9 84 21 43Z',fur)+
    path('M27 30l1-10 9 7M70 27l7-8v13',pink,0)+
    path('M44 23l3 8 3-9 4 9 4-9',ink,0)+
    oval(54,57,15,10,ivory)+face(54,46,27)+
    path('M29 54l-16-3m16 7-15 3m62-7 14-4m-14 8 13 2','none',2);
  const robot = () =>
    path('M49 24V10')+group('',dot(49,9,6,red,2.8),'beacon')+
    box(10,38,82,23,7,red,3)+box(17,20,68,55,15,ivory,3.5)+
    box(24,31,55,32,11,ink)+eyes(53,45,26,'#8df5d2')+
    path('M49 53q4 5 9 0','#9ef5c8',0)+
    box(30,64,10,4,2,red,0)+box(65,64,10,4,2,red,0)+
    path('M42 25h12','none',2);
  const container = () =>
    path('M13 27L30 15H80L86 24L84 95L67 105L13 96Z','#4189ae',3.3)+
    path('M13 27L28 33V101L13 96Z',blue)+
    box(27,25,59,78,4,'#80cdd6',3.2)+
    repeat(5,i=>box(33+i*10,32,4,64,2,'#4395ae',0))+
    box(31,39,50,35,8,ivory,2.7)+face(56,54,24)+
    path('M19 35v53M36 85h12m-12 5h6','none',2.2)+
    leaf;
  const phone = () => group('rotate(-8 51 61)',
    box(21,10,61,96,12,violet,3.5)+box(27,17,49,77,7,ink,2)+
    path('M44 22H58','none',2)+box(43,21,16,3,2,violet,0)+
    path('M33 36l9 6-9 6m14-1h9v3h-9z','#aff4cd',0)+
    eyes(52,64,25,ivory)+path('M46 75q6 8 13 0','#ff917d',0)+
    dot(52,100,2.8)+glint(67,33,gold));
  const python = (c,level) =>
    path('M34 59Q16 63 30 83C4 68 2 96 23 98C12 117 88 113 79 96Q75 88 65 89L57 64Z',c)+
    path('M26 91Q53 85 70 91M30 100H61','none',2.7)+
    path('M42 65Q24 70 26 46Q24 23 51 21C75 19 87 34 81 46Q92 67 59 69Z',c)+
    path('M38 61Q59 47 81 50Q84 71 48 67Z',ivory,0)+eyes(57,43,24)+
    path('M54 56q13 6 23 -1','none',2.2)+
    path('M68 59q5 11 13 7l-1 6 7-6-2-5q-7 5-17-2Z',red,1.4)+
    (level>=2?dot(44,43,10.5,'none',2.6)+dot(70,43,10.5,'none',2.6)+path('M55 43h4M32 42l-6-2','none',2.5):'')+
    (level===3?path('M25 20l1 16m-5-2 3 8 5-2-3-6Z',gold,2)+
      path('M33 19v9q17-7 37-2V15Z',ink)+path('M14 16L50 3L86 12L52 23Z',violet,2.8)+dot(51,13,3,gold):
      level===2?path('M29 29Q30 7 55 10Q79 8 77 25L29 32Z',red)+dot(50,10,6,ivory,2.8)+path('M29 22l47-5 3 9-52 6Z',red):leaf);
  const parcel = () => group('rotate(5 50 62)',
    path('M17 29L33 16H72L85 29V95H17Z','#d69050')+
    box(17,29,68,68,3,'#ffc976',3)+
    path('M43 17h15l4 13v16l-8-4-9 5V30Z',ivory,2)+
    face(52,60,27)+path('M27 87h19m-18-5v-6m7 6v-6','none',2.4)+
    box(59,77,18,11,1,ivory,1.6)+path('M63 80v5m4-5v5m3-5v5m3-5v5','none',1.4));
  const duck = () =>
    path('M27 50Q13 19 49 19C75 15 85 38 78 60L69 73L32 70Z',gold)+
    path('M54 54Q58 46 69 50C80 53 91 46 90 55Q87 66 65 62Q54 62 54 54Z','#ff8043',2.8)+
    eyes(55,43,28)+oval(34,53,6,3,pink)+cap(blue)+scarf(red);
  const lifter = () =>
    path('M21 74Q7 99 22 108Q46 113 73 106Q89 101 75 73Z',red)+
    path('M20 39Q22 14 54 14Q80 16 82 42Q82 75 54 76Q17 76 20 39Z','#ffc997')+
    path('M21 44Q3 33 18 19Q16 7 32 10Q41 -2 55 9Q70 1 75 15Q87 10 86 28L51 26Z','#865441')+
    path('M15 27Q53 17 84 24V35Q50 30 16 39Z',red)+eyes(53,50,27)+
    path('M33 42l12 3m17 0 10-4m-25 22q5-7 13-1','none',3)+
    path('M82 37q16 17 4 17t-4-17Z','#85d8ee',2)+
    box(20,84,58,14,4,ink)+box(42,83,22,16,3,gold,2)+path('M51 87v8','none',3);
  const glasses = dot(41,47,10,'none',2.5)+dot(67,47,10,'none',2.5)+path('M51 46h6','none',2);
  // The first ten commuters. Future posts automatically get a cat in a different outfit.
  const cast = {
    'terminal-agents-just-got-scary-good':[robot,red,()=>satchel(gold)],
    'devcontainers':[container,blue,()=>satchel(red)],
    'building-a-new-feature-entirely-on-my-phone-with-codex':[phone,violet,(()=>group('',glint(9,28,gold)+glint(17,15,red),'twinkle'))],
    'fluent-python-notes-part-3':[()=>python(green,3),green,()=>box(5,80,23,23,3,red,2.5)],
    'modern-python-packaging-with-uv':[parcel,gold,()=>satchel(blue)],
    'fluent-python-notes-part-2':[()=>python('#80bbec',2),blue,()=>satchel(gold)],
    'fluent-python-notes-part-1':[()=>python('#bbd96a',1),green,()=>satchel(violet)],
    'simplifying-python-development-with-uv':[()=>catHead(ivory)+cap(red)+scarf(green),green,()=>satchel(red)],
    'accelerating-python-data-analysis-with-duckdb':[duck,blue,()=>satchel(green)],
    '1-billion-row-challenge-in-python':[lifter,red,()=>repeat(3,i=>box(0,76+i*9,29,9,4,[gold,blue,green][i],2))]
  };
  function traveler(slug) {
    const color = [green,red,blue,gold,violet][slug.length%5];
    const [head,shirt,luggage] = cast[slug] || [()=>catHead()+glasses,color,()=>satchel(color)];
    return svg('0 0 110 128',
      oval(50,121,42,5,'#14283029')+foot(34)+foot(60)+
      group('',path('M29 66Q8 83 24 102Q51 108 74 101L77 73Z',shirt)+
        path('M35 84h25q0 17-14 16Q34 99 35 84Z',ivory,2.5)+
        path('M27 75Q11 74 12 85Q14 96 28 88Z',shirt)+
        group('',luggage(),'bag')+
        group('',head(),'head')+
        path('M72 76Q82 78 92 86L91 97Q78 98 70 90',shirt),'body')+
      box(91,49,5,61,2,'#d89b60',2.5)+
      group('',box(84,82,18,14,6,ivory,2.8)+path('M95 87h6m-6 4h6','none',1.6),'paw'));
  }
  function stand() {
    const paper = (x,y,c) => group(`translate(${x} ${y})`,
      box(0,0,24,26,1,ivory,1.8)+box(3,3,18,4,0,c,0)+box(4,9,7,8,0,ink,0)+
      path('M14 10h6m-6 3h6m-6 3h6M4 20h16','none',1.3));
    return svg('0 0 216 156',oval(110,147,101,6,'#27454d26')+
      box(39,42,131,103,4,'#cc7642')+box(46,48,117,58,1,'#23424b')+
      repeat(4,i=>box(55+i*12,60+(i%2)*7,10,25,2,[red,green,ivory,gold][i],2))+
      path('M49 85h62','none',4)+
      group('translate(87 49) scale(.7)',catHead(gold)+glasses,'clerk')+
      box(32,100,145,9,2,'#ffbc66')+
      oval(116,100,7,4,gold,2)+oval(137,100,7,4,gold,2)+
      repeat(4,i=>paper(52+i*27,110,[red,blue,green,red][i]))+
      box(42,132,125,10,1,'#ffb264')+
      box(41,11,127,26,4,ink)+
      `<text x="106" y="31" font-family="Arial,sans-serif" text-anchor="middle" font-weight="900" font-size="21" fill="${ivory}" stroke="none" letter-spacing="5">NEWS</text>`+
      path('M42 37h126l13 17H29Z',ivory)+
      repeat(9,i=>path(`M${42+i*14} 37h14l${(i+1)*2.9-13} 17h-16.9Z`,i%2?ivory:red,0))+
      path('M42 37h126l13 17H29Z','none',2.4)+
      repeat(9,i=>path(`M${29+i*16.9} 54h16.9v5a8.45 8 0 0 1-16.9 0Z`,i%2?ivory:red,2.1))+
      group('translate(7 103) rotate(-6)',path('M0 40l5-38h30l5 38M32 3l11 38','none',4)+
        box(2,1,34,35,2,ivory,2.5)+path('M8 9h21M8 26h20M8 30h16','none',2)+
        path('M10 20l6-6 4 5 5-4 4 7H9Z',green,1.6))+
      path('M188 123q-21-17-18-29 15 0 15 21-3-29 9-34 9 14-1 32 8-20 19-17 0 17-20 28',green,2.5)+
      path('M174 121h31l-4 23h-23Z',red,2.6)+box(172,119,35,7,2,'#ffab6f',2.5),2.8);
  }
  function airliner() {
    return group('translate(0 0)',
      path('M112 60L50 8L72 7L176 53Z','#c1dbd9')+
      path('M18 73L0 8L25 7Q31 7 34 12L73 59Z',red)+
      path('M10 35L42 22L47 29L12 43Z',ivory,0)+
      path('M19 54Q124 44 230 54C258 56 279 73 288 84Q292 96 261 100C180 104 48 97 19 74Z',ivory)+
      path('M20 67Q65 75 283 82L287 88Q89 86 36 79Z',red,0)+
      path('M52 84Q163 93 284 91Q271 103 154 96L105 93Z','#a2cad0',0)+
      path('M243 59L238 71L255 72L259 66ZM263 67L260 73L277 75Q271 70 263 67Z',ink,1.6)+
      repeat(12,i=>box(65+i*13,57+(i-5)**2*.065,7,9,3,ink,0))+
      box(219,58,10,18,3,'none',2)+
      path('M26 65L-6 48H9L61 67Z',ivory)+
      path('M143 78L54 123H81L190 81Z',ivory)+path('M142 92L92 114','none',2)+
      path('M67 118l-11 6 24-1 13-5Z',red,0)+
      box(136,91,55,24,10,red,3)+oval(184,103,7,11,ink,2.4)+
      path('M146 97h18','none',2)+dot(184,103,3,'#81aaa9')+dot(24,18,4,ivory));
  }
  function tower() {
    return path('M44 145L49 61H82L86 145Z','#ffe7af')+
      path('M69 67H82L85 144H69Z','#d59561',0)+
      path('M48 72L29 49H101L83 72Z','#f9f1cd')+
      path('M28 47L19 19H110L100 47Z','#629ba3')+
      path('M45 20l6 27m33-27-5 27M65 21v26M39 11V1h50v11','none',3)+
      path('M31 40l11-15m13 14 9-13m24 13 10-16','none',1.6)+
      box(15,13,99,9,2,'#fb7752')+box(24,45,83,8,2,'#ec7551')+
      path('M65 0v-33M79 0v-15M48 0v-10')+dot(65,-34,4,red,2)+
      repeat(4,i=>box(54,79+i*15,8,8,1,ink,0))+
      path('M28 39v-6h75v9M21 43v-8h88v9','none',1.5);
  }
  const cloud = (x,y,s) => group(`translate(${x} ${y}) scale(${s})`,
    path('M0 41Q3 25 26 27C30 8 48 8 54 13C76 -13 110 0 112 25Q140 20 143 41Z',ivory,0)+
    box(155,38,20,3,2,ivory,0));
  function tug() {
    return group('',repeat(3,i=>group(`translate(${i*48} 0)`,
      path('M0 28h53','none',3)+box(1,21,41,8,2,'#f8ca63')+
      box(5,8,16,13,2,[blue,gold,red][i],2)+box(21,3,17,18,2,[red,green,blue][i],2)+
      path('M25 3v-3h8v3M28 5v13M10 9v12','none',2)+dot(8,31,5)+dot(34,31,5)
    ))+group('translate(143 0)',path('M0 29V9H24V1H43V16L59 19V29Z',gold)+
      box(26,3,14,12,1,'#b8ebed',1.6)+box(5,13,14,4,1,ink,0)+
      dot(12,30,7)+dot(12,30,3,ivory)+dot(47,30,7)+dot(47,30,3,ivory)),'tug');
  }
  function lounge() {
    const bench = repeat(3,i=>group(`translate(${i*58} 0)`,
      path('M4 109V49Q4 41 14 41H49L54 47V109Z',i===1?'#769eae':'#8eb4bd')+
      box(4,95,50,11,4,'#bad4d2',2.5)+path('M2 82H10V106M47 82H55V106M14 109v13m26-13v13','none',4)));
    const nap = group('translate(18 24) scale(.78)',
      path('M31 80C27 26 133 28 122 84C111 97 39 95 31 80Z','#efa76b')+
      path('M111 70Q148 93 148 57Q146 43 158 52Q171 97 123 93L95 87', '#efa76b',4)+
      path('M76 45l4 10m13-8 1 10m26 21 3 10m12-9 3 11','none',5)+
      path('M11 66L11 35L31 46Q46 41 58 45L75 32L76 65C88 98 1 103 11 66Z',ivory,3.8)+
      path('M13 39l18 9-18 10Zm61-2-14 11 13 11Z','#efa76b',0)+
      path('M20 67q6 5 11 0m20 0q6 5 12 0M38 73l4 3 3-3Z','none',3)+
      oval(26,87,11,6,ivory,3)+oval(63,87,12,6,ivory,3));
    return svg('0 0 312 132',
      oval(156,124,145,5,'#153e4420')+group('translate(21 0)',bench+nap)+
      group('translate(223 0)',path('M34 26v78','none',6)+
        box(1,10,67,37,4,ink)+
        '<text x="35" y="36" font-family="monospace" font-weight="bold" fill="#ffda7b" text-anchor="middle" font-size="22" stroke="none">Zzz</text>'+
        group('translate(-10 -64) scale(1.7)',satchel(gold))+
        group('translate(24 -28) scale(1.33)',satchel(green)))+
      group('',path('M97 38h8l-8 9h8m5-26h11l-11 12h11m7-29h14l-14 16h14','none',2.4),'clerk'),3);
  }
  function panorama() {
    // Extend the pavement beyond the central scene on wide displays.
    return svg('0 0 1440 312',
      box(-1800,262,5040,50,0,'#a9c4be',0)+
      box(-1800,269,5040,16,0,'#648288',0)+
      path('M-1800 263h5040M-1800 308h5040','none',3)+
      '<path d="M-1800 276h5040" stroke="#fff9e4" stroke-dasharray="22 24"/>'+
      dot(1115,148,78,'#ffcc64')+dot(1115,148,68,'#ffda81')+
      cloud(669,110,.59)+cloud(1112,127,.95)+cloud(1330,79,1.22)+cloud(-94,120,1.08)+
      cloud(720,168,1.55)+cloud(1065,176,.65)+cloud(56,204,.85)+
      group('',path('M-30 249L48 222L74 230L125 214L198 244L329 239L436 250L625 243L695 217L723 223L791 194L895 221L937 210L1037 226L1187 204L1230 212L1399 165L1500 205V276H-30Z','#8ac7bf',0)+
        path('M-10 239L98 229L180 247L680 253L853 225L977 239L1055 219L1100 227L1198 214L1265 229L1370 197L1490 240V272H-10Z','#509c99',0))+
      repeat(42,i=>box((i*137)%1470-19,237+(i*13)%22,31+i%13,28,0,'#4b8587',0))+
      group('translate(1140 149) scale(.79)',tower())+
      group('translate(920 231)',box(0,0,160,32,1,'#f8d7a3')+
        box(0,4,160,13,0,'#699fa6')+repeat(10,i=>path(`M${i*16} 4v13`,'none',2))+
        path('M-5 0h169M130 0v-21m-9 0h18','none',4))+
      group('translate(1255 258)',path('M0 0v-37l23-16h210V0Z','#93babb')+
        box(28,-40,186,33,1,'#476873')+repeat(11,i=>path(`M${38+i*16} -39v30`,'none',2))+
        path('M-3-38l25-19h208v7H22L-3-32Z',ivory))+
      path('M0 262h1440v50H0Z','#a9c4be',0)+path('M0 263h1440M0 308h1440','none',3)+
      box(0,269,1440,16,0,'#648288',0)+repeat(33,i=>box(i*46,275,22,3,0,ivory,0))+
      path('M0 301H905Q956 301 995 285L983 285Q949 298 902 298H0Z',gold,0)+
      group('translate(102 240)',box(0,0,86,35,4,ink)+box(4,4,39,27,2,gold,0)+
        '<text x="9" y="24" font-size="18" font-family="monospace" stroke="none" font-weight="900">A1</text>'+
        path('M55 17h22l-8-8 3-3 12 11-12 11-3-3 8-7H55Z',ivory,0))+
      group('translate(0 272) scale(.78)',tug())+
      group('translate(825 72) rotate(-12 142 61)',
        group('',airliner(),'plane'))+
      group('',path('M807 181l-46 10M774 198l-37 9m39-35-22 4','none',2.4),'wake')+
      path('M690 76q6-4 12 3 4-9 12-8m531 36q8-6 14 1 5-9 12-7m13 22q5-4 9 1 3-7 8-5','none',2.5),3);
  }
  const put = (selector, draw) => {
    const element = document.querySelector(selector);
    if (element) element.innerHTML = draw();
  };
  put('.panorama', panorama);
  put('.kiosk', stand);
  put('.lounge', lounge);
  document.querySelectorAll('.post-list-item').forEach((post,i) => {
    const puppet = post.querySelector('.passenger');
    puppet.innerHTML = traveler(post.dataset.slug);
    puppet.style.setProperty('--delay', `-${i*1.41+.2}s`);
    puppet.hidden = false;
  });
})();
