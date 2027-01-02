import {
	BufferAttribute,
	BufferGeometry,
	CatmullRomCurve3,
	DoubleSide,
	Group,
	Mesh,
	MeshLambertMaterial,
	MeshStandardMaterial,
	TubeGeometry,
	Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildCableways } from './cable-cars.js';
import { buildInclines } from './inclines.js';
import { buildDrawbridges } from './drawbridges.js';
import { buildFair, buildRide } from './fair.js';
import { newYearsBall } from './new-year.js';
import { skatersOn } from './skaters.js';
import { dress, lay } from './icon-art.js';
import { commutersOn, hasCommuters } from './commuters.js';
import { hallLevel, isHall, openHall } from './halls.js';
import { AMERICAN_ICONS } from './icon-places-america.js';
import { NORTHERN_ICONS } from './icon-places-north.js';
import { Solid } from './district.js';
import { goldenGate } from './golden-gate.js';
import { lionsGate } from './lions-gate.js';
import { buildIcon } from './icons.js';
import { stayedBridge } from './stayed-bridges.js';
import { newYorkBridge } from './new-york-bridges.js';
import { viaduct } from './viaduct-parts.js';
import { buildSkyParks } from './sky-park-parts.js';
import { riverWorks } from './river-bridges.js';
import { REGIONS } from './regions.js';
import { wallWorks } from './city-walls.js';
import { parkWorks } from './park-bridges.js';

// A city's landmarks (scripts/blender/city-landmarks.py's models) where make-city.py found them
// (city.landmarks: their footprint's middle and long side), in place of their plain footprints, and
// its suspension bridges (city.bridges): their towers where they stand along the deck, the main
// cables hanging between them and the anchorages, the hangers down to the deck and the deck's
// stiffening girders. Everything here is solid: drive onto Canada Place's roof, into a tower.

