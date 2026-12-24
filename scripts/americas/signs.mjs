// The boards over the shops of Rio de Janeiro, Toronto, Mexico City, Buenos Aires and São Paulo (src/drive-app/city/americas-signs.js hangs
// them): printed and painted signs, upright ones that stand out from a wall, and four painted walls for each. Made-up names
// and pictures of our own.
//
//   node scripts/americas/signs.mjs FONTS_FOLDER [city]
//
// Drawn by a browser. Fonts (Open Font Licence, from npm's @expo-google-fonts packages, not kept here): Lobster, Oswald,
// Bebas Neue, Limelight, Rye, Pacifico, Alfa Slab One, Playfair Display, Bungee.
// Writes drive/public/cities/kit/<city>-signs.webp, and a small one for phones, laid out as india-signs.js has it.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const OUT = join( import.meta.dirname, '../../drive/public/cities/kit' );
const files = readdirSync( process.argv[ 2 ], { recursive: true } );
const FACES = { lobster: 'Lobster_400Regular', oswald: 'Oswald_700Bold', bebas: 'BebasNeue_400Regular', lime: 'Limelight_400Regular', rye: 'Rye_400Regular', pacifico: 'Pacifico_400Regular', slab: 'AlfaSlabOne_400Regular', play: 'PlayfairDisplay_800ExtraBold', bungee: 'Bungee_400Regular' };
const face = ( [ name, file ] ) => `@font-face{font-family:${ name };src:url(data:font/ttf;base64,${ readFileSync( join( process.argv[ 2 ], files.find( f => f.endsWith( `${ file }.ttf` ) ) ) ).toString( 'base64' ) })}`;

