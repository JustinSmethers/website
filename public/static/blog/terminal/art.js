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
    return group('',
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
  function cog(x,y,scale,color) {
    const teeth = repeat(10,i=>group(`rotate(${i*36})`,box(-5,-30,10,15,1,color,0)));
    return group(`translate(${x} ${y}) scale(${scale})`, group('',
      repeat(10,i=>group(`rotate(${i*36})`,box(-5,-30,10,15,1,color,3)))+
      dot(0,0,23,color,3)+teeth+dot(0,0,12,ivory,3)+dot(0,0,4,ink),'cog'));
  }
  const cloud = (x,y,s) => group(`translate(${x} ${y}) scale(${s})`,
    path('M0 41Q3 25 26 27C30 8 48 8 54 13C76 -13 110 0 112 25Q140 20 143 41Z',ivory,0)+
    box(155,38,20,3,2,ivory,0));
  function chimney(x,y) {
    return group(`translate(${x} ${y})`,
      group('',dot(16,-14,11,ivory)+dot(27,-23,14,ivory)+dot(42,-26,13,ivory)+
        dot(57,-29,9,ivory)+dot(76,-32,5,ivory),'steam')+
      path('M5 0H27L32 141H0Z',ivory)+
      repeat(4,i=>path(`M${5-i} ${i*28+5}h${22+i*2}v14H${5-i}Z`,red,0))+
      path('M20 2h6l4 135H22Z','#29375524',0)+box(2,-3,28,9,2,red,2.8));
  }
  function reservoir() {
    // A water tower with the silhouette of a database cylinder.
    return group('translate(1326 127)',
      path('M12 58L3 156M69 58l9 98M11 87l66 51M72 87L6 138','none',5)+
      box(-4,77,89,7,2,gold,2.5)+
      repeat(3,i=>group(`translate(0 ${i*20})`,
        path('M0 5V25C0 40 82 40 82 25V5Z',i===1?'#4a9b99':'#7ecbba')+
        path('M64 15l10-3v16l-10 3Z','#182d392b',0)+
        dot(13,21,3,gold,1.6)+dot(22,23,2,ivory)))+
      oval(41,5,41,12,'#b5e8d6',3)+oval(41,4,17,4,green,2)+
      path('M34 -1v-8h14v8Z',red,2));
  }
  function mill() {
    const panels = repeat(3,i=>group(`translate(${i*83} 0)`,
      path('M0 178L83 132V269H0Z','#ffda90')+
      path('M42 162L73 145V162Z','#86c9c6',2.5)+
      path('M-4 174L84 125V134L-4 183Z',red)+
      box(12,187,59,32,2,'#396273',2.6)+
      box(15,190,53,7,0,'#a8e4de',0)+
      box(15,198,13,18,0,'#a8e4de',0)+
      path('M28 190v26m13-26v26m13-26v26M15 197h53m-53 9h53','none',1.6)+
      box(42,198,12,8,0,gold,0)+
      path('M17 228h14M9 235h11M57 247h17','none',2.4)));
    return chimney(935,110)+chimney(983,90)+
      path('M831 251V195Q831 182 845 182H898','none',16)+
      '<path d="M831 251V195Q831 182 845 182H898" fill="none" stroke="#ffa543" stroke-width="10"/>'+
      box(811,213,89,59,3,'#7dbead')+box(819,207,81,8,1,ivory)+
      repeat(3,i=>box(822+i*18,225,12,22,1,ink,1))+
      group('translate(870 0)',panels)+box(861,258,264,13,2,'#c97242')+
      box(946,161,94,108,4,ivory)+box(939,155,108,10,2,'#ff9261')+
      dot(993,195,28,ink,2)+cog(993,195,.76,gold)+
      box(962,228,62,43,3,ink)+repeat(3,i=>box(965,231+6*i,56,4,0,'#537582',0))+
      warehouse();
  }
  function warehouse() {
    // A little dispatch desk: the brain sends work to two task cards.
    const task = (x,y,color) => group(`translate(${x} ${y})`,
      box(0,0,22,26,3,ivory,2.2)+box(4,4,14,5,1,color,0)+
      path('M5 14h12m-12 6h8','none',1.8));
    const brain = group('translate(1140 159)',
      path('M27 8C18 -2 6 6 8 16C-4 19 -2 34 7 37C5 49 19 54 28 46C37 55 51 48 49 38C60 33 58 20 49 16C51 4 36 -1 28 8Z',pink,2.8)+
      path('M28 9v14m0 18v5M10 17q12-4 12 7M7 37q4-8 13-4M47 17q-11-3-12 7m14 14q-5-9-13-5','none',2.2)+
      face(28,29,18));
    return box(1128,226,176,48,2,'#ffcf87')+
      path('M1119 226L1216 193L1313 226Z',red)+
      path('M1137 233h157','none',2)+
      repeat(3,i=>box(1138+i*56,240,45,34,2,'#396273',2.5)+
        path(`M${1143+i*56} 246h35m-35 7h35m-35 7h35`,'none',1.6))+
      box(1197,239,38,35,2,ink,2)+
      path('M1151 163v-13h-18m55 13v-13h18','none',2.4)+
      task(1111,133,green)+task(1206,133,gold)+
      dot(1181,147,3,ivory,1.8)+dot(1189,135,5,ivory,1.8)+
      group('',brain,'clerk')+
      box(1145,209,48,12,4,ivory,2.5)+dot(1156,215,2,green)+
      path('M1170 215h14','none',2);
  }
  function parcels() {
    return group('',repeat(29,i=>group(`translate(${i*172-2092} 0)`,
      box(0,233,66,43,3,['#ffc564','#92d3cf','#f99161'][i%3],2.6)+
      path('M25 234h13v10l-6-3-7 3Z',ivory,1.6)+
      box(6,248,54,22,2,ivory,1.6)+
      (i%3===2 ?
        path('M7 255h52m-52 7h52m-39-13v20m13-20v20m13-20v20','none',1.5)+
        box(34,256,12,5,0,green,0) :
        `<text x="33" y="265" font-family="monospace" text-anchor="middle" font-weight="bold" font-size="18" fill="${ink}" stroke="none">${i%3===0?'CSV':'JSON'}</text>`)
    )), 'parcels');
  }
  function panorama() {
    return svg('0 0 1440 312',
      dot(1122,160,80,'#ffcc65')+dot(1122,160,69,'#ffdc83')+
      cloud(697,105,.53)+cloud(1199,130,.87)+cloud(1330,79,1.22)+cloud(-94,120,1.08)+
      cloud(720,168,1.2)+cloud(136,215,.78)+
      path('M-2000 256L61 231L132 247L211 217L356 249L617 245L753 202L772 211L905 171L1100 241L1399 165L1612 230L3000 240V280H-2000Z','#8ac7bf',0)+
      path('M-2000 270L98 234L180 253L641 253L853 225L977 239L1055 219L1137 241L1274 200L1440 244L3000 235V282H-2000Z','#559f98',0)+
      repeat(47,i=>box((i*137)%1470-19,242+(i*13)%22,31+i%13,32,0,'#427e7c',0))+
      path('M772 135q8-6 14 1 5-9 12-7m464-37q8-6 14 1 5-9 12-7m13 22q5-4 9 1 3-7 8-5','none',2.5)+
      reservoir()+mill()+
      box(-1800,274,5040,44,0,'#aad3ae',0)+
      '<defs><clipPath id="delivery-lane"><path d="M-3000 220H1128V277H-3000Z"/></clipPath></defs>'+
      `<g clip-path="url(#delivery-lane)">${parcels()}</g>`+
      box(-1800,277,5040,24,0,'#365460',2.8)+
      repeat(78,i=>dot(i*42-840,289,8,'#86b6b2',2.2)+dot(i*42-840,289,3,ink))+
      box(-1800,300,5040,12,0,'#7baba4',2.5)+
      repeat(28,i=>box(i*123-897,301,16,13,0,ink,0)),3);
  }
  const put = (selector, draw) => {
    const element = document.querySelector(selector);
    if (element) element.innerHTML = draw();
  };
  put('.panorama', panorama);
  put('.kiosk, .issue-art', stand);
  const art = document.querySelector('.post-art');
  if (art) {
    const sign = box(72,26,42,32,4,ivory) + box(78,32,30,7,1,gold,0) +
      path('M79 45h28m-28 6h17','none',2);
    art.innerHTML = svg('0 0 117 128',traveler(art.dataset.slug) + sign);
  }
  put('.lounge', lounge);
  document.querySelectorAll('.post-list-item').forEach((post,i) => {
    const puppet = post.querySelector('.passenger');
    puppet.innerHTML = svg('0 0 110 128',traveler(post.dataset.slug));
    puppet.style.setProperty('--delay', `-${i*1.41+.2}s`);
    puppet.hidden = false;
  });
})();