// Blender's landmarks, and the ones made with hi3D (from our own prompts and pictures, shrunk by
// scripts/blender/hi3d-prop.py), each file's nodes by name; the world's best known have a file each
// (scripts/blender/icons.py), fetched only where they stand.
const URLS = [ '/cities/kit/landmarks.glb', '/cities/kit/steam-clock.glb' ];
export const ICONS = [
	'arc-de-triomphe', 'christ-the-redeemer', 'cn-tower', 'colosseum', 'leaning-tower', 'newwest-samson', 'newwest-soldier', 'sfu-quadrangle', 'surrey-hall', 'surrey-library', 'surrey-tower', 'deltaport-coal', 'deltaport', 'deltaport-east', 'deltaport-bulk', 'centerm', 'vanterm', 'fraser', 'port-bulker', 'vancouver-wharves', 'vancouver-thermal', 'port-collier', 'port-collier-red', 'port-crane-white', 'port-crane-white-up', 'port-crane', 'port-crane-up', 'port-yard-crane', 'port-ship-pale', 'port-ship-black', 'ferry-spirit', 'ferry-coastal', 'ferry-cowichan', 'ferry-salish', 'ferry-queen', 'tsawwassen-berths', 'tsawwassen-queue', 'point-atkinson', 'horseshoe-berths', 'vancouver-grain', 'vancouver-sugar', 'second-narrows-bridge', 'second-narrows-rail', 'vancouver-sulphur', 'vancouver-shipyard', 'brockton-lighthouse', 'prospect-lighthouse', 'siwash-rock', 'moody-pier', 'moody-sulphur', 'port-tanker', 'port-tanker-small', 'westridge-tankers', 'maritime-museum', 'chinatown-gate', 'shwedagon', 'tigers-nest', 'ogopogo', 'kelowna-sails', 'houston-fly-rod', 'petra-treasury', 'mount-rushmore', 'atomium', 'angel-of-the-north', 'totem-poles', 'totem-poles-north', 'yelton-pole', 'girl-in-a-wetsuit', 'nine-oclock-gun', 'bird-him', 'bird-her', 'digital-orca', 'olympic-cauldron', 'english-bay-inukshuk', 'laughing-men', 'peace-arch', 'hatley-castle', 'abu-simbel', 'teo-sun', 'teo-moon', 'teo-platform', 'tikal-temples', 'golden-temple', 'ahu-tongariki', 'potala-palace', 'borobudur', 'himeji-castle', 'nanaimo-bastion', 'fisgard-light', 'craigdarroch-castle', 'britannia-mill', 'kinsol-trestle', 'angkor-wat', 'chichen-itza', 'canada-place-ship', 'coal-floatplanes', 'coal-fuel', 'eye-of-the-wind', 'banff-springs', 'quebec-chateau', 'langley-fort', 'ubc-museum', 'victoria-empress', 'victoria-float-homes', 'victoria-parliament', 'rupert-berth', 'rupert-hall', 'ferry-northern', 'rupert-dock', 'st-johns-rows', 'bryggen', 'st-johns-battery', 'cabot-tower', 'valparaiso-clock', 'halifax-town-clock', 'halifax-st-pauls', 'st-johns-courthouse', 'supply-ship', 'port-crane-blue', 'port-ship-blue', 'lingyen-temple', 'thrangu-monastery', 'saint-joseph-havre', 'hohenzollern-castle', 'eltz-castle', 'richmond-oval', 'steveston-cannery', 'whiterock-pier', 'whiterock-sign', 'whiterock-rock', 'whiterock-station', 'kingman-powerhouse', 'kingman-shield', 'kingman-steam', 'space-needle', 'statue-of-liberty',
	// Vancouver's (scripts/blender/vancouver.py; five more are in landmarks.glb).
	'art-gallery', 'bloedel-conservatory', 'burrard-bridge', 'cathedral-place', 'convention-centre', 'dominion-building', 'electra', 'harbour-centre', 'ladner-clock-tower', 'pacific-coliseum', 'hotel-georgia', 'hotel-europe', 'hudsons-bay-vancouver', 'sinclair-centre', 'vancouver-christ-church', 'vancouver-block', 'holy-rosary', 'hotel-vancouver', 'law-courts', 'lonsdale-blocks', 'lonsdale-corners', 'lonsdale-hotel', 'lonsdale-quay-market', 'lonsdale-shipyards', 'marine-building', 'paradox', 'parq', 'the-butterfly', 'first-baptist', 'st-andrews-wesley', 'woodwards-w43', 'shangri-la', 'macmillan-bloedel', 'park-place', 'td-tower', 'mnp-tower', 'shaw-tower', 'guinness-tower', 'hastings-1177', 'canaccord-place', 'fortisbc-centre', 'scotia-tower', 'oceanic-plaza', 'georgia-885', 'pacific-rim', 'vancouver-club', 'bentall-five', 'burrard-510', 'hyatt-vancouver', 'royal-centre-hall', 'bentall-one', 'auberge-vancouver', 'planetarium', 'polygon-gallery', 'public-library', 'queen-elizabeth-theatre', 'robson-square', 'rogers-arena', 'sun-tower', 'telus-garden', 'vancouver-city-hall', 'vancouver-house', 'wall-centre', 'waterfront-station',
	// Neptune Terminals (scripts/blender/neptune.py).
	'bulk-carrier', 'bulk-carrier-geared', 'neptune-berths', 'capilano-bridge', 'cement-silos', 'neptune-coal', 'neptune-potash',
	// New York's (scripts/blender/new-york.py).
	'atlas', 'grand-central-hall', 'oculus-hall', 'moynihan-hall', 'garden-hall', 'dinosaur-hall', 'whale-hall', 'met-hall', 'dendur-hall', 'bethesda-fountain', 'riverside-church', 'cooper-union', 'brooklyn-library', 'hall-of-science', 'newtown-creek-eggs', 'new-museum', 'st-nicholas-shrine', 'bridge-bus-station', 'cleopatras-needle', 'kingsbridge-armory', 'glass-cube', 'harlem-theater', 'plaza-hotel', 'helmsley', 'met-life-tower', 'post-office', 'liberty-terminal', 'herald-square-store', 'herald-square-lights', 'bennett-clock', 'carnegie-hall', 'firehouse', 'bedford-corner', 'restaurant-corner', 'whitehall-terminal', 'pier-17', 'meadowlands-stadium', 'hoboken-terminal', 'smallpox-hospital', 'court-house', 'kosciuszko-bridge', 'st-bartholomews-church', 'bryant-fountain', 'bryant-rink', 'bryant-tree', 'wollman-rink', 'wollman-ice', 'maine-monument', 'municipal-building', 'woolworth', 'charging-bull', 'chevron-house', 'chrysler', 'citi-field', 'cloisters', 'columbus-circle', 'ellis-island', 'empire-state', 'george-washington', 'grand-army-arch', 'grants-tomb', 'greenwood-gate', 'guggenheim', 'haupt-conservatory', 'hell-gate', 'intrepid', 'vessel', 'the-shed', 'oculus', 'world-trade-memorial', 'brooklyn-arena', 'brooklyn-museum', 'red-lighthouse', 'seaport-ships', 'tram-station', 'tram-station-uptown', 'carousel-house', 'brooklyn-borough-hall', 'castle-clinton', 'channel-gardens', 'music-hall', 'music-hall-tree', 'custom-house-new-york', 'flatiron', 'fifth-avenue-clock', 'jefferson-market', 'grace-church', 'federal-hall', 'grand-central', 'new-york-city-hall', 'ny-public-library', 'st-patricks', 'stock-exchange', 'trinity-church', 'st-pauls-chapel', 'washington-square-arch', 'high-bridge-tower', 'long-island-gantries', 'prospect-park-boathouse', 'soldiers-sailors-monument', 'flight-center', 'belvedere', 'state-pavilion', 'pavilion-towers', 'tennis-stadium', 'little-island', 'lincoln-center', 'low-library', 'natural-history', 'pulitzer-fountain', 'rockefeller-rink', 'rockefeller-tree', 'saint-john', 'sherman-monument', 'sugar-refinery', 'the-met', 'unisphere', 'washington-square-fountain', 'yankee-stadium',
	// San Francisco's (scripts/blender/san-francisco.py).
	'coit-tower', 'dragon-gate', 'ferry-building', 'grace-cathedral', 'palace-of-fine-arts', 'saints-peter-and-paul', 'salesforce-tower', 'sentinel-building', 'sf-city-hall', 'sutro-tower', 'transamerica-pyramid',
	// Paris's (scripts/blender/paris.py; the Eiffel Tower is drawn in icons.js).
	'grand-palais', 'invalides-dome', 'july-column', 'louvre-pyramid', 'luxor-obelisk', 'madeleine', 'notre-dame', 'opera-garnier', 'paris-pantheon', 'sacre-coeur', 'vendome-column',
	// Osaka's and Kyoto's (scripts/blender/osaka.py and kyoto.py).
	'abeno-harukas', 'chionin-gate', 'dotonbori-crab', 'fushimi-inari', 'ginkaku', 'heian-gate', 'heian-hall', 'heian-torii', 'hep-five-wheel', 'higashi-honganji', 'kaiyukan',
	'kinkaku', 'kiyomizu-gate', 'kiyomizu-pagoda', 'kiyomizu-stage', 'kyocera-dome', 'kyoto-station', 'kyoto-tower', 'minamiza', 'nanzenji-gate', 'nijo-gate', 'osaka-castle',
	'osaka-public-hall', 'sanjusangendo', 'shitennoji', 'sumiyoshi-bridge', 'tempozan-wheel', 'toji-pagoda', 'tsutenkaku', 'umeda-sky', 'yasaka-gate', 'yasaka-lion', 'yasaka-pagoda',
	'arc-du-carrousel', 'centre-pompidou', 'hotel-de-ville', 'institut-de-france', 'luxembourg', 'moulin-rouge', 'musee-dorsay', 'palais-de-chaillot', 'pont-alexandre-iii', 'saint-sulpice', 'sainte-chapelle', 'tour-montparnasse', 'tour-saint-jacques',
	// Tokyo's (scripts/blender/tokyo.py).
	'big-sight', 'budokan', 'cocoon-tower', 'diet', 'docomo-yoyogi', 'fuji-tv', 'hozomon', 'kabukiza', 'kaminarimon', 'kokugikan', 'sensoji', 'sensoji-pagoda', 'shibuya-109', 'super-dry-hall', 'tocho', 'tokyo-dome', 'tokyo-skytree', 'tokyo-station', 'tokyo-tower', 'wako', 'yoyogi-gym', 'zojoji-gate',
	// Mumbai's and Delhi's (scripts/blender/india.py).
	'akshardham', 'antilia', 'bmc-building', 'csmt', 'csmvs-museum', 'gateway-of-india', 'haji-ali', 'humayuns-tomb', 'india-gate', 'jama-masjid', 'lotus-temple', 'north-block',
	'parliament-house', 'qutub-minar', 'rajabai-tower', 'rashtrapati-bhavan', 'red-fort', 'south-block', 'taj-mahal-palace',
	// Miami's (scripts/blender/miami.py).
	'bayside-wheel', 'biltmore-hotel', 'breakwater-hotel', 'carlyle-hotel', 'colony-hotel', 'cruise-ship', 'fontainebleau', 'freedom-tower', 'kaseya-center', 'lifeguard-tower', 'lincoln-road-garage', 'loandepot-park', 'miami-courthouse', 'miami-tower', 'one-thousand-museum', 'perez-museum', 'villa-casuarina', 'vizcaya',
	// Chicago's (scripts/blender/chicago.py).
	'adler-planetarium', 'aon-center', 'aqua-tower', 'art-institute', 'board-of-trade', 'buckingham-fountain', 'carbide-building', 'chicago-theatre', 'chicago-water-tower', 'cloud-gate', 'field-museum', 'hancock-tower', 'harold-washington-library', 'lake-point-tower', 'marina-city', 'merchandise-mart', 'navy-pier-wheel', 'pritzker-pavilion', 'shedd-aquarium', 'soldier-field', 'tribune-tower', 'two-prudential', 'wabash-tower', 'wacker-333', 'willis-tower', 'wrigley-building', 'wrigley-field',
	// Las Vegas's (scripts/blender/las_vegas.py).
	'bellagio-fountains', 'bellagio-hotel', 'black-stadium', 'bronze-lion', 'caesars-augustus', 'caesars-octavius', 'caesars-tower', 'campanile', 'encore-tower', 'excalibur-castle', 'light-canopy', 'light-sphere', 'luxor-pyramid', 'mandalay-bay', 'neon-cowboy', 'new-york-hotel', 'paris-balloon', 'paris-hotel', 'pink-dome', 'strat-tower', 'strip-wheel', 'vegas-eiffel', 'welcome-sign', 'wynn-tower',
	// Los Angeles's (scripts/blender/los_angeles.py).
	'beverly-hills-city-hall', 'big-donut', 'blue-whale', 'capitol-records', 'car-museum', 'century-tower', 'chinese-theatre', 'cinema-dome', 'disney-hall', 'eastern-columbia', 'griffith-observatory', 'hollywood-sign', 'la-ballpark', 'la-city-hall', 'la-coliseum', 'la-union-station', 'library-tower', 'light-pylons', 'mirror-hotel', 'movie-museum', 'pier-gate', 'pier-wheel', 'royce-hall', 'sail-tower', 'street-lights', 'the-broad', 'theme-building', 'venice-sign', 'watts-towers', 'wiltern',
	// London's (scripts/blender/london.py and london_more.py).
	'eros', 'horse-guards', 'monument', 'natural-history-museum', 'st-pancras', 'tate-modern', 'wellington-arch',
	'albert-hall', 'battersea', 'big-ben', 'bt-tower', 'buckingham-palace', 'cheesegrater', 'gherkin', 'london-eye', 'marble-arch', 'tower-bridge', 'national-gallery', 'nelsons-column', 'parliament', 'royal-exchange', 'shard', 'st-martins', 'st-pauls', 'victoria-memorial', 'walkie-talkie', 'westminster-abbey', 'white-tower',
	// Washington's, Boston's, Seattle's and New Orleans's.
	...AMERICAN_ICONS,
	...NORTHERN_ICONS,
	// Sydney's (scripts/blender/sydney.py).
	'opera-house', 'queen-victoria-building', 'st-marys-cathedral', 'sydney-tower', 'sydney-town-hall',
	// Rome's (scripts/blender/rome.py).
	'arch-of-constantine', 'arch-of-severus', 'arch-of-titus', 'castel-sant-angelo', 'lateran', 'marcus-aurelius-column', 'pyramid-of-cestius', 'rome-pantheon', 'santa-maria-maggiore', 'st-peters', 'st-peters-square', 'trajans-column', 'trevi-fountain', 'vittoriano',
	// The rest of Europe's (scripts/blender/europe.py, europe_more.py, europe_south.py, europe_west.py, europe_bridges.py and europe_sights.py).
	'rialto', 'salute', 'ecole-militaire', 'palacio-real',
	'cologne-cathedral', 'frauenkirche', 'munich-rathaus', 'theatinerkirche', 'feldherrnhalle', 'old-peter', 'elbphilharmonie', 'hamburg-rathaus', 'st-michaelis', 'brussels-town-hall', 'brussels-cathedral', 'guild-houses', 'marmorkirken',
	'copenhagen-city-hall', 'rosenborg', 'christiansborg', 'stockholm-city-hall', 'stockholm-palace', 'scott-monument', 'balmoral', 'st-giles', 'edinburgh-castle', 'st-marys-krakow', 'cloth-hall', 'krakow-tower', 'wawel',
	'palace-of-culture', 'warsaw-castle', 'sigismund-column', 'clerigos', 'dom-luis-bridge', 'plaza-de-espana', 'seville-cathedral', 'torre-del-oro', 'setas', 'belem-tower', 'jeronimos', 'se-lisboa', 'castelo-sao-jorge', 'padrao', 'castello-sforzesco', 'galleria-milano', 'la-scala', 'neuschwanstein', 'mont-saint-michel', 'versailles', 'stonehenge', 'oia', 'aegean-windmill', 'dubrovnik', 'lovrijenac', 'bruges-belfry', 'bruges-our-lady', 'bruges-court', 'bruges-town-hall', 'salzburg-cathedral', 'salzburg-fortress', 'castel-nuovo', 'san-francesco-di-paola', 'palazzo-reale-naples', 'castel-dell-ovo', 'frauenkirche-dresden', 'semperoper', 'zwinger', 'hofkirche-dresden', 'helsinki-cathedral', 'uspenski-cathedral', 'oslo-opera', 'oslo-palace', 'oslo-city-hall', 'hallgrimskirkja', 'harpa', 'hemisferic', 'palau-arts', 'museu-ciencies', 'umbracle', 'agora', 'assut-or', 'serranos', 'radcliffe-camera', 'bridge-of-sighs-oxford', 'kings-chapel', 'kings-gate', 'royal-liver', 'cunard', 'port-of-liverpool', 'albert-dock', 'metropolitan-cathedral', 'liverpool-cathedral', 'st-georges-hall', 'windsor-round-tower', 'windsor-castle', 'windsor-lower-ward', 'chapel-bridge', 'spreuer-bridge', 'jesuit-church-lucerne', 'hofkirche-lucerne', 'arena-verona', 'ponte-scaligero', 'castelvecchio', 'ponte-pietra', 'torre-lamberti', 'sant-anastasia', 'verona-duomo', 'portoni-bra', 'due-torri', 'san-petronio', 'palazzo-accursio', 'palazzo-re-enzo', 'san-luca', 'nevsky-tallinn', 'raekoda', 'oleviste', 'viru-gate', 'kiek-in-de-kok', 'romer', 'ostzeile', 'nikolai-frankfurt', 'dom-frankfurt', 'paulskirche', 'alte-oper', 'eschenheimer-turm', 'rententurm', 'eiserner-steg', 'commerzbank-tower', 'messeturm', 'main-tower', 'monaco-palace', 'oceano-monaco', 'cathedral-monaco', 'pisa-cathedral', 'pisa-baptistery', 'st-basils', 'spasskaya-tower', 'gum', 'christ-the-saviour', 'historical-museum', 'kremlin-wall',
	'st-isaacs', 'saviour-on-blood', 'winter-palace', 'admiralty', 'kazan-cathedral', 'peter-and-paul', 'custom-house', 'four-courts', 'dublin-spire', 'dublin-gpo', 'beckett-bridge',
	'chain-bridge', 'elisabeth-bridge', 'liberty-bridge', 'magere-brug', 'oberbaum-bridge', 'ponte-vecchio', 'palazzo-vecchio', 'santa-croce', 'santa-maria-novella',
	'amsterdam-centraal', 'dam-palace', 'dancing-house', 'doges-palace', 'metropolis-madrid', 'monte-carlo-casino', 'riesenrad', 'san-marco', 'santa-justa-lift', 'siegessaeule', 'st-stephens-basilica', 'st-vitus', 'vienna-opera', 'wien-rathaus', 'schonbrunn', 'gloriette', 'upper-belvedere', 'matthias-church', 'fishermans-bastion',
	'arc-de-triomf', 'almudena', 'las-ventas', 'atocha', 'barcelona-cathedral', 'palau-nacional', 'quatre-columnes', 'font-magica', 'torre-veneciana', 'berlin-tv-tower', 'berliner-dom', 'franzosischer-dom', 'deutscher-dom', 'konzerthaus', 'charlottenburg', 'buda-castle', 'heroes-square', 'mucsarnok', 'szepmuveszeti', 'blackheads', 'freedom-monument', 'nativity-riga', 'st-peters-riga', 'riga-dom', 'antwerp-cathedral', 'antwerp-town-hall', 'grote-markt-antwerp', 'brabo', 'het-steen', 'antwerp-central', 'antwerp-train-shed', 'erasmus-bridge', 'cube-houses', 'blaaktoren', 'markthal', 'witte-huis', 'laurenskerk', 'euromast', 'hotel-new-york', 'de-hef', 'de-rotterdam', 'positano-church', 'positano-chiesa-nuova', 'torre-trasita', 'amalfi-cathedral', 'jet-deau', 'saint-pierre-geneva', 'brunswick-monument', 'phare-des-paquis', 'russian-church-geneva', 'grand-theatre-geneva', 'gravensteen', 'belfort-ghent', 'st-nicholas-ghent', 'st-bavo', 'torre-del-mangia', 'duomo-siena', 'sinwellturm', 'kaiserburg-nurnberg', 'duerer-haus', 'tiergaertnertor', 'heilig-geist-spital', 'kaiserstallung-nurnberg', 'weinstadel', 'frauenkirche-nurnberg', 'schoener-brunnen', 'st-lorenz', 'st-sebald', 'cathedral-kotor', 'sea-gate-kotor', 'clock-tower-kotor', 'st-nicholas-kotor', 'st-luke-kotor', 'remedy-kotor', 'rocks-perast', 'perast-tower', 'cathedral-matera', 'san-francesco-matera', 'idris-matera', 'caveoso-matera', 'tramontano-matera', 'great-meteoron', 'varlaam-meteora', 'roussanou-meteora', 'holy-trinity-meteora', 'st-stephen-meteora', 'spires-meteora', 'porta-nigra', 'trierer-dom', 'liebfrauenkirche-trier', 'konstantin-basilika', 'kurfuerstliches-palais', 'steipe', 'petrusbrunnen', 'hradek-krumlov', 'horni-hrad-krumlov', 'svaty-jost-krumlov', 'svaty-vit-krumlov', 'schloss-heidelberg', 'schloss-heidelberg-hof', 'alte-bruecke-heidelberg', 'heiliggeistkirche', 'karlstor', 'sveti-duje', 'peristil', 'prokurative', 'manarola', 'vernazza', 'santa-margherita-vernazza', 'bled-island', 'bled-castle', 'st-martin-bled', 'puente-alcantara', 'puente-san-martin-toledo', 'alcazar-toledo', 'catedral-toledo', 'puerta-bisagra', 'acueducto-segovia', 'acueducto-segovia-este', 'catedral-segovia', 'alcazar-segovia', 'san-esteban-segovia', 'san-martin-segovia', 'alcazaba', 'carlos-v', 'alhambra', 'place-massena', 'negresco', 'st-nicholas-nice', 'mole', 'palazzo-madama', 'gran-madre', 'superga', 'alexander-nevsky', 'strasbourg-cathedral', 'st-martin-colmar', 'koifhus', 'maison-pfister', 'christuskirche-hallstatt', 'maria-am-berg', 'boathouses-hallstatt', 'trinity-hallstatt', 'notre-dame-de-la-garde', 'la-major', 'fort-saint-jean', 'palais-longchamp', 'fourviere', 'tour-metallique', 'saint-jean-lyon', 'palais-justice-lyon', 'hotel-de-ville-lyon', 'louis-xiv-lyon', 'bartholdi-lyon', 'strasbourg-tower', 'barrage-vauban', 'marko-zagreb', 'hnk-zagreb', 'zagreb-cathedral', 'marian-column-zagreb', 'art-pavilion-zagreb', 'bundeshaus', 'zytglogge', 'bern-minster', 'bern-fountain', 'grossmunster', 'fraumunster', 'st-peter-zurich', 'opernhaus-zurich', 'zuraw-gdansk', 'gdansk-town-hall', 'artus-court', 'st-marys-gdansk', 'great-armoury', 'york-minster', 'cliffords-tower', 'bootham-bar', 'micklegate-bar', 'royal-crescent', 'bath-circus', 'bath-abbey', 'pulteney-bridge', 'carcassonne', 'chateau-comtal', 'saint-nazaire-carcassonne', 'stari-most', 'koski-mosque', 'palais-des-papes', 'notre-dame-des-doms', 'pont-saint-benezet', 'ploenlein', 'siebersturm', 'kobolzeller-tor', 'markusturm', 'rothenburg-rathaus', 'st-jakob', 'rodertor', 'weisser-turm', 'carmelite-dome', 'st-pauls-valletta', 'st-johns-valletta', 'roman-baths', 'vazov-theatre', 'parliament-bucharest', 'bolintin-biserica', 'bolintin-primaria', 'bolintin-castel', 'athenaeum', 'arcul-de-triumf', 'blue-mosque', 'suleymaniye', 'maidens-tower', 'ortakoy', 'brandenburg-gate', 'budapest-parliament', 'casa-batllo', 'casa-mila', 'charles-bridge-tower', 'columbus-monument', 'florence-baptistery', 'florence-duomo', 'galata-tower', 'giottos-campanile', 'hagia-sophia', 'karlskirche', 'milan-duomo', 'parthenon', 'erechtheion', 'propylaea', 'odeon', 'dionysus', 'prague-clock', 'puerta-de-alcala', 'cibeles', 'reichstag', 'rijksmuseum', 'rua-augusta-arch', 'sagrada-familia', 'san-marco-campanile', 'stephansdom', 'torre-glories', 'tyn-church', 'westerkerk',
	// Rio's, Toronto's, Mexico City's and Buenos Aires's (scripts/blender/rio.py, toronto.py, mexico.py, buenos-aires.py).
	'arcos-da-lapa', 'biblioteca-nacional', 'candelaria', 'catedral-rio', 'central-do-brasil', 'copacabana-palace', 'ilha-fiscal', 'mac-niteroi', 'maracana', 'museu-do-amanha', 'petrobras', 'posto', 'rio-star', 'sambadromo', 'sambadromo-praca', 'sambadromo-setor', 'sugarloaf-cable', 'theatro-municipal',
	'casa-loma', 'gooderham-building', 'ocad', 'old-city-hall', 'ontario-legislature', 'princes-gates', 'roy-thomson-hall', 'royal-ontario-museum', 'royal-york', 'st-james-cathedral', 'st-lawrence-market', 'toronto-arena', 'toronto-city-hall', 'toronto-stadium', 'union-station',
	'angel-independencia', 'bandera-zocalo', 'basilica-guadalupe', 'bellas-artes', 'caballito', 'castillo-chapultepec', 'catedral-mexico', 'diana-cazadora', 'estela-de-luz', 'monumento-revolucion', 'museo-soumaya', 'palacio-nacional', 'palacio-postal', 'torre-latinoamericana', 'torre-mayor', 'torre-reforma', 'torre-reforma-510',
	'aguas-corrientes', 'bombonera', 'cabildo', 'caminito', 'casa-rosada', 'catedral-buenos-aires', 'congreso', 'facultad-derecho', 'floralis-generica', 'kavanagh', 'obelisco', 'palacio-barolo', 'palacio-libertad', 'planetario', 'puente-de-la-mujer', 'teatro-colon', 'torre-monumental',
	// Cape Town's (scripts/blender/cape-town.py).
	'city-hall-cape-town', 'castle-of-good-hope', 'clock-tower-cape-town', 'zeitz-mocaa', 'green-point-lighthouse', 'cape-town-stadium', 'cape-wheel', 'parliament-cape-town', 'south-african-museum', 'groote-kerk', 'civic-centre-cape-town', 'portside-tower', 'mount-nelson', 'good-hope-centre', 'table-mountain-station', 'table-mountain-lower-station', 'rhodes-memorial',
	// Melbourne's (scripts/blender/melbourne.py).
	'flinders-street-station', 'st-pauls-melbourne', 'st-patricks-melbourne', 'royal-exhibition-building', 'parliament-melbourne', 'shrine-of-remembrance', 'mcg', 'state-library-victoria', 'melbourne-town-hall', 'ngv-international', 'federation-square', 'arts-centre-melbourne', 'hamer-hall', 'eureka-tower', 'australia-108', 'rialto-towers', 'southern-cross-station', 'luna-park-melbourne', 'palais-theatre', 'forum-melbourne', 'brighton-boxes',
	// São Paulo's (scripts/blender/sao-paulo.py).
	'masp', 'copan', 'catedral-da-se', 'estacao-da-luz', 'theatro-municipal-sp', 'altino-arantes', 'martinelli', 'mercado-municipal-sp', 'edificio-italia', 'museu-paulista', 'pinacoteca', 'auditorio-ibirapuera', 'oca', 'obelisco-ibirapuera', 'monumento-bandeiras', 'hotel-unique', 'ponte-estaiada', 'torii-liberdade',
	// Dubai's (scripts/blender/dubai.py).
	'ain-dubai', 'atlantis', 'burj-al-arab', 'burj-khalifa', 'cayan-tower', 'difc-gate', 'dubai-frame', 'dubai-opera', 'emirates-towers', 'jumeirah-mosque', 'marriott-marquis', 'museum-of-the-future', 'one-zaabeel',
	'bank-of-china', 'ifc2', 'icc', 'central-plaza', 'hk-convention-centre', 'the-center', 'jardine-house', 'hopewell-centre', 'lippo-centre', 'hsbc-building', 'old-supreme-court', 'hk-wheel', 'tst-clock-tower', 'hk-cultural-centre', 'hk-space-museum', 'peak-tower',
	'marina-bay-sands', 'artscience-museum', 'merlion', 'esplanade', 'singapore-flyer', 'supertree-grove', 'flower-dome', 'cloud-forest', 'fullerton-hotel', 'sg-national-gallery', 'raffles-hotel', 'sultan-mosque', 'buddha-tooth-temple', 'st-andrews-cathedral', 'old-hill-street',
	'lotte-world-tower', 'n-seoul-tower', '63-building', 'trade-tower', 'gwanghwamun', 'geunjeongjeon', 'sungnyemun', 'heunginjimun', 'ddp', 'seoul-library', 'seoul-city-hall', 'old-seoul-station', 'blue-house', 'jongno-tower', 'myeongdong-cathedral', 'national-assembly', 'king-sejong', 'admiral-yi',
	// Shanghai's (scripts/blender/shanghai.py).
	'shanghai-tower', 'swfc', 'jin-mao', 'oriental-pearl', 'bund-dome', 'bund-customs-house', 'bund-green-pyramid', 'yu-garden-bazaar', 'jingan-temple', 'longhua-pagoda', 'xujiahui-cathedral', 'shanghai-museum', 'tomorrow-square', 'great-world', 'exhibition-centre',
	// Beijing's (scripts/blender/beijing.py).
	'tiananmen', 'meridian-gate', 'hall-of-supreme-harmony', 'gate-of-divine-might', 'palace-corner-tower', 'palace-side-gate', 'palace-wall', 'palace-wall-short', 'zhengyangmen', 'zhengyangmen-arrow-tower', 'beijing-drum-tower', 'beijing-bell-tower', 'hall-of-prayer', 'white-dagoba', 'great-hall-of-the-people', 'national-museum-of-china', 'mausoleum-of-mao-zedong', 'peoples-heroes-monument', 'beijing-egg', 'cctv-headquarters', 'citic-tower', 'birds-nest', 'water-cube', 'galaxy-soho', 'beijing-railway-station',
	// Bangkok's (scripts/blender/bangkok.py).
	'wat-arun', 'chakri-maha-prasat', 'wat-phra-kaew', 'loha-prasat', 'phra-sumen-fort', 'giant-swing', 'golden-mount', 'marble-temple', 'wat-suthat', 'golden-buddha-temple', 'ananta-samakhom', 'democracy-monument', 'victory-monument', 'hua-lamphong-station', 'bangkok-chinatown-gate', 'mahanakhon', 'baiyoke-tower', 'state-tower',
	// Cairo's (scripts/blender/cairo.py).
	'cairo-tower', 'egyptian-museum', 'mogamma', 'abdeen-palace', 'ramses-station', 'maspero', 'cairo-foreign-ministry', 'baron-palace', 'mosque-of-muhammad-ali', 'mosque-of-sultan-hassan', 'al-rifai-mosque', 'al-azhar-mosque', 'al-hussein-mosque', 'mosque-of-ibn-tulun', 'al-hakim-mosque', 'bab-zuweila', 'mosque-of-al-nasir-muhammad', 'mosque-of-al-muayyad',
	// Kuala Lumpur's (scripts/blender/kuala-lumpur.py).
	'petronas-towers', 'merdeka-118', 'exchange-106', 'kl-tower', 'menara-maybank', 'menara-tabung-haji', 'menara-dayabumi', 'sultan-abdul-samad-building', 'merdeka-square-flagpole', 'masjid-jamek', 'kl-railway-station', 'ktm-headquarters', 'central-market-kl', 'masjid-negara', 'masjid-wilayah', 'muzium-negara', 'thean-hou-temple', 'istana-negara-kl', 'parliament-house-kl', 'batu-caves-murugan', 'petaling-street-canopy',
	// Jakarta's (scripts/blender/jakarta.py).
	'monas', 'istiqlal-mosque', 'jakarta-cathedral', 'selamat-datang-monument', 'istana-merdeka', 'fatahillah-museum', 'museum-seni-rupa', 'museum-bank-indonesia', 'jakarta-kota-station', 'gelora-bung-karno', 'jakarta-international-stadium', 'wisma-46', 'autograph-tower', 'museum-nasional', 'dpr-building', 'pancoran-statue', 'pemuda-statue', 'arjuna-wijaya-chariot', 'immanuel-church',
	// Manila's (scripts/blender/manila.py).
	'rizal-monument', 'fort-santiago-gate', 'manila-cathedral', 'san-agustin-church', 'quiapo-church', 'binondo-church', 'manila-city-hall', 'museum-fine-arts', 'museum-natural-history', 'museum-anthropology', 'manila-post-office', 'manila-hotel', 'cultural-center-philippines', 'mall-of-asia-globe', 'santo-tomas-main', 'san-sebastian-church', 'metropolitan-theater', 'manila-chinatown-arch',
];
const loading = {};

