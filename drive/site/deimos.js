// Deimos's own pages (worlddrive.app/deimos/<slug>/, built by build.js): one for each of its start
// spots on the globe's panel (DEIMOS_SPOTS in src/drive-app/deimos-places.js, by `spot`), and the
// words Deimos's page (/deimos/) and each of them share. As for the other worlds' (moon.js, ...,
// phobos.js), each says what the place is, in a few true sentences, and what there is to do there in
// the game, with a title and description of its own. Facts are kept to what's well sourced (NASA's,
// JHU APL's, the USGS's, the IAU's gazetteer); where sources differ on a size, the gazetteer's is given.
//
// They're honest about the game too: World Drive's Deimos has the real Deimos's shape (Ernst et al.'s
// 2023 model from NASA's Mars Reconnaissance Orbiter and Viking, 83 m apart) and the Viking orbiters'
// photographs of it, but everything smaller is made up; and it's driven in the Moon's gravity, not its
// own, which is far too weak to drive in (it says so). The heights and distances the pages give for
// the game were measured in drive/public/deimos/height.bin, not taken from papers: over the game's
// reference spheroid (worlds.js's `level`), as the Discoveries' cards give them.
//
// The fields are the Moon's pages' (moon.js): slug, spot, name, called, region, title, description,
// about, todo and game.

