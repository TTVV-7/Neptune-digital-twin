// Discoveries (docs/world-drive.md, "Discoveries"): real, named places on the Moon, Mars, Vesta,
// Ceres, Mercury, Venus, Phobos, Deimos, Pluto, Charon, Enceladus and Bennu that a glowing beacon marks, to drive (or fly) to and collect, each with a card of true facts
// and its height in the very data the ground is built from. Called "Discoveries" on screen only: in
// the code they're `finds` everywhere, since "discoveries" already means a player's first drives in
// the Earth's areas and spots (levels.js's XP.area and XP.spot, the Worker's `discoveries` table).
//
// Plain data, importing only worlds.js, so the page (finds.js), the achievements' rules
// (achievement-rules.js, which the Worker shares) and the tests all read the one list. A find's id is
// its place's id in the world's *-places.js, which is where its name and where it is come from: never
// typed again here, so the two can't drift apart (scripts/test-drive-finds.mjs checks every id is a
// place). Its height isn't typed here either: scripts/make-finds.mjs measures it in the game's own
// height grid and writes finds-heights.js.
//
// The facts are kept to what can be traced, and each says where it's from (`source`; never shown):
// - 'site:<world>.js': the hand-checked pages of drive/site/<world>.js for that place, shortened but
//   not changed in meaning;
// - 'region': the place's own line in *-places.js;
// - otherwise a short name of the reference it was checked against ('NASA NSSDCA', 'IAU WGPSN
//   Gazetteer', 'MOLA MEGDR label': the line MOLA's data file itself gives its highest and lowest).
// Nothing else: where a fact couldn't be traced (a size the sources disagree on, a namesake not
// confirmed), it's left out rather than guessed. No sentence about how a world's features are named
// in general, since the rules have exceptions; each namesake is its own.
//
// Each find: id; world; kind (one of KINDS: the card's label and the icon); mission and year, for a
// landing site; relief, the radius (km) make-finds.mjs measures the lowest and highest ground within
// (null for none: a landing site on a plain, a basin far bigger than the grid can sum up in one ring);
// facts, one to three sentences of 160 characters at most; seeing ("What you're looking at"), for
// every landing site and anything smaller than the grid, what the map does and doesn't show of it
// ({grid} is the grid's spacing, filled in from worlds.js); and published, where a well-known figure
// for the same height sits beside the one measured here, { h (m), by (whose figure), source }, so the
// card can say why the two differ.

import { BENNU, CERES, CHARON, DEIMOS, ENCELADUS, MARS, MERCURY, MOON, PHOBOS, PLUTO, VENUS, VESTA } from './worlds.js';

// The kinds, as the card and the book say them, and each one's icon.
export const KINDS = {
	landing: { label: 'Landing site', icon: '🚩' },
	impact: { label: 'Impact site', icon: '💥' },
	crater: { label: 'Crater', icon: '🕳️' },
	basin: { label: 'Impact basin', icon: '🌀' },
	mountain: { label: 'Mountain', icon: '⛰️' },
	volcano: { label: 'Volcano', icon: '🌋' },
	canyon: { label: 'Canyon', icon: '🏞️' },
	plain: { label: 'Plateau', icon: '🗺️' },
	scarp: { label: 'Scarp', icon: '🧗' },
	trough: { label: 'Troughs', icon: '〰️' },
	bright: { label: 'Bright spot', icon: '✨' },
	highest: { label: 'Highest point', icon: '🔺' },
	lowest: { label: 'Lowest point', icon: '🔻' },
	corona: { label: 'Corona', icon: '⭕' },
	boulder: { label: 'Boulder', icon: '🪨' },
};

// A fact and where it's from.
const fact = ( text, source ) => ( { text, source } );