export async function loadLandmarks( city ) {

	// (No city yet: Vancouver's own, asked for while its map is still on the way.)
	const landmarks = [ ...city?.landmarks ?? [], ...city?.docks ?? [] ];
	const urls = ! city || landmarks.some( l => ! l.code ) || city.bridges?.some( b => ! b.code ) ? [ ...URLS ] : [];
	for ( const id of new Set( landmarks.filter( l => l.code && ! l.off ).flatMap( l => [ l.as ?? l.id, ...( l.parts ?? [] ).map( part => part[ 0 ] ) ] ) ) ) if ( ICONS.includes( id ) ) urls.push( `/cities/kit/icons/${ id }.glb` );
	if ( city?.bridges?.some( b => b.own === 'brooklyn' && b.towers.some( t => t >= b.part[ 0 ] && t < b.part[ 1 ] ) ) ) urls.push( '/cities/kit/icons/brooklyn-tower.glb' );
	if ( city?.bridges?.some( b => b.own === 'lions-gate' && b.part[ 0 ] < 1 ) ) urls.push( '/cities/kit/icons/lions-gate-lion.glb' );
	const lists = await Promise.all( urls.map( url => loading[ url ] ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( url ).then( gltf => gltf.scene.children.map( dress ), err => {

		console.warn( 'City Drive: no', url, err );
		delete loading[ url ];
		return [];

	} ) ) );
	return Object.fromEntries( lists.flat().map( node => [ node.name, node ] ) );

}

