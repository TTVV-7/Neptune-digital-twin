// Europe's big cities in City Drive: their landmarks and bridges (icon-places.js), their rivers and canals (regions.js), their
// fronts (fronts-europe.js), what their streets are laid with (laid-streets.js), and their lamps (street-character.js).
// node --test scripts/test-city-europe.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { buildCity } = await import( '../src/drive-app/city/build.js' );
const { deckLevel, ICON_PLACES } = await import( '../src/drive-app/city/icon-places.js' );
const { TOPS } = await import( '../src/drive-app/city/lamp-posts.js' );
const { KINDS, kindOf } = await import( '../src/drive-app/city/laid-streets.js' );
const { narrowWaters, shoreFromRings, withNarrows } = await import( '../src/drive-app/city/shore-line.js' );
const { builtUp, planCrossings, streetField } = await import( '../src/drive-app/city/pavement.js' );
const { carless, regionAt, REGIONS, regionStyles } = await import( '../src/drive-app/city/regions.js' );
const { afloat, boatsAfloat } = await import( '../src/drive-app/city/river-boats.js' );
const { regionOf, tongueOf } = await import( '../src/drive-app/city/shop-fronts.js' );
const { CHARACTER, characterOf } = await import( '../src/drive-app/city/street-character.js' );

// Each city: its middle, its region, its landmarks.
const CITIES = {
	Amsterdam: [ 52.3702, 4.8952, 'amsterdam', [ 'amsterdam-centraal', 'dam-palace', 'magere-brug', 'rijksmuseum', 'westerkerk' ] ],
	Prague: [ 50.0875, 14.4213, 'prague', [ 'charles-bridge-tower', 'dancing-house', 'prague-clock', 'st-vitus', 'tyn-church' ] ],
	Budapest: [ 47.4979, 19.0402, 'budapest', [ 'budapest-parliament', 'chain-bridge', 'elisabeth-bridge', 'liberty-bridge', 'st-stephens-basilica', 'matthias-church', 'fishermans-bastion', 'buda-castle', 'heroes-square', 'mucsarnok', 'szepmuveszeti' ] ],
	Vienna: [ 48.2084, 16.3725, 'vienna', [ 'karlskirche', 'riesenrad', 'stephansdom', 'vienna-opera', 'wien-rathaus', 'upper-belvedere', 'schonbrunn', 'gloriette' ] ],
	Berlin: [ 52.5170, 13.3889, 'berlin', [ 'berlin-tv-tower', 'berliner-dom', 'brandenburg-gate', 'oberbaum-bridge', 'reichstag', 'siegessaeule', 'franzosischer-dom', 'deutscher-dom', 'konzerthaus' ] ],
	Charlottenburg: [ 52.519, 13.3, 'berlin', [ 'charlottenburg' ] ],
	Florence: [ 43.7698, 11.2556, 'florence', [ 'florence-duomo', 'giottos-campanile', 'ponte-vecchio', 'palazzo-vecchio', 'santa-croce', 'santa-maria-novella' ] ],
	Venice: [ 45.4343, 12.3388, 'venice', [ 'doges-palace', 'rialto', 'salute', 'san-marco' ] ],
	Barcelona: [ 41.3870, 2.1701, 'iberia', [ 'arc-de-triomf', 'barcelona-cathedral', 'casa-batllo', 'casa-mila', 'columbus-monument', 'font-magica', 'palau-nacional', 'quatre-columnes', 'sagrada-familia', 'torre-glories', 'torre-veneciana' ] ],
	Madrid: [ 40.4168, - 3.7038, 'iberia', [ 'almudena', 'atocha', 'las-ventas', 'metropolis-madrid', 'palacio-real', 'puerta-de-alcala', 'cibeles' ] ],
	Lisbon: [ 38.7101, - 9.1366, 'med', [ 'rua-augusta-arch', 'santa-justa-lift', 'se-lisboa', 'castelo-sao-jorge' ] ],
	Belem: [ 38.6950, - 9.2060, 'med', [ 'belem-tower', 'jeronimos', 'padrao' ] ],
	Milan: [ 45.4642, 9.1900, 'milan', [ 'milan-duomo', 'castello-sforzesco', 'galleria-milano', 'la-scala' ] ],
	Monaco: [ 43.7396, 7.4272, 'riviera', [ 'monte-carlo-casino', 'monaco-palace', 'oceano-monaco', 'cathedral-monaco' ] ],
	Istanbul: [ 41.0082, 28.9784, null, [ 'blue-mosque', 'suleymaniye', 'maidens-tower', 'ortakoy', 'galata-tower', 'hagia-sophia' ] ],
	Athens: [ 37.9755, 23.7348, 'aegean', [ 'parthenon', 'erechtheion', 'propylaea', 'odeon', 'dionysus' ] ],
	Cologne: [ 50.9400, 6.9580, 'cologne', [ 'cologne-cathedral' ] ],
	Munich: [ 48.1374, 11.5755, 'munich', [ 'frauenkirche', 'munich-rathaus', 'theatinerkirche', 'feldherrnhalle', 'old-peter' ] ],
	Hamburg: [ 53.5503, 9.9930, 'hamburg', [ 'elbphilharmonie', 'hamburg-rathaus', 'st-michaelis' ] ],
	Brussels: [ 50.8467, 4.3525, 'brussels', [ 'brussels-cathedral', 'brussels-town-hall', 'guild-houses' ] ],
	Copenhagen: [ 55.6761, 12.5700, 'copenhagen', [ 'copenhagen-city-hall', 'rosenborg', 'marmorkirken', 'christiansborg' ] ],
	Stockholm: [ 59.3251, 18.0711, 'stockholm', [ 'stockholm-city-hall', 'stockholm-palace' ] ],
	Edinburgh: [ 55.9521, - 3.1900, 'edinburgh', [ 'balmoral', 'scott-monument', 'st-giles', 'edinburgh-castle' ] ],
	Dublin: [ 53.3478, - 6.2597, 'dublin', [ 'custom-house', 'four-courts', 'dublin-spire', 'dublin-gpo', 'beckett-bridge' ] ],
	Krakow: [ 50.0617, 19.9373, 'krakow', [ 'cloth-hall', 'krakow-tower', 'wawel', 'st-marys-krakow' ] ],
	Warsaw: [ 52.2297, 21.0122, 'warsaw', [ 'palace-of-culture', 'warsaw-castle', 'sigismund-column' ] ],
	Porto: [ 41.1455, - 8.6109, 'porto', [ 'clerigos', 'dom-luis-bridge' ] ],
	Seville: [ 37.3858, - 5.9930, 'seville', [ 'plaza-de-espana', 'seville-cathedral', 'torre-del-oro', 'setas' ] ],
	Pisa: [ 43.7228, 10.3966, 'pisa', [ 'pisa-baptistery', 'pisa-cathedral' ] ],
	Moscow: [ 55.7539, 37.6208, 'moscow', [ 'christ-the-saviour', 'gum', 'historical-museum', 'kremlin-wall', 'spasskaya-tower', 'st-basils' ] ],
	Dubrovnik: [ 42.6410, 18.1095, 'dalmatia', [ 'dubrovnik', 'lovrijenac' ] ],
	Bruges: [ 51.2085, 3.2262, 'flanders', [ 'bruges-belfry', 'bruges-our-lady', 'bruges-court', 'bruges-town-hall' ] ],
	Salzburg: [ 47.7985, 13.0465, 'salzburg', [ 'salzburg-cathedral', 'salzburg-fortress' ] ],
	Naples: [ 40.8360, 14.2500, 'naples', [ 'castel-nuovo', 'san-francesco-di-paola', 'palazzo-reale-naples', 'castel-dell-ovo' ] ],
	Dresden: [ 51.0525, 13.7375, 'dresden', [ 'frauenkirche-dresden', 'semperoper', 'zwinger', 'hofkirche-dresden' ] ],
	Helsinki: [ 60.1700, 24.9500, 'helsinki', [ 'helsinki-cathedral', 'uspenski-cathedral' ] ],
	Oslo: [ 59.9125, 10.7400, 'oslo', [ 'oslo-opera', 'oslo-palace', 'oslo-city-hall' ] ],
	Reykjavik: [ 64.1470, -21.9330, 'reykjavik', [ 'hallgrimskirkja', 'harpa' ] ],
	Valencia: [ 39.4700, - 0.3700, 'valencia', [ 'hemisferic', 'palau-arts', 'museu-ciencies', 'umbracle', 'agora', 'assut-or', 'serranos' ] ],
	Oxford: [ 51.7535, - 1.2560, 'oxford', [ 'radcliffe-camera', 'bridge-of-sighs-oxford' ] ],
	Cambridge: [ 52.2050, 0.1190, 'oxford', [ 'kings-chapel', 'kings-gate' ] ],
	Liverpool: [ 53.4040, - 2.9880, 'liverpool', [ 'royal-liver', 'cunard', 'port-of-liverpool', 'albert-dock', 'metropolitan-cathedral', 'liverpool-cathedral', 'st-georges-hall' ] ],
	Windsor: [ 51.4838, - 0.6044, 'britain', [ 'windsor-round-tower', 'windsor-castle', 'windsor-lower-ward' ] ],
	Lucerne: [ 47.0520, 8.3075, 'lucerne', [ 'chapel-bridge', 'spreuer-bridge', 'jesuit-church-lucerne', 'hofkirche-lucerne' ] ],
	Bologna: [ 44.4940, 11.3440, 'bologna', [ 'due-torri', 'san-petronio', 'palazzo-accursio', 'palazzo-re-enzo', 'san-luca' ] ],
	Nice: [ 43.6985, 7.2625, 'riviera', [ 'place-massena', 'negresco', 'st-nicholas-nice' ] ],
	Segovia: [ 40.9500, - 4.1240, 'segovia', [ 'acueducto-segovia', 'catedral-segovia', 'alcazar-segovia', 'san-esteban-segovia', 'san-martin-segovia' ] ],
	Heidelberg: [ 49.4115, 8.7120, 'heidelberg', [ 'schloss-heidelberg', 'schloss-heidelberg-hof', 'alte-bruecke-heidelberg', 'heiliggeistkirche', 'karlstor' ] ],
	Toledo: [ 39.8585, - 4.0240, 'toledo', [ 'puente-alcantara', 'puente-san-martin-toledo', 'alcazar-toledo', 'catedral-toledo', 'puerta-bisagra' ] ],
	Granada: [ 37.1775, - 3.5915, 'granada', [ 'alcazaba', 'carlos-v', 'alhambra' ] ],
	Strasbourg: [ 48.5815, 7.7490, 'strasbourg', [ 'strasbourg-cathedral', 'strasbourg-tower', 'ponts-couverts-2', 'ponts-couverts-3', 'ponts-couverts-4', 'barrage-vauban' ] ],
	Colmar: [ 48.0765, 7.3580, 'colmar', [ 'st-martin-colmar', 'koifhus', 'maison-pfister' ] ],
	Split: [ 43.5081, 16.4400, 'dalmatia', [ 'sveti-duje', 'peristil', 'prokurative' ] ],
	Manarola: [ 44.1066, 9.7270, 'liguria', [ 'manarola' ] ],
	Vernazza: [ 44.1349, 9.6827, 'liguria', [ 'vernazza', 'santa-margherita-vernazza' ] ],
	Bled: [ 46.3665, 14.0960, 'bled', [ 'bled-island', 'bled-castle', 'st-martin-bled' ] ],
	Nuremberg: [ 49.4545, 11.0765, 'nuremberg', [ 'sinwellturm', 'kaiserburg-nurnberg', 'duerer-haus', 'tiergaertnertor', 'heilig-geist-spital', 'kaiserstallung-nurnberg', 'weinstadel', 'frauenkirche-nurnberg', 'schoener-brunnen', 'st-lorenz', 'st-sebald' ] ],
	Trier: [ 49.7566, 6.6425, 'trier', [ 'porta-nigra', 'trierer-dom', 'liebfrauenkirche-trier', 'konstantin-basilika', 'kurfuerstliches-palais', 'steipe', 'petrusbrunnen' ] ],
	Meteora: [ 39.7217, 21.632, 'meteora', [ 'great-meteoron', 'varlaam-meteora', 'roussanou-meteora', 'holy-trinity-meteora', 'st-stephen-meteora', 'spires-meteora' ] ],
	Matera: [ 40.6655, 16.6105, 'matera', [ 'cathedral-matera', 'san-francesco-matera', 'idris-matera', 'caveoso-matera', 'tramontano-matera' ] ],
	Kotor: [ 42.4246, 18.7712, 'kotor', [ 'cathedral-kotor', 'sea-gate-kotor', 'clock-tower-kotor', 'st-nicholas-kotor', 'st-luke-kotor', 'remedy-kotor' ] ],
	Perast: [ 42.4867, 18.6945, 'kotor', [ 'rocks-perast', 'perast-tower' ] ],
	Krumlov: [ 48.8115, 14.3150, 'krumlov', [ 'hradek-krumlov', 'horni-hrad-krumlov', 'svaty-jost-krumlov', 'svaty-vit-krumlov' ] ],
	Hallstatt: [ 47.5626, 13.6493, 'hallstatt', [ 'christuskirche-hallstatt', 'maria-am-berg', 'boathouses-hallstatt', 'trinity-hallstatt' ] ],
	Lyon: [ 45.7620, 4.8290, 'lyon', [ 'fourviere', 'tour-metallique', 'saint-jean-lyon', 'palais-justice-lyon', 'hotel-de-ville-lyon', 'louis-xiv-lyon', 'bartholdi-lyon' ] ],
	Marseille: [ 43.2950, 5.3720, 'marseille', [ 'notre-dame-de-la-garde', 'la-major', 'fort-saint-jean', 'palais-longchamp' ] ],
	Sofia: [ 42.6955, 23.3295, 'sofia', [ 'alexander-nevsky', 'vazov-theatre' ] ],
	Zagreb: [ 45.8125, 15.9750, 'zagreb', [ 'marko-zagreb', 'hnk-zagreb', 'zagreb-cathedral', 'marian-column-zagreb', 'art-pavilion-zagreb' ] ],
	'Zürich': [ 47.3705, 8.5425, 'zurich', [ 'grossmunster', 'fraumunster', 'st-peter-zurich', 'opernhaus-zurich' ] ],
	'Gdańsk': [ 54.3490, 18.6540, 'gdansk', [ 'zuraw-gdansk', 'gdansk-town-hall', 'artus-court', 'st-marys-gdansk', 'great-armoury' ] ],
	Bath: [ 51.3830, - 2.3610, 'bath', [ 'royal-crescent', 'bath-circus', 'bath-abbey', 'pulteney-bridge', 'roman-baths' ] ],
	Carcassonne: [ 43.2065, 2.3640, 'carcassonne', [ 'carcassonne', 'chateau-comtal', 'saint-nazaire-carcassonne' ] ],
	Mostar: [ 43.3375, 17.8150, 'mostar', [ 'stari-most', 'koski-mosque' ] ],
	Avignon: [ 43.9510, 4.8070, 'avignon', [ 'palais-des-papes', 'notre-dame-des-doms', 'pont-saint-benezet' ] ],
	Rothenburg: [ 49.3760, 10.1795, 'rothenburg', [ 'ploenlein', 'siebersturm', 'kobolzeller-tor', 'markusturm', 'rothenburg-rathaus', 'st-jakob', 'rodertor', 'weisser-turm' ] ],
	Valletta: [ 35.8985, 14.5125, 'valletta', [ 'carmelite-dome', 'st-pauls-valletta', 'st-johns-valletta' ] ],
	York: [ 53.9600, - 1.0815, 'york', [ 'york-minster', 'cliffords-tower', 'bootham-bar', 'micklegate-bar' ] ],
	Bern: [ 46.9475, 7.4480, 'bern', [ 'bundeshaus', 'zytglogge', 'bern-minster', 'bern-fountain', 'bern-fountain-5' ] ],
	BolintinDeal: [ 44.4530, 25.8240, 'romanianplain', [ 'bolintin-biserica', 'bolintin-primaria', 'bolintin-castel' ] ],
	Bucharest: [ 44.4450, 26.0870, 'bucharest', [ 'parliament-bucharest', 'athenaeum', 'arcul-de-triumf' ] ],
	Turin: [ 45.0720, 7.7200, 'turin', [ 'mole', 'palazzo-madama', 'gran-madre', 'superga' ] ],
	Siena: [ 43.3182, 11.3306, 'siena', [ 'torre-del-mangia', 'duomo-siena' ] ],
	Antwerp: [ 51.2200, 4.4020, 'antwerp', [ 'antwerp-cathedral', 'antwerp-town-hall', 'grote-markt-antwerp', 'brabo', 'het-steen' ] ],
	Geneva: [ 46.2040, 6.1500, 'geneva', [ 'jet-deau', 'saint-pierre-geneva', 'brunswick-monument', 'phare-des-paquis', 'russian-church-geneva', 'grand-theatre-geneva' ] ],
	Rotterdam: [ 51.9200, 4.4890, 'rotterdam', [ 'cube-houses', 'blaaktoren', 'markthal', 'witte-huis', 'laurenskerk' ] ],
	'Rotterdam bridge': [ 51.9085, 4.4875, 'rotterdam', [ 'erasmus-bridge', 'de-rotterdam', 'hotel-new-york' ] ],
	Euromast: [ 51.9054, 4.4666, 'rotterdam', [ 'euromast' ] ],
	'De Hef': [ 51.9133, 4.4989, 'rotterdam', [ 'de-hef' ] ],
	Positano: [ 40.6283, 14.4850, 'amalfi', [ 'positano-church', 'positano-chiesa-nuova', 'torre-trasita' ] ],
	Amalfi: [ 40.6340, 14.6025, 'amalfi', [ 'amalfi-cathedral' ] ],
	'Antwerp station': [ 51.2175, 4.4210, 'antwerp', [ 'antwerp-central', 'antwerp-train-shed' ] ],
	Ghent: [ 51.0545, 3.7235, 'flanders', [ 'gravensteen', 'belfort-ghent', 'st-nicholas-ghent', 'st-bavo' ] ],
	Riga: [ 56.9490, 24.1080, 'riga', [ 'blackheads', 'freedom-monument', 'nativity-riga', 'st-peters-riga', 'riga-dom' ] ],
	Tallinn: [ 59.4375, 24.7450, 'tallinn', [ 'nevsky-tallinn', 'raekoda', 'oleviste', 'viru-gate', 'kiek-in-de-kok' ] ],
	Frankfurt: [ 50.1110, 8.6790, 'frankfurt', [ 'romer', 'ostzeile', 'nikolai-frankfurt', 'dom-frankfurt', 'paulskirche', 'alte-oper', 'eschenheimer-turm', 'rententurm', 'eiserner-steg', 'commerzbank-tower', 'messeturm', 'main-tower' ] ],
	Verona: [ 45.4405, 10.9950, 'verona', [ 'arena-verona', 'ponte-scaligero', 'castelvecchio', 'ponte-pietra', 'torre-lamberti', 'sant-anastasia', 'verona-duomo', 'portoni-bra' ] ],
	Oia: [ 36.4615, 25.3745, 'cyclades', [ 'oia' ] ],
	Neuschwanstein: [ 47.5576, 10.7498, 'alps', [ 'neuschwanstein' ] ],
	MontSaintMichel: [ 48.6361, - 1.5115, 'france', [ 'mont-saint-michel' ] ],
	Versailles: [ 48.8049, 2.1204, 'france', [ 'versailles' ] ],
	Stonehenge: [ 51.1789, - 1.8262, 'britain', [ 'stonehenge' ] ],
	Petersburg: [ 59.9386, 30.3141, 'petersburg', [ 'saviour-on-blood', 'st-isaacs', 'winter-palace', 'admiralty', 'kazan-cathedral', 'peter-and-paul' ] ],
};

