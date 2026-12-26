/* The Roddertown Record Club (events) and Hikari's film loops.
   Every show below is copied from an official @roddertown post. Add a show: one line in `records`.
   start is local time in Balneário Camboriú (UTC-3). Leave genre out until the venue or band confirms it. */
const records=[
 {id:'vip-rock',name:'VIP Rock',from:'Balneário Camboriú, SC',start:'2026-12-26T16:00',art:'cover-camaro',ink:'red',post:'reel/DhSBfVsgCwS/'},
 {id:'mystery-train',name:'Mystery Train',from:'Florianópolis, SC',start:'2026-12-26T19:30',art:'cover-van',ink:'coal',post:'reel/DhSBfVsgCwS/'},
 {id:'backroads-trio',name:'The Backroads Trio',from:'Blumenau, SC',start:'2026-12-27T17:00',art:'cover-road',ink:'blue',post:'reel/DhSBfVsgCwS/'},
 {id:'rodders',name:'Rodders on show|Rodders na vila|Rodders en la villa',from:'Visiting classic car owners|Donos de clássicos que visitam a vila|Dueños de autos clásicos que visitan la villa',daily:true,genre:'Classic cars|Carros clássicos|Autos clásicos',art:'cover-beetle',ink:'cream',post:'p/DhOkIQWm_hy/'}
]
const hoursFor={'12-24':[10,18],'12-25':null,'12-31':null,'01-01':[15,23]}
const pad=n=>String(n).padStart(2,'0')
const townNow=()=>new Date(Date.now()-3*36e5).toISOString().slice(0,16)
const addDays=(day,n)=>new Date(Date.parse(day+'T00:00Z')+n*864e5).toISOString().slice(0,10)
const weekEnd=day=>addDays(day,(7-new Date(day+'T00:00Z').getUTCDay())%7)
const openHours=day=>day.slice(5) in hoursFor?hoursFor[day.slice(5)]:[10,23]
let clubFilter='all',record=null

function nextOpen(){
 const now=townNow();let day=now.slice(0,10)
 for(let i=0;i<8;i++,day=addDays(day,1)){
  const h=openHours(day)
  if(h&&(i>0||+now.slice(11,13)<h[1]))return {day,h}
 }
}
function upcoming(filter=clubFilter){
 const today=townNow().slice(0,10),last=filter==='today'?today:filter==='week'?weekEnd(today):'9999'
 return records.map(r=>{
  if(!r.daily)return {...r,day:r.start.slice(0,10),time:r.start.slice(11)}
  const o=nextOpen();return {...r,day:o.day,time:pad(o.h[0])+':00',until:pad(o.h[1])+':00'}
 }).filter(r=>r.day>=today&&r.day<=last).sort((a,b)=>!!a.daily-!!b.daily||(a.day+a.time).localeCompare(b.day+b.time))
}
function dayName(day,long){
 const today=townNow().slice(0,10)
 const text=new Intl.DateTimeFormat(['en-GB','pt-BR','es-419'][lang],{timeZone:'UTC',weekday:long?'long':'short',day:'numeric',month:long?'long':'short'}).format(new Date(day+'T00:00Z')).replace(/\./g,'')
 if(!long)return day===today?t('Today|Hoje|Hoy'):text
 return (day===today?t('Today|Hoje|Hoy')+' • ':'')+text[0].toUpperCase()+text.slice(1)
}
const times=r=>r.until?r.time+' – '+r.until:r.time
const sleeve=r=>`<span class="sleeve ink-${r.ink}"><img src="film/${r.art}.webp" alt="" width="640" height="640" loading="lazy"><i class="burst"></i><span class="sleeve-top">Roddertown <b>Record Club</b></span><span class="sleeve-name">${t(r.name)}</span></span>`

