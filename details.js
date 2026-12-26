async function postcard(){
d.className='card'
d.innerHTML=closeBtn()+'<div class="kicker" id="title">'+t('Postcard demo|Cartão-postal • Demonstração|Postal • Demostración')+'</div><canvas width="1500" height="1000"></canvas><div class="row"><button class="outline" onclick="this.nextElementSibling.click()">'+t('Choose photo|Escolher foto|Elegir foto')+'</button><input type="file" hidden accept="image/jpeg,image/png,image/webp"><a class="cta" download="Roddertown.jpg">'+t('Download|Baixar|Descargar')+' ↓</a></div><div role="status"></div>'
d.showModal()
const c=$('canvas'),ctx=c.getContext('2d'),input=$('.card input'),pic=new Image(),status=$('.card [role=status]'),a=$('.card a')
if(location.protocol==='file:'&&!window.localCard)await new Promise(resolve=>{const js=document.createElement('script');js.onload=resolve;js.src='offline.js';document.head.append(js)})
const badge=new Image()
badge.src=window.localCard?.[0]||'logo.png'
await badge.decode()
async function draw(url,sample){
pic.src=url
try{
await Promise.all([pic.decode(),document.fonts.ready])
let ratio=Math.max(1420/pic.width,755/pic.height)
ctx.fillStyle='#faf3e4';ctx.fillRect(0,0,1500,1000)
ctx.save();ctx.beginPath();ctx.rect(40,40,1420,755);ctx.clip()
ctx.drawImage(pic,750-pic.width*ratio/2,417-pic.height*ratio/2,pic.width*ratio,pic.height*ratio)
ctx.restore()
ctx.fillStyle='#191816';ctx.font='94px script';ctx.fillText(t('Greetings from Roddertown|Lembranças de Roddertown|Saludos desde Roddertown'),46,909)
ctx.fillStyle='#201d15';ctx.font='bold 23px dm';ctx.fillText('BALNEÁRIO CAMBORIÚ   •   SC   /   BRASIL      —      '+t(proposal).toUpperCase()+(sample?'   /   '+t(art).toUpperCase():''),56,962)
ctx.drawImage(badge,1140,827,300,139)
a.href=c.toDataURL('image/jpeg',.94);status.textContent=''
}catch{status.textContent=t('Choose a JPG, PNG or WebP file.|Escolha um arquivo JPG, PNG ou WebP.|Elige un archivo JPG, PNG o WebP.')}
finally{if(!sample)URL.revokeObjectURL(url)}
}
input.onchange=()=>{if(input.files[0])draw(URL.createObjectURL(input.files[0]),false)}
await draw(window.localCard?.[1]||'b0.webp',true)
}

function loadMap(button) {
  const preview = button.closest('.map-preview');
  const map = document.createElement('iframe');
  map.title = 'Google Maps • Roddertown';
  map.src = 'https://maps.google.com/maps?q=Roddertown%20Balneario%20Camboriu&t=&z=15&ie=UTF8&iwloc=&output=embed';
  map.referrerPolicy = 'no-referrer-when-downgrade';
  preview.replaceWith(map);
}

function openCatalog() {
  const [name,pic,description] = stops[group][selected];
  const data = catalogs[name];
  const food = group < 3;
  const maps = 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(t(name)+' Roddertown Balneário Camboriú');
  const search = 'https://www.google.com/search?q='+encodeURIComponent(t(name)+' Roddertown Balneário Camboriú '+(food?'cardápio':'serviços'));
  d.className='catalog';
  d.innerHTML=closeBtn()+`<figure class="catalog-image"><img ${sized(pic,'(max-width:700px) 100vw, 700px')}src="${src(pic)}" alt=""><figcaption>${t(art)}</figcaption></figure><div class="catalog-body"><div class="kicker"><i></i>${t(groups[group])}</div><h3 id="title">${t(name)}</h3><p>${t(description)}</p><button class="reserve" onclick="toggleStop(${group},${selected});this.textContent=saveLabel(${group},${selected})">${saveLabel(group,selected)}</button><h4>${food?t('Published selections|Seleções publicadas|Selección publicada'):t('Services & information|Serviços e informações|Servicios e información')}</h4>${data?.items ? '<ul class="catalog-items">'+data.items.map(item=>'<li>'+t(item)+'</li>').join('')+'</ul>' : '<p>'+t(food?'Current local menu is available from the business.|Consulte o cardápio atual com o estabelecimento.|Consulta el menú actual en el local.':'Contact the business for its current offerings.|Consulte as opções atuais com o estabelecimento.|Consulta la oferta actual en el local.')+'</p>'}<p class="note">${t(food?'Partial information. Check the original menu for current dishes, prices and allergens.|Informações parciais. Consulte o cardápio original para pratos, preços e alergênicos atuais.|Información parcial. Consulta el menú original para ver platos, precios y alérgenos actuales.':'Confirm availability, prices and hours with the business.|Confirme disponibilidade, valores e horários com o estabelecimento.|Confirma disponibilidad, precios y horarios con el local.')}</p>${data?.url?'<a class="cta" href="'+data.url+'" target="_blank" rel="noopener noreferrer">'+t(data.label)+' ↗</a>':''}<div class="catalog-links">${link(maps,'Google listing & reviews|Ficha no Google e avaliações|Ficha y reseñas en Google')}${link(search,food?'Search current menu|Buscar cardápio atual|Buscar menú actual':'Search business information|Buscar informações|Buscar información del local')}${data?.source?link(data.source,'Published source|Fonte publicada|Fuente publicada'):link(venueReport,'Venue report|Reportagem sobre a vila|Reportaje sobre la villa')}</div></div>`;
  d.showModal();
}