export const DEIMOS_PAGES = [
	{
		slug: 'sub-mars',
		spot: 'deimos-sub-mars',
		name: 'Under Mars',
		called: 'the point under Mars',
		region: 'Mars overhead, 17° across',
		title: 'Drive Under Mars on Deimos, with Mars Overhead, in 3D',
		description: 'Drive the point on Deimos straight under Mars, which hangs overhead about 17° across and never moves, from NASA\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Deimos, the smaller and farther of Mars\'s two moons, keeps the same face to Mars, going round it once every 30 hours and 18 minutes. This point is in the middle of that face: Mars is straight overhead, and never moves from there.',
			'Mars is about 6,780 km across and about 23,460 km from Deimos\'s middle, so from here it looks about 17° across: over thirty times as wide as the full Moon from the Earth.',
		],
		todo: [
			'Drop in and look up: Mars hangs overhead, as big as it really looks from Deimos.',
			'Drive about 1.4 km north to Swift, the smaller of its two named craters.',
			'Drive about 2.6 km north to Voltaire, the bigger.',
		],
		game: 'In World Drive Mars hangs where it really is in Deimos\'s sky, as wide as it really looks. The ground here is the end of Deimos\'s long axis, which points at Mars: about 7.6 km from Deimos\'s middle.',
	},
	{
		slug: 'voltaire',
		spot: 'deimos-voltaire',
		name: 'Voltaire',
		region: 'A 1.9 km crater',
		title: 'Drive Voltaire Crater on Deimos, the Moon of Mars, in 3D',
		description: 'Drive Voltaire, the bigger of the only two named craters on Deimos, the small moon of Mars, about 1.9 km across, with Mars in the sky, in 3D. With the Supporter Pass.',
		about: [
			'Voltaire is the bigger of the only two craters the IAU has named on Deimos, about 1.9 km across by the gazetteer, on the side that faces Mars.',
			'It\'s named after the French writer Voltaire, whose story Micromégas (1752) has a giant from Sirius pass two moons of Mars, 125 years before Asaph Hall found them in 1877.',
		],
		todo: [
			'Drop in in the crater, with Mars high in the sky.',
			'Drive about 1.2 km south-east to Swift.',
			'Drive about 2.4 km south to the point straight under Mars.',
		],
		game: 'In World Drive Voltaire is where it is in the shape model and the Viking photographs; the small craters round it and the rocks are made up.',
	},
	{
		slug: 'swift',
		spot: 'deimos-swift',
		name: 'Swift',
		region: 'A 1 km crater',
		title: 'Drive Swift Crater on Deimos, in 3D',
		description: 'Drive Swift, a crater about a kilometre across on Deimos, named after the writer who gave Mars two moons in Gulliver\'s Travels, with Mars overhead, in 3D. With the Pass.',
		about: [
			'Swift is the smaller of Deimos\'s two named craters, about a kilometre across, close to the point under Mars.',
			'It\'s named after Jonathan Swift, whose Gulliver\'s Travels (1726) has the astronomers of Laputa find two moons of Mars, a century and a half before they were really found.',
		],
		todo: [
			'Drop in in the crater, with Mars nearly overhead.',
			'Drive about 1.2 km north-west to Voltaire.',
			'Drive about 1.4 km south to the point under Mars.',
		],
		game: 'In World Drive Swift is where it is in the Viking photographs; at a kilometre across it\'s barely a dozen of the shape model\'s points wide, so its bowl is softened.',
	},
	{
		slug: 'leading',
		spot: 'deimos-leading',
		name: 'The leading side',
		region: 'Facing the way Deimos goes round Mars',
		title: 'Drive the Leading Side of Deimos, in 3D',
		description: 'Drive the leading side of Deimos, the small moon of Mars, the face it turns the way it goes round Mars, with Mars low on the horizon, in 3D. With the Supporter Pass.',
		about: [
			'Deimos always turns the same side forward as it goes round Mars, as the Moon does round the Earth. This is the middle of that leading side, a quarter of the way round from the point under Mars.',
			'From here Mars sits on the horizon, and stays there.',
		],
		todo: [
			'Drop in with Mars low on the horizon.',
			'Drive about 10 km east to the point under Mars.',
			'Drive about 10 km north to the north pole.',
		],
		game: 'In World Drive the leading side is where it is in the shape model; its craters, half buried in dust, are the Viking photographs\', and the small ones and the rocks made up.',
	},
	{
		slug: 'trailing',
		spot: 'deimos-trailing',
		name: 'The trailing side',
		region: 'Facing back along its orbit',
		title: 'Drive the Trailing Side of Deimos, in 3D',
		description: 'Drive the trailing side of Deimos, the small moon of Mars, the face it turns back along its orbit, with Mars low on the horizon, in 3D. With the Supporter Pass.',
		about: [
			'This is the middle of Deimos\'s trailing side, the face it turns back along its orbit as it goes round Mars, a quarter of the way round from the point under Mars.',
			'Mars never climbs or sets here: it sits half over the horizon for good, as Deimos keeps the same face to it.',
		],
		todo: [
			'Drop in with Mars low on the horizon.',
			'Drive about 10 km west to the point under Mars.',
			'Drive about 10 km on west to the far side, where Mars never rises.',
		],
		game: 'In World Drive the trailing side is where it is in the shape model and the Viking photographs; the small craters and rocks are made up.',
	},
	{
		slug: 'anti-mars',
		spot: 'deimos-anti-mars',
		name: 'The far side',
		called: 'the far side of Deimos',
		region: 'Where Mars never rises',
		title: 'Drive the Far Side of Deimos, Where Mars Never Rises, in 3D',
		description: 'Drive the far side of Deimos, the small moon of Mars, the point that always faces away from Mars, where Mars never rises, from NASA\'s maps, in 3D. With the Pass.',
		about: [
			'This point always faces straight away from Mars: from here Mars never rises, and the sky is only the Sun and the stars.',
			'It\'s the other end of Deimos\'s long axis, which runs through it to the point under Mars, about 15 km away through the middle.',
		],
		todo: [
			'Drop in under a sky with no Mars in it.',
			'Drive about 10 km east or west to the leading or the trailing side, where Mars sits on the horizon.',
		],
		game: 'In World Drive the far side is where it is in the shape model: about 8 km from Deimos\'s middle, the far end of its long axis.',
	},
	{
		slug: 'south-hollow',
		spot: 'deimos-south-hollow',
		name: 'The great hollow',
		region: 'A basin 11 km across by the south pole',
		title: 'Drive the Great Hollow by the South Pole of Deimos, in 3D',
		description: 'Drive the great hollow by Deimos\'s south pole, a basin about 11 km across on a moon about 15 km long, perhaps the scar of a giant impact, in 3D. With the Supporter Pass.',
		about: [
			'By Deimos\'s south pole is a great hollow about 11 km across, most of the way across this side of the moon: the biggest feature on it.',
			'It\'s most likely the scar of a giant impact, one that came close to breaking Deimos apart.',
		],
		todo: [
			'Drop in in the hollow, about 4.3 km from Deimos\'s middle, against 7.6 to 8 km at the ends of its long axis.',
			'Drive about 4 km to the south pole.',
		],
		game: 'In World Drive the hollow is the shape model\'s, from NASA\'s Mars Reconnaissance Orbiter and the Viking orbiters\' pictures; the small craters and rocks in it are made up.',
	},
	{
		slug: 'north-pole',
		spot: 'deimos-north-pole',
		name: 'The north pole',
		called: 'Deimos\'s north pole',
		region: 'Deimos\'s north pole',
		title: 'Drive the North Pole of Deimos, the Moon of Mars, in 3D',
		description: 'Drive the north pole of Deimos, the small moon of Mars, its smooth dusty ground, with Mars on the horizon, from NASA\'s maps, in 3D. With the Supporter Pass.',
		about: [
			'Deimos spins as it goes round Mars, once every 30 hours, about this pole. From here Mars sits on the horizon in the direction of the point under it.',
			'Deimos looks smoother than Phobos: a blanket of dust, perhaps tens of metres deep, fills in all but its biggest craters.',
		],
		todo: [
			'Drop in at the pole, with Mars on the horizon.',
			'Drive about 7 km south to Voltaire.',
			'Drive about 10 km south to the point under Mars.',
		],
		game: 'In World Drive the north pole is the shape model\'s; the small craters and rocks round it are made up.',
	},
];

// What every Deimos page says about how World Drive's Deimos is made, and what's made up.
export const DEIMOS_MADE = [
	'World Drive\'s Deimos is the real Deimos\'s shape: its heights are from the model Ernst et al. made in 2023 from the pictures of NASA\'s Mars Reconnaissance Orbiter and the Viking orbiters, 83 m apart, as the Johns Hopkins University Applied Physics Laboratory\'s Small Body Mapping Tool has it, so its hollows, ridges and craters are where they are. Its colours are the Viking orbiters\' photographs of it, as Phil Stooke\'s map has them, tinted its dark grey.',
	'Everything smaller than the model is made up: the small craters, the dust and the boulders, the same on every visit.',
];

