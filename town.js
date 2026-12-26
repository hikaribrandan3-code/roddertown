const $=s=>document.querySelector(s),d=$('dialog'),ig='https://www.instagram.com/roddertown/', program=ig+'reel/DhSBfVsgCwS/',hours=ig+'reel/DhNtsOzRI7r/'
const paths={eat:'M4 3v5a3 3 0 0 0 6 0V3M7 3v18M20 3c-4 0-6 4-6 8h6M20 3v18',arrow:'M3 12h18m-7-7 7 7-7 7',pin:'M20 10Q20 15 12 22Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',down:'M6 9l6 6 6-6',star:'M5 3h14v18l-7-5-7 5z',close:'M5 5l14 14M19 5 5 19',ig:'M8 2h8q6 0 6 6v8q0 6-6 6H8q-6 0-6-6V8q0-6 6-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 6h1'}
const icon=(n='arrow',deg=0)=>`<svg aria-hidden="true" style="transform:rotate(${deg}deg)" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
const link=(url,label)=>`<a class="out" target="_blank" rel="noopener noreferrer" href="${url}">${t(label)} ${icon('arrow',-45)}</a>`
let pt = location.search.includes('pt'), night = false, group = 0, selected = 0, focusStop = 0, zoom = 1
const t = value => value.split('|')[+pt] || value.split('|')[0]
const art = 'Illustrative photo|Foto ilustrativa'
const proposal = 'Independent concept|Proposta independente'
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
const saved = new Set()
const stamps = new Set()
const own = {}
const closeBtn=()=>`<button class="close" aria-label="${t('Close|Fechar')}" onclick="d.close()">×</button>`
const logo='<a href="#home"><img class="logo" src="logo.png" alt="Roddertown"></a>'
const heading=(small,big)=>`<div><small class="eyebrow">${t(small)}</small><h2>${t(big)}</h2></div>`
const photo = (id,alt)=>`<img loading="lazy" src="${src(id)}" alt="${t(alt)}">`
const reels=[
 ['Dgvs7cztAsz','Classic cars|Carros clássicos','b4'],
 ['DhLAyiwBmqV','Night parade|Desfile à noite','b3'],
 ['DhVQP5RhsZV','Christmas in town|Natal na vila','a0']
]
function modal(content,type='panel'){
 d.className=type
 d.innerHTML=closeBtn()+content
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function galleryPhoto(id){
 modal(`<h3 id="title">${t('Americana photography|Fotografia Americana')}</h3><img class="gallery-full" src="${src(id)}" alt="${t(art)}"><p class="note">${t(art)} • Unsplash + Pexels</p>`,'film')
}
function reel(i){
 const [id,title]=reels[i]
 modal(`<h3 id="title">${t(title)}</h3>${link(ig+'reel/'+id+'/','Open on Instagram|Abrir no Instagram')}
 <p class="note">${t("If playback is unavailable, open the reel above.|Se o vídeo não carregar, abra o reel acima.")}</p><iframe title="@roddertown" src="https://www.instagram.com/reel/${id}/embed/" allowfullscreen></iframe>`,'film')
}
d.addEventListener('close',()=>d.replaceChildren())
d.onclick=e=>{if(e.target===d && (e.clientX<d.getBoundingClientRect().left || e.clientX>d.getBoundingClientRect().right))d.close()}
function render(){
 document.documentElement.lang=pt?'pt-BR':'en'
 $('header').innerHTML=logo+`<nav>
 <a href="#explore">Explore</a><a href="#directory" onclick="selectGroup(0)">${t('Food & drinks|Gastronomia')}</a>
 <a href="#garage">${t('Garage|Garagem')}</a><a href="#events">${t('Events|Eventos')}</a>
 <a href="#gallery">${t('Gallery|Galeria')}</a>
 ${gamesMenu()}
 <button onclick="passport()">${t('Passport|Passaporte')} <span class="total"></span></button></nav>
 <aside><button id="lang" onclick="pt=!pt;render()">${icon('globe')} ${pt?'PT':'EN'} <span>${pt?'EN':'PT'}</span></button>
 <a class="visit" href="#visit">${icon('pin')} ${t('Visit|Visitar')}</a>
 <button id="menu" aria-label="Menu" aria-expanded="false" onclick="menu()">☰</button></aside>`
 $('main').innerHTML=`
 <section id="home">
 <div class="cover"></div>
 <div class="intro"><div class="place">${icon('pin')} Balneário Camboriú • ${t('Brazil|Brasil')}</div>
 <h1><em>${t('Welcome to|Boas-vindas a')}</em>RODDERTOWN</h1>
 <p>${t('Classic cars, live music and a taste of 1950s America on the coast of Brazil.|Carros clássicos, música ao vivo e um gostinho dos anos 50 no litoral catarinense.')}</p>
 <div class="row"><a class="cta" href="#explore">Explore Roddertown ${icon('arrow',90)}</a><button onclick="reel(0)"><b class="play">▶</b> ${t('Watch film|Ver vídeo')}</button></div></div>
 <div class="baseline"><div class="mode"><button onclick="light(false)">☀ ${t('Day|Dia')}</button><button onclick="light(true)">☾ ${t('Night|Noite')}</button></div><small class="credit"></small></div>
 </section>
 <div class="quick"><a href="#reviews"><b>★</b> ${t('4.6 • 538 Google reviews|4,6 • 538 avaliações Google')}</a><a href="#visit">◷ &nbsp; ${t('Hours & holidays|Horários e feriados')}</a><a href="${route}" target="_blank" rel="noopener">${icon('pin')} ${t('Directions|Como chegar')} ↗</a><button onclick="guide()">✦ ${t('Ask Rusty|Pergunte ao Rusty')}</button></div>
 <section id="explore" class="pad">
 <div class="row between">${heading('Vila Real • SC','Explore the town|Explore a vila')}<button class="outline" onclick="passport()">${icon('star')}${t('My stops|Minhas paradas')} <span class="total"></span></button></div>
 <div class="map-layout"><div class="townWindow"><div class="street miniature-map"><img src="map.webp" alt="${t('Illustrated town map with streets and storefronts|Mapa ilustrado da vila com ruas e fachadas')}"><div class="map-pins">${groups.map((g,i)=>`<button class="house map-pin h${i}" style="--x:${[10,28,41,91,35,66][i]}%;--y:${[45,34,31,43,76,45][i]}%" onclick="selectGroup(${i})" aria-label="${t(g)}" title="${t(g)}">${i+1}</button>`).join('')}</div></div><div class="map-credit">${t('AI concept illustration|Ilustração conceitual com IA')}</div></div><div id="map-details"></div></div>
 <div class="row between"><p class="note">${t('Illustrative town map • Tap a pin to explore. Positions are symbolic.|Mapa ilustrativo • Toque em um ponto para explorar. Posições simbólicas.')}</p><div class="row"><button class="zoom" aria-label="Zoom out" onclick="scaleTown(-1)">−</button><button class="zoom" aria-label="Zoom in" onclick="scaleTown(1)">+</button></div></div>
 </section>
 <section id="directory" class="pad">
 <div class="row between">${heading('34 '+t('stops|paradas'),'Town directory|Guia da vila')}<label class="finder">⌕ <input type="search" placeholder="${t('Find a stop|Buscar parada')}" aria-label="${t('Find a stop|Buscar parada')}" oninput="focusStop=0;directory(this.value)"></label></div>
 <div class="tabs"></div><div id="listing"></div><p class="note">${t('Editorial photography illustrates each theme. See each business for its current selection.|Fotos ilustrativas por tema. Confira a seleção atual com cada estabelecimento.')}</p></section>
 <section id="garage" class="band"><div class="garage-copy">${heading('Custom culture|Cultura custom','Inside the garage|Dentro da garagem')}<p>${t('From Ed Roth’s purple Tweedy Pie replica to the handprints of the people who shaped custom culture.|Da réplica roxa do Tweedy Pie de Ed Roth às marcas das mãos de quem fez história na cultura custom.')}</p><button class="cta" onclick="detail(4,0)">Rat Fink Garage ↗</button></div><figure class="garage-photo">${photo("b5","Classic hot rod garage|Garagem de clássicos")}<figcaption>${t(art)}</figcaption></figure></section>
 <section id="events" class="pad"><div class="poster">${heading('December 2026|Dezembro 2026','Live in town|Ao vivo na vila')}
 ${['VIP Rock','Mystery Train','The Backroads Trio'].map((name,i)=>`<button class="gig" onclick="calendar(${i})"><strong>${i===2?27:26} ${t('DEC|DEZ')}</strong>${name}<span>${['16:00','19:30','17:00'][i]} ＋</span></button>`).join('')}
 <p class="note">${t('Select a show to add it to your calendar. Local time, subject to change.|Escolha um show para adicionar à agenda. Horários locais sujeitos a alteração.')}</p>${link(program,'Official lineup|Programação oficial')}</div><figure class="concert">${photo("b8","Live concert crowd|Público de show")}<figcaption>${t(art)}</figcaption></figure></section>
 <section id="gallery" class="pad">${heading('Photography • Americana|Fotografia • Americana','Town in frames|Cenas da vila')}
 <div class="photo-grid">${['b4','b5','a5','b7','b15'].map((img,i)=>`<button onclick="galleryPhoto('${img}')">${photo(img,'Editorial photo|Foto ilustrativa')}<span>↗</span></button>`).join('')}</div>
 <p class="note">${t(art)} • Unsplash + Pexels</p>
 <div class="social-heading">${heading('@roddertown • Instagram','From the village|Direto da vila')}</div>
 <div class="reels">${reels.map(([,title,img],i)=>`<button onclick="reel(${i})">${photo(img,title)}<b class="play">▶</b><strong>${t(title)}</strong></button>`).join('')}</div>
 <p class="note">${t('Official Instagram reels • Illustrative covers|Reels oficiais do Instagram • Capas ilustrativas')}</p>
 <div class="souvenir"><div>${heading('QR '+t('concept|conceitual'),'Take it home|Leve uma lembrança')}<p>${t('Collect stamps in your demo passport or turn your photo into a postcard.|Colecione carimbos no passaporte de demonstração ou transforme sua foto em cartão-postal.')}</p></div><div class="row"><button class="outline" onclick="passport()">${t('Passport|Passaporte')}</button><button class="cta" onclick="postcard()">${t('Make a postcard|Criar cartão')} ↗</button></div></div></section>
 <section id="visit" class="pad">${heading('Vila Real • SC','Visit us|Visite a vila')}${visitor()}`
 $('footer').innerHTML=`<div class="row between"><strong>Balneário Camboriú • SC</strong>${link(ig,'@roddertown')}<a href="tel:+5547988439335">+55 47 98843-9335</a><a href="#home">↑ ${t('Back to top|Voltar ao topo')}</a></div><div class="row between"><small>${t(proposal)} • ${t('Illustrative photos|Fotos ilustrativas')} • Unsplash + Pexels</small><button onclick="$('#personal').click()">${t('Preview your own cover|Testar minha foto na capa')} ＋</button></div>`
 $('header').classList.remove('open')
 $('header nav').onclick=e=>{if(!e.target.closest('summary'))menu(false)}
 light(night);selectGroup(group);totals();scaleTown(0);syncHeader()
 const dock=$('#dock')||document.body.appendChild(document.createElement('div'))
 dock.id='dock'
 dock.innerHTML=`<a href="#home">⌂<span>Home</span></a><a href="#explore">${icon('pin')}<span>${t('Town|Vila')}</span></a><a href="#directory" onclick="selectGroup(0)">${icon('eat')}<span>${t('Eat|Comer')}</span></a><a href="#events">♫<span>${t('Events|Shows')}</span></a><button onclick="passport()">${icon('star')}<span>${t('Passport|Passaporte')}</span></button>`
 $('header .visit').onclick=()=>menu(false)
 $('header a').onclick=()=>menu(false)
}
function gamesMenu(){
 return `<details class="games" ontoggle="if(this.open)this.lastElementChild.scrollIntoView({block:'nearest'})"><summary>${t('Games|Jogos')}</summary><div>