// [ big line, small line, ground, ink, second ink, font, style ]
const CITIES = {
	rio: { boards: [
		[ 'Suco & Cia', 'AÇAÍ · VITAMINAS · SALGADOS', '#f28c1e', '#ffffff', '#fff2a8', 'lobster', 'split' ], [ 'PADARIA IPÊ', 'PÃO QUENTE TODA HORA', '#fff4dc', '#a3341c', '#d98a1f', 'slab', 'stripe' ], [ 'DROGARIA DA PRAIA', 'ABERTA 24 HORAS', '#ffffff', '#d0202a', '#1f5fb0', 'oswald', 'cross' ], [ 'Botequim do Zé', 'CHOPP GELADO · PETISCOS', '#1f5a3c', '#ffe9a8', '#ffffff', 'lobster', 'frame' ],
		[ 'LANCHONETE GAIVOTA', 'PASTEL · CALDO DE CANA', '#ffd21f', '#1a5aa8', '#d0202a', 'bebas', 'plain' ], [ 'MERCADINHO SOL', 'FRUTAS · BEBIDAS · PÃES', '#1a7a3c', '#ffffff', '#ffe34d', 'oswald', 'split' ], [ 'Restaurante Ondas', 'COMIDA A QUILO', '#1c4f7a', '#ffffff', '#ffd766', 'play', 'frame' ], [ 'CHAVEIRO', 'CÓPIAS · CARIMBOS · 24H', '#e4202c', '#ffffff', '#ffe34d', 'bebas', 'stripe' ],
		[ 'AÇAÍ DA ORLA', 'TAPIOCA · CREPES', '#5a1f7a', '#ffffff', '#c8f07a', 'bungee', 'burst' ], [ 'Biquínis Maré', 'MODA PRAIA', '#ff7a9a', '#ffffff', '#fff2a8', 'pacifico', 'burst' ], [ 'ÓTICA CARIOCA', 'EXAME DE VISTA', '#ffffff', '#1a5aa8', '#111111', 'oswald', 'plain' ], [ 'CHURRASCARIA PAMPA', 'RODÍZIO · AR CONDICIONADO', '#7a1c14', '#ffd766', '#ffffff', 'slab', 'gold' ],
		[ 'PAPELARIA CORAL', 'XEROX · IMPRESSÃO', '#f4f7fa', '#c2185b', '#1f8a8a', 'oswald', 'stripe' ], [ 'Café Laranjeiras', 'ESPRESSO · BOLOS', '#5a3a24', '#f7e6c4', '#ffffff', 'lobster', 'frame' ], [ 'PET SHOP TUCANO', 'BANHO E TOSA', '#12a0a8', '#ffffff', '#ffe34d', 'bungee', 'plain' ], [ 'FRUTAS DA TERRA', 'FRESQUINHO TODO DIA', '#7ab51d', '#ffffff', '#f7f0c8', 'slab', 'split' ],
		[ 'SAPATARIA LAPA', 'CONSERTOS NA HORA', '#2b2b2b', '#f2c230', '#ffffff', 'bebas', 'plain' ], [ 'Sorvetes Itaí', 'MASSAS · PICOLÉS', '#e8f6ff', '#e0448a', '#1c7fc0', 'pacifico', 'burst' ], [ 'FERRAGENS UNIÃO', 'TINTAS · ELÉTRICA', '#f2c230', '#1b1b1b', '#c01818', 'bebas', 'stripe' ], [ 'GALETO DA ESQUINA', 'NA BRASA', '#c8391c', '#ffffff', '#ffe34d', 'slab', 'split' ],
	], blades: [ [ 'FARMÁCIA', '#ffffff', '#d0202a' ], [ 'HOTEL', '#123a7a', '#ffffff' ], [ 'SUCOS', '#f28c1e', '#ffffff' ], [ 'BAR', '#1f5a3c', '#ffe9a8' ], [ 'PIZZA', '#c01818', '#ffffff' ], [ 'SAMBA', '#5a1f7a', '#ffe34d' ], [ 'CINE', '#1b1b1b', '#ffd766' ], [ 'PADARIA', '#fff4dc', '#a3341c' ] ],
	walls: [ [ '#1fa0b8', '#f2c230', '#e4573d', '#1f6b3c', 'TUCANO' ], [ '#ff8f3c', '#2f4fa0', '#ffe9b0', '#c2185b', 'SAMBA' ], [ '#2c8a4a', '#ffd21f', '#1f5fb0', '#f4f4ec', 'BOLA' ], [ '#5a2f8a', '#ff6f91', '#ffd766', '#24c0c0', 'MAR' ] ] },
	toronto: { boards: [
		[ 'MAPLE & RYE', 'CRAFT BEER · KITCHEN', '#1d1d1b', '#e8c27a', '#ffffff', 'rye', 'frame' ], [ 'Queen St Vintage', 'CLOTHES · RECORDS', '#c8392b', '#fff4dc', '#ffe34d', 'lobster', 'burst' ], [ 'DRAGON DUMPLING', '餃子 · NOODLES · TEA', '#a3161c', '#ffd766', '#ffffff', 'slab', 'gold' ], [ 'HARBORD BOOKS', 'NEW & USED', '#1f3f34', '#f0e6cc', '#e8c27a', 'play', 'frame' ],
		[ 'KENSINGTON CHEESE', 'BREAD · OLIVES · DELI', '#f2b632', '#3a2414', '#a3341c', 'slab', 'plain' ], [ 'NORTH END COFFEE', 'ROASTED HERE', '#f4f1ea', '#26292c', '#c8392b', 'bebas', 'stripe' ], [ 'JERK HOUSE', 'PATTIES · ROTI · OXTAIL', '#0f7a3c', '#ffd21f', '#ffffff', 'bungee', 'split' ], [ 'LAKESHORE HARDWARE', 'SINCE 1931', '#16407a', '#ffffff', '#ffd766', 'oswald', 'plain' ],
		[ 'Pho Saigon Star', 'PHỞ · BÁNH MÌ', '#ffffff', '#c01818', '#1f7a4a', 'oswald', 'stripe' ], [ 'SPADINA TAILOR', 'ALTERATIONS · DRY CLEAN', '#e8e4da', '#4a2a5a', '#8a5a2a', 'play', 'plain' ], [ 'CORNER VARIETY', 'MILK · ICE · LOTTERY', '#e4202c', '#ffffff', '#ffe34d', 'bebas', 'split' ], [ 'Annex Pharmacy', 'OPEN LATE', '#ffffff', '#1f7a4a', '#1f7a4a', 'oswald', 'cross' ],
		[ 'CYCLE WORKS', 'SALES · REPAIRS', '#24b0a0', '#1b1b1b', '#ffffff', 'bungee', 'plain' ], [ 'Pierogi Palace', 'ROASTED ONIONS · SOUR CREAM', '#f7d9e0', '#a3164a', '#a3164a', 'lobster', 'stripe' ], [ 'OSSINGTON VINYL', 'BUY · SELL · TRADE', '#111111', '#ff6f3c', '#ffffff', 'lime', 'frame' ], [ 'TANDOORI NIGHTS', 'CURRY · NAAN', '#5a1f4a', '#ffb84d', '#ffffff', 'play', 'gold' ],
		[ 'STREETCAR DINER', 'ALL DAY BREAKFAST', '#d9dfe2', '#c01818', '#1d1d1b', 'lime', 'stripe' ], [ 'BLOOR OPTICAL', 'EYE EXAMS', '#ffffff', '#1c3f94', '#1c3f94', 'bebas', 'frame' ], [ 'Little Porto Bakery', 'NATAS · CORNBREAD', '#1f5fa8', '#ffffff', '#ffe9a8', 'pacifico', 'burst' ], [ 'THE LUCKY OTTER', 'PUB · LIVE MUSIC', '#26402c', '#f2d79a', '#ffffff', 'rye', 'gold' ],
	], blades: [ [ 'BOOKS', '#1f3f34', '#f0e6cc' ], [ 'RAMEN', '#1b1b1b', '#ff5a3c' ], [ 'CAFE', '#f4f1ea', '#26292c' ], [ 'TATTOO', '#c01818', '#ffffff' ], [ 'RECORDS', '#111111', '#ffb84d' ], [ 'PIZZA', '#1f7a4a', '#ffffff' ], [ 'HOTEL', '#16407a', '#ffd766' ], [ 'DIM SUM', '#a3161c', '#ffd766' ] ],
	walls: [ [ '#273a5a', '#ff7a4a', '#ffd766', '#5ac0c0', 'MOOSE' ], [ '#e84a7a', '#2a2a4a', '#5ad0c8', '#ffe34d', 'LOUD' ], [ '#2f8a6a', '#f2f0e0', '#e8573d', '#1b2b2b', 'LOON' ], [ '#6a3fa0', '#ffb03c', '#24c0e0', '#ffffff', 'QUEEN W' ] ] },
	mexico: { boards: [
		[ 'Tacos El Güero', 'PASTOR · SUADERO · TRIPA', '#e4202c', '#ffffff', '#ffe34d', 'lobster', 'split' ], [ 'FARMACIA LA LUNA', 'CONSULTA · 24 HRS', '#ffffff', '#1f7a3c', '#1f7a3c', 'oswald', 'cross' ], [ 'PANADERÍA LA ROSA', 'PAN DULCE · PASTELES', '#f7a8c0', '#7a1c3c', '#ffffff', 'slab', 'plain' ], [ 'ABARROTES DOÑA MARI', 'REFRESCOS · HIELO', '#ffd21f', '#c01818', '#1a5aa8', 'bebas', 'stripe' ],
		[ 'Mezcalería Agave', 'OAXACA · GUERRERO', '#1d1d1b', '#8fd0a0', '#ffffff', 'rye', 'frame' ], [ 'TORTILLERÍA', 'DE MAÍZ · RECIÉN HECHAS', '#1f7a4a', '#ffffff', '#ffe34d', 'slab', 'split' ], [ 'JUGOS Y LICUADOS', 'FRUTA FRESCA · TORTAS', '#ff8f1f', '#ffffff', '#fff2a8', 'bungee', 'burst' ], [ 'Café Condesa', 'DE OLLA · CHILAQUILES', '#3a2a22', '#f2dcb4', '#ffffff', 'lobster', 'frame' ],
		[ 'FERRETERÍA EL ÁGUILA', 'TLAPALERÍA · PINTURAS', '#f2c230', '#1b1b1b', '#c01818', 'bebas', 'plain' ], [ 'ÓPTICA REFORMA', 'LENTES · EXAMEN', '#ffffff', '#1c3f94', '#c01818', 'oswald', 'stripe' ], [ 'MARISCOS EL PUERTO', 'CEVICHE · COCTELES', '#1fa0c8', '#ffffff', '#ffe34d', 'slab', 'burst' ], [ 'PAPELERÍA AZTECA', 'COPIAS · REGALOS', '#e0448a', '#ffffff', '#ffe34d', 'oswald', 'split' ],
		[ 'Pozolería Tía Lupe', 'JUEVES DE POZOLE', '#7a1c14', '#ffe9b0', '#8fd07a', 'pacifico', 'gold' ], [ 'SASTRERÍA MODERNA', 'TRAJES A LA MEDIDA', '#2b2f4a', '#e7c66a', '#ffffff', 'lime', 'frame' ], [ 'NEVERÍA ROXANA', 'NIEVES · PALETAS', '#c8f0ea', '#e0448a', '#1c7fa0', 'bungee', 'stripe' ], [ 'LIBRERÍA EL SÓTANO AZUL', 'NUEVOS Y USADOS', '#1c4f8a', '#ffffff', '#ffd766', 'play', 'plain' ],
		[ 'BIRRIA DON BETO', 'CONSOMÉ · QUESABIRRIA', '#c8391c', '#ffe34d', '#ffffff', 'slab', 'burst' ], [ 'ZAPATERÍA LEÓN', 'BOTAS · CINTURONES', '#8a4a24', '#ffffff', '#ffd766', 'rye', 'plain' ], [ 'Flores Jamaica', 'RAMOS · CORONAS', '#5a2f8a', '#ffffff', '#ff9ac0', 'pacifico', 'burst' ], [ 'CANTINA LA PALOMA', 'BOTANA · DOMINÓ', '#0f5a4a', '#ffd766', '#ffffff', 'lime', 'gold' ],
	], blades: [ [ 'TACOS', '#e4202c', '#ffe34d' ], [ 'HOTEL', '#1c3f94', '#ffffff' ], [ 'FARMACIA', '#ffffff', '#1f7a3c' ], [ 'TORTAS', '#ff8f1f', '#ffffff' ], [ 'CANTINA', '#0f5a4a', '#ffd766' ], [ 'LIBROS', '#1c4f8a', '#ffffff' ], [ 'MEZCAL', '#1d1d1b', '#8fd0a0' ], [ 'PAN', '#f7a8c0', '#7a1c3c' ] ],
	walls: [ [ '#e0448a', '#ffd21f', '#1f7a8a', '#f7f0e0', 'CALAVERA' ], [ '#1f5a8a', '#f28c1e', '#e4202c', '#c8f07a', 'JAGUAR' ], [ '#f2a81f', '#5a1f4a', '#1fa08a', '#ffffff', 'FLOR' ], [ '#3a8a4a', '#f7e6c4', '#c8391c', '#1b2b4a', 'NOPAL' ] ] },
	buenosaires: { boards: [
		[ 'Bar El Farolito', 'CAFÉ · VERMUT · MEDIALUNAS', '#16305a', '#f2d06a', '#ffffff', 'lobster', 'gold' ], [ 'PARRILLA DON JULIÁN', 'ASADO · CHORIPÁN', '#7a1414', '#ffe9b0', '#ffffff', 'rye', 'gold' ], [ 'KIOSCO', 'GOLOSINAS · BEBIDAS · SUBE', '#ffd21f', '#1b1b1b', '#c01818', 'bebas', 'split' ], [ 'FARMACIA DEL SUR', 'DE TURNO', '#ffffff', '#1f7a4a', '#1f7a4a', 'oswald', 'cross' ],
		[ 'Heladería Nevada', 'DULCE DE LECHE', '#f7f0e4', '#1c5a8a', '#c2185b', 'pacifico', 'stripe' ], [ 'PANADERÍA LA ESPIGA', 'FACTURAS · PAN CASERO', '#e8c27a', '#5a2414', '#a3341c', 'slab', 'frame' ], [ 'LIBRERÍA CORRIENTES', 'USADOS · RAROS', '#26402c', '#f0e6cc', '#ffd766', 'play', 'frame' ], [ 'Pizzería Güemes', 'MUZZARELLA · FAINÁ', '#1f7a3c', '#ffffff', '#ffe34d', 'lobster', 'split' ],
		[ 'FERRETERÍA SAN JOSÉ', 'PINTURAS · LLAVES', '#1f4f9a', '#ffffff', '#ffd21f', 'bebas', 'plain' ], [ 'MILONGA', 'TANGO TODAS LAS NOCHES', '#1b1b1b', '#e4202c', '#ffd766', 'lime', 'frame' ], [ 'ZAPATERÍA FLORIDA', 'CUERO ARGENTINO', '#6a3a1f', '#f7e6c4', '#ffffff', 'play', 'plain' ], [ 'VERDULERÍA', 'FRUTAS DE ESTACIÓN', '#7ab51d', '#ffffff', '#fff2a8', 'slab', 'split' ],
		[ 'Antigüedades San Telmo', 'COMPRA · VENTA', '#3a1f2a', '#e7c66a', '#ffffff', 'lobster', 'gold' ], [ 'EMPANADAS LA SALTEÑA', 'AL HORNO DE BARRO', '#c8641c', '#ffffff', '#ffe34d', 'oswald', 'stripe' ], [ 'PELUQUERÍA ROMA', 'DAMAS Y CABALLEROS', '#f4f1ea', '#1b1b1b', '#c01818', 'lime', 'plain' ], [ 'Café de los Ángeles', 'DESDE 1908', '#0f3a2a', '#f2d79a', '#ffffff', 'play', 'gold' ],
		[ 'FIAMBRERÍA EL MOLINO', 'QUESOS · VINOS', '#a3161c', '#ffffff', '#ffe34d', 'slab', 'plain' ], [ 'ÓPTICA PALERMO', 'LENTES', '#ffffff', '#1c3f94', '#1c3f94', 'oswald', 'stripe' ], [ 'LA BOCA BAR', 'VINOS · PICADAS', '#1f5fb0', '#ffd21f', '#ffd21f', 'bungee', 'frame' ], [ 'FLORERÍA', 'A TODA HORA', '#f7a8c0', '#5a1f4a', '#1f7a4a', 'pacifico', 'burst' ],
	], blades: [ [ 'CAFÉ', '#16305a', '#f2d06a' ], [ 'HOTEL', '#7a1414', '#ffffff' ], [ 'TEATRO', '#1b1b1b', '#ffd21f' ], [ 'TANGO', '#e4202c', '#ffffff' ], [ 'PIZZA', '#1f7a3c', '#ffffff' ], [ 'FARMACIA', '#ffffff', '#1f7a4a' ], [ 'LIBROS', '#26402c', '#f0e6cc' ], [ 'KIOSCO', '#ffd21f', '#1b1b1b' ] ],
	walls: [ [ '#6ab7e0', '#ffffff', '#f2c230', '#1b2b4a', 'TANGO' ], [ '#e8573d', '#1b1b1b', '#ffe9b0', '#1f8a8a', 'MATE' ], [ '#f2c230', '#1f4f9a', '#ffffff', '#c01818', 'GOL' ], [ '#2f6a5a', '#ff9ac0', '#f7e6c4', '#5a1f4a', 'LUNA' ] ] },
	saopaulo: { boards: [
		[ 'PADARIA BELA MANHÃ', 'PÃO NA CHAPA · MÉDIA', '#fff4dc', '#a3341c', '#d98a1f', 'slab', 'stripe' ], [ 'Cantina Dona Pina', 'MASSAS · BIXIGA', '#1f6a3c', '#ffffff', '#ffb0a0', 'lobster', 'split' ], [ 'PASTEL DA FEIRA', 'CALDO DE CANA', '#ffd21f', '#c01818', '#1a5aa8', 'bungee', 'burst' ], [ 'DROGARIA IPIRANGA', 'ABERTA 24 HORAS', '#ffffff', '#1f5fb0', '#d0202a', 'oswald', 'cross' ],
		[ 'SUSHI KAZE', '寿司 · TEMAKI · LÁMEN', '#1b1b1b', '#e4402c', '#ffffff', 'slab', 'frame' ], [ 'BAZAR TSURU', '雑貨 · PRESENTES', '#c01818', '#ffffff', '#ffe34d', 'oswald', 'plain' ], [ 'Boteco do Beco', 'CHOPP · SAMBA · PETISCOS', '#24508c', '#ffe9a8', '#ffffff', 'lobster', 'frame' ], [ 'ESFIHARIA CEDRO', 'ESFIHA · QUIBE · KAFTA', '#1f7a4a', '#ffffff', '#ffe34d', 'slab', 'split' ],
		[ 'PIZZARIA FORNO ALTO', 'À LENHA · DISK ENTREGA', '#a3161c', '#ffffff', '#ffe34d', 'play', 'gold' ], [ 'ELETRÔNICA AURORA', 'CABOS · SOM · CONSERTO', '#ffe34d', '#1b1b1b', '#c01818', 'bebas', 'stripe' ], [ 'TECIDOS SAFIRA', 'ATACADO E VAREJO', '#1c3f94', '#ffffff', '#ffd766', 'oswald', 'plain' ], [ 'LANCHONETE METRÔ', 'MORTADELA · SUCOS', '#e4202c', '#ffffff', '#ffe34d', 'bebas', 'split' ],
		[ 'Café Garoa', 'ESPRESSO · BOLO DE FUBÁ', '#3a2a22', '#f2dcb4', '#ffffff', 'pacifico', 'frame' ], [ 'GALERIA VINIL', 'DISCOS · CAMISETAS', '#111111', '#c8f07a', '#ffffff', 'bungee', 'plain' ], [ 'SEBO DA PRAÇA', 'LIVROS USADOS', '#f0e6cc', '#5a2414', '#a3341c', 'play', 'stripe' ], [ 'MERCEARIA PAULISTA', 'FRIOS · VINHOS · AZEITE', '#26402c', '#f2d79a', '#ffffff', 'rye', 'gold' ],
		[ 'CHAVEIRO ANHANGA', 'CARIMBOS · 24H', '#e4702a', '#ffffff', '#ffffff', 'bebas', 'plain' ], [ 'ÓTICA JARDINS', 'EXAME DE VISTA', '#ffffff', '#1b1b1b', '#1c7fa0', 'oswald', 'frame' ], [ 'Açaí na Tigela', 'GRANOLA · BANANA', '#5a1f7a', '#ffffff', '#c8f07a', 'pacifico', 'burst' ], [ 'CHURRASCO DO SUL', 'ESPETO CORRIDO', '#7a1c14', '#ffd766', '#ffffff', 'slab', 'gold' ],
	], blades: [ [ 'HOTEL', '#123a7a', '#ffffff' ], [ 'FARMÁCIA', '#ffffff', '#d0202a' ], [ 'PIZZA', '#1f7a3c', '#ffffff' ], [ 'LÁMEN', '#c01818', '#ffffff' ], [ 'CINEMA', '#1b1b1b', '#ffd766' ], [ 'DISCOS', '#111111', '#c8f07a' ], [ 'PADARIA', '#fff4dc', '#a3341c' ], [ 'ESTÚDIO', '#5a1f7a', '#ffe34d' ] ],
	walls: [ [ '#24508c', '#ffd21f', '#e4573d', '#24c0a0', 'BECO' ], [ '#e84a7a', '#2a2a5a', '#5ad0c8', '#ffe34d', 'SAMPA' ], [ '#f2a81f', '#5a1f7a', '#1fa08a', '#ffffff', 'GAROA' ], [ '#1b2b2b', '#ff6f3c', '#c8f07a', '#e87aa0', 'IPÊ' ] ] },
};
const CLOTHS = [ '#c0392b', '#f0ebe0', '#2f6fb0', '#e0a92e', '#3a8a5a', '#8a3f8a', '#5a5f66', '#e57f9a' ];