// A whole village or palace in one model, with no other landmark for miles.
const WHOLE = new Set( [ 'mont-saint-michel', 'oia', 'versailles', 'zwinger' ] );

test( 'every landmark has its model, light enough to load, in its own city', () => {

	const drawn = readFileSync( fileURLToPath( new URL( '../src/drive-app/city/landmarks.js', import.meta.url ) ), 'utf8' );
	for ( const [ city, [ lat, lon, region, ids ] ] of Object.entries( CITIES ) ) {

		if ( region ) assert.equal( regionAt( lat, lon ), region, city );
		for ( const id of ids ) {

			// (`as`: one of several alike, that share one model.)
			const place = ICON_PLACES.find( i => i.id === id ), file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ place?.as ?? id }.glb`, import.meta.url ) );
			assert.ok( place && drawn.includes( `'${ place.as ?? id }'` ), id );
			assert.equal( regionAt( place.lat, place.lon ), regionAt( lat, lon ), id );
			assert.ok( Math.hypot( place.lat - lat, ( place.lon - lon ) * Math.cos( lat * Math.PI / 180 ) ) * 111195 < 6000, `${ id } isn't in ${ city }` );
			assert.ok( existsSync( file ) && statSync( file ).size < ( WHOLE.has( id ) ? 1_100_000 : 700_000 ), file );
			// (The game finds a model in its file by its name: one of another name is never drawn.)
			const glb = readFileSync( file ), { nodes } = JSON.parse( glb.subarray( 20, 20 + glb.readUInt32LE( 12 ) ).toString() );
			assert.ok( nodes.some( n => n.name === ( place.as ?? id ) ), `${ id }'s model has another name` );
			// (Not to start inside it: but for a palace round three sides of its own parade ground, and one round its court.)
			if ( place.stand && place.clear && ! place.deck && ! [ 'palacio-real', 'zwinger' ].includes( id ) ) for ( const [ x0, z0, x1, z1 ] of Array.isArray( place.clear[ 0 ] ) ? place.clear : [ place.clear ] ) assert.ok( place.stand[ 0 ] < x0 || place.stand[ 0 ] > x1 || place.stand[ 1 ] < z0 || place.stand[ 1 ] > z1, `${ id } starts inside` );

		}

	}

} );

