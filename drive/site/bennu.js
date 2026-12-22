// Bennu's own pages (worlddrive.app/bennu/<slug>/, built by build.js): one for each of its start
// spots on the globe's panel (BENNU_SPOTS in src/drive-app/bennu-places.js, by `spot`), and the words
// Bennu's page (/bennu/) and each of them share. As for the other worlds' (moon.js, ..., enceladus.js),
// each says what the place is, in a few true sentences, and what there is to do there in the game,
// with a title and description of its own. Facts are kept to what's well sourced (NASA's, the
// OSIRIS-REx team's at the University of Arizona, the USGS's, the IAU's gazetteer); where sources
// differ on a size, the gazetteer's is given.
//
// They're honest about the game too: World Drive's Bennu has the real Bennu's shape from OSIRIS-REx
// (the USGS's global model, under a metre apart, averaged to about half a metre) and its global
// mosaic, so its big boulders and craters are where they are, but the stones smaller than that are
// made up; and it's driven in the Moon's gravity, not its own, which is far too weak to drive in (it
// says so). The heights and distances the pages give for the game were measured in
// drive/public/bennu/height.bin, not taken from papers: over the game's 254 × 236 m spheroid
// (worlds.js's `level`), as the Discoveries' cards give them.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const BENNU_PAGES = [
	{
		slug: 'hokioi',
		spot: 'bennu-hokioi',
		name: 'Hokioi',
		called: 'Hokioi crater, where OSIRIS-REx took its sample',
		region: 'Where OSIRIS-REx took its sample, in 2020',
		title: 'Drive Hokioi on Bennu, Where OSIRIS-REx Took Its Sample, in 3D',
		description: 'Drive Hokioi, the crater on the asteroid Bennu where NASA\'s OSIRIS-REx touched down in 2020 to take the sample it brought home, from its own maps, in 3D. With the Pass.',
		about: [
			'Hokioi is a crater high in Bennu\'s northern hemisphere. Inside it is Nightingale, the patch of fine rubble NASA\'s OSIRIS-REx chose for its sample.',
			'On 20 October 2020 the spacecraft came down on Nightingale for a few seconds, fired a burst of nitrogen into the ground and caught what flew up. Its arm met so little resistance that it sank in, as if into a ball pit: had it not fired its thrusters to back away, it would have kept sinking.',
			'The sample, about 120 grams of rock and dust, landed in the Utah desert in a capsule on 24 September 2023.',
			'It\'s named after the Hokioi, a great bird of Māori legend.',
		],
		todo: [
			'Drop in in the crater, about 22 m under the game\'s reference spheroid: one of the lowest places on Bennu.',
			'Drive about 150 m north to the north pole.',
			'Drive about 180 m south-west to the boulder Gullinkambi Saxum.',
		],
		game: 'In World Drive Hokioi is the hollow it is in OSIRIS-REx\'s shape model; there\'s no spacecraft in it, and the stones smaller than about half a metre are made up.',
	},
	{
		slug: 'roc-saxum',
		spot: 'bennu-roc-saxum',
		name: 'Roc Saxum',
		region: 'Bennu\'s biggest boulder · 96 m',
		title: 'Drive Roc Saxum, the Biggest Boulder on Bennu, in 3D',
		description: 'Drive Roc Saxum, the biggest boulder on the asteroid Bennu, nearly a hundred metres across, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Roc Saxum is the biggest boulder on Bennu, about 96 m across by the gazetteer, on an asteroid only about half a kilometre wide. It sits in the southern hemisphere, and could be seen from far off as OSIRIS-REx came in.',
			'Bennu is a rubble pile: a heap of boulders and gravel held together by its own faint pull, left over from a bigger body broken apart long ago. Boulders like Roc may be older than Bennu itself.',
			'It\'s named after the roc, the giant bird of the Arabian Nights.',
		],
		todo: [
			'Drop in on it, about 13 m over the game\'s reference spheroid.',
			'Drive about 75 m east to Huginn Saxum.',
			'Drive about 85 m west to Simurgh Saxum, where Bennu\'s longitudes start.',
		],
		game: 'In World Drive Roc Saxum is the rise it is in OSIRIS-REx\'s shape model; its cracks and the stones on it smaller than about half a metre are made up.',
	},
	{
		slug: 'benben-saxum',
		spot: 'bennu-benben-saxum',
		name: 'Benben Saxum',
		region: 'The tallest boulder',
		title: 'Drive Benben Saxum, Bennu\'s Tallest Boulder, in 3D',
		description: 'Drive Benben Saxum, the boulder that stands highest above the ground on the asteroid Bennu, in its southern hemisphere, from NASA OSIRIS-REx\'s maps, in 3D. With the Pass.',
		about: [
			'Benben Saxum stands higher above the ground round it than any other boulder on Bennu: it was one of the first things OSIRIS-REx\'s cameras made out on approach, sticking up from the southern hemisphere.',
			'It\'s named after the benben, the mound in Egyptian myth on which the Bennu bird first alighted.',
		],
		todo: [
			'Drop in on it, about 8 m over the game\'s reference spheroid.',
			'Drive about 190 m south to the south pole.',
			'Drive about 210 m north-west to the crater Alicanto, on the equator.',
		],
		game: 'In World Drive Benben Saxum is in OSIRIS-REx\'s shape model, averaged to about half a metre, so its sharpest edges are rounded off.',
	},
	{
		slug: 'simurgh-saxum',
		spot: 'bennu-simurgh-saxum',
		name: 'Simurgh Saxum',
		region: 'The boulder Bennu\'s maps start from',
		title: 'Drive Simurgh Saxum, Bennu\'s Prime Meridian, in 3D',
		description: 'Drive Simurgh Saxum, the boulder on the asteroid Bennu its longitudes are counted from, as Greenwich is on the Earth, from NASA OSIRIS-REx\'s maps. With the Pass.',
		about: [
			'Simurgh Saxum is a boulder in Bennu\'s southern hemisphere that its prime meridian runs through: Bennu\'s longitudes are counted from it, as the Earth\'s are from Greenwich.',
			'It\'s named after the Simurgh, the great bird of Persian legend.',
		],
		todo: [
			'Drop in by it, about 8 m over the game\'s reference spheroid.',
			'Drive about 85 m east to Roc Saxum, the biggest boulder.',
			'Drive about 160 m south-west to the crater Bralgah.',
		],
		game: 'In World Drive Simurgh Saxum is where it is in OSIRIS-REx\'s shape model and mosaic, at 0° of longitude.',
	},
	{
		slug: 'minokawa',
		spot: 'bennu-minokawa',
		name: 'Minokawa',
		region: 'Bennu\'s biggest crater · 181 m',
		title: 'Drive Minokawa, the Biggest Crater on Bennu, in 3D',
		description: 'Drive Minokawa, the biggest crater on the asteroid Bennu, 181 m across on a world half a kilometre wide, from NASA OSIRIS-REx\'s maps. With the Supporter Pass.',
		about: [
			'Minokawa is the biggest crater on Bennu, about 181 m across by the gazetteer: over a third of the way across the asteroid. Its rim is low and worn, and it\'s full of boulders, as all of Bennu is.',
			'It\'s named after the Minokawa, a giant bird of Philippine myth said to swallow the Moon.',
		],
		todo: [
			'Drop in in it, close to the equator.',
			'Drive about 130 m south to Tlanuwa Regio, a field of big dark boulders.',
			'Drive about 260 m south-east to the crater Bralgah.',
		],
		game: 'In World Drive Minokawa is the bowl it is in OSIRIS-REx\'s shape model; the stones smaller than about half a metre are made up.',
	},
	{
		slug: 'tlanuwa-regio',
		spot: 'bennu-tlanuwa-regio',
		name: 'Tlanuwa Regio',
		region: 'A field of big dark boulders',
		title: 'Drive Tlanuwa Regio, Bennu\'s Field of Dark Boulders, in 3D',
		description: 'Drive Tlanuwa Regio, a field of big dark boulders in the asteroid Bennu\'s southern hemisphere, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Tlanuwa Regio is a region in Bennu\'s southern hemisphere crowded with big, dark boulders, some tens of metres across.',
			'Bennu has hardly anywhere smooth: before OSIRIS-REx got there, its team expected beaches of fine sand, and found boulders almost everywhere, which made picking a place to take the sample much harder.',
			'It\'s named after the Tlanuwa, the giant birds of Cherokee legend.',
		],
		todo: [
			'Drop in among the boulders, about 9 m under the game\'s reference spheroid.',
			'Drive about 130 m north to Minokawa, the biggest crater.',
			'Drive about 230 m south to the south pole.',
		],
		game: 'In World Drive Tlanuwa Regio\'s big boulders are in OSIRIS-REx\'s shape model; the smaller stones between them are made up.',
	},
	{
		slug: 'huhuk',
		spot: 'bennu-huhuk',
		name: 'Huhuk',
		region: 'A 75 m crater on the equator',
		title: 'Drive Huhuk Crater on the Asteroid Bennu, in 3D',
		description: 'Drive Huhuk, a crater about 75 m across on the asteroid Bennu\'s equatorial ridge, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Huhuk is a crater about 75 m across by the gazetteer, on Bennu\'s equator. Bennu is shaped like a spinning top, with a ridge round its middle, and Huhuk sits on it.',
			'Bennu spins once every 4.3 hours. On the ridge that spin almost cancels its pull: loose rubble can creep downhill from the poles to the equator, and OSIRIS-REx saw pebbles thrown off into space.',
		],
		todo: [
			'Drop in in the crater, about 11 m over the game\'s reference spheroid.',
			'Drive about 180 m west along the equator to the crater Alicanto.',
			'Drive about 220 m south-west to Benben Saxum.',
		],
		game: 'In World Drive Huhuk is where it is in OSIRIS-REx\'s shape model and mosaic.',
	},
	{
		slug: 'bralgah',
		spot: 'bennu-bralgah',
		name: 'Bralgah',
		region: 'A 69 m crater in the south',
		title: 'Drive Bralgah Crater in Bennu\'s South, in 3D',
		description: 'Drive Bralgah, a crater about 69 m across in the asteroid Bennu\'s southern hemisphere, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Bralgah is a crater about 69 m across by the gazetteer, in Bennu\'s southern hemisphere: one of its deepest hollows.',
			'It\'s named after the brolga, the crane of Aboriginal Australian legend.',
		],
		todo: [
			'Drop in in the crater, about 17 m under the game\'s reference spheroid.',
			'Drive about 160 m north-east to Simurgh Saxum.',
			'Drive about 200 m south to the south pole.',
		],
		game: 'In World Drive Bralgah is the hollow it is in OSIRIS-REx\'s shape model; the stones smaller than about half a metre are made up.',
	},
	{
		slug: 'alicanto',
		spot: 'bennu-alicanto',
		name: 'Alicanto',
		region: 'A 61 m crater on the equator',
		title: 'Drive Alicanto Crater on Bennu\'s Equator, in 3D',
		description: 'Drive Alicanto, a crater about 61 m across on the asteroid Bennu\'s equatorial ridge, its highest ground, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Alicanto is a crater about 61 m across by the gazetteer, on the ridge round Bennu\'s equator, which is the farthest of its ground from its middle.',
			'It\'s named after the Alicanto, a bird of Chilean legend whose wings shine with the metal it eats.',
		],
		todo: [
			'Drop in in the crater, about 20 m over the game\'s reference spheroid: high on the ridge.',
			'Drive about 115 m north-west to the small crater Wuchowsen.',
			'Drive about 180 m east along the equator to the crater Huhuk.',
		],
		game: 'In World Drive Alicanto is where it is in OSIRIS-REx\'s shape model and mosaic.',
	},
	{
		slug: 'thorondor-saxum',
		spot: 'bennu-thorondor-saxum',
		name: 'Thorondor Saxum',
		region: 'A 61 m boulder',
		title: 'Drive Thorondor Saxum, a Great Boulder on Bennu, in 3D',
		description: 'Drive Thorondor Saxum, a boulder about 61 m across in the asteroid Bennu\'s southern hemisphere, named after an eagle, from NASA OSIRIS-REx\'s maps, in 3D. With the Pass.',
		about: [
			'Thorondor Saxum is a boulder about 61 m across by the gazetteer, in Bennu\'s southern hemisphere, one of its biggest after Roc Saxum.',
			'It\'s named after Thorondor, the king of the eagles in J. R. R. Tolkien\'s stories.',
		],
		todo: [
			'Drop in by it, about 7 m under the game\'s reference spheroid.',
			'Drive about 80 m north to Huginn Saxum.',
			'Drive about 130 m north-west to Roc Saxum.',
		],
		game: 'In World Drive Thorondor Saxum is in OSIRIS-REx\'s shape model, averaged to about half a metre.',
	},
	{
		slug: 'gullinkambi-saxum',
		spot: 'bennu-gullinkambi-saxum',
		name: 'Gullinkambi Saxum',
		region: 'A 31 m boulder',
		title: 'Drive Gullinkambi Saxum on the Asteroid Bennu, in 3D',
		description: 'Drive Gullinkambi Saxum, a boulder about 31 m across just north of the asteroid Bennu\'s equator, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Gullinkambi Saxum is a boulder about 31 m across by the gazetteer, just north of Bennu\'s equator.',
			'It\'s named after Gullinkambi, the golden rooster of Norse myth whose crowing wakes the gods.',
		],
		todo: [
			'Drop in by it, about 10 m over the game\'s reference spheroid.',
			'Drive about 180 m north-east to Hokioi, where OSIRIS-REx took its sample.',
			'Drive about 190 m south to Roc Saxum.',
		],
		game: 'In World Drive Gullinkambi Saxum is where it is in OSIRIS-REx\'s shape model and mosaic.',
	},
	{
		slug: 'wuchowsen',
		spot: 'bennu-wuchowsen',
		name: 'Wuchowsen',
		region: 'A 20 m crater',
		title: 'Drive Wuchowsen, a Small Crater on Bennu, in 3D',
		description: 'Drive Wuchowsen, a crater about 20 m across just north of the asteroid Bennu\'s equator, from NASA OSIRIS-REx\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Wuchowsen is a crater about 20 m across by the gazetteer, just north of Bennu\'s equator, one of the smallest Bennu\'s named.',
			'It\'s named after Wuchowsen, the giant bird of Wabanaki legend whose wings make the wind.',
		],
		todo: [
			'Drop in in the crater.',
			'Drive about 115 m south-east to the crater Alicanto.',
			'Drive about 250 m north-west to Hokioi, where OSIRIS-REx took its sample.',
		],
		game: 'In World Drive Wuchowsen is where it is in OSIRIS-REx\'s shape model; at about half a metre a cell, a crater this small is only a few dozen cells across.',
	},
];