// The scene's turn (about y) that points a model's +x along a map direction (east, north).
const turnToward = ( east, north ) => Math.PI + Math.atan2( north, east );

export function buildLandmarks( city, models, { at } ) {

	const group = new Group();
	group.name = 'landmarks';
	for ( const landmark of [ ...city.landmarks ?? [], ...city.docks ?? [] ] ) if ( ! landmark.off ) {

		// (A famous one in a place built from the open map: its own file, or drawn in code, icons.js.)
		const model = models[ landmark.code ? landmark.as ?? landmark.id : landmark.id.replace( /-/g, '_' ) ];
		const copy = model?.clone() ?? ( landmark.ball || landmark.id === 'dock' ? new Group() : landmark.code ? buildIcon( landmark.as ?? landmark.id ) : null );
		if ( ! copy ) continue;
		const [ east, north ] = landmark.at;
		const heading = landmark.heading * Math.PI / 180;
		// The ground under it: the lowest round its middle (as buildings stand), never below the sea.
		const r = Math.min( landmark.size[ 1 ] / 2, 20 );
		// (One on a summit stands on the summit, its own footing going down the slope; a bridge, over the water itself, 0.)
		const own = ( x, z ) => at( east + x * Math.sin( heading ) + z * Math.cos( heading ), north + x * Math.cos( heading ) - z * Math.sin( heading ) );
		const y = landmark.deck ? 0 : landmark.afloat ? 0.5 : landmark.foot ? own( ...landmark.foot ) + 0.5 : landmark.summit ? at( east, north ) + ( landmark.summit === true ? 0.5 : landmark.summit ) : Math.max( 0, Math.min( ...[ [ 0, 0 ], [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].map( ( [ dx, dy ] ) => at( east + dx, north + dy ) ) ) );
		// Buildings sink half a metre (for slopes); small things stand on the sidewalk.
		copy.position.set( - east, y + ( landmark.size[ 0 ] < 5 ? 0.15 : - 0.5 ), north );
		copy.rotation.y = turnToward( Math.sin( heading ), Math.cos( heading ) );
		copy.name = landmark.id;
		group.add( copy );
		// (Others' models set down round it: a dock's cranes and ships.)
		for ( const [ id, x, z, turn, water ] of landmark.parts ?? [] ) {

			const part = models[ id ]?.clone(), way = heading + turn * Math.PI / 180;
			if ( ! part ) continue;
			part.position.set( - ( east + x * Math.sin( heading ) + z * Math.cos( heading ) ), water ?? Math.max( 0, own( x, z ) ), north + x * Math.cos( heading ) - z * Math.sin( heading ) );
			part.rotation.y = turnToward( Math.sin( way ), Math.cos( way ) );
			part.name = id;
			group.add( part );

		}

		// (A hall to drive through, and the people in it.)
		if ( isHall( landmark.id ) ) {

			openHall( copy, landmark.id );
			if ( hasCommuters( landmark.id ) ) group.add( commutersOn( landmark.id, { east, north, heading, floor: copy.position.y + hallLevel( landmark.id ) } ) );

		}

		// (A carousel in its house: the fairs' own, turning, on the house's floor.)
		if ( landmark.ride ) {

			const [ kind, seed, x = 0, z = 0, size = 1 ] = landmark.ride, ride = buildRide( { kind, e: 0, n: 0, turn: Math.PI / 2 - heading, seed }, 0 ), stand = new Group();
			stand.position.set( - ( east + x * Math.sin( heading ) + z * Math.cos( heading ) ), y + 0.15, north + x * Math.cos( heading ) - z * Math.sin( heading ) );
			stand.scale.setScalar( size );
			stand.add( ride );
			group.add( stand );

		}
		// (The people on its ice.)
		if ( landmark.skaters ) group.add( skatersOn( landmark.skaters, { east, north, heading, y } ) );
		if ( landmark.ball ) group.add( newYearsBall( { east, north, heading, y } ) );

	}

	for ( const bridge of city.bridges ?? [] ) group.add( bridge.stayed ? stayedBridge( bridge, { at } ) : bridge.own === 'golden-gate' ? goldenGate( bridge, { at } ) : bridge.own === 'lions-gate' ? lionsGate( bridge, models, { at } ) : bridge.own ? newYorkBridge( bridge, models, { at } ) : suspensionBridge( bridge, models, at ) );
	for ( const v of city.viaducts ?? [] ) group.add( viaduct( v, { at, half: city.size[ 0 ] / 2 } ) );
	if ( city.skyparks ) group.add( buildSkyParks( city.skyparks, { at, half: city.size[ 0 ] / 2 } ) );
	if ( city.fair ) group.add( buildFair( city, { at } ) );
	if ( city.cableways ) group.add( buildCableways( city.cableways ) );
	if ( city.inclines ) group.add( buildInclines( city.inclines.list ) );
	if ( city.drawbridges ) group.add( buildDrawbridges( city.drawbridges ) );
	// (A river city's: arches between piers, river-bridges.js. One mesh.)
	if ( city.spans?.length ) {

		const solid = new Solid();
		for ( const span of city.spans ) riverWorks( span, solid, city.region );
		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'river-bridges' );
		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh );

	}

	// (An old town's walls, city-walls.js.)
	if ( city.ramparts?.length ) {

		const solid = new Solid(), look = REGIONS[ city.region ]?.ramparts;
		for ( const wall of city.ramparts ) wallWorks( wall, solid, at, look );
		const mesh = solid.mesh( lay( Object.assign( new MeshLambertMaterial( { vertexColors: true } ), { name: 'rampart' } ) ), 'city-walls' );
		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh );

	}

	// (Central Park's little ones, park-bridges.js.)
	if ( city.parkbridges?.length ) {

		const solid = new Solid();
		for ( const span of city.parkbridges ) parkWorks( span, solid, at );
		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'park-bridges' );
		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh );

	}

	// (In place at once, not from the first frame drawn: a ride put down before it would be stood on
	// the raw model, thousands of units tall over the middle of the map.)
	group.updateMatrixWorld( true );
	return group;

}