test( 'a famous bridge\'s road goes from the height of one bank to the other\'s, over a hump', () => {

	const level = deckLevel( [ 100, 9, 12, 5, 7 ] );
	assert.deepEqual( [ level( - 100 ), level( 0 ), level( 100 ), level( - 150 ), level( 150 ) ], [ 5, 9, 7, 5, 7 ] );
	assert.deepEqual( [ - 80, 0, 80 ].map( deckLevel( [ 80, 11 ] ) ), [ 11, 11, 11 ], 'level, where no ends are given' );
	for ( const { id, deck, way } of ICON_PLACES ) if ( deck?.[ 3 ] !== undefined ) {

		const at = deckLevel( deck );
		for ( let s = - deck[ 0 ]; s < deck[ 0 ]; s ++ ) assert.ok( Math.abs( at( s + 1 ) - at( s ) ) < ( way ? 0.3 : 0.16 ), `${ id } is too steep at ${ s } m` );  // (`way`: a bridge of steps.)
		// (But a footbridge on ropes, Capilano's, sags; and a deck given height by height has no two ends to rise from: the fourth is something else there.)
		assert.ok( Array.isArray( deck[ 1 ] ) || deck[ 1 ] >= Math.max( deck[ 3 ], deck[ 4 ] ) - 0.01 || way && deck[ 1 ] < Math.min( deck[ 3 ], deck[ 4 ] ), id );

	}
	// (Porto's has a second road over the first, clear of it and past both its ends.)
	for ( const { id, deck, upper } of ICON_PLACES ) if ( upper ) assert.ok( upper[ 2 ] > deck[ 1 ] + 6 && upper[ 0 ] < - deck[ 0 ] && upper[ 1 ] > deck[ 0 ], id );

} );