function recordClub(){return `<section id="events" class="club"><div class="club-head">${heading('Live in town|Ao vivo na vila|En vivo en la villa','The Roddertown Record Club')}<p>${t('Every show gets its own record. Pick a sleeve to see when it plays.|Cada show ganha o seu disco. Escolha uma capa e veja quando toca.|Cada show tiene su propio disco. Elige una portada y mira cuándo suena.')}</p></div>
<div class="club-tabs" role="group" aria-label="${t('Filter events|Filtrar eventos|Filtrar eventos')}">${[['today','Today|Hoje|Hoy'],['week','This week|Esta semana|Esta semana'],['all','All events|Todos|Todos']].map(([id,label])=>`<button data-filter="${id}" onclick="filterClub('${id}')">${t(label)}</button>`).join('')}</div>
<div id="turntable" aria-live="polite"></div><div id="crate"></div>
<p class="note">${t('Lineup from @roddertown, checked 26 Dec 2026. Local time, subject to change. Sleeves are concept art made with footage from the village, not band artwork.|Programação do @roddertown, consultada em 26 dez 2026. Horário local, sujeito a alteração. As capas são arte conceitual com imagens da vila, não material das bandas.|Programación de @roddertown, consultada el 26 dic 2026. Hora local, sujeta a cambios. Las portadas son arte conceptual con imágenes de la villa, no material de las bandas.')}</p></section>`}