function suspensionBridge( bridge, models, at ) {

	// (A bridge found on the open map, in its own paint.)
	const group = new Group();
	group.name = bridge.id;
	const [ e0, n0, e1, n1 ] = bridge.line;
	const length = Math.hypot( e1 - e0, n1 - n0 );
	const dir = [ ( e1 - e0 ) / length, ( n1 - n0 ) / length ];
	const across = [ - dir[ 1 ], dir[ 0 ] ];
	const deck = d => {

		const i = Math.min( Math.max( d / 10, 0 ), bridge.deck.length - 1.001 );
		const k = Math.floor( i ), f = i - k;
		return bridge.deck[ k ][ 1 ] * ( 1 - f ) + bridge.deck[ k + 1 ][ 1 ] * f;

	};

	// (east, north) at a distance along and a distance across (to the left).
	const spot = ( d, side ) => [ e0 + dir[ 0 ] * d + across[ 0 ] * side, n0 + dir[ 1 ] * d + across[ 1 ] * side ];
	const scene = ( d, side, y ) => {

		const [ e, n ] = spot( d, side );
		return new Vector3( - e, y, n );

	};

	const [ t0, t1 ] = bridge.towers;
	const top = bridge.tower_top;
	const paint = new MeshStandardMaterial( { color: bridge.colour ?? 0x8f9a9e, roughness: 0.6, metalness: 0.25, side: DoubleSide } );
	const wide = bridge.wide ?? 8.5;
	for ( const d of bridge.towers ) {

		// Two legs a little outside the deck, from below the water to the top, tapering, joined by
		// portal beams above the deck and one under it.
		const [ e, n ] = spot( d, 0 ), foot = Math.min( Math.max( 0, at( e, n ) ) - 4, deck( d ) - 30 );
		const legs = [], beams = [];
		for ( const side of [ - wide - 2, wide + 2 ] ) legs.push( [ scene( d, side, foot ), scene( d, side * 0.93, top ) ] );
		group.add( new Mesh( rods( legs, 2.6 ), paint ) );
		for ( const y of [ deck( d ) - 4, deck( d ) + ( top - deck( d ) ) * 0.45, deck( d ) + ( top - deck( d ) ) * 0.72, top - 4 ] ) beams.push( [ scene( d, - wide - 2, y ), scene( d, wide + 2, y ) ] );
		group.add( new Mesh( panels( beams.map( ( [ p, q ] ) => [ p.setY( p.y + 2 ), q.setY( q.y + 2 ) ] ), 4 ), paint ) );

	}

	// The main cables: from an anchorage at each end of the suspended part, up over the towers' tops
	// and sagging between them, a cable each side.
	// (The side spans are as long as each other: the suspended part ends as far past the second
	// tower as the first is from the start.)
	const end = Math.min( t1 + t0, length );
	const sag = ( d ) => {

		if ( d <= t0 ) return deck( 0 ) + 3 + ( top - deck( 0 ) - 3 ) * ( d / t0 ) ** 1.6;
		if ( d >= t1 ) return deck( end ) + 3 + ( top - deck( end ) - 3 ) * ( ( end - d ) / ( end - t1 ) ) ** 1.6;
		const m = ( t0 + t1 ) / 2, half = ( t1 - t0 ) / 2;
		const low = deck( m ) + 2.5;
		return low + ( top - low ) * ( ( d - m ) / half ) ** 2;

	};

	const hangers = [];
	for ( const side of [ - wide, wide ] ) {

		const points = [];
		for ( let d = 0; d <= end; d += 6 ) points.push( scene( d, side, sag( d ) ) );
		group.add( new Mesh( new TubeGeometry( new CatmullRomCurve3( points ), points.length * 2, 0.6, 6 ), paint ) );
		for ( let d = 10; d < end - 5; d += 10 ) {

			if ( Math.abs( d - t0 ) < 6 || Math.abs( d - t1 ) < 6 ) continue;
			hangers.push( [ scene( d, side, sag( d ) ), scene( d, side, deck( d ) ) ] );

		}

	}

	group.add( new Mesh( rods( hangers, 0.12 ), paint ) );
	// The stiffening girders along each side of the suspended deck, 3 m deep.
	const girders = [];
	for ( const side of [ - wide + 1, wide - 1 ] ) {

		for ( let d = 0; d < end; d += 10 ) girders.push( [ scene( d, side, deck( d ) - 0.2 ), scene( d + 10, side, deck( d + 10 ) - 0.2 ) ] );

	}

	group.add( new Mesh( panels( girders, 6 ), paint ) );
	return group;

}

// Thin square rods between pairs of points, as one geometry.
function rods( pairs, r ) {

	const position = [];
	const side = new Vector3( r, 0, 0 ), side2 = new Vector3( 0, 0, r );
	for ( const [ a, b ] of pairs ) {

		for ( const s of [ side, side2 ] ) {

			const q = [ a.clone().add( s ), a.clone().sub( s ), b.clone().sub( s ), b.clone().add( s ) ];
			position.push( ...q[ 0 ].toArray(), ...q[ 1 ].toArray(), ...q[ 2 ].toArray(), ...q[ 0 ].toArray(), ...q[ 2 ].toArray(), ...q[ 3 ].toArray() );

		}

	}

	return geometryOf( position );

}

// Vertical panels hanging `depth` m under the line between pairs of points, as one geometry.
function panels( pairs, depth ) {

	const position = [];
	for ( const [ a, b ] of pairs ) {

		const a2 = a.clone(), b2 = b.clone();
		a2.y -= depth; b2.y -= depth;
		position.push( ...a.toArray(), ...b.toArray(), ...b2.toArray(), ...a.toArray(), ...b2.toArray(), ...a2.toArray() );

	}

	return geometryOf( position );

}

function geometryOf( position ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.computeVertexNormals();
	return geometry;

}