// What every Bennu page says about how World Drive's Bennu is made, and what's made up.
export const BENNU_MADE = [
	'World Drive\'s Bennu is the real Bennu\'s shape: its heights are from the global shape model made from NASA\'s OSIRIS-REx, which went round Bennu from 2018 to 2021 and measured it with its laser altimeter and cameras, as the USGS has it, averaged to about half a metre, so its boulders, craters and equatorial ridge are where they are. Its colours are OSIRIS-REx\'s global mosaic, given a faint warm grey.',
	'Everything smaller than about half a metre is made up: the pebbles and small stones, the same on every visit. There\'s no spacecraft in it.',
];

// Driving there, as a list on each Bennu page and Bennu's own page.
export const BENNU_DRIVING = [
	'<b>Not its own gravity.</b> Bennu\'s real pull is about 0.00006 m/s², a 160,000th of the Earth\'s: anything going faster than about 20 cm/s, a slow walk, would leave it for good. World Drive drives it in the Moon\'s gravity instead, a sixth of the Earth\'s, so you can.',
	'<b>A tiny world.</b> Bennu is about half a kilometre across: you can drive round it in under a minute, the horizon is a stone\'s throw away and the ground curves away under you. It\'s shaped like a spinning top, with a ridge round its equator.',
	'<b>Rubble everywhere.</b> Bennu is a pile of boulders and gravel, loosely held together, with hardly anywhere smooth: the grip is low and your tracks stay for good.',
	'<b>The Supporter Pass.</b> Bennu is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Bennu, in Bennu\'s own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Bennu's pages say (build.js).
export const BENNU_SITE = {
	pages: BENNU_PAGES,
	made: BENNU_MADE,
	driving: BENNU_DRIVING,
	// Where its maps are from (build.js's "The real Bennu, from ..." heading).
	from: 'NASA OSIRIS-REx\'s maps',
	// Its page, /bennu/.
	title: 'Asteroid Bennu Driving Game: Drive Where OSIRIS-REx Landed in 3D',
	description: 'A driving game on the asteroid Bennu: drive its boulders, craters and equatorial ridge in 3D from NASA OSIRIS-REx\'s maps, to where it took the sample it brought home.',
	social: 'Drive on the Asteroid Bennu in 3D',
	cardAlt: 'The asteroid Bennu in World Drive, its boulders and dark rubble: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Bennu, a near-Earth asteroid about half a kilometre across, shaped like a spinning top and made of loose rubble: pick anywhere on it, drop in and drive, from Hokioi crater, where NASA\'s OSIRIS-REx took the sample it brought back to the Earth, to Roc Saxum, its biggest boulder. Its ground is where the real ground is, from OSIRIS-REx\'s own maps.',
	// Said of the first of its places, which its Drive on Bennu pins.
	first: 'where OSIRIS-REx took its sample',
	data: 'It\'s the whole of Bennu, from 214 m from its middle in its lowest hollow to 290 m on its equatorial ridge, made in your browser from about 10 MB of data, so it needs no map service: the globe\'s search knows Bennu\'s boulders and craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars and the rest',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/phobos/">Phobos</a>, <a href="/deimos/">Deimos</a>, <a href="/vesta/">Vesta</a>, <a href="/ceres/">Ceres</a>, <a href="/pluto/">Pluto</a>, <a href="/charon/">Charon</a> and <a href="/enceladus/">Enceladus</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a boulder or a crater by name',
	tagline: 'Where OSIRIS-REx took its sample, and Roc Saxum',
	// Its share of the Earth's gravity as the space page says it (its real pull, not the game's).
	gravity: 'Its own gravity is a 160,000th of the Earth\'s; it\'s driven in the Moon\'s',
	others: 'And to Bennu, the asteroid NASA\'s OSIRIS-REx brought a sample home from, half a kilometre of boulders from its own maps, driven in the Moon\'s gravity (its own would let you float off at walking pace). <a href="/bennu/">Drive on Bennu</a>: where the sample was taken, and Roc Saxum.',
	credit: 'World Drive is a free arcade driving game. Its Bennu is made from the global shape model and mosaic made from NASA\'s OSIRIS-REx (NASA/Goddard/University of Arizona), as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA, the University of Arizona or the USGS.',
};
