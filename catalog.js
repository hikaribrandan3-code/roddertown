// Published venue information, checked December 25, 2026.
const venueReport = 'https://universoretro.com.br/roddertown-visitamos-o-complexo-inspirado-nos-anos-1950-em-balneario-camboriu-sc/';
const catalogs = {
  'Piastro Pasta e Bar': {items:['Fresh pasta|Massas frescas|Pastas frescas','Panini sandwiches|Paninis|Paninis','House recipes|Receitas autorais|Recetas de la casa'],url:'https://www.ifood.com.br/delivery/balneario-camboriu-sc/piastro-pasta--bar-vila-real/dc2ee67a-8a25-461c-bf08-55662c1bf276',label:'View iFood menu|Ver cardápio no iFood|Ver menú en iFood',source:'https://www.beloud.com/news/152753174/Santa-Catarina/Balne%C3%A1rio-Cambori%C3%BA/Piastro-Pasta-e-Bar-leva-massas-frescas-e-sabores-italianos-ao-Roddertown'},
  'Oliva Burger': {items:['Craft burgers|Hambúrgueres artesanais|Hamburguesas artesanales','House sauces|Molhos da casa|Salsas de la casa','Drinks|Drinques|Tragos'],url:'https://linktr.ee/olivaburguerbc',label:'Official delivery & menu|Delivery e cardápio da marca|Delivery y menú oficial',source:venueReport},
  'El Patron': {items:['Mexican cuisine|Culinária mexicana|Cocina mexicana'],source:venueReport},
  'Zimmerbrauhaus': {items:['German cuisine|Culinária alemã|Cocina alemana'],source:venueReport},
  'Butchers Smoked Meat': {items:['Smoked meats|Carnes defumadas|Carnes ahumadas'],url:'https://restaurantguru.com.br/Butchers-Smoked-Meat-Balneario-Camboriu/menu',label:'Menu from another location|Cardápio de outra unidade|Menú de otra sucursal',source:venueReport},
  'D’Billys Pizza': {items:['Smoked burger pizza|Pizza de hambúrguer defumado|Pizza de hamburguesa ahumada','Italian-style pizza|Pizza de estilo italiano|Pizza de estilo italiano'],source:'https://www.noticiaja.com/noticia/d-billys-une-dois-universos-da-gastronomia-em-pizza-de-hamburguer-e-aposta-em-ingredientes-italianos-e-fermentacao-de-72-horas-em-balneario-camboriu'},
  'Brasatown': {items:['Fish and chips','Parmegiana','Grilled dishes|Pratos na brasa|Platos a la parrilla'],source:'https://www.visitebalneariocamboriu.com.br/brasatown'},
  'Cervejaria Barra Sul': {items:['BC Pils · 4.2% ABV · 9 IBU'],url:'https://cervejabarrasul.com.br/taproom-roddertown/',label:'Live tap list|Carta de chopes|Lista de cervezas de barril',source:'https://cervejabarrasul.com.br/taproom-roddertown/'},
  'Consulado di Minas Café': {items:['Pão de queijo','Coffee|Cafés|Cafés','Sweets|Doces|Dulces','Cheese|Queijos|Quesos'],url:'https://consuladodiminas.com.br/sobre/',label:'Official products & locations|Produtos e unidades|Productos y sucursales',source:'https://consuladodiminas.com.br/sobre/'},
  'Chiquinho Sorvetes': {items:['Shake Mix®','Top Mix','Big Sundae','Milk shakes','Ice cream cones|Casquinhas e cascões|Conos de helado'],url:'https://chiquinho.com.br/cardapio/',label:'Official brand menu|Cardápio oficial da marca|Menú oficial de la marca',source:'https://chiquinho.com.br/cardapio/'},
  'Q!Donuts': {items:['Donuts','Coffee|Cafés|Cafés','Milk shakes'],url:'https://www.instagram.com/qdonuts.balneariocamboriu/',label:'Local shop profile|Perfil da unidade|Perfil del local',source:'https://www.pixnoy.com/profile/qdonuts.balneariocamboriu/'},
  'Happs Chocolates Caseiros': {items:['Homemade chocolates|Chocolates caseiros|Chocolates caseros'],source:venueReport},
  'B&C Balas': {items:['Candy|Balas|Caramelos'],source:venueReport},
  'Roddertown General Store': {items:['Souvenirs|Lembranças|Recuerdos','Clothing|Roupas|Ropa','Accessories|Acessórios|Accesorios'],source:venueReport},
  'Rat Fink Store': {items:['Licensed collectibles|Colecionáveis licenciados|Coleccionables con licencia','Apparel|Vestuário|Ropa'],source:venueReport},
  'Da Velha Guarda': {items:['Collectibles|Colecionáveis|Coleccionables','Jewellery & piercing|Joias e piercing|Joyería y piercing'],source:venueReport},
  'NaTaça Vinho & Bar': {items:['Wine|Vinhos|Vinos','Sparkling wine|Espumantes|Vinos espumosos'],source:venueReport},
  'Old Town Barber': {items:['Classic haircut|Corte clássico|Corte clásico','Beard grooming|Barba|Arreglo de barba'],url:'https://wa.me/5547996511321',label:'Ask about prices & book|Consultar valores e agendar|Consultar precios y reservar',source:'https://www.salons10.com/BR/Balne%C3%A1rio-Cambori%C3%BA/103665595056960/Valhalla-Barber'}
};
stops[1].push(['NaTaça Vinho & Bar',7,'Wine and sparkling wine on the Roddertown rooftop.|Vinhos e espumantes no rooftop do Roddertown.|Vinos y espumosos en la terraza de Roddertown.']);