test( 'the river cities have what their walls and bridges need', () => {

	for ( const name of [ 'amsterdam', 'prague', 'budapest', 'vienna', 'berlin', 'florence', 'venice' ] ) {

		const r = REGIONS[ name ];
		assert.ok( r.bank > 0 && r.even > 0 && r.clearance > r.bank, name );
		assert.ok( regionStyles( name ).length > 5, name );
		assert.ok( CHARACTER[ name ], `${ name }'s streets` );

	}

	assert.ok( REGIONS.amsterdam.canals && REGIONS.venice.canals );

} );

test( 'nobody drives in Venice but you', () => {

	assert.ok( carless( 'venice' ) );
	for ( const name of [ 'florence', 'amsterdam', 'italy', undefined, null ] ) assert.ok( ! carless( name ), `${ name }` );

} );

test( 'their streets are laid with what\'s known, under lamps that are there', () => {

	for ( const [ city, [ lat, lon ] ] of Object.entries( CITIES ) ) {

		const region = regionAt( lat, lon ), own = characterOf( { region, origin: [ lat, lon ] } );
		if ( ! CHARACTER[ region ] ) continue;
		const lamp = own.lampAt( 0, 0 );
		assert.ok( lamp === 'lamp' || TOPS[ lamp ] > 2.5, `${ city }: ${ lamp }` );
		let pieces = 0;
		for ( const { kind, wide, line } of own.laid ) {

			assert.ok( Math.abs( kindOf( kind ) ) in Object.fromEntries( Object.values( KINDS ).map( n => [ n, 1 ] ) ), `${ city }: ${ kind }` );
			assert.ok( wide > 0 && line.length >= 4 && line.every( Number.isFinite ), city );
			pieces += line.length / 2 - 1;

		}

		assert.ok( pieces <= 20, `${ city }: ${ pieces } pieces laid, 20 at most` );

	}

	// (Lisbon's mosaics aren't Barcelona's tiles, nor Madrid's.)
	const kinds = at => new Set( characterOf( { region: regionAt( ...at ), origin: at } ).laid.map( l => l.kind.split( ' ' )[ 0 ] ) );
	assert.ok( kinds( [ 38.7101, - 9.1366 ] ).has( 'calcada' ) && ! kinds( [ 41.3870, 2.1701 ] ).has( 'calcada' ) && ! kinds( [ 40.4168, - 3.7038 ] ).has( 'calcada' ) );
	assert.ok( kinds( [ 41.3870, 2.1701 ] ).has( 'panot' ) && ! kinds( [ 38.7101, - 9.1366 ] ).has( 'panot' ) );

} );

