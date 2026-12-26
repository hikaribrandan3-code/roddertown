const $=s=>document.querySelector(s),d=$('dialog'),ig='https://www.instagram.com/roddertown/', program=ig+'reel/DhSBfVsgCwS/',hours=ig+'reel/DhNtsOzRI7r/'
const paths={gamepad:'M6 6h12a4 4 0 0 1 3.9 3l1 6a3 3 0 0 1-5.3 2.3L15 14H9l-2.6 3.3A3 3 0 0 1 1.1 15l1-6A4 4 0 0 1 6 6ZM7 8v4M5 10h4M16 10h.1M19 11h.1',eat:'M4 3v5a3 3 0 0 0 6 0V3M7 3v18M20 3c-4 0-6 4-6 8h6M20 3v18',arrow:'M3 12h18m-7-7 7 7-7 7',pin:'M20 10Q20 15 12 22Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',down:'M6 9l6 6 6-6',star:'M5 3h14v18l-7-5-7 5z',close:'M5 5l14 14M19 5 5 19',ig:'M8 2h8q6 0 6 6v8q0 6-6 6H8q-6 0-6-6V8q0-6 6-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 6h1'}
const icon=(n='arrow',deg=0)=>`<svg aria-hidden="true" style="transform:rotate(${deg}deg)" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
const link=(url,label)=>`<a class="out" target="_blank" rel="noopener noreferrer" href="${url}">${t(label)} ${icon('arrow',-45)}</a>`
/* Three languages: English|Portuguese|Spanish in every text. The address (?en ?pt ?es) decides first, then what was
   chosen before, then the browser. The choice is kept where the games keep theirs, so both always agree. */
const LANGS=['en','pt','es'],TAGS=['en','pt-BR','es-419']
const kept=()=>{try{return JSON.parse(localStorage.getItem('rgp.v1')||'{}')||{}}catch{return {}}}
const keep=code=>{try{localStorage.setItem('rgp.v1',JSON.stringify({...kept(),lang:code}))}catch{/* private mode */}}
const asked=()=>LANGS.find(l=>new URLSearchParams(location.search).has(l))
const browser=()=>(navigator.languages||[navigator.language||'']).map(l=>l.slice(0,2).toLowerCase()).find(l=>LANGS.includes(l))
let lang = Math.max(0,LANGS.indexOf(asked()||kept().lang||browser()))
if(asked())keep(asked())
function setLang(code){
 lang=LANGS.indexOf(code);keep(code)
 history.replaceState(history.state,'','?'+code+location.hash)
 const y=scrollY;render();scrollTo({top:y,behavior:'instant'})
 $('#lang select').focus({preventScroll:true})
}
// back from a game where the language was changed
addEventListener('pageshow',e=>{const l=LANGS.indexOf(kept().lang);if(e.persisted&&l>=0&&l!==lang){lang=l;render()}})
let night = false, group = 0, selected = 0, focusStop = 0, zoom = 1
const t = value => value.split('|')[lang] || value.split('|')[0]
const pageTitle = 'Roddertown — Balneário Camboriú, Brazil|Roddertown — Balneário Camboriú|Roddertown — Balneário Camboriú, Brasil'
const pageAbout = 'Classic cars, live music, food and two free browser games in a 1950s-style village in Balneário Camboriú, Brazil. Independent concept.|Carros clássicos, música ao vivo, gastronomia e dois jogos grátis no navegador em uma vila no estilo dos anos 50 em Balneário Camboriú. Proposta independente.|Autos clásicos, música en vivo, gastronomía y dos juegos gratis en el navegador en una villa al estilo de los años 50 en Balneário Camboriú, Brasil. Propuesta independiente.'
const art = 'Illustrative photo|Foto ilustrativa|Foto ilustrativa'
const proposal = 'Independent concept|Proposta independente|Propuesta independiente'
const maps='https://www.google.com/maps/search/Roddertown+Balneario+Camboriu'
const route='https://www.google.com/maps/dir/?api=1&destination=Roddertown+Balneario+Camboriu+SC+Brasil'
const photos=[
 ['a1','a2','a3','b13','a4','a5','a4','a0','a20','b13'],
 ['a6','b6','b16','b9'],['b10','b11','b12','b12'],
 ['b14','b15','b0','b5'],['b5','b4','b15','b1','b17','b2'],
 ['b8','b14','b0','b7','b14','b14']
]
stops.forEach((items,g)=>items.forEach((item,i)=>item[1]=photos[g][i]))
const src = id => id+'.webp'
// smaller twins in w/ for phones and small frames; the full picture stays for big, sharp screens
const twins={map:[640,1152,1536],a0:[640,833],a1:[640,960],a2:[640,833],a20:[640,833],a3:[640,833],a5:[640,960],b1:[640,1152,1667],b12:[640,1000],b13:[640,1000],b14:[640,1000],b15:[640,833],b16:[640,833],b17:[640,938],b2:[640,833],b3:[640,1152,1667],b4:[640,1152,1667],b5:[640,1152,2000],b7:[640,833]}
const sized=(id,sizes)=>twins[id]?`srcset="${twins[id].map((w,i,all)=>(i<all.length-1?'w/'+id+'-'+w:id)+'.webp '+w+'w').join()}" sizes="${sizes}" `:''
const saved = new Set()
const own = {}
const closeBtn=()=>`<button class="close" aria-label="${t('Close|Fechar|Cerrar')}" onclick="d.close()">×</button>`
const logo='<a href="#home"><img class="logo" src="logo.png" alt="Roddertown"></a>'
const heading=(small,big)=>`<div><small class="eyebrow">${t(small)}</small><h2>${t(big)}</h2></div>`
const photo = (id,alt,sizes='(max-width:1050px) calc(100vw - 32px), 50vw')=>`<img loading="lazy" ${sized(id,sizes)}src="${src(id)}" alt="${t(alt)}">`
const reels=[
 ['Dgvs7cztAsz','Good times in town|Bons momentos na vila|Buenos momentos en la villa','film/terrace'],
 ['DhT2Pc7SK3y','Food & wine|Comida e vinho|Comida y vino','a1'],
 ['DhLAyiwBmqV','Night parade|Desfile à noite|Desfile nocturno','b3'],
 ['DhVQP5RhsZV','Christmas in town|Natal na vila|Navidad en la villa','a0']
]
function modal(content,type='panel'){
 d.className=type
 d.innerHTML=closeBtn()+content
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function galleryPhoto(id){
 modal(`<h3 id="title">${t('Americana photography|Fotografia Americana|Fotografía americana')}</h3><img class="gallery-full" src="${src(id)}" alt="${t(art)}"><p class="note">${t(art)} • Unsplash + Pexels</p>`,'film')
}
function reel(i){
 const [id,title]=reels[i]
 modal(`<h3 id="title">${t(title)}</h3>${link(ig+'reel/'+id+'/','Open on Instagram|Abrir no Instagram|Abrir en Instagram')}
 <p class="note">${t("If playback is unavailable, open the reel above.|Se o vídeo não carregar, abra o reel acima.|Si el video no carga, abre el reel de arriba.")}</p><iframe title="@roddertown" src="https://www.instagram.com/reel/${id}/embed/" allowfullscreen></iframe>`,'film')
}
d.addEventListener('close',()=>d.replaceChildren())
d.onclick=e=>{if(e.target===d && (e.clientX<d.getBoundingClientRect().left || e.clientX>d.getBoundingClientRect().right))d.close()}
function render(){
 document.documentElement.lang=TAGS[lang]
 document.title=t(pageTitle);$('meta[name=description]').content=t(pageAbout)
 $('header').innerHTML=logo+`<nav>
 <a href="#explore">${t('Explore|Explore|Explorar')}</a><a href="#directory" onclick="selectGroup(0)">${t('Food & drinks|Gastronomia|Gastronomía')}</a>
 <a href="#garage">${t('Garage|Garagem|Garaje')}</a><a href="#events">${t('Events|Eventos|Eventos')}</a>
 <a href="#gallery">${t('Gallery|Galeria|Galería')}</a>
 ${gamesMenu()}
 </nav>
 <aside><label id="lang">${icon('globe')}<select aria-label="${t('Language|Idioma|Idioma')}" onchange="setLang(this.value)">${LANGS.map((l,i)=>`<option value="${l}" lang="${TAGS[i]}" aria-label="${['English','Português','Español'][i]}"${i===lang?' selected':''}>${l.toUpperCase()}</option>`).join('')}</select></label>
 <a class="visit" href="#visit">${icon('pin')} ${t('Visit|Visitar|Visitar')}</a>
 <button id="menu" aria-label="${t('Menu|Menu|Menú')}" aria-expanded="false" onclick="menu()">☰</button></aside>`
 $('main').innerHTML=`
 <section id="home">
 <div class="cover">${loop(matchMedia("(max-width:700px)").matches?"street":"street-wide","The main street of Roddertown|A rua principal do Roddertown|La calle principal de Roddertown")}</div>
 <div class="intro"><div class="place">${icon('pin')} Balneário Camboriú • ${t('Brazil|Brasil|Brasil')}</div>
 <h1><em>${t('Welcome to|Boas-vindas a|Te damos la bienvenida a')}</em>RODDERTOWN</h1>
 <p>${t('Classic cars, live music and a taste of 1950s America on the coast of Brazil.|Carros clássicos, música ao vivo e um gostinho dos anos 50 no litoral catarinense.|Autos clásicos, música en vivo y el sabor de los años 50 en la costa de Brasil.')}</p>
 <div class="row"><a class="cta" href="#explore">${t('Explore Roddertown|Explore Roddertown|Explora Roddertown')} ${icon('arrow',90)}</a><button onclick="reel(0)"><b class="play">▶</b> ${t('Watch film|Ver vídeo|Ver video')}</button></div></div>
 <div class="baseline"><div class="mode"><button onclick="light(false)">☀ ${t('Day|Dia|Día')}</button><button onclick="light(true)">☾ ${t('Night|Noite|Noche')}</button></div><small class="credit"></small></div>
 </section>
 <div class="quick"><a href="#reviews"><b>★</b> ${t('4.6 • 538 Google reviews|4,6 • 538 avaliações Google|4.6 • 538 reseñas en Google')}</a><a href="#visit">◷ &nbsp; ${t('Hours & holidays|Horários e feriados|Horarios y feriados')}</a><a href="${route}" target="_blank" rel="noopener">${icon('pin')} ${t('Directions|Como chegar|Cómo llegar')} ↗</a><button onclick="guide()">✦ ${t('Ask Rusty|Pergunte ao Rusty|Pregúntale a Rusty')}</button></div>
 ${filmStrip()}
 <section id="explore" class="pad">
 <div class="row between">${heading('Vila Real • SC','Explore the town|Explore a vila|Explora la villa')}<button class="outline" onclick="myStops()">${icon('star')}${t('My stops|Minhas paradas|Mis paradas')} <span class="total"></span></button></div>
 <div class="map-layout"><div class="townWindow"><div class="street miniature-map"><img loading="lazy" ${sized('map','(max-width:1050px) calc(100vw - 32px), 66vw')}src="map.webp" alt="${t('Illustrated town map with streets and storefronts|Mapa ilustrado da vila com ruas e fachadas|Mapa ilustrado de la villa con calles y fachadas')}"><div class="map-pins">${groups.map((g,i)=>`<button class="house map-pin h${i}" style="--x:${[10,28,41,91,35,66][i]}%;--y:${[45,34,31,43,76,45][i]}%" onclick="selectGroup(${i})" aria-label="${t(g)}" title="${t(g)}">${i+1}</button>`).join('')}</div></div><div class="map-credit">${t('AI concept illustration|Ilustração conceitual com IA|Ilustración conceptual hecha con IA')}</div></div><div id="map-details"></div></div>
 <div class="row between"><p class="note">${t('Illustrative town map • Tap a pin to explore. Positions are symbolic.|Mapa ilustrativo • Toque em um ponto para explorar. Posições simbólicas.|Mapa ilustrativo • Toca un punto para explorar. Las posiciones son simbólicas.')}</p><div class="row"><button class="zoom" aria-label="${t('Zoom out|Diminuir zoom|Alejar')}" onclick="scaleTown(-1)">−</button><button class="zoom" aria-label="${t('Zoom in|Aumentar zoom|Acercar')}" onclick="scaleTown(1)">+</button></div></div>
 </section>
 <section id="directory" class="pad">
 <div class="row between">${heading('34 '+t('stops|paradas|paradas'),'Town directory|Guia da vila|Guía de la villa')}<label class="finder">⌕ <input type="search" placeholder="${t('Find a stop|Buscar parada|Buscar parada')}" aria-label="${t('Find a stop|Buscar parada|Buscar parada')}" oninput="focusStop=0;directory(this.value)"></label></div>
 <div class="tabs"></div><div id="listing"></div><p class="note">${t('Editorial photography illustrates each theme. See each business for its current selection.|Fotos ilustrativas por tema. Confira a seleção atual com cada estabelecimento.|Fotos ilustrativas por tema. Consulta la oferta actual en cada local.')}</p></section>
 <section id="garage" class="band"><div class="garage-copy">${heading('Custom culture|Cultura custom|Cultura custom','Inside the garage|Dentro da garagem|Dentro del garaje')}<p>${t('From Ed Roth’s purple Tweedy Pie replica to the handprints of the people who shaped custom culture.|Da réplica roxa do Tweedy Pie de Ed Roth às marcas das mãos de quem fez história na cultura custom.|De la réplica morada del Tweedy Pie de Ed Roth a las huellas de las manos de quienes hicieron historia en la cultura custom.')}</p><button class="cta" onclick="detail(4,0)">Rat Fink Garage ↗</button></div><figure class="garage-photo">${loop("firetruck","The Roddertown fire truck|O caminhão de bombeiros do Roddertown|El camión de bomberos de Roddertown")}<figcaption>${t(filmCredit)}</figcaption></figure></section>
 ${recordClub()}
 <section id="gallery" class="pad">${heading('Photography • Americana|Fotografia • Americana|Fotografía • Americana','Town in frames|Cenas da vila|Escenas de la villa')}
 <div class="photo-grid">${['b4','b5','a5','b7','b15'].map((img,i)=>`<button onclick="galleryPhoto('${img}')">${photo(img,'Editorial photo|Foto ilustrativa|Foto ilustrativa')}<span>↗</span></button>`).join('')}</div>
 <p class="note">${t(art)} • Unsplash + Pexels</p>
 <div class="social-heading">${heading('@roddertown • Instagram','From the village|Direto da vila|Desde la villa')}</div>
 <div class="reels">${reels.map(([,title,img],i)=>`<button onclick="reel(${i})">${photo(img,title)}<b class="play">▶</b><strong>${t(title)}</strong></button>`).join('')}</div>
 <p class="note">${t('Official Instagram reels • Illustrative covers|Reels oficiais do Instagram • Capas ilustrativas|Reels oficiales de Instagram • Portadas ilustrativas')}</p>
 <div class="souvenir"><div>${heading('QR concept|QR conceitual|QR conceptual','Take it home|Leve uma lembrança|Llévate un recuerdo')}<p>${t('Turn your photo into a postcard from Roddertown.|Transforme sua foto em um cartão-postal de Roddertown.|Convierte tu foto en una postal de Roddertown.')}</p></div><div class="row"><button class="cta" onclick="postcard()">${t('Make a postcard|Criar cartão|Crear postal')} ↗</button></div></div></section>
 <section id="visit" class="pad">${heading('Vila Real • SC','Visit us|Visite a vila|Visítanos')}${visitor()}`
 $('footer').innerHTML=`<div class="row between"><strong>Balneário Camboriú • SC</strong>${link(ig,'@roddertown')}<a href="tel:+5547988439335">+55 47 98843-9335</a><a href="#home">↑ ${t('Back to top|Voltar ao topo|Volver arriba')}</a></div><div class="row between"><small>${t(proposal)} • ${t('Illustrative photos|Fotos ilustrativas|Fotos ilustrativas')} • Unsplash + Pexels</small><button onclick="$('#personal').click()">${t('Preview your own cover|Testar minha foto na capa|Probar mi foto en la portada')} ＋</button></div>`
 $('header').classList.remove('open')
 $('header nav').onclick=e=>{if(!e.target.closest('summary'))menu(false)}
 light(night);selectGroup(group);totals();scaleTown(0);syncHeader();drawClub();startFilm()
 const dock=$('#dock')||document.body.appendChild(document.createElement('div'))
 dock.id='dock'
 dock.innerHTML=`<a href="#home">⌂<span>${t('Home|Home|Inicio')}</span></a><a href="games/">${icon('gamepad')}<span>${t('Games|Jogos|Juegos')}</span></a><a href="#directory" onclick="selectGroup(0)">${icon('eat')}<span>${t('Eat|Comer|Comer')}</span></a><a href="#events">♫<span>${t('Events|Shows|Eventos')}</span></a>`
 $('header .visit').onclick=()=>menu(false)
 $('header a').onclick=()=>menu(false)
}
function gamesMenu(){
 return `<details class="games" ontoggle="if(this.open)this.lastElementChild.scrollIntoView({block:'nearest'})"><summary>${t('Games|Jogos|Juegos')}</summary><div>