function filterClub(id){clubFilter=id;record=null;drawClub()}
function drawClub(){
 const list=upcoming()
 document.querySelectorAll('.club-tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===clubFilter))
 if(!list.length){
  $('#turntable').innerHTML=`<div class="club-empty"><h3>${t('Nothing on the turntable|Nada na vitrola|Nada en el tocadiscos')}</h3><p>${t('No confirmed show for this filter. New dates come out on Instagram.|Nenhum show confirmado neste filtro. As novas datas saem no Instagram.|No hay shows confirmados con este filtro. Las nuevas fechas se anuncian en Instagram.')}</p>${link(ig,'See @roddertown|Ver @roddertown|Ver @roddertown')}</div>`
  $('#crate').innerHTML='';return
 }
 const now=townNow(),r=list.find(x=>x.id===record)||list.find(x=>!x.daily&&x.day+'T'+x.time>=now)||list[0]
 record=r.id
 $('#turntable').innerHTML=`<article class="feature"><div class="platter"><div class="disc ink-${r.ink}" aria-hidden="true"><b></b></div>${sleeve(r)}</div>
<div class="liner"><small>${r.daily?t('Every open day|Todos os dias de funcionamento|Todos los días de apertura'):t('Live show|Show ao vivo|Show en vivo')}</small><h3>${t(r.name)}</h3><p class="liner-from">${t(r.from)}</p>
<dl><div><dt>${t('Date|Data|Fecha')}</dt><dd>${dayName(r.day,true)}</dd></div><div><dt>${t('Time|Horário|Horario')}</dt><dd>${times(r)}</dd></div><div><dt>${t('Venue|Local|Lugar')}</dt><dd>Roddertown • Rua Dom Afonso, 430</dd></div><div><dt>${t('Genre|Gênero|Género')}</dt><dd>${t(r.genre||'To be confirmed|A confirmar|Por confirmar')}</dd></div></dl>
<div class="liner-actions"><button class="cta" onclick="calendar('${r.id}')">${t('Add to calendar|Adicionar à agenda|Agregar al calendario')} ＋</button><a class="outline" target="_blank" rel="noopener noreferrer" href="${ig+r.post}">${t('Official post|Post oficial|Publicación oficial')} ${icon('arrow',-45)}</a></div></div></article>`
 $('#crate').innerHTML=list.map(x=>`<button class="record" aria-pressed="${x.id===r.id}" onclick="playRecord('${x.id}')">${sleeve(x)}<span class="record-meta"><strong>${t(x.name)}</strong><span>${x.daily?t('Daily|Todo dia|Todos los días'):dayName(x.day)} • ${times(x)}</span></span></button>`).join('')
}
function playRecord(id){
 record=id;drawClub()
 const top=$('#turntable').getBoundingClientRect().top
 if(top<70)scrollTo({top:scrollY+top-90,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
 $('#crate [aria-pressed=true]').focus({preventScroll:true})
}
function calendar(id){
 const r=upcoming('all').find(x=>x.id===id);if(!r)return
 const utc=(day,time)=>new Date(day+'T'+time+':00-03:00').toISOString().replace(/[-:]|\.\d+/g,'')
 const esc=s=>s.replace(/[\\,;]/g,'\\$&'),name=t(r.name),start=utc(r.day,r.time)
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Independent Concept//Roddertown//EN','BEGIN:VEVENT','UID:'+start+'-'+r.id+'@roddertown.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+start]
 if(r.until)lines.push('DTEND:'+utc(r.day,r.until))
 lines.push('SUMMARY:'+esc(name)+' • Roddertown','LOCATION:'+esc('Roddertown, Rua Dom Afonso 430, Balneário Camboriú, SC'),'DESCRIPTION:'+esc(t('Subject to change. Check the official post.|Sujeito a alteração. Confira o post oficial.|Sujeto a cambios. Consulta la publicación oficial.')),'URL:'+ig+r.post,'END:VEVENT','END:VCALENDAR','')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}))
 a.download=name+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

/* Film loops: poster first, video only when on screen, never with reduced motion or data saver. */
const clips=[
 ['rusty','Old truck, fresh chrome|Caminhão antigo, cromo novo|Camión antiguo, cromo nuevo'],['terrace','Tables by the red barn|Mesas junto ao celeiro|Mesas junto al granero rojo'],
 ['camaro','Camaro in the square|Camaro na praça|Camaro en la plaza'],['police','NYPD on two wheels|NYPD em duas rodas|NYPD en dos ruedas'],
 ['coupe','Bronze and chrome|Bronze e cromo|Bronce y cromo'],['pump','Fill her up|Pode completar|Tanque lleno']
]
const filmCredit='Filmed at Roddertown by Hikari|Filmado no Roddertown por Hikari|Filmado en Roddertown por Hikari'
const loop=(id,alt)=>`<video class="loop" muted loop playsinline preload="none" poster="film/${id}.webp" data-src="film/${id}.mp4" aria-label="${t(alt)}"></video>`
let filmOn=!matchMedia('(prefers-reduced-motion:reduce)').matches&&!(navigator.connection&&navigator.connection.saveData)
function filmStrip(){return `<section id="street" class="pad"><div class="row between">${heading('Real footage|Imagens reais|Imágenes reales','On the street|Nas ruas da vila|En las calles de la villa')}<button class="outline film-toggle" onclick="toggleFilm()"></button></div>
<div class="film-strip" tabindex="0" aria-label="${t('Short silent clips|Clipes curtos sem som|Clips cortos sin sonido')}">${clips.map(([id,name])=>`<figure>${loop(id,name)}<figcaption>${t(name)}</figcaption></figure>`).join('')}</div><p class="note">${t(filmCredit)}, ${t('December 2026|dezembro de 2026|diciembre de 2026')}.</p></section>`}
// clips wait until the page itself is there: the poster shows the same picture
let loaded=document.readyState==='complete'
addEventListener('load',()=>{loaded=true;runAll()})
const seen=new IntersectionObserver(entries=>entries.forEach(({target:v,isIntersecting})=>{v.onScreen=isIntersecting;runLoop(v)}),{threshold:.6})
function runLoop(v){
 if(filmOn&&loaded&&v.onScreen&&!document.hidden){if(!v.src)v.src=v.dataset.src;v.muted=true;v.play().catch(()=>{})}
 else if(!v.paused)v.pause()
}
const runAll=()=>document.querySelectorAll('.loop').forEach(runLoop)
function toggleFilm(){filmOn=!filmOn;labelFilm();runAll()}
function labelFilm(){document.querySelectorAll('.film-toggle').forEach(b=>b.textContent=filmOn?t('Pause clips|Pausar vídeos|Pausar videos'):t('Play clips|Reproduzir vídeos|Reproducir videos'))}
function startFilm(){seen.disconnect();document.querySelectorAll('.loop').forEach(v=>seen.observe(v));labelFilm()}
document.addEventListener('visibilitychange',runAll)