// A row of houses 25 m long and 16 m high, on a quiet street or one with shops.
const row = ( streets, region, style ) => {

	const seen = {};
	buildCity( { id: 'place', name: 'Old town', origin: CITIES.Vienna.slice( 0, 2 ), size: [ 800, 800 ], region, styles: [ style, 'roma_trim', 'ldn_trim' ], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads: [], graded: true,
		buildings: [ [ [ 200, 200, 450, 200, 450, 300, 200, 300 ], 0, 160, '#efe6d0', 0, 0, - 1, null, streets ] ],
		ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( 81 * 81 ).fill( 20 ), kinds: new Uint8Array( 81 * 81 ) } } ).group.traverse( o => { if ( o.isMesh && o.geometry.attributes.position ) ( seen[ o.name ] ??= [] ).push( o.geometry ); } );
	return seen;

};

test( 'Vienna\'s, Barcelona\'s and Amsterdam\'s fronts are built out from the wall, soundly', () => {

	const points = shapes => Object.values( shapes ).flat().reduce( ( sum, g ) => sum + g.attributes.position.count, 0 );
	for ( const [ region, style ] of [ [ 'vienna', 'wien' ], [ 'iberia', 'eixample' ], [ 'amsterdam', 'gracht' ] ] ) {

		assert.ok( regionStyles( region ).includes( style ), `${ region } has no ${ style }` );
		const plain = row( null, region, style ), homes = row( [ 0, 60, 0 ], region, style ), shops = row( [ 0, 60, 1 ], region, style );
		assert.ok( points( homes ) > points( plain ), `${ style }: nothing built out` );
		for ( const shapes of [ homes, shops ] ) for ( const list of Object.values( shapes ) ) for ( const { attributes } of list ) for ( const v of attributes.position.array ) assert.ok( Number.isFinite( v ), style );
		assert.ok( points( homes ) < 40000, `${ style }: ${ points( homes ) } points` );

	}

} );

