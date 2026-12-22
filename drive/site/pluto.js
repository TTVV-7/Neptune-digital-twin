// Pluto's own pages (worlddrive.app/pluto/<slug>/, built by build.js): one for each of Pluto's start
// spots on the globe's panel (PLUTO_SPOTS in src/drive-app/pluto-places.js, by `spot`), and the words
// Pluto's page (/pluto/) and each of them share. As for the other worlds' (moon.js, mars.js, ...,
// phobos.js), each says what the place is, in a few true sentences, and what there is to do there in
// the game, with a title and description of its own. Facts are kept to what's well sourced (NASA's,
// the New Horizons team's, the USGS's, the IAU's gazetteer); where sources differ on a size, the
// gazetteer's is given.
//
// They're honest about the game too: World Drive's Pluto has the real Pluto's heights and pictures
// from New Horizons (the USGS's maps, 300 m apart, averaged to a grid about 2.6 km apart), but it saw
// only one side well and the far south not at all, so the ground there is smoothed over, and
// everything smaller than the grid is made up. The heights and distances the pages give for the game
// were measured in drive/public/pluto/height.bin, not taken from papers: over a 1,188.3 km sphere.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const PLUTO_PAGES = [
	{
		slug: 'sputnik-planitia',
		spot: 'pluto-sputnik-planitia',
		name: 'Sputnik Planitia',
		region: 'The heart\'s plain of nitrogen ice',
		title: 'Drive Sputnik Planitia, Pluto\'s Heart of Ice, in 3D',
		description: 'Drive Sputnik Planitia, the plain of nitrogen ice in Pluto\'s bright heart, about 1,000 km across, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Sputnik Planitia is a great plain of nitrogen ice about 1,000 km across, the left half of the bright "heart" New Horizons saw on Pluto as it flew past in July 2015.',
			'No craters have been found on it: its ice slowly churns in cells tens of kilometres across, so its face is young. It lies in a basin a few kilometres deep, ringed by mountains of water ice.',
			'It\'s named after Sputnik 1, the first spacecraft to go round the Earth.',
		],
		todo: [
			'Drop in on the ice, about 1.2 km under Pluto\'s mean radius in World Drive.',
			'Fly about 380 km south-west to Hillary Montes, the mountains of ice on its edge.',
			'Fly south to Tenzing Montes and Wright Mons, the mountain with a pit in its top.',
		],
		game: 'In World Drive Sputnik Planitia is the deep, smooth basin it is in New Horizons\'s heights; its cells are too low to show in them, and the small craters made up for driving are there too, though the real plain has none.',
	},
	{
		slug: 'tombaugh-regio',
		spot: 'pluto-tombaugh-regio',
		name: 'Tombaugh Regio',
		called: 'Tombaugh Regio, Pluto\'s heart',
		region: 'Pluto\'s bright heart · 2,300 km across',
		title: 'Drive Tombaugh Regio, the Heart of Pluto, in 3D',
		description: 'Drive Tombaugh Regio, Pluto\'s bright heart, about 2,300 km across, named after Clyde Tombaugh who discovered Pluto, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Tombaugh Regio is Pluto\'s bright "heart", about 2,300 km across: the first thing everyone noticed as New Horizons came in in July 2015.',
			'Its left half is Sputnik Planitia\'s smooth nitrogen ice; its right half is brighter, frost-covered uplands.',
			'It\'s named after Clyde Tombaugh, the American astronomer who discovered Pluto at Lowell Observatory in 1930.',
		],
		todo: [
			'Drop in in the middle of the heart, about 1.2 km under Pluto\'s mean radius in World Drive.',
			'Fly about 260 km north-west across Sputnik Planitia.',
			'Fly about 170 km to the point opposite Charon, where Charon never rises.',
		],
		game: 'In World Drive the heart is bright cream, coloured after New Horizons\'s colour pictures, over New Horizons\'s heights.',
	},
	{
		slug: 'wright-mons',
		spot: 'pluto-wright-mons',
		name: 'Wright Mons',
		region: 'A mountain with a deep pit in its top',
		title: 'Drive Wright Mons, the Ice Volcano on Pluto, in 3D',
		description: 'Drive Wright Mons on Pluto, a mountain about 150 km across with a deep pit in its top that may be a volcano of ice, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Wright Mons is a broad mountain about 150 km across, south of Sputnik Planitia, with a deep pit in its top.',
			'It may be a volcano of ice: a cryovolcano, which erupted icy slush rather than molten rock. Few craters mark it, so it may be young.',
			'It\'s named after Orville and Wilbur Wright, the brothers who first flew a powered aeroplane.',
		],
		todo: [
			'Drop in at its pit, about 1.6 km under Pluto\'s mean radius in World Drive, and drive up its sides: within 100 km the ground climbs over 3 km.',
			'Drive about 120 km to Coleman Mons, a lone mountain to the south-west.',
			'Fly about 140 km north to Tenzing Montes.',
		],
		game: 'In World Drive Wright Mons is the ring of high ground round its pit in New Horizons\'s heights, which saw it in low light from far off, so it\'s softer than the real one.',
	},
	{
		slug: 'tenzing-montes',
		spot: 'pluto-tenzing-montes',
		name: 'Tenzing Montes',
		region: 'Mountains of water ice',
		title: 'Drive Tenzing Montes, Pluto\'s Mountains of Ice, in 3D',
		description: 'Drive Tenzing Montes on Pluto, some of its highest mountains, made of water ice, on the edge of its heart, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Tenzing Montes are some of Pluto\'s highest mountains, on the south-west edge of Sputnik Planitia.',
			'They\'re made of water ice, which in Pluto\'s cold, about -230 °C, is as hard as rock: soft nitrogen ice couldn\'t stand so tall.',
			'They\'re named after Tenzing Norgay, the Sherpa mountaineer who with Edmund Hillary first climbed Everest in 1953.',
		],
		todo: [
			'Drop in among them and climb: within 60 km the ground rises over 4 km in World Drive.',
			'Drive about 140 km south to Wright Mons.',
			'Fly north over Sputnik Planitia\'s ice.',
		],
		game: 'In World Drive their peaks are New Horizons\'s heights averaged into a grid about 2.6 km apart, so they\'re a little lower and rounder than the real ones.',
	},
	{
		slug: 'hillary-montes',
		spot: 'pluto-hillary-montes',
		name: 'Hillary Montes',
		region: 'Mountains of ice on the heart\'s edge',
		title: 'Drive Hillary Montes on the Edge of Pluto\'s Heart, in 3D',
		description: 'Drive Hillary Montes on Pluto, mountains of water ice on the edge of Sputnik Planitia, the heart\'s ice plain, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Hillary Montes are mountains of water ice on the south-west edge of Sputnik Planitia, the ice plain in Pluto\'s heart.',
			'They\'re named after Edmund Hillary, the New Zealand mountaineer who with Tenzing Norgay first climbed Everest.',
		],
		todo: [
			'Drop in among them, about 600 m under Pluto\'s mean radius in World Drive.',
			'Drive about 230 km east to the point opposite Charon, out on the ice.',
			'Fly about 300 km to Tombaugh Regio\'s middle.',
		],
		game: 'In World Drive they\'re New Horizons\'s heights, the blocks of ice between them made up.',
	},
	{
		slug: 'al-idrisi-montes',
		spot: 'pluto-al-idrisi-montes',
		name: 'Al-Idrisi Montes',
		region: 'Jumbled blocks of ice',
		title: 'Drive Al-Idrisi Montes on Pluto, Jumbled Blocks of Ice, in 3D',
		description: 'Drive Al-Idrisi Montes on Pluto, huge blocks of water ice jumbled together on the edge of Sputnik Planitia, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Al-Idrisi Montes are huge blocks of water ice, kilometres across, jumbled together on the north-west edge of Sputnik Planitia, as if they had broken off and floated on its nitrogen ice.',
			'They\'re named after al-Idrisi, the Arab mapmaker and geographer of the 1100s.',
		],
		todo: [
			'Drop in on them, about 600 m over Pluto\'s mean radius in World Drive.',
			'Drive about 90 km to Alcyonia Lacus, a frozen lake of nitrogen.',
			'Fly about 340 km north to Burney, the big old crater.',
		],
		game: 'In World Drive they\'re a rough rise in New Horizons\'s heights; the single blocks are smaller than its grid.',
	},
	{
		slug: 'tartarus-dorsa',
		spot: 'pluto-tartarus-dorsa',
		name: 'Tartarus Dorsa',
		region: 'Ridges of bladed methane ice',
		title: 'Drive Tartarus Dorsa, Pluto\'s Bladed Ridges, in 3D',
		description: 'Drive Tartarus Dorsa on Pluto, high ridges of methane ice standing in blades up to about 500 m tall, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Tartarus Dorsa are ridges east of Pluto\'s heart covered in blades of methane ice, up to about 500 m tall and a few kilometres apart, like a forest of skyscrapers.',
			'It\'s some of the highest ground on Pluto, and the blades may have grown as methane froze out of Pluto\'s air and wore away again.',
			'It\'s named after Tartarus, the deepest, darkest pit of the underworld in Greek myth.',
		],
		todo: [
			'Drop in on the ridges, about 1.6 km over Pluto\'s mean radius in World Drive, some of the highest ground in it.',
			'Fly about 320 km north to Sleipnir Fossa, a long trough.',
		],
		game: 'In World Drive the ridges are New Horizons\'s heights, which saw them from far off; the blades are too close together to show in its grid.',
	},
	{
		slug: 'belton-regio',
		spot: 'pluto-belton-regio',
		name: 'Belton Regio',
		called: 'Belton Regio, "the whale"',
		region: 'The long dark "whale", once called Cthulhu',
		title: 'Drive Belton Regio, Pluto\'s Dark "Whale", in 3D',
		description: 'Drive Belton Regio on Pluto, the long dark red band along its equator first called Cthulhu, or the whale, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Belton Regio is the dark band some 3,000 km long along Pluto\'s equator, west of its heart. The New Horizons team first called it Cthulhu, and from afar it looked like a whale.',
			'Its dark red comes from tholins: stuff made when sunlight works on the methane and nitrogen of Pluto\'s air, which settles out over its ground.',
			'It\'s named after Michael Belton, who chaired the first plan for a mission to Pluto.',
		],
		todo: [
			'Drop in on the dark ground, about 400 m over Pluto\'s mean radius in World Drive.',
			'Fly about 350 km to Oort, a 120 km crater in it.',
		],
		game: 'In World Drive its dark red is the New Horizons mosaic coloured after its colour pictures; it\'s old ground, so the made-up craters suit it.',
	},
	{
		slug: 'burney',
		spot: 'pluto-burney',
		name: 'Burney',
		called: 'Burney crater',
		region: 'A 300 km crater',
		title: 'Drive Burney Crater on Pluto, Named by a Schoolgirl, in 3D',
		description: 'Drive Burney, a crater about 300 km across on Pluto, named after Venetia Burney, who named Pluto as a girl in 1930, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Burney is a worn old crater about 300 km across in Pluto\'s north.',
			'It\'s named after Venetia Burney, the English schoolgirl who suggested the name Pluto in 1930, after the Roman god of the underworld.',
		],
		todo: [
			'Drop in on its floor, about 1.7 km under Pluto\'s mean radius in World Drive.',
			'Fly about 300 km to Hunahpu Valles, valleys to the east.',
			'Fly about 340 km south to Alcyonia Lacus.',
		],
		game: 'In World Drive Burney is the wide, shallow bowl it is in New Horizons\'s heights.',
	},
	{
		slug: 'virgil-fossae',
		spot: 'pluto-virgil-fossae',
		name: 'Virgil Fossae',
		region: 'Long troughs west of the heart',
		title: 'Drive Virgil Fossae, Pluto\'s Long Troughs, in 3D',
		description: 'Drive Virgil Fossae on Pluto, troughs and faults some 700 km long west of its heart, from NASA New Horizons\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Virgil Fossae are troughs and faults running some 700 km across Pluto\'s ground west of its heart, where the crust has pulled apart.',
			'They\'re named after Virgil, Dante\'s guide through hell in the Divine Comedy.',
		],
		todo: [
			'Drop in by the troughs, about 650 m over Pluto\'s mean radius in World Drive.',
			'Fly about 280 km to Edgeworth, a 150 km crater.',
		],
		game: 'In World Drive the troughs are New Horizons\'s heights; the narrowest are softened in its grid.',
	},
	{
		slug: 'lowell-regio',
		spot: 'pluto-lowell-regio',
		name: 'Lowell Regio',
		region: 'Pluto\'s north polar region',
		title: 'Drive Lowell Regio, the North Pole of Pluto, in 3D',
		description: 'Drive Lowell Regio, Pluto\'s north polar region, named after Percival Lowell, who hunted for a planet past Neptune, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Lowell Regio is Pluto\'s north polar region, about 1,200 km across, in summer daylight when New Horizons flew past.',
			'It\'s named after Percival Lowell, who searched for a planet beyond Neptune from 1906 to 1916: Pluto was found at his observatory in 1930, after his death.',
		],
		todo: [
			'Drop in on it, about 700 m under Pluto\'s mean radius in World Drive.',
			'Drive about 80 km to the north pole.',
		],
		game: 'In World Drive the north is in New Horizons\'s maps; it saw it in sunlight, when the south was in winter\'s night.',
	},
	{
		slug: 'sub-charon',
		spot: 'pluto-sub-charon',
		name: 'Under Charon',
		called: 'the point under Charon',
		region: 'Charon overhead, for good',
		title: 'Drive Under Charon on Pluto, with Charon in the Sky, in 3D',
		description: 'Drive the point on Pluto straight under Charon, its biggest moon, hanging overhead 3.5° across and never moving, from NASA New Horizons\'s maps, in 3D. With the Pass.',
		about: [
			'Pluto and Charon always keep the same faces to each other, turning together once every 6.4 days. This point is in the middle of the face Pluto turns to Charon: Charon is straight overhead, and never moves from there.',
			'Charon is about 19,600 km from Pluto\'s middle and about 1,200 km across, so it looks about 3.5° across: seven times as wide as the full Moon from the Earth.',
		],
		todo: [
			'Drop in and look up: Charon hangs overhead, as big as it looks from Pluto.',
			'Fly about 970 km north-west to Simonelli, a 290 km crater.',
		],
		game: 'In World Drive Charon hangs where it really is in Pluto\'s sky, as wide as it really looks, showing the face it turns to Pluto. New Horizons saw this side of Pluto from far off, so the ground here is softer than round the heart.',
	},
];

