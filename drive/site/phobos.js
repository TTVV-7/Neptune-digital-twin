// Phobos's own pages (worlddrive.app/phobos/<slug>/, built by build.js): one for each of Phobos's start
// spots on the globe's panel (PHOBOS_SPOTS in src/drive-app/phobos-places.js, by `spot`), and the words
// Phobos's page (/phobos/) and each of them share. As for the other worlds' (moon.js, mars.js,
// vesta.js, ceres.js, mercury.js, venus.js), each says what the place is, in a few true sentences, and
// what there is to do there in the game, with a title and description of its own. Facts are kept to
// what's well sourced (NASA's, ESA's and DLR's, JAXA's, the USGS's, the IAU's gazetteer); where sources
// differ on a size, the gazetteer's is given.
//
// They're honest about the game too: World Drive's Phobos has the real Phobos's shape (the DLR's model
// from ESA's Mars Express and NASA's Viking, 100 m apart) and the Viking orbiters' photographs of it,
// but everything smaller is made up; and it's driven in the Moon's gravity, not its own, which is far
// too weak to drive in (it says so). The heights and distances the pages give for the game were
// measured in drive/public/phobos/height.bin, not taken from papers: Phobos is far from round, so a
// place's height is how far it is from Phobos's middle, or over the level the game drives over.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const PHOBOS_PAGES = [
	{
		slug: 'stickney',
		spot: 'phobos-stickney',
		name: 'Stickney',
		region: 'The great crater · 9 km across',
		title: 'Drive Stickney, the Giant Crater on Phobos, in 3D',
		description: 'Drive Stickney, the crater about 9 km across on Phobos, the moon of Mars, a third of the way round its middle, with Mars in the sky, in 3D. With the Supporter Pass.',
		about: [
			'Stickney is by far the biggest crater on Phobos, about 9 km across on a moon only about 26 km long: a third of the way round its middle.',
			'It\'s named after Angeline Stickney, the wife of Asaph Hall, the American astronomer who discovered Phobos and Deimos.',
			'It faces Mars\'s side of Phobos, so Mars hangs low in its sky.',
		],
		todo: [
			'Drop in on its floor, about 11.2 km from Phobos\'s middle in World Drive and about a kilometre under the level the game drives over: within a kilometre its walls climb 700 m.',
			'Drive about 2.5 km to Limtoc, the crater inside it.',
			'Climb out over its rim and drive about 9.5 km to the point straight under Mars.',
		],
		game: 'In World Drive Stickney is a great bowl from the DLR\'s shape model, 100 m apart: its walls and floor are the real ones, its small craters and rocks made up.',
	},
	{
		slug: 'sub-mars',
		spot: 'phobos-sub-mars',
		name: 'Under Mars',
		called: 'the point under Mars',
		region: 'Mars overhead, 42° across',
		title: 'Drive Under Mars on Phobos, with Mars Filling the Sky',
		description: 'Drive the point on Phobos straight under Mars, where Mars hangs overhead about 42° across, some 80 times as wide as the full Moon, in 3D. With the Supporter Pass.',
		about: [
			'Phobos always keeps the same face toward Mars, and this point is in the middle of it: Mars is straight overhead, and never moves from there.',
			'Phobos goes round Mars every 7 hours 39 minutes, about 6,000 km over its ground, closer than any other moon to its planet. From here Mars fills about 42° of the sky, some 80 times as wide as the full Moon looks from the Earth.',
		],
		todo: [
			'Drop in and look up: Mars is overhead, as big as it looks from Phobos.',
			'Drive about 9.5 km west to Stickney, the great crater.',
			'Drive about 8 km north into the grooves.',
		],
		game: 'In World Drive Mars hangs where it really is in Phobos\'s sky, as wide as it really looks; Phobos\'s own end here is the tip of its long axis, the part of it nearest Mars.',
	},
	{
		slug: 'limtoc',
		spot: 'phobos-limtoc',
		name: 'Limtoc',
		region: 'A crater inside Stickney',
		title: 'Drive Limtoc, the Crater Inside Stickney on Phobos, in 3D',
		description: 'Drive Limtoc, a 2 km crater inside the giant crater Stickney on Phobos, the moon of Mars, named after a general in Gulliver\'s Travels, in 3D. With the Pass.',
		about: [
			'Limtoc is a crater about 2 km across inside Stickney: a crater in a crater.',
			'It\'s named after Limtoc, a general in Lilliput in Jonathan Swift\'s Gulliver\'s Travels, as most of Phobos\'s craters are named after its people and places.',
		],
		todo: [
			'Drop in by Limtoc, low in Stickney, about 11 km from Phobos\'s middle in World Drive.',
			'Drive about 2.5 km north across Stickney\'s floor and climb its walls.',
		],
		game: 'In World Drive Limtoc is a dip in Stickney\'s floor, rounded off by heights 100 m apart.',
	},
	{
		slug: 'hall',
		spot: 'phobos-hall',
		name: 'Hall',
		region: 'A 5 km crater near the south pole',
		title: 'Drive Hall Crater by the South Pole of Phobos, in 3D',
		description: 'Drive Hall, a 5 km crater by the south pole of Phobos, named after the astronomer who found the moons of Mars, in 3D. With the Supporter Pass.',
		about: [
			'Hall is a crater about 5.4 km across near Phobos\'s south pole, about as big as Gulliver in the north.',
			'It\'s named after Asaph Hall, the American astronomer who discovered both of Mars\'s moons, Phobos and Deimos.',
		],
		todo: [
			'Drop in by Hall, about 8.3 km from Phobos\'s middle in World Drive: the end of its short axis, near the lowest ground on Phobos.',
			'Drive about 1.2 km to the lowest ground in World Drive\'s Phobos, 8.2 km from its middle.',
			'Drive about 2 km to the south pole.',
		],
		game: 'In World Drive Hall is a bowl in the flattened south of Phobos; the ground round it is the nearest Phobos\'s middle.',
	},
	{
		slug: 'kepler-dorsum',
		spot: 'phobos-kepler-dorsum',
		name: 'Kepler Dorsum',
		region: 'A ridge 15 km long',
		title: 'Drive Kepler Dorsum, the Ridge on Phobos, in 3D',
		description: 'Drive Kepler Dorsum, a ridge about 15 km long on Phobos, the moon of Mars, named after Johannes Kepler, with Mars in the sky, in 3D. With the Supporter Pass.',
		about: [
			'Kepler Dorsum is a ridge about 15 km long in Phobos\'s southern half, on the side that faces Mars.',
			'It\'s named after Johannes Kepler, the German astronomer who worked out how the planets move.',
		],
		todo: [
			'Drop in on the ridge, about 1 km over the level the game drives over in World Drive: within a kilometre the ground runs over about 900 m.',
			'Drive about 8.7 km north to the point under Mars.',
			'Drive about 10 km south to Hall, by the south pole.',
		],
		game: 'In World Drive Kepler Dorsum is a high, rough ridge, from the DLR\'s shape model.',
	},
	{
		slug: 'laputa-regio',
		spot: 'phobos-laputa-regio',
		name: 'Laputa Regio',
		region: 'A region named for the flying island',
		title: 'Drive Laputa Regio on Phobos, in 3D',
		description: 'Drive Laputa Regio on Phobos, named after the flying island in Gulliver\'s Travels, whose astronomers knew of two moons of Mars, in 3D. With the Supporter Pass.',
		about: [
			'Laputa Regio is a region on Phobos\'s leading side, about 14 km across.',
			'It\'s named after Laputa, the flying island in Jonathan Swift\'s Gulliver\'s Travels of 1726, whose astronomers had found two moons of Mars, long before anyone really had.',
		],
		todo: [
			'Drop in and drive: within a kilometre the ground stays within about 400 m.',
			'Drive about 6 km to Öpik, a 2 km crater.',
			'Drive about 7.4 km to Lagado Planitia, a small plain.',
		],
		game: 'In World Drive Laputa Regio is gentle, low ground, from the DLR\'s shape model.',
	},
	{
		slug: 'lagado-planitia',
		spot: 'phobos-lagado-planitia',
		name: 'Lagado Planitia',
		region: 'A small plain',
		title: 'Drive Lagado Planitia, the Little Plain on Phobos, in 3D',
		description: 'Drive Lagado Planitia, a little plain on Phobos, the moon of Mars, named after a city in Gulliver\'s Travels, in 3D. With the Supporter Pass.',
		about: [
			'Lagado Planitia is a small plain on Phobos, about 4 km across: the only plain the IAU has named on it.',
			'It\'s named after Lagado, the capital of Balnibarbi, under the flying island of Laputa, in Gulliver\'s Travels.',
		],
		todo: [
			'Drop in on the plain: within a kilometre it stays within about 300 m of the level the game drives over.',
			'Drive about 3 km to Shklovsky, a 2 km crater.',
			'Drive about 10 km to the far side, where Mars never rises.',
		],
		game: 'In World Drive Lagado Planitia is some of the flattest ground on Phobos.',
	},
	{
		slug: 'gulliver',
		spot: 'phobos-gulliver',
		name: 'Gulliver',
		region: 'A 5.5 km crater',
		title: 'Drive Gulliver Crater on Phobos, in 3D',
		description: 'Drive Gulliver, a crater about 5.5 km across in the north of Phobos, the moon of Mars, named after Swift\'s Lemuel Gulliver, in 3D. With the Supporter Pass.',
		about: [
			'Gulliver is a crater about 5.5 km across in Phobos\'s north, about as big as Hall.',
			'It\'s named after Lemuel Gulliver, who travels to Lilliput and Laputa in Jonathan Swift\'s Gulliver\'s Travels.',
		],
		todo: [
			'Drop in by Gulliver, about 9.7 km from Phobos\'s middle in World Drive.',
			'Drive about 2.7 km to Roche, the crater next to it.',
			'Drive about 4 km to Grildrig, by the north pole.',
		],
		game: 'In World Drive Gulliver is a wide bowl, its rim worn soft.',
	},
	{
		slug: 'roche',
		spot: 'phobos-roche',
		name: 'Roche',
		region: 'A crater on the far side',
		title: 'Drive Roche Crater on Phobos, in 3D',
		description: 'Drive Roche, a crater on the side of Phobos away from Mars, named after the French astronomer Édouard Roche, in 3D. With the Supporter Pass.',
		about: [
			'Roche is a crater about 2.3 km across in the north of Phobos, on the side away from Mars.',
			'It\'s named after Édouard Roche, the French astronomer.',
		],
		todo: [
			'Drop in by Roche, about 9.9 km from Phobos\'s middle in World Drive.',
			'Drive about 2.7 km to Gulliver, a crater twice its size.',
		],
		game: 'In World Drive Roche is a small bowl in the north; from here Mars is under the horizon.',
	},
	{
		slug: 'drunlo',
		spot: 'phobos-drunlo',
		name: 'Drunlo',
		region: 'A 4 km crater',
		title: 'Drive Drunlo Crater on Phobos, in 3D',
		description: 'Drive Drunlo, a crater about 4 km across on Phobos, the moon of Mars, named after a lord of Lilliput in Gulliver\'s Travels, in 3D. With the Supporter Pass.',
		about: [
			'Drunlo is a crater about 4.2 km across in Phobos\'s north, west of Stickney.',
			'It\'s named after Drunlo, a lord in Lilliput in Gulliver\'s Travels.',
		],
		todo: [
			'Drop in on its floor, about 1.2 km under the level the game drives over in World Drive, and climb its walls.',
			'Drive about 4.6 km to Clustril, a smaller crater.',
			'Drive about 10 km to Stickney.',
		],
		game: 'In World Drive Drunlo is a deep bowl, from the DLR\'s shape model.',
	},
	{
		slug: 'grildrig',
		spot: 'phobos-grildrig',
		name: 'Grildrig',
		region: 'A crater by the north pole',
		title: 'Drive Grildrig, by the North Pole of Phobos, in 3D',
		description: 'Drive Grildrig, a crater by the north pole of Phobos, the moon of Mars, named after Gulliver\'s name in Brobdingnag, in 3D. With the Supporter Pass.',
		about: [
			'Grildrig is a crater about 2.6 km across by Phobos\'s north pole.',
			'It\'s named after Grildrig, the name the giant girl Glumdalclitch gives Gulliver in Brobdingnag in Gulliver\'s Travels.',
		],
		todo: [
			'Drop in by Grildrig, about 9.8 km from Phobos\'s middle in World Drive: within a kilometre the ground runs over about 400 m.',
			'Drive about 1.8 km to the north pole.',
			'Drive about 4 km to Gulliver.',
		],
		game: 'In World Drive the north pole is the end of Phobos\'s short axis, so it\'s low and flattened.',
	},
	{
		slug: 'anti-mars',
		spot: 'phobos-anti-mars',
		name: 'The far side',
		called: 'the far side of Phobos',
		region: 'Where Mars never rises',
		title: 'Drive the Far Side of Phobos, Where Mars Never Rises, in 3D',
		description: 'Drive the far side of Phobos, the moon of Mars, the point straight away from Mars, where Mars never rises, by its highest ground, in 3D. With the Supporter Pass.',
		about: [
			'Phobos always keeps one face toward Mars, so from this point, in the middle of the other face, Mars is never seen: it\'s always under the horizon.',
			'It\'s the other end of Phobos\'s long axis, about 13 km from its middle.',
		],
		todo: [
			'Drop in on the far side, about 13 km from Phobos\'s middle in World Drive.',
			'Drive about 5.7 km to the highest ground in World Drive\'s Phobos, 14 km from its middle.',
			'Drive about 5.5 km to Todd, a 2.6 km crater.',
		],
		game: 'In World Drive there\'s no Mars in the sky here, only the stars and the Sun.',
	},
];