const fit = 'white-space:nowrap;line-height:1;transform-origin:center';
// (A scroll in each corner, as painted signs in Buenos Aires have.)
const scroll = ( ink, x, turn ) => `<i style="position:absolute;${ x }:9px;top:14px;width:26px;height:100px;border:4px solid ${ ink };border-${ x === 'left' ? 'right' : 'left' }:0;border-radius:${ x === 'left' ? '26px 0 0 26px' : '0 26px 26px 0' };opacity:.8;transform:rotate(${ turn }deg)"></i>`;
const board = ( [ big, small, ground, ink, second, font, style ] ) => {

	const under = { gold: `linear-gradient(#0000,#0005),${ ground }`, burst: `radial-gradient(circle at 12% 50%,#ffffff55,#0000 30%),linear-gradient(100deg,${ ground },${ ground } 55%,#0004),${ ground }`, split: `linear-gradient(${ ground } 0 66%,${ ink } 66%)`, stripe: `linear-gradient(${ ground } 0 88%,${ second } 88%)` }[ style ] ?? ground;
	const mark = style === 'cross' ? `<i style="position:absolute;left:16px;top:26px;width:76px;height:76px;background:linear-gradient(90deg,#0000 32%,${ second } 32% 68%,#0000 68%),linear-gradient(#0000 32%,${ second } 32% 68%,#0000 68%)"></i>` : style === 'gold' ? scroll( second, 'left', 0 ) + scroll( second, 'right', 0 ) : '';
	const rim = style === 'frame' || style === 'gold' ? `box-shadow:inset 0 0 0 5px ${ second }` : 'box-shadow:inset 0 0 0 3px #0003', wide = style === 'cross' ? 380 : style === 'gold' ? 420 : 470, mid = style === 'cross' ? 296 : 256;
	return `<div class="b" style="background:${ under };${ rim }">${ mark }<span class="fit" data-w="${ wide }" style="left:${ mid }px;top:46px;font:${ font === 'bebas' ? 84 : font === 'bungee' ? 58 : 66 }px ${ font };color:${ ink };${ style === 'gold' ? 'text-shadow:0 3px 0 #0007' : '' };${ fit }">${ big }</span><span class="fit" data-w="${ wide - 40 }" style="left:${ mid }px;top:${ style === 'stripe' ? 95 : 106 }px;font:25px oswald;color:${ style === 'split' ? ground : second };${ fit }">${ small }</span></div>`;

};
const blade = ( [ word, ground, ink ] ) => `<div class="v" style="background:linear-gradient(90deg,#0002,#0000 20% 80%,#0002),${ ground };box-shadow:inset 0 0 0 5px ${ ink }"><span class="fit" data-turn="90" data-w="440" style="left:64px;top:256px;font:96px bebas;color:${ ink };${ fit }">${ word }</span></div>`;
// A painted wall: big flat shapes in four colours, petals and waves, and a word.
const wall = ( [ a, b, c, d, word ], n ) => {

	const r = k => ( Math.sin( ( n + 1 ) * 12.9898 + k * 78.233 ) * 43758.5453 % 1 + 1 ) % 1, petals = 7 + n, cx = 150 + r( 1 ) * 200, cy = 170 + r( 2 ) * 90;
	const leaf = ( i, size, hue ) => `<ellipse cx="0" cy="${ - size * 0.62 }" rx="${ size * 0.24 }" ry="${ size * 0.5 }" fill="${ hue }" transform="translate(${ cx } ${ cy }) rotate(${ i / petals * 360 })"/>`;
	const waves = [ 0, 1, 2, 3 ].map( i => `<path d="M-20 ${ 330 + i * 44 } q 70 ${ - 60 + r( 9 + i ) * 30 } 140 0 t 140 0 t 140 0 t 140 0 V 530 H -20 Z" fill="${ [ b, d, c, a ][ i ] }"/>` ).join( '' );
	return `<div class="h" style="background:${ a }"><svg width="512" height="512">${ [ 0, 1, 2 ].map( i => `<circle cx="${ r( 20 + i ) * 512 }" cy="${ r( 30 + i ) * 300 }" r="${ 40 + r( 40 + i ) * 70 }" fill="${ [ c, d, b ][ i ] }" opacity=".75"/>` ).join( '' ) }${ Array.from( { length: petals }, ( _, i ) => leaf( i, 190, i % 2 ? b : d ) ).join( '' ) }${ Array.from( { length: petals }, ( _, i ) => leaf( i + 0.5, 120, c ) ).join( '' ) }<circle cx="${ cx }" cy="${ cy }" r="46" fill="${ a }"/><circle cx="${ cx }" cy="${ cy }" r="26" fill="${ c }"/>${ waves }</svg><span class="fit" data-w="440" style="left:256px;top:436px;font:120px bungee;color:${ a };-webkit-text-stroke:5px ${ d };${ fit }">${ word }</span></div>`;

};