export const FINDS = [

	// --- the Moon: NASA LRO's laser altimeter (LOLA) heights, LROC's colour ---

	{
		id: 'moon-apollo-11', world: MOON, kind: 'landing', mission: 'Apollo 11', year: 1969, relief: null,
		facts: [
			fact( 'One small step, right here. Armstrong and Aldrin touched down on 20 July 1969 while Collins circled overhead.', 'site:moon.js' ),
		],
		seeing: 'The descent stage, flag and experiments, on real ground.',
	},
	{
		id: 'moon-apollo-15', world: MOON, kind: 'landing', mission: 'Apollo 15', year: 1971, relief: null,
		facts: [
			fact( 'The Moon buggy\'s first outing! Apollo 15 landed here on 30 July 1971 with the Lunar Roving Vehicle.', 'site:moon.js' ),
			fact( 'David Scott dropped a hammer and a falcon feather side by side. No air, so they hit the ground together!', 'site:moon.js' ),
		],
		seeing: 'Lander and buggy parked; Hadley Rille is too narrow to show.',
	},
	{
		id: 'moon-apollo-17', world: MOON, kind: 'landing', mission: 'Apollo 17', year: 1972, relief: null,
		facts: [
			fact( 'Apollo\'s last landing, 11 December 1972. Geologist Harrison Schmitt found orange soil here: beads of volcanic glass!', 'site:moon.js' ),
		],
		seeing: 'Lander and buggy parked; the valley\'s peaks are softened.',
	},
	{
		id: 'moon-lunokhod-1', world: MOON, kind: 'landing', mission: 'Luna 17', year: 1970, relief: null,
		facts: [
			fact( 'Meet Lunokhod 1, the first rover to drive on another world. Luna 17 set it down here in November 1970.', 'NASA NSSDCA' ),
		],
		seeing: 'Luna 17\'s lander sits here; Lunokhod 1 drove off.',
	},
	{
		id: 'moon-change-4', world: MOON, kind: 'landing', mission: 'Chang\'e 4', year: 2019, relief: null,
		facts: [
			fact( 'The first gentle landing on the far side! Chang\'e 4 and its rover Yutu-2 touched down on 3 January 2019.', 'site:moon.js' ),
			fact( 'The far side never faces the Earth, so messages went through a relay satellite, Queqiao.', 'site:moon.js' ),
		],
		seeing: 'Lander and Yutu-2 are here; the small craters are made up.',
	},
	{
		id: 'moon-chandrayaan-3', world: MOON, kind: 'landing', mission: 'Chandrayaan-3', year: 2023, relief: null,
		facts: [
			fact( 'First to land near the Moon\'s south pole: India\'s Chandrayaan-3 and its rover Pragyan, on 23 August 2023.', 'NASA NSSDCA' ),
		],
		seeing: 'Vikram and Pragyan are here; small craters made up.',
	},
	{
		id: 'moon-tycho', world: MOON, kind: 'crater', relief: 65,
		facts: [
			fact( 'A youngster by Moon standards: about 100 million years old, with bright rays splashing over 1,000 km.', 'site:moon.js' ),
		],
	},
	{
		id: 'moon-copernicus', world: MOON, kind: 'crater', relief: 70,
		facts: [
			fact( 'About 93 km wide and 800 million years old, with terraced walls and bright rays splashed over the dark plains.', 'site:moon.js' ),
		],
		seeing: 'Its terraces and peaks are smoothed away here.',
	},
	{
		id: 'moon-aristarchus', world: MOON, kind: 'crater', relief: 30,
		facts: [
			fact( 'The Moon\'s brightest large crater, about 40 km across. Its fresh rock hasn\'t had time to darken in space.', 'site:moon.js' ),
			fact( 'Named after Aristarchus of Samos, who argued that the Earth goes round the Sun. Bold!', 'site:moon.js' ),
		],
	},
	{
		id: 'moon-plato', world: MOON, kind: 'crater', relief: 75,
		facts: [
			fact( 'Lava flooded this 100 km crater long ago, setting into a dark, nearly level floor inside a bright rim.', 'site:moon.js' ),
		],
		seeing: 'The little craters on its floor are made up.',
	},
	{
		id: 'moon-huygens', world: MOON, kind: 'mountain', relief: 30,
		facts: [
			fact( 'The top of the Apennines, a range thrown up by the impact that made the Imbrium basin.', 'site:moon.js' ),
		],
	},
	{
		id: 'moon-shackleton', world: MOON, kind: 'crater', relief: 15,
		facts: [
			fact( 'Named after Antarctic explorer Ernest Shackleton, this 21 km crater has the Moon\'s south pole on its rim.', 'site:moon.js' ),
			fact( 'Its floor sits in shadow all the time. Bitterly cold, and water ice may lie frozen there.', 'site:moon.js' ),
		],
		seeing: 'Shallower than the real bowl, and lit as it never is.',
	},
	{
		id: 'moon-orientale', world: MOON, kind: 'basin', relief: 300,
		facts: [
			fact( 'A giant bullseye: rings of mountains, the outer one nearly 1,000 km across. One of the Moon\'s youngest great basins.', 'site:moon.js' ),
			fact( 'From the Earth it\'s seen only edge-on, so nobody saw its rings properly until photos from orbit in the 1960s.', 'site:moon.js' ),
		],
	},
	{
		id: 'moon-tsiolkovskiy', world: MOON, kind: 'crater', relief: 120,
		facts: [
			fact( 'Named after rocket pioneer Konstantin Tsiolkovsky. Luna 3 caught it in the very first far-side photos, in 1959.', 'site:moon.js' ),
		],
	},
	{
		id: 'moon-alphonsus', world: MOON, kind: 'crater', relief: 80,
		facts: [
			fact( 'NASA\'s Ranger 9 crashed here on purpose in March 1965, sending back pictures right up to the moment it hit.', 'NASA NSSDCA' ),
			fact( 'Named after a king: Alfonso X of Castile.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'moon-clavius', world: MOON, kind: 'crater', relief: 170,
		facts: [
			fact( 'One of the great craters of the Moon\'s southern highlands.', 'region' ),
			fact( 'Its namesake: the mathematician Christopher Clavius.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'moon-theophilus', world: MOON, kind: 'crater', relief: 75,
		facts: [
			fact( 'About 100 km across, with peaks standing in the middle.', 'region' ),
			fact( 'Named after Theophilus of Alexandria.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'moon-petavius', world: MOON, kind: 'crater', relief: 100,
		facts: [
			fact( 'A great crater with a cleft cutting across its floor.', 'region' ),
			fact( 'Named after the scholar Dionysius Petavius.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'moon-schickard', world: MOON, kind: 'crater', relief: 170,
		facts: [
			fact( 'A great crater out in the south-west of the Moon\'s near side.', 'region' ),
			fact( 'Named after the astronomer Wilhelm Schickard.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'moon-selenean-summit', world: MOON, kind: 'highest', relief: null,
		facts: [
			fact( 'You\'re on top of the Moon! The highest place in LOLA\'s laser measurements, out on the far side.', 'region' ),
		],
	},
	{
		// (Its lowest ground is about 20 km from the crater's middle, where the place is: the relief ring
		// reaches it, so the card gives its depth too.)
		id: 'moon-antoniadi', world: MOON, kind: 'lowest', relief: 30,
		facts: [
			fact( 'Going down? The lowest place on the Moon in LOLA\'s laser measurements is in this far-side crater.', 'region' ),
			fact( 'Named after the astronomer Eugène Antoniadi.', 'IAU WGPSN Gazetteer' ),
		],
	},

	// --- Mars: NASA MGS's laser altimeter (MOLA) heights, the Viking orbiters' colour ---

	{
		id: 'mars-olympus-mons', world: MARS, kind: 'volcano', relief: 300,
		facts: [
			fact( 'A volcano 600 km wide. Its edge cliffs alone are over 7 km tall, and the pits on top drop 3 km.', 'site:mars.js' ),
		],
		seeing: 'The cliffs and caldera are softened here.',
	},
	{
		id: 'mars-olympus-summit', world: MARS, kind: 'highest', relief: null,
		facts: [
			fact( 'The top of Mars! The highest place on the planet, on Olympus Mons just south of the caldera.', 'site:mars.js' ),
		],
		published: { h: 21171, by: 'MOLA\'s 1/16° grid', source: 'MOLA MEGDR label' },
	},
	{
		id: 'mars-valles-marineris', world: MARS, kind: 'canyon', relief: 60,
		facts: [
			fact( 'Mars\'s 4,000 km canyon system, named after Mariner 9. This stretch is Coprates Chasma, its long eastern trough.', 'site:mars.js' ),
		],
	},
	{
		id: 'mars-noctis-labyrinthus', world: MARS, kind: 'canyon', relief: 40,
		facts: [
			fact( '"The labyrinth of the night": a 1,190 km maze of canyons up to 6 km deep, formed as Tharsis bulged upward.', 'site:mars.js' ),
		],
	},
	{
		id: 'mars-arsia-mons', world: MARS, kind: 'volcano', relief: 60,
		facts: [
			fact( 'Tharsis\'s southernmost volcano: about 450 km across, with a caldera on top about 120 km wide.', 'site:mars.js' ),
		],
	},
	{
		id: 'mars-pavonis-mons', world: MARS, kind: 'volcano', relief: 60,
		facts: [
			fact( 'Right on Mars\'s equator: the middle one of the three great Tharsis volcanoes.', 'region' ),
		],
	},
	{
		id: 'mars-ascraeus-mons', world: MARS, kind: 'volcano', relief: 60,
		facts: [
			fact( 'Head north through Tharsis and this is the last of its three great volcanoes.', 'region' ),
		],
	},
	{
		id: 'mars-elysium-mons', world: MARS, kind: 'volcano', relief: 60,
		facts: [
			fact( 'The great volcano of Elysium, up in Mars\'s northern hemisphere.', 'region' ),
		],
	},
	{
		id: 'mars-hellas', world: MARS, kind: 'basin', relief: null,
		facts: [
			fact( 'An impact basin about 2,300 km wide and over 7 km deep, one of the solar system\'s largest. Mars\'s lowest point is in it.', 'site:mars.js' ),
		],
	},
	{
		id: 'mars-argyre', world: MARS, kind: 'basin', relief: null,
		facts: [
			fact( 'Something big hit here: a great impact basin in Mars\'s southern hemisphere.', 'region' ),
		],
	},
	{
		id: 'mars-badwater', world: MARS, kind: 'lowest', relief: null,
		facts: [
			fact( 'Rock bottom! The lowest place on Mars, in a 33 km crater in the north-west of Hellas.', 'site:mars.js' ),
		],
		published: { h: - 8177, by: 'MOLA\'s 1/16° grid', source: 'MOLA MEGDR label' },
	},
	{
		id: 'mars-curiosity', world: MARS, kind: 'landing', mission: 'Curiosity', year: 2012, relief: null,
		facts: [
			fact( 'Curiosity landed here in 2012, then found signs of an ancient lake that could have hosted microbes.', 'site:mars.js' ),
		],
		seeing: 'Rover not included.',
	},
	{
		id: 'mars-mount-sharp', world: MARS, kind: 'mountain', relief: 25,
		facts: [
			fact( 'A mountain about 5 km tall inside Gale crater, built of layer upon layer of rock.', 'site:mars.js' ),
			fact( 'NASA calls it Mount Sharp, after geologist Robert P. Sharp; to the IAU it\'s Aeolis Mons.', 'site:mars.js' ),
		],
		seeing: 'Its rock layers are far too fine to show.',
	},
	{
		id: 'mars-gale', world: MARS, kind: 'crater', relief: 80,
		facts: [
			fact( 'A 154 km crater with Mount Sharp in the middle, and Curiosity\'s 2012 landing spot on its floor.', 'site:mars.js' ),
		],
	},
	{
		id: 'mars-perseverance', world: MARS, kind: 'landing', mission: 'Perseverance', year: 2021, relief: null,
		facts: [
			fact( 'The first powered, controlled flight on another planet took off here: the helicopter Ingenuity, 19 April 2021.', 'site:mars.js' ),
			fact( 'Perseverance landed here on 18 February 2021, in Jezero crater, which held a lake billions of years ago.', 'site:mars.js' ),
		],
		seeing: 'Jezero is a soft dip here; no delta, no rover.',
	},
	{
		id: 'mars-viking-1', world: MARS, kind: 'landing', mission: 'Viking 1', year: 1976, relief: null,
		facts: [
			fact( 'Viking 1 landed on 20 July 1976, seven years to the day after Apollo 11. Built for 90 days, it lasted about six years!', 'site:mars.js' ),
		],
		seeing: 'The lander\'s here; the small craters are made up.',
	},
	{
		id: 'mars-pathfinder', world: MARS, kind: 'landing', mission: 'Mars Pathfinder', year: 1997, relief: null,
		facts: [
			fact( 'Little Sojourner, the first rover to drive on Mars, rolled out here in Ares Vallis in July 1997.', 'NASA NSSDCA' ),
		],
		seeing: 'Lander and Sojourner are here; small craters made up.',
	},
	{
		id: 'mars-opportunity', world: MARS, kind: 'landing', mission: 'Opportunity', year: 2004, relief: null,
		facts: [
			fact( 'Built for 90 sols, Opportunity kept going for more than 14 years and 45.16 km, finding signs of past water.', 'site:mars.js' ),
		],
		seeing: 'The lander\'s here; its 20 m crater is too small to show.',
	},
	{
		id: 'mars-zhurong', world: MARS, kind: 'landing', mission: 'Tianwen-1', year: 2021, relief: null,
		facts: [
			fact( 'China\'s rover Zhurong rolled onto Utopia Planitia here, landed by Tianwen-1 in May 2021.', 'NASA NSSDCA' ),
		],
		seeing: 'The lander\'s here; Zhurong has driven off.',
	},
	{
		id: 'mars-korolev', world: MARS, kind: 'crater', relief: 60,
		facts: [
			fact( 'An 82 km crater whose floor is buried under water ice 1.8 km thick, all year round.', 'site:mars.js' ),
			fact( 'Named after Sergei Korolev, the Soviet rocket designer.', 'IAU WGPSN Gazetteer' ),
		],
	},

	// --- Vesta: NASA Dawn's heights (DLR's HAMO terrain model) and pictures ---

	{
		id: 'vesta-rheasilvia-peak', world: VESTA, kind: 'mountain', relief: 100,
		facts: [
			fact( 'Rheasilvia\'s central peak: about 200 km wide, rising some 19 to 22 km from its base.', 'site:vesta.js' ),
		],
	},
	{
		id: 'vesta-rheasilvia', world: VESTA, kind: 'basin', relief: null,
		facts: [
			fact( 'A crater almost as wide as Vesta itself: about 90% of its width, round the south pole.', 'site:vesta.js' ),
			fact( 'Named after Rhea Silvia, the Vestal Virgin who was the mother of Romulus and Remus.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'vesta-veneneia', world: VESTA, kind: 'basin', relief: null,
		facts: [
			fact( 'An older giant, about 400 km across, partly covered when Rheasilvia was made on top of it.', 'site:vesta.js' ),
		],
	},
	{
		id: 'vesta-snowman', world: VESTA, kind: 'crater', relief: 50,
		facts: [
			fact( 'Spot the snowman! Marcia, about 68 km across, is the biggest of three craters in a row that look like one from above.', 'site:vesta.js' ),
		],
		seeing: 'The pits on its floor are too small to show.',
	},
	{
		id: 'vesta-calpurnia', world: VESTA, kind: 'crater', relief: 40,
		facts: [
			fact( 'The Snowman\'s middle, about 50 km across. It and Marcia may have been made together, in a double impact.', 'site:vesta.js' ),
			fact( 'Named after Calpurnia, the wife of Julius Caesar.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'vesta-minucia', world: VESTA, kind: 'crater', relief: 18,
		facts: [
			fact( 'The Snowman\'s third and smallest crater, about 23 km across, and the last of the three to form.', 'site:vesta.js' ),
		],
	},
	{
		id: 'vesta-divalia-fossae', world: VESTA, kind: 'trough', relief: null,
		facts: [
			fact( 'Grooves round Vesta\'s equator: a trough system 549 km long, the biggest trough about 5 km deep.', 'site:vesta.js' ),
		],
	},
	{
		id: 'vesta-saturnalia-fossae', world: VESTA, kind: 'trough', relief: null,
		facts: [
			fact( 'Troughs about 345 km long in the north, partner to Divalia Fossae round the equator.', 'site:vesta.js' ),
			fact( 'Saturnalia was a Roman festival.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'vesta-matronalia-rupes', world: VESTA, kind: 'scarp', relief: 40,
		facts: [
			fact( 'A scarp about 210 km long on Rheasilvia\'s rim: some of the highest ground on Vesta.', 'site:vesta.js' ),
		],
		seeing: 'A steep slope here, not a cliff.',
	},
	{
		id: 'vesta-vestalia-terra', world: VESTA, kind: 'plain', relief: null,
		facts: [
			fact( 'A highland plateau about 340 km across, just south of Vesta\'s equator.', 'site:vesta.js' ),
			fact( 'Vestalia was Vesta\'s own festival.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'vesta-cornelia', world: VESTA, kind: 'crater', relief: 12,
		facts: [
			fact( 'A 15 km crater with a pitted floor, thought to be where water in the rock fizzed out as gas after the impact.', 'site:vesta.js' ),
		],
		seeing: 'Deep bowl, yes; tiny pits, no.',
	},
	{
		id: 'vesta-numisia', world: VESTA, kind: 'crater', relief: 25,
		facts: [
			fact( 'A crater about 30 km across. Fancy a lap of the rim?', 'region' ),
		],
	},
	// The one find added for a start spot with none near it (Claudia, 49 km off: Claudia itself is far
	// smaller than Vesta's grid).
	{
		id: 'vesta-aconia', world: VESTA, kind: 'crater', relief: 15,
		facts: [
			fact( 'Just north of Vesta\'s equator: a crater about 19 km across.', 'region' ),
		],
	},

	// --- Ceres: NASA Dawn's heights (DLR's HAMO terrain model) and pictures ---

	{
		id: 'ceres-occator', world: CERES, kind: 'crater', relief: 70,
		facts: [
			fact( 'Famous for its bright spots: salts left by brine on the floor of this 92 km crater.', 'site:ceres.js' ),
			fact( 'Named after the Roman god of harrowing.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'ceres-cerealia-facula', world: CERES, kind: 'bright', relief: null,
		facts: [
			fact( 'The brightest spot on Ceres! Salts, mostly sodium carbonate, left by brine in a pit in Occator\'s middle.', 'site:ceres.js' ),
		],
		seeing: 'Its little dome is too small to show.',
	},
	{
		id: 'ceres-vinalia-faculae', world: CERES, kind: 'bright', relief: null,
		facts: [
			fact( 'More bright salts, in thinner spots, east of Cerealia Facula.', 'site:ceres.js' ),
			fact( 'Vinalia was a Roman wine festival. Cheers!', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		// (No relief: the ground round it falls away on one side far below its foot, so any ring wide
		// enough to take in its foot gives a rise well over its own 4 km.)
		id: 'ceres-ahuna-mons', world: CERES, kind: 'mountain', relief: null,
		facts: [
			fact( 'An ice volcano? This lone peak, 17 km wide and 4 km high, seems built by icy stuff welling up, not molten rock.', 'site:ceres.js' ),
		],
		seeing: 'Its steep 30 to 40° flanks are gentler here.',
	},
	{
		// (No relief: from its middle the ground climbs some 9 km within its own 140 km radius, which
		// read beside "shallow for its size" as its depth.)
		id: 'ceres-kerwan', world: CERES, kind: 'crater', relief: null,
		facts: [
			fact( 'The biggest crater on Ceres, about 280 km across, yet shallow for its size and with no central peak.', 'site:ceres.js' ),
			fact( 'Named after the Hopi spirit of sprouting maize.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'ceres-yalode', world: CERES, kind: 'basin', relief: 120,
		facts: [
			fact( 'A giant basin about 260 km across, down in Ceres\'s southern hemisphere.', 'site:ceres.js' ),
			fact( 'Named after a Dahomey goddess honoured at harvest.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'ceres-urvara', world: CERES, kind: 'crater', relief: 120,
		facts: [
			fact( 'About 170 km across and 6 km deep, with a 3 km central peak, and made partly on top of Yalode.', 'site:ceres.js' ),
		],
	},
	{
		id: 'ceres-dantu', world: CERES, kind: 'crater', relief: 90,
		facts: [
			fact( 'A young crater about 125 km across, its floor cracked and ringed by little bright spots.', 'site:ceres.js' ),
		],
	},
	{
		id: 'ceres-haulani', world: CERES, kind: 'crater', relief: 25,
		facts: [
			fact( 'Young and flashy: a 34 km crater with bright rays thrown out by the impact that made it.', 'site:ceres.js' ),
		],
	},
	{
		id: 'ceres-ernutet', world: CERES, kind: 'crater', relief: 40,
		facts: [
			fact( 'Organic matter! Dawn found it round this 50 km crater: the first found from orbit in the main asteroid belt.', 'site:ceres.js' ),
		],
		seeing: 'The organic matter is too thin a trace to show.',
	},
	{
		id: 'ceres-juling', world: CERES, kind: 'crater', relief: 15,
		facts: [
			fact( 'Ice in the shade: Dawn found water ice on this crater\'s shadowed wall.', 'site:ceres.js' ),
		],
		seeing: 'The ice is far too small to show here.',
	},
	{
		id: 'ceres-kait', world: CERES, kind: 'crater', relief: null,
		facts: [
			fact( 'All Ceres\'s longitudes start here, at 0°, on this tiny crater under a kilometre across.', 'site:ceres.js' ),
			fact( 'Named after a Hittite goddess of grain.', 'IAU WGPSN Gazetteer' ),
		],
		seeing: 'Too tiny to show: the craters round you are made up.',
	},
	{
		id: 'ceres-ezinu', world: CERES, kind: 'crater', relief: 85,
		facts: [
			fact( 'Up in Ceres\'s northern hemisphere: a crater about 116 km across.', 'region' ),
		],
	},
	{
		id: 'ceres-azacca', world: CERES, kind: 'crater', relief: 40,
		facts: [
			fact( 'Just south of Ceres\'s equator lies a crater about 50 km across.', 'region' ),
		],
	},
	// --- Mercury: the USGS's MESSENGER global DEM (Becker et al. 2016), MESSENGER's MDIS colour ---

	{
		id: 'mercury-caloris-montes', world: MERCURY, kind: 'basin', relief: null,
		facts: [
			fact( 'The rim of Caloris, a basin about 1,550 km wide and one of the biggest in the solar system.', 'NASA' ),
			fact( 'Caloris means "hot": this side of Mercury faces the Sun when the planet swings closest to it.', 'NASA' ),
			fact( 'Mariner 10 saw only half of it in 1974. MESSENGER photographed the whole basin on its first flyby, in January 2008.', 'NASA' ),
		],
	},
	{
		id: 'mercury-pantheon-fossae', world: MERCURY, kind: 'trough', relief: 60,
		facts: [
			fact( 'Meet "the Spider": over 200 troughs radiating from the middle of the Caloris basin.', 'NASA' ),
			fact( 'Named after Rome\'s Pantheon, whose dome has panels radiating from a round hole in the middle, just like this.', 'NASA' ),
			fact( 'The crater near its middle, Apollodorus, may have nothing to do with the troughs. Nobody knows yet!', 'NASA' ),
		],
		seeing: 'The troughs are too narrow to show at {grid}.',
	},
	{
		id: 'mercury-enterprise-rupes', world: MERCURY, kind: 'scarp', relief: 60,
		facts: [
			fact( 'The biggest cliff on Mercury: about 1,000 km long, with over 3 km of relief.', 'NASA' ),
			fact( 'Mercury shrank as its insides cooled, and its crust buckled into cliffs like this one, over thrust faults.', 'NASA' ),
			fact( 'Named after USS Enterprise, the steamship that explored the Amazon and sailed round the world surveying.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-discovery-rupes', world: MERCURY, kind: 'scarp', relief: 40,
		facts: [
			fact( 'A cliff about 410 km long, named after Discovery, Captain Cook\'s ship on his last Pacific voyage (1776–80).', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-beagle-rupes', world: MERCURY, kind: 'scarp', relief: 40,
		facts: [
			fact( 'This cliff shoved up the east side of Sveinsdóttir crater\'s floor by almost a kilometre!', 'NASA' ),
			fact( 'Named after HMS Beagle, the ship Charles Darwin sailed on as naturalist, 1831–36.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-hokusai', world: MERCURY, kind: 'crater', relief: 30,
		facts: [
			fact( 'A 114 km crater whose bright rays run a thousand kilometres or more across the planet.', 'NASA' ),
			fact( 'Bright rays mean a young crater: they haven\'t had time to fade in space.', 'NASA' ),
			fact( 'Named after Katsushika Hokusai, the Japanese artist of The Great Wave.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-rachmaninoff', world: MERCURY, kind: 'basin', relief: 100,
		facts: [
			fact( 'A double-ring basin: an outer rim about 306 km across around an inner ring of peaks about 140 km wide.', 'NASA' ),
			fact( 'Smooth volcanic plains cover its middle, cracked open as the lava cooled.', 'NASA' ),
			fact( 'Its floor holds the lowest place on Mercury, 5.38 km below average.', 'JHU APL' ),
		],
	},
	{
		id: 'mercury-lowest', world: MERCURY, kind: 'lowest', relief: null,
		facts: [
			fact( 'Rock bottom! The lowest place on Mercury, on the floor of Rachmaninoff basin.', 'JHU APL' ),
			fact( 'Rachmaninoff may hold some of the youngest volcanic plains on the whole planet.', 'JHU APL' ),
		],
		published: { h: - 5380, by: 'MESSENGER\'s global DEM (Becker et al. 2016)', source: 'JHU APL' },
	},
	{
		id: 'mercury-highest', world: MERCURY, kind: 'highest', relief: null,
		facts: [
			fact( 'The top of Mercury! Its highest place, just south of the equator in some of the planet\'s oldest ground.', 'JHU APL' ),
		],
		published: { h: 4480, by: 'MESSENGER\'s global DEM (Becker et al. 2016)', source: 'JHU APL' },
	},
	{
		id: 'mercury-prokofiev', world: MERCURY, kind: 'crater', relief: 40,
		facts: [
			fact( 'Ice on the planet closest to the Sun! In Prokofiev\'s never-lit shadows, water ice lies right on the surface.', 'NASA' ),
			fact( 'The biggest crater near Mercury\'s north pole with radar-bright ice in it, 112 km across.', 'NASA' ),
		],
		seeing: 'The shadows here are the game\'s own sun; the ice is too thin to show.',
	},
	{
		id: 'mercury-chao-meng-fu', world: MERCURY, kind: 'crater', relief: 50,
		facts: [
			fact( 'Mercury barely tilts, so parts of this south polar crater never see the Sun at all.', 'NASA' ),
			fact( 'Radar from the Earth found bright stuff in its shadows that\'s likely water ice.', 'NASA' ),
			fact( 'Named after Chao Meng-Fu, the Chinese painter and calligrapher (1254–1322).', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-kertesz', world: MERCURY, kind: 'bright', relief: 15,
		facts: [
			fact( 'Its bright floor isn\'t ice. It\'s covered in hollows: shallow, bright pits found only on Mercury.', 'NASA' ),
			fact( 'Named after André Kertész, the Hungarian-born American photographer.', 'IAU WGPSN Gazetteer' ),
		],
		seeing: 'Its hollows are far too small to show at {grid}.',
	},
	{
		id: 'mercury-messenger', world: MERCURY, kind: 'impact', mission: 'MESSENGER', year: 2015, relief: null,
		facts: [
			fact( 'Out of fuel after four years in orbit, MESSENGER crashed here on 30 April 2015 at 3.91 km/s.', 'NASA' ),
			fact( 'The crash made a crater about 16 m across, on a gentle slope of about 8.5°.', 'NASA' ),
		],
		seeing: 'Its 16 m crater is far too small to show, and nothing of the spacecraft is left to see.',
	},
	{
		id: 'mercury-raditladi', world: MERCURY, kind: 'basin', relief: 80,
		facts: [
			fact( 'A smooth floor and a crisp ring of peaks: Raditladi is young, perhaps under a billion years old.', 'NASA' ),
			fact( 'Named after Leetile Disang Raditladi, a playwright and poet from Botswana.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'mercury-degas', world: MERCURY, kind: 'crater', relief: 20,
		facts: [
			fact( 'Its bright rays cover the older craters around it, while younger ones sit on top of the rays.', 'NASA' ),
			fact( 'Named after Edgar Degas, the French painter.', 'IAU WGPSN Gazetteer' ),
		],
	},
	// --- Venus: Magellan's radar altimetry (the GTDR) and its radar mosaic ---

	{
		id: 'venus-maxwell-montes', world: VENUS, kind: 'mountain', relief: 150,
		facts: [
			fact( 'The highest mountains on Venus, rising almost 11 km above the planet\'s average.', 'NASA' ),
			fact( 'Named after James Clerk Maxwell, the physicist whose equations explain radio waves, the radar that mapped it.', 'IAU WGPSN Gazetteer' ),
			fact( 'Its peaks shine bright to radar, maybe from a metal "frost" that only forms high up.', 'NASA' ),
		],
	},
	{
		id: 'venus-maat-mons', world: VENUS, kind: 'volcano', relief: 200,
		facts: [
			fact( 'Venus\'s highest volcano, 8 km above the average ground and nearly 5 km above the plains round it.', 'NASA' ),
			fact( 'A vent on its side grew from 2.2 to 4 km² in eight months of 1991: the first sign of a volcano erupting on Venus.', 'NASA' ),
			fact( 'Named after Maat, the ancient Egyptian goddess of truth and justice.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'venus-sapas-mons', world: VENUS, kind: 'volcano', relief: 200,
		facts: [
			fact( 'A volcano about 400 km across, built of lava flows that mostly broke out on its sides, not at its top.', 'NASA' ),
		],
	},
	{
		id: 'venus-lakshmi-planum', world: VENUS, kind: 'plain', relief: null,
		facts: [
			fact( 'A high plateau about 2,300 km across, ringed by the highest mountains on Venus.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'venus-cleopatra', world: VENUS, kind: 'crater', relief: 60,
		facts: [
			fact( 'A crater about 105 km across, on the eastern slope of Maxwell Montes.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Cleopatra, the last queen of ancient Egypt.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'venus-artemis-corona', world: VENUS, kind: 'corona', relief: null,
		facts: [
			fact( 'The biggest corona on Venus: a ring of ridges and troughs over 2,000 km across, where hot rock pushed up from below.', 'NASA' ),
		],
	},
	{
		id: 'venus-diana-chasma', world: VENUS, kind: 'canyon', relief: 150,
		facts: [
			fact( 'A deep rift often named as the lowest place on Venus, its floor about 2.9 km below average.', 'USGS' ),
		],
	},
	{
		id: 'venus-baltis-vallis', world: VENUS, kind: 'canyon', relief: null,
		facts: [
			fact( 'The longest channel known in the solar system, about 6,800 km long: longer than the Nile. Lava carved it.', 'NASA' ),
			fact( 'Baltis was a Syrian name for the planet Venus.', 'IAU WGPSN Gazetteer' ),
		],
		seeing: 'The channel is only a km or two wide, narrower than the map\'s {grid}: it doesn\'t show.',
	},
	{
		id: 'venus-mead', world: VENUS, kind: 'crater', relief: 150,
		facts: [
			fact( 'The biggest impact crater on Venus, about 270 km across.', 'NASA' ),
			fact( 'Named after Margaret Mead, the American anthropologist.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'venus-seoritsu-farra', world: VENUS, kind: 'volcano', relief: 50,
		facts: [
			fact( 'Pancake domes: flat-topped lava domes, each tens of km across, made of lava too thick and sticky to flow far.', 'NASA' ),
		],
		seeing: 'The domes are under a km high and some 25 km across: the map shows them only softly.',
	},
	{
		id: 'venus-venera-13', world: VENUS, kind: 'landing', mission: 'Venera 13', year: 1982, relief: null,
		facts: [
			fact( 'Venera 13 landed here on 1 March 1982 and sent back the first colour photos from the surface of Venus.', 'NASA NSSDCA' ),
			fact( 'Built to last 32 minutes, it kept working for 127, at 457 °C and 89 times the Earth\'s air pressure.', 'NASA NSSDCA' ),
			fact( 'Its photos look orange because the thick clouds filter out blue light. The rocks themselves are grey.', 'NASA' ),
		],
		seeing: 'The lander isn\'t drawn; the ground round it is the real ground, its rocks made up.',
	},
	{
		id: 'venus-venera-14', world: VENUS, kind: 'landing', mission: 'Venera 14', year: 1982, relief: null,
		facts: [
			fact( 'Venera 14 landed here on 5 March 1982, about 950 km from its twin, Venera 13.', 'NASA NSSDCA' ),
		],
		seeing: 'The lander isn\'t drawn; the ground round it is the real ground, its rocks made up.',
	},
	{
		id: 'venus-venera-9', world: VENUS, kind: 'landing', mission: 'Venera 9', year: 1975, relief: null,
		facts: [
			fact( 'On 22 October 1975 Venera 9 sent back the first picture ever taken on the surface of another planet.', 'NASA' ),
		],
		seeing: 'The lander isn\'t drawn; the ground round it is the real ground, its rocks made up.',
	},
	{
		id: 'venus-lowest', world: VENUS, kind: 'lowest', relief: null,
		facts: [
			fact( 'Rock bottom! The lowest ground in Magellan\'s map, in the rifts of Atla Regio.', 'region' ),
			fact( 'Diana Chasma is the place most often named as the lowest on Venus: Magellan\'s map has gaps here.', 'USGS' ),
		],
	},
	{
		id: 'venus-highest', world: VENUS, kind: 'highest', relief: null,
		facts: [
			fact( 'The top of Venus! Its highest place, in Maxwell Montes.', 'NASA' ),
		],
		published: { h: 11000, by: 'NASA ("almost 11 km above mean planetary radius")', source: 'NASA' },
	},
	// --- Phobos: the DLR's shape model (ESA Mars Express, NASA Viking), the Viking orbiters' pictures ---

	{
		id: 'phobos-stickney', world: PHOBOS, kind: 'crater', relief: 5,
		facts: [
			fact( 'About 9 km across: by far the biggest crater on Phobos, a moon only about 26 km long.', 'site:phobos.js' ),
			fact( 'Named after Angeline Stickney, the wife of Asaph Hall, who discovered Phobos.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-limtoc', world: PHOBOS, kind: 'crater', relief: 2,
		facts: [
			fact( 'A 2 km crater inside Stickney: a crater in a crater.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Limtoc, a general in Lilliput in Gulliver\'s Travels.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-hall', world: PHOBOS, kind: 'crater', relief: 3,
		facts: [
			fact( 'A crater about 5.4 km across, near Phobos\'s south pole.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Asaph Hall, the American astronomer who discovered both of Mars\'s moons.', 'IAU WGPSN Gazetteer' ),
			fact( 'Just by it is the ground nearest Phobos\'s middle, about 8.2 km out.', 'region' ),
		],
	},
	{
		id: 'phobos-gulliver', world: PHOBOS, kind: 'crater', relief: 3,
		facts: [
			fact( 'A crater about 5.5 km across in Phobos\'s north.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Lemuel Gulliver, who visits Lilliput and the flying island of Laputa in Jonathan Swift\'s book.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-roche', world: PHOBOS, kind: 'crater', relief: 2,
		facts: [
			fact( 'A crater about 2.3 km across, on the side of Phobos away from Mars.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Édouard Roche, the French astronomer.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-shklovsky', world: PHOBOS, kind: 'crater', relief: 2,
		facts: [
			fact( 'A crater about 2 km across, by the little plain Lagado Planitia.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Iosif Shklovsky, the Soviet astronomer.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-kepler-dorsum', world: PHOBOS, kind: 'mountain', relief: 3,
		facts: [
			fact( 'A ridge about 15 km long, on the side of Phobos that faces Mars.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Johannes Kepler, the astronomer who worked out how the planets move.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-laputa-regio', world: PHOBOS, kind: 'plain', relief: null,
		facts: [
			fact( 'Named after Laputa, the flying island in Gulliver\'s Travels, whose astronomers had found two moons of Mars.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-lagado-planitia', world: PHOBOS, kind: 'plain', relief: null,
		facts: [
			fact( 'The only plain named on Phobos, about 4 km across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Lagado, the city under the flying island of Laputa in Gulliver\'s Travels.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'phobos-grooves', world: PHOBOS, kind: 'trough', relief: null,
		facts: [
			fact( 'Long, parallel grooves score Phobos. They may be stretch marks: Mars\'s pull is slowly tearing it apart.', 'NASA' ),
			fact( 'Phobos is spiralling in toward Mars, and may break up into a ring round it in tens of millions of years.', 'UC Berkeley' ),
		],
		seeing: 'Most grooves are only a few hundred metres wide and tens of metres deep: the map shows the biggest only softly.',
	},
	{
		id: 'phobos-sub-mars', world: PHOBOS, kind: 'plain', relief: null,
		facts: [
			fact( 'Mars fills the sky here, about 42° across: some 80 times as wide as the full Moon looks from the Earth.', 'region' ),
			fact( 'Phobos always keeps this face toward Mars, and goes round it every 7 hours 39 minutes.', 'NASA' ),
			fact( 'Japan\'s MMX, launched in October 2026, plans to land a rover on Phobos and bring samples of it to the Earth.', 'JAXA' ),
		],
	},
	{
		id: 'phobos-anti-mars', world: PHOBOS, kind: 'plain', relief: null,
		facts: [
			fact( 'From here Mars is never seen: it\'s always under the horizon, on the other side of Phobos.', 'region' ),
		],
	},
	{
		id: 'phobos-highest', world: PHOBOS, kind: 'highest', relief: null,
		facts: [
			fact( 'The farthest Phobos\'s ground gets from its middle: about 14 km out, at the far end of its long axis.', 'region' ),
			fact( 'Its real escape speed is only about 11 m/s, 41 km/h: drive that fast and you\'d leave it for good. Here it\'s the Moon\'s gravity.', 'NASA' ),
		],
	},
	// --- Pluto: NASA New Horizons's stereo heights and mosaic (USGS) ---

	{
		id: 'pluto-sputnik-planitia', world: PLUTO, kind: 'plain', relief: null,
		facts: [
			fact( 'A plain of nitrogen ice about 1,000 km across: the left half of Pluto\'s heart.', 'NASA' ),
			fact( 'No craters have been found on it. Its ice slowly churns in cells tens of km across, so its face is young.', 'NASA' ),
		],
	},
	{
		id: 'pluto-tombaugh-regio', world: PLUTO, kind: 'bright', relief: null,
		facts: [
			fact( 'Pluto\'s bright "heart", about 2,300 km across, first seen as New Horizons came in in July 2015.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Clyde Tombaugh, the American astronomer who discovered Pluto in 1930.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-wright-mons', world: PLUTO, kind: 'volcano', relief: 100,
		facts: [
			fact( 'A mountain about 150 km across with a deep pit in its top: it may be a volcano of ice.', 'NASA' ),
			fact( 'Named after Orville and Wilbur Wright, the brothers who first flew a powered aeroplane.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-piccard-mons', world: PLUTO, kind: 'volcano', relief: 120,
		facts: [
			fact( 'Another mountain with a pit in its top, about 250 km across, bigger than Wright Mons beside it.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Auguste Piccard, the Swiss balloonist who first flew to the stratosphere.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-tenzing-montes', world: PLUTO, kind: 'mountain', relief: 60,
		facts: [
			fact( 'Some of Pluto\'s highest mountains, made of water ice, which is as hard as rock in Pluto\'s cold.', 'NASA' ),
			fact( 'Named after Tenzing Norgay, who with Edmund Hillary first climbed Everest.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-hillary-montes', world: PLUTO, kind: 'mountain', relief: 60,
		facts: [
			fact( 'Mountains of water ice on the edge of Sputnik Planitia.', 'NASA' ),
			fact( 'Named after Edmund Hillary, the New Zealand mountaineer who first climbed Everest with Tenzing Norgay.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-al-idrisi-montes', world: PLUTO, kind: 'mountain', relief: 60,
		facts: [
			fact( 'Huge blocks of water ice, jumbled together on the north-west edge of Sputnik Planitia.', 'NASA' ),
			fact( 'Named after al-Idrisi, the Arab mapmaker and geographer of the 1100s.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-tartarus-dorsa', world: PLUTO, kind: 'mountain', relief: 40,
		facts: [
			fact( 'Ridges of methane ice standing like blades, up to about 500 m high and kilometres apart.', 'NASA' ),
			fact( 'Named after Tartarus, the deepest, darkest pit of the underworld in Greek myth.', 'IAU WGPSN Gazetteer' ),
		],
		seeing: 'The blades are a few km apart, too close together to show at {grid}: the map has the ridges they stand on.',
	},
	{
		id: 'pluto-belton-regio', world: PLUTO, kind: 'plain', relief: null,
		facts: [
			fact( 'A dark band some 3,000 km long along Pluto\'s equator, first called Cthulhu, or "the whale".', 'IAU WGPSN Gazetteer' ),
			fact( 'Its dark red comes from tholins: stuff made when sunlight works on methane, which settles out of Pluto\'s air.', 'NASA' ),
		],
	},
	{
		id: 'pluto-burney', world: PLUTO, kind: 'crater', relief: 200,
		facts: [
			fact( 'A crater about 300 km across, worn and old, in Pluto\'s north.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Venetia Burney, the English schoolgirl who suggested the name Pluto in 1930.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-virgil-fossae', world: PLUTO, kind: 'trough', relief: 60,
		facts: [
			fact( 'Troughs and faults running some 700 km across Pluto\'s ground west of the heart.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Virgil, Dante\'s guide through hell in the Divine Comedy.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-lowell-regio', world: PLUTO, kind: 'plain', relief: null,
		facts: [
			fact( 'Pluto\'s north polar region, about 1,200 km across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Percival Lowell, who searched for a planet beyond Neptune from 1906 to 1916.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'pluto-sub-charon', world: PLUTO, kind: 'plain', relief: null,
		facts: [
			fact( 'Charon hangs overhead here, about 3.5° across: seven times as wide as the full Moon looks from the Earth.', 'region' ),
			fact( 'Pluto and Charon always keep the same faces to each other, turning together once every 6.4 days.', 'NASA' ),
		],
	},
	// --- Charon: NASA New Horizons's stereo heights and mosaic (USGS) ---

	{
		id: 'charon-sub-pluto', world: CHARON, kind: 'plain', relief: null,
		facts: [
			fact( 'Pluto hangs overhead here, about 7° across: fourteen times as wide as the full Moon looks from the Earth.', 'region' ),
			fact( 'Charon is about half as wide as Pluto: the biggest moon for the size of what it goes round in the Solar System.', 'NASA' ),
		],
	},
	{
		id: 'charon-kubrick-mons', world: CHARON, kind: 'mountain', relief: 40,
		facts: [
			fact( 'A mountain standing in a moat: a dip runs all round its foot, as if its weight pressed the ground down.', 'NASA' ),
			fact( 'Named after Stanley Kubrick, the film director who made 2001: A Space Odyssey.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-butler-mons', world: CHARON, kind: 'mountain', relief: 40,
		facts: [
			fact( 'A mountain about 90 km across in Charon\'s smooth southern plains.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Octavia E. Butler, the American science fiction writer.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-clarke-montes', world: CHARON, kind: 'mountain', relief: 40,
		facts: [
			fact( 'Mountains in Charon\'s smooth southern plains.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Arthur C. Clarke, the British writer of 2001: A Space Odyssey.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-argo-chasma', world: CHARON, kind: 'canyon', relief: 60,
		facts: [
			fact( 'A canyon about 355 km long, part of a belt of canyons right round Charon.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Argo, the ship Jason and the Argonauts sailed for the Golden Fleece.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-mandjet-chasma', world: CHARON, kind: 'canyon', relief: 60,
		facts: [
			fact( 'A canyon about 385 km long.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Mandjet, the boat that carries the Egyptian sun god Ra across the sky by day.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-caleuche-chasma', world: CHARON, kind: 'canyon', relief: 60,
		facts: [
			fact( 'A canyon about 400 km long near Charon\'s north pole.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Caleuche, a ghost ship of the legends of Chiloé, in southern Chile.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-dorothy', world: CHARON, kind: 'crater', relief: 150,
		facts: [
			fact( 'Charon\'s biggest named crater, about 260 km across, near its north pole.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Dorothy Gale, who travels to Oz in The Wonderful Wizard of Oz.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-neverland-regio', world: CHARON, kind: 'plain', relief: null,
		facts: [
			fact( 'Charon\'s dark red north pole. Gas escaping Pluto may be caught here in the cold and turned red by sunlight.', 'NASA' ),
			fact( 'Named after Neverland, Peter Pan\'s island.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-pirx', world: CHARON, kind: 'crater', relief: 60,
		facts: [
			fact( 'A crater about 90 km across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Pirx, the spaceship pilot in Stanisław Lem\'s stories.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-mccaffrey-dorsum', world: CHARON, kind: 'mountain', relief: 40,
		facts: [
			fact( 'A ridge about 420 km long in Charon\'s rough north.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Anne McCaffrey, who wrote the Dragonriders of Pern books.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'charon-nasreddin', world: CHARON, kind: 'crater', relief: 30,
		facts: [
			fact( 'A crater about 30 km across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Nasreddin, the wandering wise fool of folk tales from Turkey to China.', 'IAU WGPSN Gazetteer' ),
		],
	},
	// --- Enceladus: NASA/ESA/ASI Cassini's shape model (Bland et al. 2019) and mosaic (USGS) ---

	{
		id: 'enceladus-sub-saturn', world: ENCELADUS, kind: 'plain', relief: null,
		facts: [
			fact( 'Saturn hangs overhead here, about 29° across: nearly sixty times as wide as the full Moon looks from the Earth.', 'region' ),
			fact( 'Enceladus keeps the same face to Saturn, going round it once every 33 hours.', 'NASA' ),
		],
	},
	{
		id: 'enceladus-baghdad-sulcus', world: ENCELADUS, kind: 'trough', relief: 40,
		facts: [
			fact( 'One of the four "tiger stripes": long cracks at the south pole, warmer than the ice round them.', 'NASA' ),
			fact( 'Jets of water vapour and ice grains spray from the stripes, from an ocean under the ice, and feed Saturn\'s E ring.', 'NASA' ),
		],
	},
	{
		id: 'enceladus-damascus-sulcus', world: ENCELADUS, kind: 'trough', relief: 40,
		facts: [
			fact( 'A tiger stripe about 125 km long, one of the cracks Cassini flew through the spray of in 2008 to 2015.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Damascus, a city of the Arabian Nights, as all of Enceladus\'s places are named from those tales.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-south-pole', world: ENCELADUS, kind: 'plain', relief: null,
		facts: [
			fact( 'Enceladus\'s south pole has almost no craters: its ice is among the youngest ground in the Solar System.', 'NASA' ),
			fact( 'Cassini found the pole far warmer than expected in 2005, and the plumes spraying from it soon after.', 'NASA' ),
		],
	},
	{
		id: 'enceladus-samarkand-sulci', world: ENCELADUS, kind: 'trough', relief: 60,
		facts: [
			fact( 'A belt of parallel grooves about 383 km long, where the ice has been pulled apart and folded.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Samarkand, a city of the Arabian Nights.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-harran-sulci', world: ENCELADUS, kind: 'trough', relief: 60,
		facts: [
			fact( 'Grooves about 276 km long on the side that trails Enceladus round Saturn.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Harran, a city of the Arabian Nights.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-labtayt-sulci', world: ENCELADUS, kind: 'canyon', relief: 40,
		facts: [
			fact( 'A canyon about 160 km long, 4 km wide and about a kilometre deep.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-sarandib-planitia', world: ENCELADUS, kind: 'plain', relief: null,
		facts: [
			fact( 'A smooth plain about 200 km across, with few craters: younger ground than the north\'s.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Sarandib, the Arabian Nights\' name for Sri Lanka.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-diyar-planitia', world: ENCELADUS, kind: 'plain', relief: null,
		facts: [
			fact( 'A smooth plain about 311 km across near the equator.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-ali-baba', world: ENCELADUS, kind: 'crater', relief: 30,
		facts: [
			fact( 'A crater about 39 km across in the old cratered ground of the north.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Ali Baba, of Ali Baba and the Forty Thieves.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-aladdin', world: ENCELADUS, kind: 'crater', relief: 30,
		facts: [
			fact( 'A crater about 37 km across, beside Ali Baba.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Aladdin, of Aladdin and the Wonderful Lamp.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'enceladus-dunyazad', world: ENCELADUS, kind: 'crater', relief: 30,
		facts: [
			fact( 'A crater about 31 km across, next to Shahrazad.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Dunyazad, the sister of Shahrazad, who tells the Arabian Nights\' tales.', 'IAU WGPSN Gazetteer' ),
		],
	},
	// --- Deimos: Ernst et al.'s 2023 shape model (NASA Viking, MRO; JHU APL) and P. Stooke's map ---

	{
		id: 'deimos-sub-mars', world: DEIMOS, kind: 'plain', relief: null,
		facts: [
			fact( 'Mars fills the sky here, about 17° across: over 30 times as wide as the full Moon looks from the Earth.', 'region' ),
			fact( 'Deimos always keeps this face toward Mars, going round it every 30 hours and 18 minutes.', 'NASA' ),
			fact( 'Asaph Hall found Deimos in August 1877, six days before he found Phobos.', 'NASA' ),
		],
	},
	{
		id: 'deimos-anti-mars', world: DEIMOS, kind: 'plain', relief: null,
		facts: [
			fact( 'From here Mars is never seen: it\'s always under the horizon, on the other side of Deimos.', 'region' ),
		],
	},
	{
		id: 'deimos-voltaire', world: DEIMOS, kind: 'crater', relief: 1,
		facts: [
			fact( 'A crater about 1.9 km across, the bigger of the only two places on Deimos with names.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Voltaire, whose 1752 tale Micromégas gave Mars two moons, 125 years before they were found.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'deimos-swift', world: DEIMOS, kind: 'crater', relief: 0.6,
		facts: [
			fact( 'A crater about 1 km across, Deimos\'s other named place.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Jonathan Swift, whose Gulliver\'s Travels (1726) gave Mars two moons, 151 years before they were found.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'deimos-south-hollow', world: DEIMOS, kind: 'basin', relief: null,
		facts: [
			fact( 'A great hollow about 11 km across by the south pole: nearly as wide as Deimos itself.', 'Thomas et al. 1996' ),
		],
		seeing: 'The hollow\'s whole bowl, in a shape model good to about 80 m.',
	},
	{
		id: 'deimos-north-pole', world: DEIMOS, kind: 'plain', relief: null,
		facts: [
			fact( 'A blanket of dust, metres deep in places, smooths Deimos\'s craters: it looks far softer than Phobos.', 'NASA' ),
		],
	},
	{
		id: 'deimos-highest', world: DEIMOS, kind: 'highest', relief: null,
		facts: [
			fact( 'The farthest Deimos\'s ground gets from its middle: about 8.6 km out, near the far end of its long axis.', 'region' ),
			fact( 'Its real escape speed is only about 5.6 m/s, 20 km/h: drive that fast and you\'d leave it for good. Here it\'s the Moon\'s gravity.', 'NASA' ),
		],
	},
	{
		id: 'deimos-lowest', world: DEIMOS, kind: 'lowest', relief: null,
		facts: [
			fact( 'The nearest Deimos\'s ground gets to its middle: about 4.1 km out, in the great hollow by the south pole.', 'region' ),
		],
	},
	// --- Bennu: NASA OSIRIS-REx's global maps (University of Arizona, USGS) ---

	{
		id: 'bennu-hokioi', world: BENNU, kind: 'landing', mission: 'OSIRIS-REx', year: 2020, relief: 0.03,
		facts: [
			fact( 'On 20 October 2020 OSIRIS-REx touched down here, at a site called Nightingale, for a few seconds, and grabbed a sample.', 'NASA' ),
			fact( 'Its capsule landed in Utah on 24 September 2023 with 121.6 g of Bennu: the most any mission has brought back from an asteroid.', 'NASA' ),
			fact( 'The sampler sank in as if into a ball pit: Bennu\'s rubble is so loosely packed that it barely holds anything up.', 'NASA' ),
		],
		seeing: 'Hokioi crater as OSIRIS-REx mapped it before the touch, every half metre; the spacecraft left nothing behind.',
	},
	{
		id: 'bennu-roc-saxum', world: BENNU, kind: 'boulder', relief: 0.08,
		facts: [
			fact( 'Bennu\'s biggest boulder, about 96 m across: a fifth as wide as the whole asteroid.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Roc, an enormous bird of prey in Arabic myth.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-benben-saxum', world: BENNU, kind: 'boulder', relief: 0.05,
		facts: [
			fact( 'The tallest boulder on Bennu, about 52 m across.', 'NASA' ),
			fact( 'Named after the Benben, the mound that rose from the first waters in Egyptian myth, where the Bennu bird\'s god settled.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-simurgh-saxum', world: BENNU, kind: 'boulder', relief: null,
		facts: [
			fact( 'Bennu\'s prime meridian, its 0° of longitude, runs through this boulder.', 'NASA' ),
			fact( 'Named after the Simurgh, a kind bird of Iranian myth who knows all things.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-minokawa', world: BENNU, kind: 'crater', relief: 0.1,
		facts: [
			fact( 'Bennu\'s biggest named crater, about 181 m across: more than a third of the asteroid\'s width.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Minokawa, a giant bird of Philippine myth that causes eclipses of the Moon.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-tlanuwa-regio', world: BENNU, kind: 'plain', relief: null,
		facts: [
			fact( 'A region of big boulders in Bennu\'s south, about 300 m across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Tlanuwa, giant birds of Cherokee myth whose scattered pieces of serpent became pillars of rock.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-huhuk', world: BENNU, kind: 'crater', relief: 0.05,
		facts: [
			fact( 'A crater about 75 m across, almost on Bennu\'s equator.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Huhuk, the Pawnee Thunderbird whose wingbeats make the thunder.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-bralgah', world: BENNU, kind: 'crater', relief: 0.05,
		facts: [
			fact( 'A crater about 69 m across in Bennu\'s south.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Bralgah, a crane of Aboriginal Australian myth who tossed an emu\'s egg into the sky, where it became the sun.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-alicanto', world: BENNU, kind: 'crater', relief: 0.05,
		facts: [
			fact( 'A crater about 61 m across on Bennu\'s equator, where it bulges out in a ridge like a spinning top\'s.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after the Alicanto, a bird of Chilean myth that eats metal ore and whose wings shine at night.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-thorondor-saxum', world: BENNU, kind: 'boulder', relief: 0.05,
		facts: [
			fact( 'A boulder about 61 m across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Thorondor, Tolkien\'s King of the Eagles, whose 55 m wingspan is about this boulder\'s size.', 'IAU WGPSN Gazetteer' ),
		],
	},
	{
		id: 'bennu-gullinkambi-saxum', world: BENNU, kind: 'boulder', relief: null,
		facts: [
			fact( 'A boulder about 31 m across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Gullinkambi, the gold-combed rooster of Norse myth who wakes the gods and heroes in Valhalla.', 'IAU WGPSN Gazetteer' ),
			fact( 'Bennu spins once every 4 hours 18 minutes, so its day here is shorter than a working day on the Earth.', 'NASA' ),
		],
	},
	{
		id: 'bennu-wuchowsen', world: BENNU, kind: 'crater', relief: null,
		facts: [
			fact( 'A crater about 20 m across.', 'IAU WGPSN Gazetteer' ),
			fact( 'Named after Wuchowsen, the Windblower of Abenaki myth, a giant bird who makes the winds with his wings.', 'IAU WGPSN Gazetteer' ),
		],
	},
];

export const FIND_IDS = new Set( FINDS.map( find => find.id ) );

// The finds of each world they're on, by id, in the list's order (the book's order).
export const FINDS_ON = Object.fromEntries( [ MOON, MARS, VESTA, CERES, MERCURY, VENUS, PHOBOS, PLUTO, CHARON, ENCELADUS, DEIMOS, BENNU ].map( world => [ world, FINDS.filter( find => find.world === world ).map( find => find.id ) ] ) );

// A find by its id, or null.
export function findOf( id ) {

	return FINDS_BY_ID.get( id ) ?? null;

}

const FINDS_BY_ID = new Map( FINDS.map( find => [ find.id, find ] ) );

// What each world's ground is built from, as the card, the book and the orrery's sheet say it: short,
// a line for the orrery; heights and picture, the datasets (the grid's size is added from worlds.js);
// datum, what its heights are over, in a sentence ("above <datum>"), with {radius} (km) and {level}
// ("285 × 229 km") filled in from worlds.js. The wording is the make scripts' (scripts/make-moon.mjs,
// make-mars.mjs, make-asteroids.mjs) and worlds.js's credits: Vesta's spheroid is the one the Dawn
// team gives heights over (make-asteroids.mjs); Ceres's is the game's own, not claimed as Dawn's.
export const FIND_DATA = {
	moon: {
		short: 'Built from NASA LRO\'s laser altimeter heights',
		heights: 'NASA LRO: LOLA heights',
		picture: 'LROC colour',
		datum: 'the Moon\'s {radius} km reference sphere',
	},
	mars: {
		short: 'Built from NASA Mars Global Surveyor\'s laser altimeter heights',
		heights: 'NASA MGS: MOLA heights',
		picture: 'Viking colour (USGS)',
		datum: 'Mars\'s datum (the areoid)',
	},
	vesta: {
		short: 'Built from NASA Dawn\'s heights and pictures',
		heights: 'NASA Dawn: DLR\'s HAMO terrain model',
		picture: 'Dawn framing camera pictures',
		datum: 'Vesta\'s {level} reference spheroid (the level the Dawn team gives heights over)',
	},
	ceres: {
		short: 'Built from NASA Dawn\'s heights and pictures',
		heights: 'NASA Dawn: DLR\'s HAMO terrain model',
		picture: 'Dawn framing camera pictures',
		datum: 'the game\'s {level} reference spheroid for Ceres',
	},
	mercury: {
		short: 'Built from NASA MESSENGER\'s stereo heights (USGS)',
		heights: 'NASA MESSENGER: the USGS\'s global stereo DEM',
		picture: 'MESSENGER MDIS colour (toned down)',
		datum: 'Mercury\'s {radius} km reference sphere',
	},
	venus: {
		short: 'Built from NASA Magellan\'s radar heights and pictures (USGS)',
		heights: 'NASA Magellan: radar altimetry (the USGS\'s GTDR)',
		picture: 'Magellan radar mosaic (tinted)',
		datum: 'a {radius} km sphere, Venus\'s mean radius',
	},
	phobos: {
		short: 'Built from the DLR\'s shape model (ESA Mars Express, NASA Viking)',
		heights: 'ESA Mars Express and NASA Viking: the DLR\'s 100 m shape model (USGS)',
		picture: 'Viking mosaic (P. Stooke)',
		datum: 'the game\'s {level} reference spheroid for Phobos',
	},
	pluto: {
		short: 'Built from NASA New Horizons\'s stereo heights and pictures (USGS)',
		heights: 'NASA New Horizons: the USGS\'s global stereo DEM (gaps filled)',
		picture: 'New Horizons LORRI and MVIC mosaic (coloured)',
		datum: 'a {radius} km sphere, Pluto\'s mean radius',
	},
	charon: {
		short: 'Built from NASA New Horizons\'s stereo heights and pictures (USGS)',
		heights: 'NASA New Horizons: the USGS\'s global stereo DEM (gaps filled)',
		picture: 'New Horizons LORRI and MVIC mosaic (coloured)',
		datum: 'a {radius} km sphere, Charon\'s mean radius',
	},
	enceladus: {
		short: 'Built from NASA Cassini\'s shape model and pictures (USGS)',
		heights: 'NASA/ESA/ASI Cassini: Bland et al.\'s 2019 shape model (USGS)',
		picture: 'Cassini ISS global mosaic (coloured)',
		datum: 'the game\'s {level} reference spheroid for Enceladus',
	},
	deimos: {
		short: 'Built from JHU APL\'s shape model (NASA Viking, MRO) and P. Stooke\'s map',
		heights: 'NASA Viking and MRO: Ernst et al.\'s 2023 shape model (JHU APL)',
		picture: 'Viking map (P. Stooke, USGS)',
		datum: 'the game\'s {level} reference spheroid for Deimos',
	},
	bennu: {
		short: 'Built from NASA OSIRIS-REx\'s maps (University of Arizona, USGS)',
		heights: 'NASA OSIRIS-REx: shape model v28, from the 5 cm global mosaic (USGS)',
		picture: 'OSIRIS-REx PolyCam global mosaic',
		datum: 'the game\'s {level} reference spheroid for Bennu',
	},
};