<a href="games/grand-prix/"><strong>Grand Prix</strong><small>${t('Top-down race|Corrida vista de cima|Carrera vista desde arriba')}</small></a>
<a href="games/land-water-sky/"><strong>${t('Land, Water, Sky|Terra, Água e Céu|Tierra, Agua y Cielo')}</strong><small>${t('3D: drive, float and fly|3D: corra, navegue e voe|3D: corre, navega y vuela')}</small></a>
<a href="games/"><strong>${t('QR codes|QR codes|Códigos QR')}</strong><small>${t('Scan and play on a phone|Escaneie e jogue no celular|Escanea y juega en el celular')}</small></a>
</div></details>`
}
document.addEventListener('click',e=>{const g=$('.games');if(g&&g.open&&!g.contains(e.target))g.open=false})
document.addEventListener('keydown',e=>{const g=$('.games');if(e.key==='Escape'&&g&&g.open){g.open=false;g.querySelector('summary').focus()}})
function syncHeader(){ $('header').classList.toggle('solid', scrollY>35) }
window.addEventListener('scroll',syncHeader,{passive:true})
function light(value){
 night=value
 document.body.classList.toggle('night',night)
 document.body.classList.toggle('own-cover',!!own[+night])
 $('.cover').style.backgroundImage='url("'+(own[+night]||(night?src('b3'):matchMedia('(max-width:700px)').matches?'film/street.webp':'film/street-wide.webp'))+'")'
 $('.credit').textContent=t(proposal)+'  /  '+(own[+night]?t('Your photo|Sua foto|Tu foto'):t(night?art:filmCredit))
 document.querySelectorAll('.mode button').forEach((b,i)=>b.setAttribute('aria-pressed',i===+night))
}
$('#personal').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const url=URL.createObjectURL(file),im=new Image()
 im.src=url
 try{await im.decode();if(own[+night])URL.revokeObjectURL(own[+night]);own[+night]=url;light(night);location.hash='home'}
 catch{URL.revokeObjectURL(url);alert(t('Choose a JPG or PNG.|Escolha JPG ou PNG.|Elige una imagen JPG o PNG.'))}
}
function menu(open=!$('header').classList.contains('open')){
 $('header').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').textContent=open?'×':'☰'
}
function scaleTown(direction){
 zoom=Math.min(1.8,Math.max(1,zoom+direction*.4))
 $('.street').style.width=zoom*100+'%'
 $('.street img').sizes=`(max-width:1050px) calc(${zoom*100}vw - 32px), ${zoom*66}vw`
 $('.street').style.minWidth=matchMedia('(max-width:1050px)').matches?(zoom>1?zoom*$('.townWindow').clientWidth:0)+'px':'0'
}
function selectGroup(g){
 group=g
 focusStop=0
 $('.finder input').value=''
 directory('')
}
function directory(query){
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const results=[]
 stops.forEach((list,g)=>list.forEach(([name,pic],i)=>{
  if(query?normalize(name+' '+groups[g]).includes(normalize(query)):g===group)results.push({name,pic,g,i})
 }))
 $('.tabs').innerHTML=groups.map((label,g)=>`<button aria-pressed="${!query&&g===group}" onclick="selectGroup(${g})">${t(label)}</button>`).join('')
 const first=results[focusStop]||results[0]
 $('#map-details').innerHTML=`<small>${t('Explore by category|Explore por categoria|Explora por categoría')}</small><h3>${t(groups[group])}</h3><div class="maplist">${stops[group].map(([name],i)=>`<button onclick="browseStop(${group},${i})">${t(name)} ${icon('arrow',-45)}</button>`).join('')}</div><a class="out" href="#directory">${t('View directory|Ver guia|Ver guía')} ↓</a>`
 document.querySelectorAll('.house').forEach((house,i)=>house.setAttribute('aria-pressed',i===group))
 if(!first){$('#listing').innerHTML=t('No matches. Try another name.|Nenhum resultado. Tente outro nome.|Sin resultados. Prueba con otro nombre.');return}
 const {name,pic,g,i}=first
 $('#listing').innerHTML=`<div class="stop-list">${results.map((stop,index)=>`<button aria-pressed="${index===results.indexOf(first)}" onclick="focusStop=${index};directory($('.finder input').value)">${t(stop.name)} ${icon()}</button>`).join('')}</div>
 <figure class="stop-image">${photo(pic,name)}<figcaption>${t(art)}</figcaption></figure>
 <article class="stop-copy"><div class="eyebrow">${t(groups[g])}</div><h3>${t(name)}</h3><p>${t(stops[g][i][2])}</p><button class="cta" onclick="detail(${g},${i})">${g<3?t('Menu & details|Cardápio e detalhes|Menú y detalles'):t('Details & services|Detalhes e serviços|Detalles y servicios')} ${icon()}</button><button class="outline" onclick="toggleStop(${g},${i})">${icon('star')} ${saveLabel(g,i)}</button></article>`
 const list=$('.stop-list')
 const active=list.querySelector('[aria-pressed=true]')
 // the first one is in view anyway; measuring it would lay the whole page out twice
 if(active&&active!==list.firstElementChild)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-list.clientWidth+active.offsetWidth+12)

}
function browseStop(g,i){selectGroup(g);focusStop=i;directory('');location.hash='directory'}
function detail(g,i){
 const previous = group
 group=g;selected=i
 openCatalog()
 group=previous
}
function saveLabel(g,i){return saved.has(g+'-'+i)?t('Saved ✓|Salvo ✓|Guardada ✓'):t('Save stop ＋|Salvar parada ＋|Guardar parada ＋')}
function totals(){document.querySelectorAll('.total').forEach(el=>el.textContent=saved.size?'('+saved.size+')':'')}
function toggleStop(g,i){
 const k=g+'-'+i
 saved.has(k)?saved.delete(k):saved.add(k)
 totals();directory($('.finder input').value)
}
function myStops(){
 modal(`<small>Roddertown • ${t('Saved for this visit|Salvas para esta visita|Guardadas para esta visita')}</small><h3 id="title">${t('My stops|Minhas paradas|Mis paradas')} · ${saved.size}</h3>
 ${saved.size?'':`<p>${t('Save your favorite stops to plan your visit.|Salve suas paradas favoritas para planejar a visita.|Guarda tus paradas favoritas para planear la visita.')}</p>`}
 ${[...saved].map(k=>{let [g,i]=k.split('-').map(Number);return `<button class="choice" onclick="detail(${g},${i})">${t(stops[g][i][0])} ↗</button>`}).join('')}
 <a class="cta" href="#directory" onclick="d.close()">${t('Browse stops|Ver paradas|Ver paradas')} →</a>`)
}
function guide(){
 modal(`<small>${t('Rusty • Interactive guide demo|Rusty • Guia interativo de demonstração|Rusty • Guía interactiva de demostración')}</small><h3 id="title">${t('Plan my day|Meu roteiro|Mi recorrido')}</h3>
 <p>${t('What brings you to town?|O que te traz à vila?|¿Qué te trae a la villa?')}</p>
 ${['Family time|Em família|En familia','Classic cars|Carros clássicos|Autos clásicos','Dinner & music|Jantar e música|Cena y música'].map((x,i)=>`<button class="choice" onclick="itinerary(${i})">${t(x)} →</button>`).join('')}<form onsubmit="askRusty(event)"><input required id="query" placeholder="${t('Ask about cars, food, hours…|Carros, comida, horários…|Autos, comida, horarios…')}" aria-label="Rusty"><button aria-label="OK">→</button></form><div id="answer" aria-live="polite"></div>`)
}
function askRusty(event){
 event.preventDefault()
 const question=$('#query').value.toLowerCase()
 const answer=$('#answer')
 if(/hora|open|time|abert|fecha|hours|abier|abre|cierr|cerrad/.test(question)){
  answer.innerHTML='<a class="choice" href="#visit" onclick="d.close()">'+t('Usually 10:00–23:00. Check holiday hours ↗|Normalmente das 10h às 23h. Veja os feriados ↗|Normalmente de 10:00 a 23:00. Consulta los feriados ↗')+'</a>'
 }else if(/show|agenda|live|band|m[uú]sica|event|concierto|recital/.test(question)){
  answer.innerHTML='<a class="choice" href="#events" onclick="d.close()">'+t('See the December lineup ↗|Veja a agenda de dezembro ↗|Mira la agenda de diciembre ↗')+'</a>'
 }else if(/barb|hair|corte|peluquer|cabello/.test(question)){
  answer.innerHTML='<button class="choice" onclick="detail(5,3)">Old Town Barber ↗</button>'
 }else if(/crian|kids|child|family|fam[ií]lia|filh|niñ|hij[oa]/.test(question))itinerary(0)
 else if(/car(?!ne|dápio|dapio)|auto|motor|gara[gj]e|coche/.test(question))itinerary(1)
 else if(/dinner|janta|ital|pasta|massas|food|comida|cena|comer|almuerzo|almorzar|carne|card[aá]pio|men[uú]/.test(question))itinerary(2)
 else answer.textContent=t('Try asking about cars, kids, dinner, music, hours or a haircut.|Pergunte sobre carros, crianças, jantar, shows, horários ou barbearia.|Pregunta por autos, niños, cena, música, horarios o barbería.')
}
function itinerary(i){
 const plan=[[[5,1],[5,4],[2,0]],[[4,1],[4,0],[4,2],[3,3]],[[0,0],[1,3],[5,0]]][i]
 $('#answer').innerHTML='<h4>'+t('Suggested stops|Roteiro sugerido|Paradas sugeridas')+'</h4>'+plan.map(([g,n])=>`<button class="choice" onclick="detail(${g},${n})">${t(stops[g][n][0])} ↗</button>`).join('')+`<button class="cta" id="addPlan">${t('Save itinerary|Salvar roteiro|Guardar recorrido')}</button>`
 $('#addPlan').onclick=()=>{plan.forEach(([g,n])=>saved.add(g+'-'+n));totals();directory($('.finder input').value);myStops()}
}
render()