const browser = await chromium.launch();
await Promise.all( Object.entries( CITIES ).filter( ( [ name ] ) => ! process.argv[ 3 ] || process.argv[ 3 ] === name ).map( async ( [ name, { boards, blades, walls } ] ) => {

	// (Thirty-two boards of twenty: the first dozen again; and fifteen upright ones of eight.)
	const page = await browser.newPage( { viewport: { width: 2048, height: 2048 } } );
	await page.setContent( `<style>${ Object.entries( FACES ).map( face ).join( '' ) }
body{margin:0;width:2048px;height:2048px;display:flex;flex-wrap:wrap;align-content:flex-start}div{position:relative;overflow:hidden}.b{width:512px;height:128px}.v{width:128px;height:512px}.h{width:512px;height:512px}span{position:absolute;display:block}</style>
${ Array.from( { length: 32 }, ( _, i ) => board( boards[ i % boards.length ] ) ).join( '' ) }${ Array.from( { length: 15 }, ( _, i ) => blade( blades[ i % blades.length ] ) ).join( '' ) }<div class="v" style="background:linear-gradient(${ CLOTHS.map( ( c, i ) => `${ c } ${ i * 12.5 }% ${ i * 12.5 + 12.5 }%` ).join() })"></div>${ walls.map( wall ).join( '' ) }` );
	await page.evaluate( async () => {

		await document.fonts.ready;
		for ( const s of document.querySelectorAll( '.fit' ) ) s.style.transform = `translate(-50%,-50%) rotate(${ s.dataset.turn ?? 0 }deg) scale(${ Math.min( 1, s.dataset.w / s.offsetWidth ) })`;

	} );
	const shot = await page.screenshot();
	for ( const [ file, size, quality ] of [ [ `${ name }-signs`, 2048, 72 ], [ `${ name }-signs-small`, 1024, 68 ] ] ) {

		const path = join( OUT, `${ file }.webp` );
		await sharp( shot ).resize( size, size ).webp( { quality, effort: 6 } ).toFile( path );
		console.log( path, statSync( path ).size );

	}

} ) );
await browser.close();
