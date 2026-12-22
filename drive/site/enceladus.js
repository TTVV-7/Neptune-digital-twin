// Enceladus's own pages (worlddrive.app/enceladus/<slug>/, built by build.js): one for each of its start
// spots on the globe's panel (ENCELADUS_SPOTS in src/drive-app/enceladus-places.js, by `spot`), and the
// words Enceladus's page (/enceladus/) and each of them share. As for the other worlds' (moon.js, ...,
// charon.js), each says what the place is, in a few true sentences, and what there is to do there in
// the game, with a title and description of its own. Facts are kept to what's well sourced (NASA's,
// the Cassini team's, the USGS's, the IAU's gazetteer); where sources differ on a size, the gazetteer's
// is given.
//
// They're honest about the game too: World Drive's Enceladus has the real Enceladus's shape from
// Cassini (Bland et al.'s 2019 model, half a degree apart, about 2.2 km, laid onto a finer grid) and its
// pictures, so its grooves, plains and big craters are where they are, but everything smaller than
// that is made up. The heights and distances the pages give for the game were measured in
// drive/public/enceladus/height.bin, not taken from papers: over the game's 254 × 248.3 km spheroid
// (worlds.js's `level`), as the Discoveries' cards give them.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const ENCELADUS_PAGES = [
	{
		slug: 'sub-saturn',
		spot: 'enceladus-sub-saturn',
		name: 'Under Saturn',
		called: 'the point under Saturn',
		region: 'Saturn overhead, 29° across, for good',
		title: 'Drive Under Saturn on Enceladus, with Saturn Overhead, in 3D',
		description: 'Drive the point on Enceladus straight under Saturn, which hangs overhead about 29° across and never moves, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Enceladus keeps the same face to Saturn, going round it once every 33 hours. This point is in the middle of that face: Saturn is straight overhead, and never moves from there.',
			'Saturn is about 120,000 km across and about 180,000 km above its cloud tops here, so it looks about 29° across: nearly sixty times as wide as the full Moon from the Earth. Enceladus goes round in the rings\' plane, so from here the rings are seen edge-on, a thin line.',
		],
		todo: [
			'Drop in and look up: Saturn fills a big piece of the sky, as big as it looks from Enceladus.',
			'Drive about 190 km north-east to Samarkand Sulci, a belt of grooves 383 km long.',
			'Fly about 255 km north to Ali Baba, a crater in the old cratered north.',
		],
		game: 'In World Drive Saturn hangs where it really is in Enceladus\'s sky, as wide as it really looks. The ground here is the end of Enceladus\'s long axis, which points at Saturn: about 2.4 km over the game\'s reference spheroid.',
	},
	{
		slug: 'baghdad-sulcus',
		spot: 'enceladus-baghdad-sulcus',
		name: 'Baghdad Sulcus',
		region: 'A tiger stripe, where the geysers spray',
		title: 'Drive Baghdad Sulcus, a Tiger Stripe on Enceladus, in 3D',
		description: 'Drive Baghdad Sulcus, one of the tiger stripes at Enceladus\'s south pole where geysers spray its hidden ocean into space, from NASA Cassini\'s maps, in 3D. With the Pass.',
		about: [
			'Baghdad Sulcus is one of the four "tiger stripes", long parallel cracks across Enceladus\'s south pole, warmer than the ice round them.',
			'Cassini found jets of water vapour and ice grains spraying from the stripes, fed by an ocean under the ice; the spray feeds Saturn\'s faint E ring, in which Enceladus goes round.',
			'It\'s named after Baghdad, a city of the Arabian Nights: Enceladus\'s places are named after people and places from those tales.',
		],
		todo: [
			'Drop in on the stripe, close to the south pole.',
			'Drive about 14 km to the south pole itself.',
			'Drive about 35 km to Damascus Sulcus, the next tiger stripe.',
		],
		game: 'In World Drive the tiger stripes are in Cassini\'s pictures of the ground, and its shape model has the south pole\'s low basin; the stripes\' ridges and troughs, a few hundred metres high, are smaller than its grid, so they\'re smoothed over.',
	},
	{
		slug: 'damascus-sulcus',
		spot: 'enceladus-damascus-sulcus',
		name: 'Damascus Sulcus',
		region: 'A tiger stripe · 125 km',
		title: 'Drive Damascus Sulcus, a Tiger Stripe on Enceladus, in 3D',
		description: 'Drive Damascus Sulcus, a tiger stripe 125 km long at Enceladus\'s south pole, one of the cracks its geysers spray from, from NASA Cassini\'s maps, in 3D. With the Pass.',
		about: [
			'Damascus Sulcus is one of the four tiger stripes at Enceladus\'s south pole, about 125 km long by the gazetteer.',
			'Cassini flew through the plumes from the stripes several times between 2008 and 2015, tasting water, salt and simple organic molecules from the ocean under the ice.',
			'It\'s named after Damascus, a city of the Arabian Nights.',
		],
		todo: [
			'Drop in on the stripe.',
			'Drive about 35 km to Baghdad Sulcus, the next stripe.',
			'Drive about 40 km to the south pole.',
		],
		game: 'In World Drive Damascus Sulcus is in Cassini\'s pictures of the ground; its ridges are smaller than the shape model\'s grid, so they\'re smoothed over.',
	},
	{
		slug: 'south-pole',
		spot: 'enceladus-south-pole',
		name: 'The south pole',
		called: 'the south pole',
		region: 'The tiger stripes\' warm ice',
		title: 'Drive Enceladus\'s South Pole, Home of Its Geysers, in 3D',
		description: 'Drive Enceladus\'s south pole, its youngest ground, crossed by the tiger stripes its geysers spray from, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Enceladus\'s south pole has almost no craters: its ice is among the youngest ground in the Solar System, kept fresh by the heat from below that drives its geysers.',
			'Cassini found the pole far warmer than expected in 2005, and the plumes spraying from it soon after.',
		],
		todo: [
			'Drop in at the pole.',
			'Drive about 14 km to Baghdad Sulcus, a tiger stripe.',
			'Drive about 40 km to Damascus Sulcus.',
		],
		game: 'In World Drive the south pole is the low basin in Cassini\'s shape model, about 0.2 km under the game\'s reference spheroid, its stripes in the pictures of the ground.',
	},
	{
		slug: 'samarkand-sulci',
		spot: 'enceladus-samarkand-sulci',
		name: 'Samarkand Sulci',
		region: 'Grooves 383 km long',
		title: 'Drive Samarkand Sulci, Enceladus\'s Grooved Belt, in 3D',
		description: 'Drive Samarkand Sulci on Enceladus, a belt of parallel grooves 383 km long where the ice was pulled apart, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Samarkand Sulci is a belt of parallel grooves and ridges about 383 km long, on the side of Enceladus that leads as it goes round Saturn.',
			'Grooved ground like this is younger than the cratered plains round it: the ice was pulled apart and folded, wiping out older craters.',
			'It\'s named after Samarkand, a city of the Arabian Nights.',
		],
		todo: [
			'Drop in in the grooves: within 60 km in World Drive the ground falls over 2 km and rises over 1 km.',
			'Drive about 165 km south-east to Sarandib Planitia, a smooth plain.',
			'Fly about 190 km south-west to the point under Saturn.',
		],
		game: 'In World Drive Samarkand Sulci\'s big swells are where they are in Cassini\'s shape model; its finer grooves are in the pictures of the ground. This is where World Drive drops you first on Enceladus, Saturn high in the sky to the west.',
	},
	{
		slug: 'harran-sulci',
		spot: 'enceladus-harran-sulci',
		name: 'Harran Sulci',
		region: 'Grooves 276 km long',
		title: 'Drive Harran Sulci, Grooves on Enceladus, in 3D',
		description: 'Drive Harran Sulci on Enceladus, grooves 276 km long on the side that trails round Saturn, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Harran Sulci are grooves about 276 km long on the side of Enceladus that trails as it goes round Saturn.',
			'It\'s named after Harran, a city of the Arabian Nights.',
		],
		todo: [
			'Drop in in the grooves, about 0.8 km under the game\'s reference spheroid.',
			'Drive about 115 km south to Diyar Planitia, a smooth plain.',
			'Fly about 150 km north-east to Dunyazad, a crater.',
		],
		game: 'In World Drive Harran Sulci are where they are in Cassini\'s shape model and pictures.',
	},
	{
		slug: 'labtayt-sulci',
		spot: 'enceladus-labtayt-sulci',
		name: 'Labtayt Sulci',
		region: 'A canyon a kilometre deep',
		title: 'Drive Labtayt Sulci, a Canyon on Enceladus, in 3D',
		description: 'Drive Labtayt Sulci on Enceladus, a canyon about 160 km long and a kilometre deep, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Labtayt Sulci is a canyon about 160 km long, 4 km wide and about a kilometre deep, in Enceladus\'s southern hemisphere.',
			'It\'s named after a city of the Arabian Nights.',
		],
		todo: [
			'Drop in by the canyon, about 1.7 km under the game\'s reference spheroid.',
			'Drive about 155 km north-west to Sarandib Planitia.',
			'Fly about 230 km south to the tiger stripes at the south pole.',
		],
		game: 'In World Drive Labtayt Sulci is in Cassini\'s pictures of the ground; at 4 km wide it\'s narrower than the shape model\'s grid, so its walls are softened.',
	},
	{
		slug: 'sarandib-planitia',
		spot: 'enceladus-sarandib-planitia',
		name: 'Sarandib Planitia',
		region: 'A smooth plain · 200 km',
		title: 'Drive Sarandib Planitia, a Smooth Plain on Enceladus, in 3D',
		description: 'Drive Sarandib Planitia, a smooth plain about 200 km across on Enceladus, with few craters, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Sarandib Planitia is a smooth plain about 200 km across near Enceladus\'s equator, with few craters: younger ground than the cratered north.',
			'It\'s named after Sarandib, the Arabian Nights\' name for Sri Lanka, where Sindbad lands on his sixth voyage.',
		],
		todo: [
			'Drop in on the plain, about 1.8 km under the game\'s reference spheroid: flat ice to drive fast on.',
			'Drive about 165 km north-west to Samarkand Sulci\'s grooves.',
			'Drive about 155 km south-east to Labtayt Sulci, a canyon.',
		],
		game: 'In World Drive Sarandib Planitia is where it is in Cassini\'s shape model and pictures.',
	},
	{
		slug: 'diyar-planitia',
		spot: 'enceladus-diyar-planitia',
		name: 'Diyar Planitia',
		region: 'A smooth plain · 311 km',
		title: 'Drive Diyar Planitia, a Plain on Enceladus, in 3D',
		description: 'Drive Diyar Planitia, a smooth plain about 311 km across on Enceladus\'s equator, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Diyar Planitia is a smooth plain about 311 km across on Enceladus\'s equator, on the side that trails round Saturn.',
		],
		todo: [
			'Drop in on the plain, about 1.4 km under the game\'s reference spheroid.',
			'Drive about 115 km north to Harran Sulci\'s grooves.',
		],
		game: 'In World Drive Diyar Planitia is where it is in Cassini\'s shape model and pictures.',
	},
	{
		slug: 'ali-baba',
		spot: 'enceladus-ali-baba',
		name: 'Ali Baba',
		region: 'A 39 km crater in the old north',
		title: 'Drive Ali Baba Crater on Enceladus in 3D',
		description: 'Drive Ali Baba, a crater 39 km across in Enceladus\'s old cratered north, named after Ali Baba of the Forty Thieves, from NASA Cassini\'s maps, in 3D. With the Pass.',
		about: [
			'Ali Baba is a crater about 39 km across in Enceladus\'s cratered northern plains, some of its oldest ground.',
			'It\'s named after Ali Baba, of Ali Baba and the Forty Thieves.',
		],
		todo: [
			'Drop in in the crater, about 0.8 km over the game\'s reference spheroid.',
			'Drive about 27 km north-west to Aladdin, the crater beside it.',
			'Fly about 200 km east to Samarkand Sulci.',
		],
		game: 'In World Drive Ali Baba is where it is in Cassini\'s shape model and pictures; the smaller craters round it are made up.',
	},
	{
		slug: 'aladdin',
		spot: 'enceladus-aladdin',
		name: 'Aladdin',
		region: 'A 37 km crater',
		title: 'Drive Aladdin Crater on Enceladus in 3D',
		description: 'Drive Aladdin, a crater 37 km across beside Ali Baba in Enceladus\'s cratered north, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Aladdin is a crater about 37 km across, beside Ali Baba in Enceladus\'s cratered north.',
			'It\'s named after Aladdin, of Aladdin and the Wonderful Lamp.',
		],
		todo: [
			'Drop in in the crater.',
			'Drive about 27 km south-east to Ali Baba.',
		],
		game: 'In World Drive Aladdin is where it is in Cassini\'s shape model and pictures.',
	},
	{
		slug: 'dunyazad',
		spot: 'enceladus-dunyazad',
		name: 'Dunyazad',
		region: 'A 31 km crater, Shahrazad\'s sister',
		title: 'Drive Dunyazad Crater on Enceladus in 3D',
		description: 'Drive Dunyazad, a crater 31 km across on Enceladus beside Shahrazad, named after the storyteller\'s sister, from NASA Cassini\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Dunyazad is a crater about 31 km across in Enceladus\'s northern plains, beside the smaller crater Shahrazad.',
			'It\'s named after Dunyazad, the sister of Shahrazad, who tells the tales of the Arabian Nights.',
		],
		todo: [
			'Drop in in the crater, about 0.9 km over the game\'s reference spheroid.',
			'Search for Shahrazad and drive to it, just north.',
			'Fly about 150 km south-west to Harran Sulci.',
		],
		game: 'In World Drive Dunyazad is where it is in Cassini\'s shape model and pictures.',
	},
];