// What every Phobos page says about how World Drive's Phobos is made, and what's made up.
export const PHOBOS_MADE = [
	'World Drive\'s Phobos is the real Phobos\'s shape: its heights are from the German Aerospace Center (DLR)\'s model of it, made from the stereo camera on ESA\'s Mars Express and NASA\'s Viking orbiters\' photographs, 100 m apart, so its craters, its ridge and its grooves are where they are. Its colours are the Viking orbiters\' photographs of all of it, as the USGS\'s mosaic has them, tinted its dark grey.',
	'Everything smaller than the model is made up: the small craters, the dust and the boulders, the same on every visit.',
];

// Driving there, as a list on each Phobos page and Phobos's own page.
export const PHOBOS_DRIVING = [
	'<b>Not its own gravity.</b> Phobos\'s real pull is about 0.0057 m/s², a 1,700th of the Earth\'s: anything going faster than about 41 km/h (11 m/s) would leave it for good, so a car couldn\'t really drive there. World Drive drives it in the Moon\'s gravity instead, a sixth of the Earth\'s, so you can.',
	'<b>Mars in the sky.</b> On the side that faces Mars, Mars hangs still in the sky, about 42° across at the point under it; on the far side it never rises.',
	'<b>A tiny world.</b> Phobos is about 26 km long and 18 km across its short axis, and you can drive round it in minutes: the horizon is close and the ground curves away under you.',
	'<b>The Supporter Pass.</b> Phobos is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Phobos, in Phobos\'s own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Phobos's pages say (build.js).
export const PHOBOS_SITE = {
	pages: PHOBOS_PAGES,
	made: PHOBOS_MADE,
	driving: PHOBOS_DRIVING,
	// Where its maps are from (build.js's "The real Phobos, from ..." heading).
	from: 'ESA\'s, the DLR\'s and NASA\'s maps',
	// Its page, /phobos/.
	title: 'Phobos Driving Game: Drive the Moon of Mars in 3D',
	description: 'A driving game on Phobos, the moon of Mars, with Mars filling its sky: drive its giant crater Stickney and its grooves in 3D from ESA\'s and NASA\'s maps.',
	social: 'Drive on Phobos, the Moon of Mars, in 3D',
	cardAlt: 'Phobos in World Drive, with Mars in its sky: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Phobos, the bigger of Mars\'s two moons, a lumpy rock about 26 km long: pick anywhere on it, drop in and drive, with Mars hanging huge in the sky on the side that faces it. Its craters are where the real ones are, from the DLR\'s shape model made from ESA\'s Mars Express and NASA\'s Viking.',
	// Said of the first of its places, which its Drive on Phobos pins.
	first: 'its great crater',
	data: 'It\'s the whole of Phobos, from 8.2 km from its middle by Hall to 14 km at its far end, made in your browser from about 9 MB of data, so it needs no map service: the globe\'s search knows Phobos\'s craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars, Mercury, Venus, Vesta and Ceres',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/vesta/">Vesta</a> and <a href="/ceres/">Ceres</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a crater by name',
	tagline: 'Stickney, its grooves and Mars in the sky',
	// Its share of the Earth's gravity as the space page says it (its real pull, not the game's).
	gravity: 'Its own gravity is a 1,700th of the Earth\'s; it\'s driven in the Moon\'s',
	others: 'And to Phobos, the moon of Mars, with Mars hanging in its sky, from ESA\'s and NASA\'s maps, driven in the Moon\'s gravity (its own would throw you off it). <a href="/phobos/">Drive on Phobos</a>: the great crater Stickney, the grooves and the point under Mars.',
	credit: 'World Drive is a free arcade driving game. Its Phobos is made from the DLR\'s shape model from ESA\'s Mars Express (ESA/DLR/FU Berlin) and NASA\'s Viking orbiters, and the Viking orbiters\' photographs as P. Stooke\'s mosaic has them, as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have them; World Drive isn\'t made or endorsed by ESA, the DLR, NASA or the USGS.',
};