// What every Pluto page says about how World Drive's Pluto is made, and what's made up.
export const PLUTO_MADE = [
	'World Drive\'s Pluto is built from NASA\'s New Horizons, which flew past it in July 2015: its heights are the stereo model made from its cameras, 300 m apart, averaged into a grid about 2.6 km apart, so its plains, mountains and craters are where they are. Its colours are New Horizons\'s mosaic of it, coloured after its colour pictures: cream nitrogen ice, red-brown dark ground.',
	'New Horizons saw one side of Pluto well (the heart\'s), the rest from farther off, and the far south not at all, as it was in winter\'s night: there the ground is smoothed over from round it.',
	'Everything smaller than the grid is made up: the small craters, the frost and the rocks, the same on every visit.',
];

// Driving there, as a list on each Pluto page and Pluto's own page.
export const PLUTO_DRIVING = [
	'<b>Low gravity.</b> Pluto\'s pull is about 0.62 m/s², a sixteenth of the Earth\'s, less than half the Moon\'s: a rise in the ice throws you high, and a jump lasts many seconds.',
	'<b>Slippery ice.</b> Pluto\'s ground is nitrogen and methane ice, the slipperiest in the game: the tail swings out on a long hold.',
	'<b>Charon in the sky.</b> On the side that faces Charon, Charon hangs still in the sky, about 3.5° across at the point under it; on the side with the heart it never rises. The Sun is a dazzling star, 34 times as far off as from the Earth.',
	'<b>The Supporter Pass.</b> Pluto is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Pluto, in Pluto\'s own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Pluto's pages say (build.js).
export const PLUTO_SITE = {
	pages: PLUTO_PAGES,
	made: PLUTO_MADE,
	driving: PLUTO_DRIVING,
	// Where its maps are from (build.js's "The real Pluto, from ..." heading).
	from: 'NASA New Horizons\'s maps',
	// Its page, /pluto/.
	title: 'Pluto Driving Game: Drive Pluto\'s Heart of Ice in 3D',
	description: 'A driving game on Pluto: drive its icy heart, Sputnik Planitia, its mountains of ice and its bladed ridges in 3D from NASA New Horizons\'s maps, with Charon in the sky.',
	social: 'Drive on Pluto in 3D, from New Horizons\'s Maps',
	cardAlt: 'Pluto in World Drive, its bright heart and Charon in its sky: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Pluto, the dwarf planet past Neptune: pick anywhere on it, drop in and drive, from its bright heart of nitrogen ice to its mountains of water ice and its bladed ridges, with Charon hanging in the sky on the side that faces it. Its ground is where the real ground is, from NASA\'s New Horizons, which flew past in 2015.',
	// Said of the first of its places, which its Drive on Pluto pins.
	first: 'its heart of ice',
	data: 'It\'s the whole of Pluto, made in your browser from about 9 MB of data, so it needs no map service: the globe\'s search knows Pluto\'s plains, mountains and craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars and the rest',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/charon/">Charon</a>, <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/phobos/">Phobos</a>, <a href="/vesta/">Vesta</a> and <a href="/ceres/">Ceres</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a plain, a mountain or a crater by name',
	tagline: 'Its heart of ice, mountains of ice and Charon in the sky',
	gravity: 'A sixteenth of the Earth\'s gravity',
	others: 'And to Pluto, the dwarf planet past Neptune, from NASA New Horizons\'s maps, with Charon hanging in its sky. <a href="/pluto/">Drive on Pluto</a>: its heart of nitrogen ice, its mountains of ice and its bladed ridges.',
	credit: 'World Drive is a free arcade driving game. Its Pluto is made from the stereo model and the mosaic made from NASA\'s New Horizons (NASA/JHUAPL/SwRI), as the USGS\'s <a href="https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_dem_300m">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA, JHUAPL, SwRI or the USGS.',
};