// Driving there, as a list on each Deimos page and Deimos's own page.
export const DEIMOS_DRIVING = [
	'<b>Not its own gravity.</b> Deimos\'s real pull is about 0.003 m/s², a 3,300th of the Earth\'s: anything going faster than about 20 km/h (5.6 m/s) would leave it for good, so a car couldn\'t really drive there. World Drive drives it in the Moon\'s gravity instead, a sixth of the Earth\'s, so you can.',
	'<b>Mars in the sky.</b> On the side that faces Mars, Mars hangs still in the sky, about 17° across at the point under it; on the far side it never rises.',
	'<b>A tiny world.</b> Deimos is about 15 km long and 11 km across its short axis, smaller than Phobos: you can drive round it in minutes, the horizon is close and the ground curves away under you.',
	'<b>The Supporter Pass.</b> Deimos is one of the worlds that come with the Supporter Pass.',
	'<b>With others.</b> See who\'s driving near you on Deimos, in Deimos\'s own rooms, or bring friends in a party, wherever each of you is. Driving, air, drifts and tricks earn XP, and your best runs go on the leaderboard (the bonuses for new start spots and areas are the Earth\'s).',
];

// The rest of what Deimos's pages say (build.js).
export const DEIMOS_SITE = {
	pages: DEIMOS_PAGES,
	made: DEIMOS_MADE,
	driving: DEIMOS_DRIVING,
	// Where its maps are from (build.js's "The real Deimos, from ..." heading).
	from: 'NASA\'s and JHU APL\'s maps',
	// Its page, /deimos/.
	title: 'Deimos Driving Game: Drive Mars\'s Smaller Moon in 3D',
	description: 'A driving game on Deimos, the smaller moon of Mars, with Mars hanging in its sky: drive its dusty plains, craters and great southern hollow in 3D from NASA\'s maps.',
	social: 'Drive on Deimos, the Smaller Moon of Mars, in 3D',
	cardAlt: 'Deimos in World Drive, with Mars in its sky: pick anywhere on it, drop in and drive',
	lede: 'World Drive\'s globe turns to Deimos, the smaller and farther of Mars\'s two moons, a dusty rock about 15 km long: pick anywhere on it, drop in and drive, with Mars hanging big in the sky on the side that faces it. Its ground is where the real ground is, from the shape model made from NASA\'s Mars Reconnaissance Orbiter and Viking.',
	// Said of the first of its places, which its Drive on Deimos pins.
	first: 'the point under Mars',
	data: 'It\'s the whole of Deimos, from 4.1 km from its middle in its great hollow to 8.6 km by its far end, made in your browser from about 9 MB of data, so it needs no map service: the globe\'s search knows Deimos\'s craters by name.',
	elsewhere: {
		heading: 'And the Earth, the Moon, Mars and the rest',
		html: 'On the Earth, City Drive builds the real streets of almost anywhere in 3D from the open map, free: your own street, or <a href="/drive/">famous roads, bridges and cities</a> like the Golden Gate Bridge, Times Square and Monaco (Google\'s photorealistic 3D map is there too, as part of the Supporter Pass). And the globe turns to <a href="/moon/">the Moon</a>, <a href="/mars/">Mars</a>, <a href="/phobos/">Phobos</a>, <a href="/mercury/">Mercury</a>, <a href="/venus/">Venus</a>, <a href="/vesta/">Vesta</a>, <a href="/ceres/">Ceres</a>, <a href="/bennu/">Bennu</a>, <a href="/pluto/">Pluto</a>, <a href="/charon/">Charon</a> and <a href="/enceladus/">Enceladus</a> too.',
	},
	coordinates: 'planetocentric latitude and longitude, north and east positive',
	search: 'search for a crater by name',
	tagline: 'Voltaire, Swift and Mars in the sky',
	// Its share of the Earth's gravity as the space page says it (its real pull, not the game's).
	gravity: 'Its own gravity is a 3,300th of the Earth\'s; it\'s driven in the Moon\'s',
	others: 'And to Deimos, the smaller moon of Mars, with Mars hanging in its sky, from NASA\'s maps, driven in the Moon\'s gravity (its own would throw you off it). <a href="/deimos/">Drive on Deimos</a>: Voltaire, Swift and the point under Mars.',
	credit: 'World Drive is a free arcade driving game. Its Deimos is made from Ernst et al.\'s 2023 shape model from NASA\'s Mars Reconnaissance Orbiter and Viking orbiters, as the Johns Hopkins University Applied Physics Laboratory\'s <a href="https://sbmt.jhuapl.edu/">Small Body Mapping Tool</a> has it, and the Viking orbiters\' photographs as P. Stooke\'s map has them, as the USGS\'s <a href="https://planetarymaps.usgs.gov/mosaic/">planetary maps</a> have it; World Drive isn\'t made or endorsed by NASA, JHU APL or the USGS.',
};