<a href="games/grand-prix/"><strong>Grand Prix</strong><small>${t('Top-down race|Corrida vista de cima')}</small></a>
<a href="games/land-water-sky/"><strong>${t('Land, Water, Sky|Terra, Água e Céu')}</strong><small>${t('3D: drive, float and fly|3D: corra, navegue e voe')}</small></a>
<a href="games/"><strong>${t('QR codes|QR codes')}</strong><small>${t('Scan and play on a phone|Escaneie e jogue no celular')}</small></a>
</div></details>`
}
document.addEventListener('click',e=>{const g=$('.games');if(g&&g.open&&!g.contains(e.target))g.open=false})
document.addEventListener('keydown',e=>{const g=$('.games');if(e.key==='Escape'&&g&&g.open){g.open=false;g.querySelector('summary').focus()}})
function syncHeader(){ $('header').classList.toggle('solid', scrollY>35) }
window.addEventListener('scroll',syncHeader,{passive:true})
function light(value){
 night=value
 document.body.classList.toggle('night',night)
 $('.cover').style.backgroundImage='url("'+(own[+night]||src(night?'b3':'b1'))+'")'
 $('.credit').textContent=t(proposal)+'  /  '+(own[+night]?t('Your photo|Sua foto'):t(art))
 document.querySelectorAll('.mode button').forEach((b,i)=>b.setAttribute('aria-pressed',i===+night))
}
$('#personal').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const url=URL.createObjectURL(file),im=new Image()
 im.src=url
 try{await im.decode();if(own[+night])URL.revokeObjectURL(own[+night]);own[+night]=url;light(night);location.hash='home'}
 catch{URL.revokeObjectURL(url);alert(t('Choose a JPG or PNG.|Escolha JPG ou PNG.'))}
}
function menu(open=!$('header').classList.contains('open')){
 $('header').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').textContent=open?'×':'☰'
}
function scaleTown(direction){
 zoom=Math.min(1.8,Math.max(1,zoom+direction*.4))
 $('.street').style.width=zoom*100+'%'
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
 $('#map-details').innerHTML=`<small>${t('Explore by category|Explore por categoria')}</small><h3>${t(groups[group])}</h3><div class="maplist">${stops[group].map(([name],i)=>`<button onclick="browseStop(${group},${i})">${t(name)} ${icon('arrow',-45)}</button>`).join('')}</div><a class="out" href="#directory">${t('View directory|Ver guia')} ↓</a>`
 document.querySelectorAll('.house').forEach((house,i)=>house.setAttribute('aria-pressed',i===group))
 if(!first){$('#listing').innerHTML=t('No matches. Try another name.|Nenhum resultado. Tente outro nome.');return}
 const {name,pic,g,i}=first
 $('#listing').innerHTML=`<div class="stop-list">${results.map((stop,index)=>`<button aria-pressed="${index===results.indexOf(first)}" onclick="focusStop=${index};directory($('.finder input').value)">${t(stop.name)} ${icon()}</button>`).join('')}</div>
 <figure class="stop-image">${photo(pic,name)}<figcaption>${t(art)}</figcaption></figure>
 <article class="stop-copy"><div class="eyebrow">${t(groups[g])}</div><h3>${t(name)}</h3><p>${t(stops[g][i][2])}</p><button class="cta" onclick="detail(${g},${i})">${g<3?t('Menu & details|Cardápio e detalhes'):t('Details & services|Detalhes e serviços')} ${icon()}</button><button class="outline" onclick="toggleStop(${g},${i})">${icon('star')} ${saveLabel(g,i)}</button></article>`
 const list=$('.stop-list')
 const active=list.querySelector('[aria-pressed=true]')
 if(list&&active)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-list.clientWidth+active.offsetWidth+12)

}
function browseStop(g,i){selectGroup(g);focusStop=i;directory('');location.hash='directory'}
function detail(g,i){
 const previous = group
 group=g;selected=i
 openCatalog()
 group=previous
}
function saveLabel(g,i){return saved.has(g+'-'+i)?t('Saved ✓|Salvo ✓'):t('Save stop ＋|Salvar parada ＋')}
function totals(){document.querySelectorAll('.total').forEach(el=>el.textContent=saved.size?'('+saved.size+')':'')}
function toggleStop(g,i){
 const k=g+'-'+i
 saved.has(k)?saved.delete(k):saved.add(k)
 totals();directory($('.finder input').value)
}
function passport(){
 modal(`<small>Roddertown • ${t('Session demo|Demonstração nesta sessão')}</small><h3 id="title">${t('My passport|Meu passaporte')}</h3>
 <p>${t('Tap a stamp to simulate a QR check-in.|Toque em um carimbo para simular o check-in por QR.')}</p>
 <div class="stamps">${groups.map((g,i)=>`<button aria-pressed="${stamps.has(i)}" onclick="stamps.add(${i});passport()">${stamps.has(i)?'★':'＋'} ${t(g)}</button>`).join('')}</div>
 <h4>${t('My stops|Minhas paradas')} · ${saved.size}</h4>
 ${[...saved].map(k=>{let [g,i]=k.split('-').map(Number);return `<button class="choice" onclick="detail(${g},${i})">${t(stops[g][i][0])} ↗</button>`}).join('')}
 <a class="cta" href="#directory" onclick="d.close()">${t('Browse stops|Ver paradas')} →</a>`)
}
function guide(){
 modal(`<small>${t('Rusty • Interactive guide demo|Rusty • Guia interativo de demonstração')}</small><h3 id="title">${t('Plan my day|Meu roteiro')}</h3>
 <p>${t('What brings you to town?|O que te traz à vila?')}</p>
 ${['Family time|Em família','Classic cars|Carros clássicos','Dinner & music|Jantar e música'].map((x,i)=>`<button class="choice" onclick="itinerary(${i})">${t(x)} →</button>`).join('')}<form onsubmit="askRusty(event)"><input required id="query" placeholder="${t('Ask about cars, food, hours…|Carros, comida, horários…')}" aria-label="Rusty"><button aria-label="OK">→</button></form><div id="answer" aria-live="polite"></div>`)
}
function askRusty(event){
 event.preventDefault()
 const question=$('#query').value.toLowerCase()
 const answer=$('#answer')
 if(/hora|open|time|abert|fecha|hours/.test(question)){
  answer.innerHTML='<a class="choice" href="#visit" onclick="d.close()">'+t('Usually 10:00–23:00. Check holiday hours ↗|Normalmente das 10h às 23h. Veja os feriados ↗')+'</a>'
 }else if(/show|agenda|live|band|música|event/.test(question)){
  answer.innerHTML='<a class="choice" href="#events" onclick="d.close()">'+t('See the December lineup ↗|Veja a agenda de dezembro ↗')+'</a>'
 }else if(/barb|hair|corte/.test(question)){
  answer.innerHTML='<button class="choice" onclick="detail(5,3)">Old Town Barber ↗</button>'
 }else if(/crian|kids|child|family|família|filh/.test(question))itinerary(0)
 else if(/car|auto|motor|garage/.test(question))itinerary(1)
 else if(/dinner|janta|ital|pasta|massas|food|comida/.test(question))itinerary(2)
 else answer.textContent=t('Try asking about cars, kids, dinner, music, hours or a haircut.|Pergunte sobre carros, crianças, jantar, shows, horários ou barbearia.')
}
function itinerary(i){
 const plan=[[[5,1],[5,4],[2,0]],[[4,1],[4,0],[4,2],[3,3]],[[0,0],[1,3],[5,0]]][i]
 $('#answer').innerHTML='<h4>'+t('Suggested stops|Roteiro sugerido')+'</h4>'+plan.map(([g,n])=>`<button class="choice" onclick="detail(${g},${n})">${t(stops[g][n][0])} ↗</button>`).join('')+`<button class="cta" id="addPlan">${t('Save itinerary|Salvar roteiro')}</button>`
 $('#addPlan').onclick=()=>{plan.forEach(([g,n])=>saved.add(g+'-'+n));totals();directory($('.finder input').value);passport()}
}
function calendar(i){
 const start=['20261226T190000Z','20261226T223000Z','20261227T200000Z'][i]
 const name=['VIP Rock','Mystery Train','The Backroads Trio'][i]
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Independent Concept//Roddertown//EN','BEGIN:VEVENT','UID:'+start+'@roddertown.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART:'+start,'SUMMARY:'+name+' • Roddertown','LOCATION:Rua Dom Afonso 430 - Balneário Camboriú','URL:'+program,'END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:'text/calendar'}))
 a.download=name+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
render()