test( 'a palace\'s parade ground is paved, and the garden behind it isn\'t', () => {

	const n = 41, ground = { columns: n, rows: n, spacing: 10, west: - 200, north: 200, heights: new Float32Array( n * n ) };
	const town = ( id, heading ) => { const made = builtUp( ground, [], [ { id, at: [ 0, 0 ], heading } ] ).town; return ( e, north ) => made[ Math.round( ( 200 - north ) / 10 ) * n + Math.round( ( e + 200 ) / 10 ) ]; };
	const madrid = town( 'palacio-real', 90 ), turned = town( 'palacio-real', 0 );
	assert.ok( madrid( - 80, 0 ) === 1 && madrid( - 80, 50 ) === 1 && ! madrid( 80, 0 ), 'west of it, facing east' );
	assert.ok( turned( 0, - 80 ) === 1 && ! turned( 0, 80 ), 'south of it, facing north' );
	// (Most are paved all round.)
	const paris = town( 'arc-de-triomphe', 30 );
	assert.ok( [ [ 70, 0 ], [ - 70, 0 ], [ 0, 70 ], [ 0, - 70 ] ].every( q => paris( ...q ) === 1 ) );

} );

test( 'a canal narrower than the ground\'s squares is water all the way along, and leaves the street beside it dry', () => {

	const grid = { columns: 41, rows: 41, spacing: 10, half: 200 };
	for ( const turn of [ 0, 0.3, 0.785, 1.2 ] ) for ( const wide of [ 4, 7 ] ) {

		// A straight one across the square, 5 m off the middle, and a street along its left bank.
		const own = ( s, z ) => [ s * Math.cos( turn ) - z * Math.sin( turn ), s * Math.sin( turn ) + z * Math.cos( turn ) ], ring = [ own( - 150, 5 ), own( 150, 5 ), own( 150, 5 + wide ), own( - 150, 5 + wide ) ];
		const street = [ [ own( - 150, 5 + wide + 1.7 ), own( 150, 5 + wide + 1.7 ) ], 3 ], narrows = narrowWaters( [ [ ring, [] ] ], grid, { streets: [ street ] } );
		const depth = q => { const c = ( q[ 0 ] + 200 ) / 10, r = ( 200 - q[ 1 ] ) / 10, i = Math.floor( r ) * 41 + Math.floor( c ), at = k => narrows.get( k ) ?? - 10, fc = c % 1, fr = r % 1; return ( at( i ) * ( 1 - fc ) + at( i + 1 ) * fc ) * ( 1 - fr ) + ( at( i + 41 ) * ( 1 - fc ) + at( i + 42 ) * fc ) * fr; };
		let broken = 0, wetted = 0;
		for ( let s = - 140; s <= 140; s += 2 ) { if ( ! [ - 4, - 3, - 2, - 1, 0, 1, 2 ].some( z => depth( own( s, 5 + wide / 2 + z ) ) > 0 ) ) broken ++; if ( depth( own( s, 5 + wide + 1.7 ) ) > 0 ) wetted ++; }
		assert.ok( broken <= 2, `${ wide } m wide at ${ turn }: broken ${ broken } times` );
		assert.ok( wetted < 25, `${ wide } m wide at ${ turn }: the street's under water for ${ wetted * 2 } of 280 m` );
		// Told the way the shore's told: each point's distance once, never nothing.
		const list = withNarrows( shoreFromRings( [ ring ], grid ), narrows, i => narrows.get( i ) > 0, new Set( [ ...narrows ].filter( q => q[ 1 ] > 0 ).map( q => q[ 0 ] ) ) );
		assert.ok( list.length % 2 === 0 && list.every( Number.isFinite ) && new Set( list.filter( ( _, i ) => i % 2 === 0 ) ).size === list.length / 2 );

	}

	// A wide one it leaves as it is.
	assert.equal( narrowWaters( [ [ [ [ - 100, - 20 ], [ 100, - 20 ], [ 100, 20 ], [ - 100, 20 ] ], [] ] ], grid ).size, 0 );

} );