// What every Enceladus page says about how World Drive's Enceladus is made, and what's made up.
export const ENCELADUS_MADE = [
	'World Drive\'s Enceladus is built from NASA\'s Cassini, which went round Saturn from 2004 to 2017 and flew past Enceladus 23 times: its shape is the model made from the edges and stereo pairs of Cassini\'s pictures (Bland et al. 2019), so its big grooves, plains and craters and its south pole\'s basin are where they are. Its colours are Cassini\'s global mosaic, given a pale blue-white.',
	'Everything smaller than the shape model\'s grid, about 2 km, is made up: the small craters and the rocks, the same on every visit, and the tiger stripes\' ridges are smoothed over.',
];

// Driving there, as a list on each Enceladus page and Enceladus's own page.
export const ENCELADUS_DRIVING = [
	'<b>Very low gravity.</b> Enceladus\'s pull is about 0.11 m/s², under a ninetieth of the Earth\'s: a rise in the ice throws you very high, and a jump lasts a long time.',
	'<b>Slippery snow.</b> Enceladus\'s ground is water ice under fresh snow from its plumes: the tail swings out on a long hold, and your tracks stay for good.',
	'<b>Saturn in the sky.</b> On the side that faces Saturn, Saturn hangs still in the sky, about 29° across at the point under it; on the far side it never rises. The Sun is a small, bright disc, nine and a half times as far off as from the Earth.',
	'<b>The Supporter Pass.</b> Enceladus is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Enceladus, in its own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Enceladus's pages say (build.js).
export const ENCELADUS_SITE = {
	pages: ENCELADUS_PAGES,
	made: ENCELADUS_MADE,
	driving: ENCELADUS_DRIVING,
	// Where its maps are from (build.js's "The real Enceladus, from ..." heading).
	from: 'NASA Cassini\'s maps',
	// Its page, /enceladus/.
	title: 'Enceladus Driving Game: Drive Saturn\'s Icy Moon in 3D',
	description: 'A driving game on Enceladus, Saturn\'s icy moon: drive its tiger stripes, grooves and white plains in 3D from NASA Cassini\'s maps, with Saturn hanging in the sky.',
	social: 'Drive on Enceladus in 3D, with Saturn Overhead',
	cardAlt: 'Enceladus in World Drive, its white ice and Saturn in its sky: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Enceladus, Saturn\'s brightest moon: pick anywhere on it, drop in and drive, from the tiger stripes at its south pole, where geysers spray its hidden ocean into space, to its grooved belts and old cratered north, with Saturn hanging huge in the sky on the side that faces it. Its ground is where the real ground is, from NASA\'s Cassini.',
	// Said of the first of its places, which its Drive on Enceladus pins.
	first: 'the point under Saturn',
	data: 'It\'s the whole of Enceladus, made in your browser from about 10 MB of data, so it needs no map service: the globe\'s search knows Enceladus\'s stripes, grooves and craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars and the rest',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/phobos/">Phobos</a>, <a href="/pluto/">Pluto</a>, <a href="/charon/">Charon</a>, <a href="/vesta/">Vesta</a> and <a href="/ceres/">Ceres</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a tiger stripe, a groove or a crater by name',
	tagline: 'Its tiger stripes, white ice and Saturn overhead',
	gravity: 'Under a ninetieth of the Earth\'s gravity',
	others: 'And to Enceladus, Saturn\'s icy moon, from NASA Cassini\'s maps, with Saturn hanging overhead. <a href="/enceladus/">Drive on Enceladus</a>: its tiger stripes, its grooved belts and its old cratered north.',
	credit: 'World Drive is a free arcade driving game. Its Enceladus is made from the shape model and the global mosaic made from NASA/ESA/ASI\'s Cassini (Bland et al. 2019; NASA/JPL/Space Science Institute), as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have them; World Drive isn\'t made or endorsed by NASA, ESA, ASI, JPL or the USGS.',
};