test( 'where two streets run together there\'s one crosswalk, not two through each other; two sides of an avenue have one each', () => {

	const painted = beside => {

		const roads = [ [ [ 0, - 800, 0, 800 ], 12, 'major' ], [ beside, 10, 'major' ] ], city = { origin: [ 40.4188, - 3.6975 ], roads, props: {}, crosswalks: [ [ - 150, 0, 300, 0 ] ] };
		return planCrossings( city, streetField( roads, () => 0 ), { town: null, sample: () => 0 } ).crossings.filter( c => c[ 5 ] !== 3 ).length;

	};
	assert.equal( painted( [ 20, - 800, 40, 800 ] ), 1 );
	assert.equal( painted( [ 170, - 800, 170, 800 ] ), 2 );

} );

test( 'a made-up shop\'s sign is in its own country\'s language', () => {

	const tongues = { de: [ [ 50.94, 6.96 ], [ 48.2, 16.37 ], [ 52.5, 13.4 ], [ 48.14, 11.58 ] ], fr: [ [ 48.86, 2.35 ], [ 50.85, 4.35 ] ], it: [ [ 43.7, 10.4 ] ], es: [ [ 40.4, - 3.7 ], [ 37.38, - 5.99 ] ], pt: [ [ 38.71, - 9.14 ], [ 41.14, - 8.61 ] ], cz: [ [ 50.09, 14.41 ] ], hu: [ [ 47.5, 19.04 ] ], nl: [ [ 52.37, 4.89 ] ], da: [ [ 55.68, 12.57 ] ], sv: [ [ 59.33, 18.06 ] ], pl: [ [ 52.23, 21.01 ], [ 50.06, 19.94 ] ], ru: [ [ 55.75, 37.62 ], [ 59.94, 30.31 ] ], el: [ [ 37.97, 23.73 ] ], tr: [ [ 41.01, 28.98 ] ] };
	for ( const [ tongue, spots ] of Object.entries( tongues ) ) for ( const spot of spots ) assert.equal( tongueOf( spot ) ?? regionOf( spot ), tongue, `${ tongue } at ${ spot }` );
	assert.equal( tongueOf( [ 50.45, 30.52 ] ), null, 'Kyiv\'s are not in Russian' );

} );

test( 'what the map has as a building lying in the river is a boat; what stands on a pier, or on the bank, is a building', () => {

	const ring = ( x, y, long, wide ) => [ [ x - long / 2, y - wide / 2 ], [ x + long / 2, y - wide / 2 ], [ x + long / 2, y + wide / 2 ], [ x - long / 2, y + wide / 2 ] ];
	const river = ring( 0, 0, 1000, 100 ), box = r => [ Math.abs( r[ 1 ][ 0 ] - r[ 0 ][ 0 ] ), Math.abs( r[ 2 ][ 1 ] - r[ 1 ][ 1 ] ) ];
	const record = ( r, p = {} ) => [ { id: p[ '@name' ] ?? '' }, { ring: r, area: box( r )[ 0 ] * box( r )[ 1 ], p } ];
	const hotel = record( ring( 0, 0, 80, 11 ) ), house = record( ring( 100, 47, 18, 4 ), { class: 'houseboat' } ), bank = record( ring( 200, 60, 80, 11 ) ), hall = record( ring( 300, 0, 60, 12 ) ), ship = record( ring( - 200, 0, 90, 12 ), { '@name': 'Rickmer Rickmers' } );
	const { gone, come } = boatsAfloat( [ hotel, house, bank, hall, ship ], [ river ], { onWater: () => true, box, style: 0, piers: [ ring( 300, 0, 90, 40 ) ] } );
	assert.deepEqual( gone, [ hotel[ 0 ], house[ 0 ], ship[ 0 ] ] );
	assert.ok( come.every( ( [ flat, from, to, , , , , own ] ) => flat.length >= 8 && to > from && own.w ), 'each is whole, and its own colour down to the water' );
	assert.equal( come.filter( piece => ! piece[ 1 ] ).length, 3, 'a hull each' );
	assert.ok( Math.max( ...come.filter( piece => piece[ 0 ][ 0 ] < - 1000 ).map( piece => piece[ 2 ] ) ) > 400, 'a sailing ship has its masts' );
	assert.equal( afloat( { area: 400, box: [ 21, 19 ] } ), false, 'a square thing in the water is no boat' );

} );
