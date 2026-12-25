import { AMERICAN_CHARACTER } from './character-america.js';
import { NORTHERN_CHARACTER } from './character-north.js';

// What makes a real city's streets its own, a switch to each: the glass canopies over its sidewalks
// (canopies.js), the lamp posts of its quarters (lamp-posts.js), its trolleybus wires (trolley-wires.js) and
// the brick and stone its streets are laid with (laid-streets.js). A city that isn't here, or a switch
// that's left out, has the plain streets every place has.
//
//   lamp      the lamp post by name (lamp-posts.js); none: the plain one with an arm (props.glb's)
//   canopies  how many of the walls with shops have a canopy over the sidewalk, 0 to 1
//   solid     how many of those are plain steel ones, not glass
//   deep      how far out they reach (m; 1.9 left out)
//   fill      the listed city's shopping streets with shops side by side, as a built place's (shops.js)
//   trolley   the streets with trolleybus wires over them: a file of lines of [ lat, lon, ... ]
//   laid      streets laid with something of their own: [ kind (laid-streets.js), metres either side, lat, lon, ... ]; the first of them that's there
//   areas     quarters with a lamp or canopies of their own, the first that holds a spot: in: [ south, west, north, east ]
//   along     streets with a lamp of their own: [ { line: [ lat, lon, ... ], reach (m either side), lamp } ], before any quarter's
//
// By `city.region` (regions.js): the same for a city in the list and one built on demand.
export const CHARACTER = {
	...AMERICAN_CHARACTER,
	...NORTHERN_CHARACTER,
	// New York: steel posts with an arm, and the old bishop's crooks downtown and in the Village.
	nyc: { lamp: 'lamp_cobra', areas: [ { in: [ 40.7000, - 74.0190, 40.7255, - 73.9945 ], lamp: 'lamp_crook' }, { in: [ 40.7255, - 74.0085, 40.7365, - 73.9930 ], lamp: 'lamp_crook' } ] },
	// (Coney Island's boardwalk, the Riegelmann: boards from Sea Gate to Brighton Beach. As wide as place.js's BOARDWALKS has it.)
	boroughs: { lamp: 'lamp_cobra', laid: [ [ 'boards', 11, 40.57535, - 73.95518, 40.57518, - 73.95898, 40.57505, - 73.96107, 40.57496, - 73.96283, 40.57486, - 73.96384, 40.57480, - 73.96464, 40.57477, - 73.96561, 40.57479, - 73.96682, 40.57485, - 73.96759, 40.57452, - 73.96906, 40.57431, - 73.97012, 40.57411, - 73.97128, 40.57388, - 73.97293, 40.57297, - 73.98138, 40.57251, - 73.98518, 40.57246, - 73.98734, 40.57171, - 73.99045, 40.57154, - 73.99242, 40.57140, - 73.99591, 40.57166, - 73.99895 ] ] },
	// San Francisco: steel posts with an arm, but for its streets with lamps everyone knows; the trolleybuses' wires, and the old streetcars' along Market Street.
	sanfrancisco: {
		lamp: 'lamp_cobra', trolley: () => import( './looks/san-francisco-trolley.js' ),
		areas: [
			// Grant Avenue and Stockton Street through Chinatown.
			{ in: [ 37.7903, - 122.4090, 37.7978, - 122.4051 ], lamp: 'lamp_dragon' },
			// North Beach: Columbus Avenue, Washington Square and round it.
			{ in: [ 37.7978, - 122.4125, 37.8026, - 122.4050 ], lamp: 'lamp_tricolore' },
			// The Castro, and Market Street up to it.
			{ in: [ 37.7588, - 122.4370, 37.7638, - 122.4330 ], lamp: 'lamp_pride' },
			{ in: [ 37.7638, - 122.4345, 37.7672, - 122.4290 ], lamp: 'lamp_pride' },
			// Union Square, the waterfront and Fisherman's Wharf, Hayes Valley.
			{ in: [ 37.7866, - 122.4090, 37.7890, - 122.4060 ], lamp: 'lamp_acorn' },
			{ in: [ 37.8052, - 122.4240, 37.8100, - 122.4080 ], lamp: 'lamp_acorn' },
			{ in: [ 37.7757, - 122.4275, 37.7775, - 122.4205 ], lamp: 'lamp_acorn' },
		],
		// Market Street, from the Ferry Building to Van Ness Avenue.
		along: [ { line: [ 37.7947, - 122.3950, 37.7750, - 122.4190 ], reach: 24, lamp: 'lamp_gold' } ],
	},
	// Paris: iron lanterns, in threes along the avenues, the quays and the big squares.
	london: {
		lamp: 'lamp_london',
		along: [
			{ line: [ 51.5010, - 0.1246, 51.5063, - 0.1218, 51.5098, - 0.1160, 51.5110, - 0.1065 ], reach: 26, lamp: 'lamp_dolphin' },	// the Victoria Embankment
			{ line: [ 51.4990, - 0.1208, 51.5030, - 0.1198, 51.5062, - 0.1165, 51.5082, - 0.1090 ], reach: 16, lamp: 'lamp_dolphin' },	// the walk along the other bank, past the wheel
			{ line: [ 51.4865, - 0.1290, 51.4925, - 0.1240, 51.4985, - 0.1240 ], reach: 14, lamp: 'lamp_dolphin' },	// Millbank
		],
	},
	paris: {
		lamp: 'lamp_paris',
		along: [
			{ line: [ 48.8738, 2.2950, 48.8656, 2.3212 ], reach: 45, lamp: 'lamp_paris_grand' },	// the Champs-Elysees to the Concorde
			{ line: [ 48.8656, 2.3212, 48.8606, 2.3410, 48.8556, 2.3600 ], reach: 30, lamp: 'lamp_paris_grand' },	// the Rue de Rivoli
			{ line: [ 48.8700, 2.3320, 48.8640, 2.3340 ], reach: 28, lamp: 'lamp_paris_grand' },	// the Avenue de l'Opera
			{ line: [ 48.8637, 2.3135, 48.8600, 2.3270, 48.8585, 2.3420, 48.8545, 2.3530 ], reach: 30, lamp: 'lamp_paris_grand' },	// the quays
			{ line: [ 48.8583, 2.2945, 48.8530, 2.3030 ], reach: 120, lamp: 'lamp_paris_grand' },	// the Champ de Mars
			{ line: [ 48.8738, 2.2950, 48.8739, 2.2951 ], reach: 160, lamp: 'lamp_paris_grand' },	// the Etoile
		],
	},
	// Sydney: nearly every row of shops has a deep awning over the footpath, held by rods from the wall.
	sydney: {
		canopies: 0.86, solid: 1, deep: 2.9,
		areas: [
			// The Rocks and Macquarie Street: old iron lanterns, few awnings.
			{ in: [ - 33.8625, 151.2030, - 33.8545, 151.2108 ], lamp: 'lamp_paris', canopies: 0.35 },
			{ in: [ - 33.8705, 151.2112, - 33.8585, 151.2150 ], lamp: 'lamp_acorn', canopies: 0.1 },
			// Barangaroo's glass towers.
			{ in: [ - 33.8690, 151.2000, - 33.8580, 151.2030 ], canopies: 0.4, solid: 0.2 },
		],
	},
	// Rome: iron lanterns and black cobbles in the old middle, plain steel posts and asphalt round it.
	rome: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 41.8850, 12.4660, 41.9125, 12.4870 ], lamp: 'lamp_paris' },	// the old middle, both sides of the Corso, and Trastevere
			{ in: [ 41.8990, 12.4500, 41.9065, 12.4660 ], lamp: 'lamp_paris' },	// the Borgo and St Peter's
			{ in: [ 41.8900, 12.4870, 41.9000, 12.4960 ], lamp: 'lamp_paris' },	// Monti
		],
		along: [
			{ line: [ 41.9022, 12.4590, 41.9023, 12.4655 ], reach: 40, lamp: 'lamp_paris_grand' },	// the Via della Conciliazione
			{ line: [ 41.8955, 12.4835, 41.8908, 12.4912 ], reach: 40, lamp: 'lamp_paris_grand' },	// the Via dei Fori Imperiali
		],
		laid: [
			[ 'sett', 520, 41.9075, 12.4785, 41.8965, 12.4755 ],	// the Tridente down to the Campo de' Fiori
			[ 'sett', 300, 41.8965, 12.4755, 41.8925, 12.4785 ],	// the Ghetto and the Capitol's foot
			[ 'sett', 270, 41.8915, 12.4690, 41.8865, 12.4735 ],	// Trastevere
			[ 'sett', 190, 41.9022, 12.4560, 41.9028, 12.4650 ],	// St Peter's Square and the Borgo
			[ 'sett', 250, 41.8965, 12.4905, 41.8935, 12.4925 ],	// Monti
			[ 'sett', 60, 41.8955, 12.4835, 41.8908, 12.4912, 41.8893, 12.4925 ],	// the Via dei Fori Imperiali, and round the Colosseum
			[ 'sett', 16, 41.8965, 12.4870, 41.9020, 12.4960 ],	// the Via Nazionale
		],
	},
	// Amsterdam: crowned lanterns along the canals, brown brick underfoot inside the last of them.
	amsterdam: { lamp: 'lamp_crown', laid: [ [ 'klinker', 950, 52.3790, 4.9010, 52.3665, 4.8930 ], [ 'klinker', 420, 52.3790, 4.8830, 52.3650, 4.8790 ], [ 'klinker walks', 2600, 52.3850, 4.8700, 52.3560, 4.9100 ] ] },
	// Prague: lanterns everywhere in the old towns, granite setts in the road and little grey and white ones in figures on the sidewalks.
	prague: {
		lamp: 'lamp_paris',
		along: [ { line: [ 50.0868, 14.4205, 50.0884, 14.4222 ], reach: 70, lamp: 'lamp_paris_grand' }, { line: [ 50.0795, 14.4305, 50.0840, 14.4235 ], reach: 45, lamp: 'lamp_paris_grand' } ],	// the Old Town's square, Wenceslas Square
		laid: [ [ 'mozaika', 560, 50.0895, 14.4190, 50.0835, 14.4200 ], [ 'mozaika', 430, 50.0905, 14.3990, 50.0850, 14.4045 ], [ 'granite', 30, 50.0862, 14.4080, 50.0866, 14.4145 ], [ 'mozaika walks', 3500, 50.0900, 14.4000, 50.0750, 14.4400 ] ],
	},
	// Vienna: threes of lanterns along the Ring, granite in the inner city's lanes and slabs along its shopping streets.
	vienna: {
		lamp: 'lamp_paris',
		along: [ { line: [ 48.2115, 16.3850, 48.2055, 16.3800, 48.2025, 16.3700, 48.2045, 16.3620, 48.2100, 16.3600, 48.2155, 16.3640, 48.2165, 16.3720 ], reach: 45, lamp: 'lamp_paris_grand' }, { line: [ 48.2040, 16.3712, 48.2085, 16.3725, 48.2095, 16.3695 ], reach: 25, lamp: 'lamp_paris_grand' } ],
		laid: [ [ 'flag', 24, 48.2040, 16.3712, 48.2085, 16.3725, 48.2095, 16.3695 ], [ 'granite', 330, 48.2110, 16.3740, 48.2070, 16.3690 ] ],
	},
	budapest: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 47.4930, 19.0270, 47.5060, 19.0400 ], lamp: 'lamp_paris' },	// the Castle Hill
			{ in: [ 47.4900, 19.0400, 47.5180, 19.0680 ], lamp: 'lamp_three' },	// Pest inside its boulevard
		],
		laid: [ [ 'granite', 300, 47.5040, 19.0310, 47.4965, 19.0385 ], [ 'flag', 22, 47.4965, 19.0505, 47.4885, 19.0565 ], [ 'flag', 75, 47.5005, 19.0535, 47.5000, 19.0525 ] ],	// Castle Hill, the Vaci utca, St Stephen's square
	},
	berlin: {
		lamp: 'lamp_berlin',
		areas: [ { in: [ 52.5130, 13.3760, 52.5220, 13.4020 ], lamp: 'lamp_paris_grand' } ],	// Unter den Linden and the Museum Island
		along: [ { line: [ 52.5145, 13.3500, 52.5163, 13.3777 ], reach: 60, lamp: 'lamp_three' } ],
		laid: [ [ 'granite', 95, 52.5163, 13.3777, 52.5163, 13.3785 ], [ 'granite', 110, 52.5137, 13.3925, 52.5130, 13.3930 ], [ 'granite', 190, 52.5215, 13.3965, 52.5180, 13.3995 ] ],	// Pariser Platz, the Gendarmenmarkt, the Museum Island
	},
	// Florence and Venice: big flagstones from wall to wall.
	florence: { lamp: 'lamp_paris', along: [ { line: [ 43.7695, 11.2555, 43.7730, 11.2560 ], reach: 60, lamp: 'lamp_paris_grand' } ], laid: [ [ 'flag', 640, 43.7740, 11.2560, 43.7670, 11.2510 ] ] },
	venice: { lamp: 'lamp_venice', laid: [ [ 'masegni', 62, 45.4338, 12.3370, 45.4344, 12.3390 ], [ 'flag', 2600, 45.4400, 12.3200, 45.4320, 12.3500 ] ] },
	cologne: {
		lamp: 'lamp_three', areas: [ { in: [ 50.9340, 6.9530, 50.9420, 6.9640 ], lamp: 'lamp_paris' } ],	// the old town by the Rhine
		laid: [ [ 'granite', 240, 50.9385, 6.9600, 50.9360, 6.9610 ], [ 'flag', 120, 50.9413, 6.9565, 50.9408, 6.9590 ], [ 'flag', 20, 50.9400, 6.9565, 50.9362, 6.9545 ] ],	// round the Alter Markt, the cathedral's square, the Hohe Strasse
	},
	munich: {
		lamp: 'lamp_paris', areas: [ { in: [ 48.1330, 11.5650, 48.1430, 11.5830 ], lamp: 'lamp_paris_grand' } ],	// inside its old gates
		laid: [ [ 'flag', 60, 48.1373, 11.5755, 48.1388, 11.5660 ], [ 'granite', 150, 48.1360, 11.5760, 48.1395, 11.5780 ] ],	// Marienplatz to the Karlstor
	},
	hamburg: { lamp: 'lamp_three', areas: [ { in: [ 53.5470, 9.9850, 53.5570, 10.0020 ], lamp: 'lamp_paris_grand' } ], laid: [ [ 'granite', 95, 53.5510, 9.9930, 53.5500, 9.9945 ], [ 'granite', 260, 53.5440, 9.9900, 53.5435, 10.0000 ] ] },	// the Rathausmarkt, the brick warehouses
	brussels: { lamp: 'lamp_paris', along: [ { line: [ 50.8466, 4.3520, 50.8472, 4.3530 ], reach: 90, lamp: 'lamp_paris_grand' } ], laid: [ [ 'granite', 330, 50.8475, 4.3515, 50.8455, 4.3530 ], [ 'granite', 180, 50.8410, 4.3550, 50.8400, 4.3560 ] ] },	// round the Grand-Place, the Sablon
	copenhagen: { lamp: 'lamp_three', areas: [ { in: [ 55.6760, 12.5700, 55.6890, 12.6000 ], lamp: 'lamp_paris' } ], laid: [ [ 'granite', 110, 55.6840, 12.5930, 55.6842, 12.5935 ], [ 'flag', 26, 55.6765, 12.5695, 55.6790, 12.5790, 55.6800, 12.5850 ], [ 'granite', 45, 55.6796, 12.5890, 55.6800, 12.5925 ] ] },	// Amalienborg, Stroget, Nyhavn
	stockholm: { lamp: 'lamp_paris', laid: [ [ 'granite', 330, 59.3265, 18.0700, 59.3235, 18.0715 ], [ 'flag', 22, 59.3290, 18.0665, 59.3345, 18.0630 ] ] },	// Gamla stan, the Drottninggatan
	edinburgh: { lamp: 'lamp_paris', along: [ { line: [ 55.9487, - 3.1960, 55.9503, - 3.1870, 55.9527, - 3.1730 ], reach: 40, lamp: 'lamp_paris_grand' } ], laid: [ [ 'sett', 34, 55.9487, - 3.1960, 55.9503, - 3.1870, 55.9527, - 3.1730 ], [ 'sett', 120, 55.9476, - 3.1955, 55.9478, - 3.1925 ], [ 'sett', 120, 55.9560, - 3.2030, 55.9550, - 3.2060 ] ] },	// the Royal Mile, the Grassmarket, the New Town
	dublin: { lamp: 'lamp_cobra', areas: [ { in: [ 53.3360, - 6.2700, 53.3530, - 6.2480 ], lamp: 'lamp_paris' } ], laid: [ [ 'sett', 130, 53.3455, - 6.2660, 53.3454, - 6.2620 ], [ 'sett', 90, 53.3445, - 6.2570, 53.3440, - 6.2590 ], [ 'flag', 20, 53.3435, - 6.2595, 53.3405, - 6.2610 ] ] },	// Temple Bar, Trinity's front square, Grafton Street
	krakow: { lamp: 'lamp_paris', laid: [ [ 'flag', 130, 50.0617, 19.9373, 50.0616, 19.9376 ], [ 'granite', 330, 50.0640, 19.9390, 50.0575, 19.9375 ] ] },	// the great square, and round it
	warsaw: { lamp: 'lamp_three', areas: [ { in: [ 52.2380, 21.0050, 52.2530, 21.0180 ], lamp: 'lamp_paris' } ], laid: [ [ 'granite', 260, 52.2497, 21.0122, 52.2475, 21.0140 ], [ 'flag', 30, 52.2470, 21.0135, 52.2400, 21.0170 ] ] },	// the old town, the Krakowskie Przedmiescie
	porto: { lamp: 'lamp_paris', laid: [ [ 'granite', 620, 41.1460, - 8.6130, 41.1410, - 8.6130 ], [ 'calcada walks', 2600, 41.1500, - 8.6150, 41.1430, - 8.6150 ] ] },
	segovia: { lamp: 'lamp_paris', laid: [ [ 'flag', 60, 40.9500, - 4.1243, 40.9496, - 4.1236 ], [ 'granite', 260, 40.9500, - 4.1246, 40.9481, - 4.1190 ], [ 'granite', 200, 40.9512, - 4.1285, 40.9500, - 4.1262 ] ] },	// round the Plaza Mayor and down the Calle Real to the aqueduct
	liguria: { lamp: 'lamp_paris' },	// The Cinque Terre.
	bled: { lamp: 'lamp_paris' },
	krumlov: { lamp: 'lamp_paris', laid: [ [ 'setts', 150, 48.8095, 14.3115, 48.8110, 14.3150, 48.8122, 14.3166 ] ] },	// the whole old town, and Latrán under the castle
	nuremberg: { lamp: 'lamp_paris', laid: [ [ 'setts', 330, 49.4573, 11.0745, 49.4562, 11.0765, 49.4540, 11.0772 ], [ 'setts', 90, 49.4538, 11.0722, 49.4532, 11.0742, 49.4531, 11.0795 ], [ 'granite', 60, 49.4520, 11.0776, 49.4505, 11.0790 ] ] },	// the castle's foot, the Tiergärtnertor's square, the great market and down to St Lawrence's
	trier: { lamp: 'lamp_paris', laid: [ [ 'setts', 130, 49.7566, 6.6413, 49.7562, 6.6425, 49.7560, 6.6431 ], [ 'setts', 130, 49.7573, 6.6416, 49.7585, 6.6428, 49.7596, 6.6439 ] ] },	// the market, the cathedral square and the street up to the Black Gate
	heidelberg: { lamp: 'lamp_paris', laid: [ [ 'setts', 420, 49.4105, 8.7000, 49.4117, 8.7090, 49.4110, 8.7120, 49.4122, 8.7131, 49.4131, 8.7096 ] ] },	// the Hauptstrasse and its squares
	toledo: { lamp: 'lamp_paris', laid: [ [ 'granite', 330, 39.8573, - 4.0245, 39.8590, - 4.0215 ], [ 'flag', 60, 39.8570, - 4.0250, 39.8568, - 4.0246 ], [ 'granite', 260, 39.8570, - 4.0300, 39.8572, - 4.0258 ], [ 'flag', 50, 39.8596, - 4.0217, 39.8594, - 4.0213 ] ] },	// the lanes round the cathedral, its square and the Zocodover
	granada: { lamp: 'lamp_paris', laid: [ [ 'flag', 90, 37.1765, - 3.5985, 37.1745, - 3.5995 ], [ 'granite', 330, 37.1815, - 3.5945, 37.1790, - 3.5905 ], [ 'flag', 40, 37.1768, - 3.5908, 37.1764, - 3.5905 ] ] },	// round the cathedral; the Albaicin and the Darro's bank; the cistern square on the hill
	seville: { lamp: 'lamp_paris', along: [ { line: [ 37.3905, - 5.9945, 37.3850, - 5.9935, 37.3815, - 5.9930 ], reach: 40, lamp: 'lamp_paris_grand' } ], laid: [ [ 'flag', 24, 37.3905, - 5.9945, 37.3850, - 5.9935, 37.3815, - 5.9930 ], [ 'granite', 230, 37.3870, - 5.9900, 37.3850, - 5.9890 ] ] },	// the Avenida de la Constitucion, Santa Cruz
	valencia: { lamp: 'lamp_paris', areas: [ { in: [ 39.4500, - 0.3620, 39.4600, - 0.3440 ], lamp: 'lamp_cobra' } ], laid: [ [ 'flag', 260, 39.4765, - 0.3755, 39.4735, - 0.3765 ] ] },	// the old city round the cathedral
	liverpool: { lamp: 'lamp_paris', laid: [ [ 'flag', 150, 53.4052, - 2.9968, 53.4046, - 2.9962 ], [ 'sett', 60, 53.4012, - 2.9925, 53.3990, - 2.9905 ] ] },	// the Pier Head, the dock's quays
	oxford: { lamp: 'lamp_paris', laid: [ [ 'sett', 60, 51.7540, - 1.2542, 51.7530, - 1.2539 ], [ 'flag', 26, 52.2062, 0.1179, 52.2030, 0.1178 ] ] },	// Radcliffe Square's cobbles, King's Parade
	naples: { lamp: 'lamp_paris', laid: [ [ 'sett', 330, 40.8450, 14.2490, 40.8370, 14.2490 ], [ 'flag', 330, 40.8515, 14.2620, 40.8465, 14.2530 ], [ 'sett', 130, 40.8362, 14.2480, 40.8354, 14.2496 ] ] },	// the Via Toledo and the Quarters, the old Greek streets, the Plebiscito
	dresden: { lamp: 'lamp_paris', laid: [ [ 'granite', 260, 51.0512, 13.7405, 51.0530, 13.7440 ], [ 'granite', 170, 51.0540, 13.7362, 51.0532, 13.7385 ] ] },	// the Neumarkt and the Brühl terrace, the Theaterplatz and the Schlossplatz
	riga: { lamp: 'lamp_paris', laid: [ [ 'granite', 470, 56.9455, 24.1030, 56.9530, 24.1085 ] ] },	// the old town between the river and the canal
	strasbourg: { lamp: 'lamp_paris', laid: [ [ 'sett', 330, 48.5822, 7.7500, 48.5810, 7.7475 ], [ 'sett', 210, 48.5802, 7.7415, 48.5806, 7.7440 ] ] },	// the cathedral's island and Petite France
	tallinn: { lamp: 'lamp_paris', laid: [ [ 'granite', 520, 59.4345, 24.7390, 59.4425, 24.7490 ] ] },	// the old town inside its walls, up on Toompea too
	frankfurt: { lamp: 'lamp_three', areas: [ { in: [ 50.1085, 8.6780, 50.1130, 8.6870 ], lamp: 'lamp_paris' } ], laid: [ [ 'sett', 95, 50.1104, 8.6822, 50.1100, 8.6824 ], [ 'flag', 90, 50.1158, 8.6727, 50.1154, 8.6724 ], [ 'flag', 26, 50.1140, 8.6785, 50.1149, 8.6845 ], [ 'flag', 60, 50.1135, 8.6787, 50.1112, 8.6812 ] ] },	// the Römerberg, the Opernplatz, the Zeil, the Hauptwache and the Paulsplatz
	helsinki: { lamp: 'lamp_paris', laid: [ [ 'granite', 300, 60.1705, 24.9500, 60.1685, 24.9545 ] ] },	// round the Senate Square and the market by the harbour
	oslo: { lamp: 'lamp_paris', laid: [ [ 'granite', 60, 59.9169, 10.7290, 59.9120, 10.7480 ], [ 'granite', 180, 59.9112, 10.7320, 59.9108, 10.7345 ] ] },	// Karl Johans gate, the City Hall's square
	reykjavik: { laid: [ [ 'flag', 25, 64.1428, -21.9290, 64.1466, -21.9345 ] ] },	// Skolavordustigur, down from the church
	lucerne: { lamp: 'lamp_paris', laid: [ [ 'granite', 190, 47.0520, 8.3080, 47.0525, 8.3045 ], [ 'granite', 60, 47.0508, 8.3042, 47.0505, 8.3075 ] ] },	// the old town by the river
	salzburg: { lamp: 'lamp_paris', laid: [ [ 'granite', 420, 47.8005, 13.0400, 47.7975, 13.0480 ], [ 'granite', 160, 47.8030, 13.0445, 47.8020, 13.0460 ] ] },	// the old town between the Getreidegasse and the cathedral, the Linzer Gasse
	flanders: { lamp: 'lamp_paris', areas: [ { in: [ 51.2075, 3.2235, 51.2098, 3.2285 ], lamp: 'lamp_paris_grand' } ], laid: [ [ 'granite', 1500, 51.2160, 3.2180, 51.1980, 3.2280 ], [ 'granite', 900, 51.0590, 3.7180, 51.0500, 3.7300 ] ] },	// Bruges' old town, Ghent's
	antwerp: { lamp: 'lamp_paris', areas: [ { in: [ 51.2190, 4.3975, 51.2225, 4.4035 ], lamp: 'lamp_paris_grand' } ], laid: [ [ 'granite', 420, 51.2225, 4.3985, 51.2185, 4.4020 ], [ 'granite', 150, 51.2184, 4.4212, 51.2178, 4.4200 ] ] },	// round the Grote Markt and the cathedral, the station's square
	rotterdam: { laid: [ [ 'brick', 170, 51.9075, 4.4485, 51.9055, 4.4510 ], [ 'flag', 90, 51.9200, 4.4875, 51.9216, 4.4862 ] ] },	// Delfshaven's old harbour in brick, the square before the Markthal and the church
	amalfi: { laid: [ [ 'flag', 60, 40.6341, 14.6026, 40.6337, 14.6030 ], [ 'flag', 60, 40.6281, 14.4866, 40.6277, 14.4874 ] ] },	// Dark flagstones on Amalfi's cathedral square, and by Positano's church
	dalmatia: { lamp: 'lamp_paris', laid: [ [ 'flag', 330, 42.6425, 18.1070, 42.6400, 18.1115 ], [ 'flag', 160, 43.5083, 16.4400, 43.5080, 16.4410 ] ] },	// Dubrovnik inside its walls, Diocletian's palace in Split
	matera: { lamp: 'lamp_paris', laid: [ [ 'flag', 260, 40.6668, 16.6113, 40.6655, 16.6093, 40.6643, 16.6125 ] ] },	// the stone streets of the Sassi
	kotor: { lamp: 'lamp_paris', laid: [ [ 'flag', 180, 42.4249, 18.7699, 42.4246, 18.7712, 42.4240, 18.7718 ], [ 'flag', 60, 42.4249, 18.7699, 42.4256, 18.7709 ] ] },	// the old town's squares
	cyclades: { lamp: 'lamp_paris', laid: [ [ 'flag', 260, 36.4618, 25.3715, 36.4616, 25.3790 ], [ 'flag', 260, 36.4205, 25.4305, 36.4165, 25.4315 ], [ 'flag', 260, 37.4465, 25.3270, 37.4445, 25.3290 ] ] },	// Oia, Fira, Mykonos town
	turin: { lamp: 'lamp_paris', laid: [ [ 'flag', 260, 45.0675, 7.6825, 45.0730, 7.6860 ], [ 'flag', 60, 45.0700, 7.6870, 45.0655, 7.6940 ], [ 'sett', 150, 45.0650, 7.6945, 45.0615, 7.7000 ] ] },	// the big grey slabs of the royal squares and the Via Po, setts in the Piazza Vittorio and over the bridge
	sofia: { lamp: 'lamp_paris', laid: [ [ 'ochre', 150, 42.6957, 23.3335, 42.6958, 23.3318 ], [ 'ochre', 45, 42.6956, 23.3320, 42.6966, 23.3240 ], [ 'ochre', 45, 42.6950, 23.3335, 42.6935, 23.3345 ], [ 'flag', 60, 42.6946, 23.3259, 42.6951, 23.3252 ] ] },	// the yellow bricks from the cathedral down Tsar Osvoboditel to the Largo
	zagreb: { lamp: 'lamp_paris', laid: [ [ 'granite', 170, 45.8163, 15.9737, 45.8150, 15.9736 ], [ 'granite', 75, 45.8146, 15.9788, 45.8142, 15.9787 ], [ 'flag', 90, 45.8131, 15.9770, 45.8131, 15.9780 ] ] },	// the Upper Town; Kaptol before the cathedral; Ban Jelacic's square
	geneva: { lamp: 'lamp_paris', laid: [ [ 'setts', 330, 46.2020, 6.1455, 46.2000, 6.1500 ], [ 'flag', 60, 46.2014, 6.1480, 46.2012, 6.1483 ] ] },	// the old town on its hill, the cathedral's square
	zurich: { lamp: 'lamp_paris', laid: [ [ 'setts', 260, 47.3722, 8.5440, 47.3702, 8.5445 ], [ 'setts', 230, 47.3710, 8.5405, 47.3697, 8.5402 ], [ 'flag', 120, 47.3658, 8.5463, 47.3655, 8.5466 ] ] },	// both halves of the old town; the square before the opera
	gdansk: { lamp: 'lamp_three', laid: [ [ 'flag', 60, 54.3478, 18.6559, 54.3487, 18.6532, 54.3497, 18.6484 ], [ 'granite', 330, 54.3500, 18.6530, 54.3515, 18.6545 ] ] },	// the Long Market and Long Street flagged, the lanes round St Mary's cobbled
	york: { lamp: 'lamp_paris', laid: [ [ 'setts', 70, 53.9597, - 1.0803, 53.9588, - 1.0798 ], [ 'flag', 150, 53.9623, - 1.0835, 53.9610, - 1.0822, 53.9600, - 1.0815 ] ] },	// the Shambles' cobbles, the flagged streets below the Minster
	bath: { lamp: 'lamp_paris', laid: [ [ 'setts', 60, 51.3867, - 2.3685, 51.3873, - 2.3677, 51.3869, - 2.3693 ], [ 'flag', 110, 51.3814, - 2.3595, 51.3822, - 2.3603 ] ] },	// the cobbles before the Royal Crescent, the flagstones round the Abbey
	bern: { lamp: 'lamp_paris', laid: [ [ 'setts', 330, 46.9482, 7.4530, 46.9479, 7.4480 ], [ 'setts', 230, 46.9478, 7.4440, 46.9474, 7.4425 ], [ 'flag', 70, 46.94725, 7.4442, 46.9472, 7.4441 ] ] },	// the old town from the Nydegg to the station; the parliament's square
	bucharest: { lamp: 'lamp_paris', laid: [ [ 'sett', 200, 44.4320, 26.1010, 44.4300, 26.1040 ], [ 'flag', 90, 44.4275, 26.0912, 44.4270, 26.0925 ] ] },	// the lanes of the Lipscani quarter; the great square before the Parliament
	valletta: { lamp: 'lamp_paris', laid: [ [ 'flag', 45, 35.8965, 14.5095, 35.8990, 14.5132, 35.9010, 14.5162 ], [ 'flag', 60, 35.8986, 14.5136, 35.8985, 14.5141 ] ] },	// Republic Street and the palace square
	avignon: { lamp: 'lamp_paris', laid: [ [ 'setts', 330, 43.9520, 4.8070, 43.9490, 4.8055 ], [ 'flag', 90, 43.9507, 4.8064, 43.9515, 4.8064 ] ] },	// the Popes' square and the lanes round it
	colmar: { lamp: 'lamp_paris', laid: [ [ 'setts', 330, 48.0785, 7.3570, 48.0765, 7.3580, 48.0745, 7.3592 ] ] },	// the old town
	lyon: { lamp: 'lamp_paris', laid: [ [ 'setts', 130, 45.7655, 4.8278, 45.7630, 4.8275, 45.7600, 4.8262 ], [ 'flag', 110, 45.7673, 4.8330, 45.7674, 4.8343 ], [ 'gravel', 43, 45.75749, 4.83082, 45.7570, 4.83298 ], [ 'gravel', 43, 45.75824, 4.83117, 45.75775, 4.83333 ] ] },	// the Place Bellecour's red gravel; old Lyon's lanes below the hill; the Place des Terreaux
	marseille: { lamp: 'lamp_paris', laid: [ [ 'flag', 120, 43.2953, 5.3743, 43.2966, 5.3700 ], [ 'flag', 150, 43.2985, 5.3690, 43.2978, 5.3672 ] ] },	// the Old Port's quays; the Panier's lanes
	hallstatt: { lamp: 'lamp_paris', laid: [ [ 'setts', 110, 47.5634, 13.6493, 47.5623, 13.6494, 47.5613, 13.6489 ] ] },	// the lane along the lake, and the market
	rothenburg: { lamp: 'lamp_paris', laid: [ [ 'setts', 420, 49.3795, 10.1790, 49.3770, 10.1790, 49.3735, 10.1800 ] ] },	// the whole old town
	carcassonne: { lamp: 'lamp_paris', laid: [ [ 'setts', 235, 43.2080, 2.3632, 43.2060, 2.3645, 43.2050, 2.3634 ] ] },	// cobbled lanes inside the walls
	mostar: { lamp: 'lamp_paris', laid: [ [ 'setts', 130, 43.3373, 17.8146, 43.3376, 17.8154, 43.3383, 17.8153 ] ] },	// the bazaar's cobbles, both sides of the Old Bridge
	siena: { lamp: 'lamp_paris', laid: [ [ 'campo', 58, 43.318197, 11.331807, 43.318425, 11.331424 ], [ 'flag', 420, 43.3190, 11.3290, 43.3190, 11.3325 ] ] },	// the Campo's fan of brick, grey flags in every street round it
	bologna: { lamp: 'lamp_paris', laid: [ [ 'flag', 420, 44.4925, 11.3395, 44.4960, 11.3480 ] ] },	// the pavement round the Piazza Maggiore and the towers
	verona: { lamp: 'lamp_paris', laid: [ [ 'flag', 520, 45.4395, 10.9930, 45.4425, 10.9980 ], [ 'flag', 160, 45.4450, 10.9990, 45.4470, 10.9992 ] ] },	// the old town in the river's bend: the Bra, the Via Mazzini, the Piazza delle Erbe
	pisa: { lamp: 'lamp_paris', laid: [ [ 'flag', 420, 43.7190, 10.4010, 43.7165, 10.4015 ] ] },
	moscow: {
		lamp: 'lamp_three', areas: [ { in: [ 55.7500, 37.6120, 55.7580, 37.6300 ], lamp: 'lamp_paris_grand' } ],	// round the Kremlin
		laid: [ [ 'granite', 75, 55.7552, 37.6185, 55.7525, 37.6225 ], [ 'flag', 26, 55.7560, 37.6200, 55.7590, 37.6250 ] ],	// Red Square, the Nikolskaya
	},
	petersburg: {
		lamp: 'lamp_paris', along: [ { line: [ 59.9365, 30.3130, 59.9355, 30.3260, 59.9325, 30.3480 ], reach: 40, lamp: 'lamp_paris_grand' }, { line: [ 59.9390, 30.3150, 59.9385, 30.3165 ], reach: 130, lamp: 'lamp_paris_grand' } ],	// the Nevsky, Palace Square
		laid: [ [ 'granite', 150, 59.9392, 30.3150, 59.9388, 30.3165 ], [ 'flag walks', 2600, 59.9400, 30.3050, 59.9330, 30.3350 ] ],
	},
	// Spain's: Barcelona's grey tiles with a flower in each and the great lamps of the Passeig de Gracia, Madrid's granite.
	iberia: {
		areas: [
			{ in: [ 41.3750, 2.1690, 41.3880, 2.1860 ], lamp: 'lamp_paris' },	// Barcelona's old town
			{ in: [ 41.3700, 2.1300, 41.4150, 2.2050 ], lamp: 'lamp_paris_grand' },
			{ in: [ 40.4060, - 3.7160, 40.4270, - 3.6900 ], lamp: 'lamp_paris' },	// Madrid's middle
		],
		along: [ { line: [ 41.3880, 2.1690, 41.3985, 2.1575 ], reach: 32, lamp: 'lamp_gracia' }, { line: [ 40.4185, - 3.6970, 40.4205, - 3.7065, 40.4235, - 3.7115 ], reach: 26, lamp: 'lamp_paris_grand' } ],
		laid: [
			[ 'flag', 420, 41.3850, 2.1760, 41.3815, 2.1790 ], [ 'panot walks', 3600, 41.4000, 2.1500, 41.3950, 2.1850 ],
			[ 'granite', 130, 40.4155, - 3.7074, 40.4168, - 3.7038 ], [ 'flag walks', 1500, 40.4180, - 3.7100, 40.4170, - 3.6950 ],
		],
	},
	// Portugal's: Lisbon's black and white mosaics, granite setts up its hills, waves on the Rossio.
	med: {
		areas: [ { in: [ 38.7000, - 9.1600, 38.7250, - 9.1250 ], lamp: 'lamp_paris' }, { in: [ 41.1350, - 8.6250, 41.1500, - 8.6000 ], lamp: 'lamp_paris' } ],
		along: [ { line: [ 38.7065, - 9.1365, 38.7150, - 9.1400, 38.7255, - 9.1500 ], reach: 50, lamp: 'lamp_paris_grand' } ],
		laid: [ [ 'wave', 62, 38.7145, - 9.1397, 38.7134, - 9.1392 ], [ 'calcada', 620, 38.7140, - 9.1430, 38.7110, - 9.1310 ], [ 'calcada walks', 5000, 38.7250, - 9.1500, 38.7000, - 9.1900 ], [ 'calcada', 700, 41.1450, - 8.6130, 41.1420, - 8.6110 ] ],
	},
	milan: {
		areas: [ { in: [ 45.4580, 9.1750, 45.4760, 9.2000 ], lamp: 'lamp_paris_grand' } ],	// inside its ring
		laid: [ [ 'flag', 330, 45.4655, 9.1890, 45.4640, 9.1910 ] ],	// round the cathedral
	},
	riviera: {
		lamp: 'lamp_three',
		areas: [ { in: [ 43.6930, 7.2720, 43.6990, 7.2790 ], lamp: 'lamp_paris' }, { in: [ 43.7290, 7.4180, 43.7325, 7.4260 ], lamp: 'lamp_paris' } ],	// Nice's old town, Monaco's rock
		laid: [ [ 'damier', 56, 43.696430, 7.270671, 43.698020, 7.269647 ], [ 'flag', 260, 43.6975, 7.2755, 43.6955, 7.2760 ], [ 'flag', 170, 43.7306, 7.4240, 43.7312, 7.4200 ], [ 'flag', 60, 43.7392, 7.4280, 43.7396, 7.4270 ] ],
	},
	aegean: { areas: [ { in: [ 37.9680, 23.7180, 37.9780, 23.7380 ], lamp: 'lamp_paris' } ], laid: [ [ 'flag', 360, 37.9735, 23.7290, 37.9700, 23.7250 ] ] },	// Athens' Plaka
	turkey: { areas: [ { in: [ 41.0030, 28.9700, 41.0130, 28.9830 ], lamp: 'lamp_paris_grand' }, { in: [ 41.0220, 28.9700, 41.0380, 28.9870 ], lamp: 'lamp_paris' } ], laid: [ [ 'granite', 330, 41.0065, 28.9770, 41.0100, 28.9800 ], [ 'granite', 260, 41.0255, 28.9740, 41.0340, 28.9780 ] ] },	// Sultanahmet; Galata and Istiklal
	// Rio: Copacabana's black and white waves underfoot, white stone with black diamonds along Ipanema and in the middle, setts up in Santa Teresa and Lapa; iron lanterns there.
	// (paving: what the whole city's sidewalks are laid with, laid-streets.js.)
	rio: {
		paving: 'mosaic',
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 22.9155, - 43.1870, - 22.9080, - 43.1740 ], lamp: 'lamp_globes' },
			{ in: [ - 22.9330, - 43.2050, - 22.9155, - 43.1790 ], lamp: 'lamp_lantern' },
		],
		laid: [
			[ 'waves', 42, - 22.96360, - 43.17080, - 22.96550, - 43.17450, - 22.96760, - 43.17850, - 22.96910, - 43.18080, - 22.97120, - 43.18380, - 22.97300, - 43.18560, - 22.97500, - 43.18720, - 22.97750, - 43.18860, - 22.98000, - 43.18950, - 22.98300, - 43.18975, - 22.98530, - 43.18920 ],
			[ 'diamonds', 45, - 22.98760, - 43.19360, - 22.98690, - 43.20600, - 22.98740, - 43.22400 ],
			[ 'diamonds', 30, - 22.90150, - 43.17810, - 22.90650, - 43.17740, - 22.91280, - 43.17600 ],
			[ 'setts', 8, - 22.91560, - 43.18000, - 22.91800, - 43.18130, - 22.92000, - 43.18500 ],
		],
	},
	// Toronto: steel posts with an arm, the old acorns in Yorkville, Cabbagetown and by the market; brick lanes at the Distillery; the streetcars' wires.
	toronto: {
		lamp: 'lamp_cobra', trolley: () => import( './looks/toronto-trolley.js' ),
		areas: [
			{ in: [ 43.6495, - 79.3620, 43.6515, - 79.3560 ], lamp: 'lamp_lantern' },
			{ in: [ 43.6470, - 79.3760, 43.6500, - 79.3690 ], lamp: 'lamp_acorn' },
			{ in: [ 43.6690, - 79.3970, 43.6725, - 79.3870 ], lamp: 'lamp_acorn' },
			{ in: [ 43.6620, - 79.3720, 43.6700, - 79.3630 ], lamp: 'lamp_acorn' },
		],
		laid: [ [ 'brick', 45, 43.65050, - 79.36110, 43.65010, - 79.35750 ] ],
	},
	// Mexico City: stone underfoot in the old middle, iron lamps there, in Coyoacan and round Condesa's parks.
	mexico: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 19.4280, - 99.1420, 19.4400, - 99.1280 ], lamp: 'lamp_globes' },
			{ in: [ 19.4335, - 99.1480, 19.4375, - 99.1420 ], lamp: 'lamp_globes' },
			{ in: [ 19.3440, - 99.1700, 19.3540, - 99.1580 ], lamp: 'lamp_lantern' },
			{ in: [ 19.4080, - 99.1760, 19.4160, - 99.1660 ], lamp: 'lamp_acorn' },
		],
		laid: [
			[ 'stone', 8, 19.43360, - 99.14080, 19.43290, - 99.13400 ],
			[ 'stone', 95, 19.43260, - 99.13400, 19.43270, - 99.13220 ],
			[ 'setts', 9, 19.34960, - 99.17000, 19.34930, - 99.16200 ],
		],
	},
	// Cape Town: Bo-Kaap's cobbled streets, iron lamps there, round the Company's Garden and at the Waterfront, awnings along the streets of shops.
	capetown: {
		canopies: 0.5, solid: 0.8, deep: 2.6, lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 33.9245, 18.4110, - 33.9165, 18.4165 ], lamp: 'lamp_lantern', canopies: 0 },
			{ in: [ - 33.9310, 18.4120, - 33.9225, 18.4215 ], lamp: 'lamp_acorn' },
			{ in: [ - 33.9095, 18.4150, - 33.9005, 18.4240 ], lamp: 'lamp_globes', canopies: 0.2 },
			{ in: [ - 33.9225, 18.4215, - 33.9130, 18.4330 ], canopies: 0.2 },
		],
		laid: [
			[ 'setts', 7, - 33.91960, 18.41480, - 33.92180, 18.41330 ],
			[ 'setts', 7, - 33.92060, 18.41560, - 33.91930, 18.41360 ],
			[ 'setts', 50, - 33.92240, 18.42020, - 33.92270, 18.42060 ],
		],
	},
	// Melbourne: awnings over the footpaths of nearly every street of shops, the trams' wires, bluestone lanes off the city's streets.
	melbourne: {
		canopies: 0.84, solid: 1, deep: 2.8, trolley: () => import( './looks/melbourne-trolley.js' ),
		areas: [
			// Spring Street, the gardens and Collins Street's top end: green iron lamps.
			{ in: [ - 37.8165, 144.9700, - 37.8030, 144.9790 ], lamp: 'lamp_acorn', canopies: 0.25 },
			// Carlton, Fitzroy, and St Kilda by the bay.
			{ in: [ - 37.8060, 144.9640, - 37.7940, 144.9800 ], lamp: 'lamp_acorn' },
			{ in: [ - 37.8700, 144.9700, - 37.8590, 144.9850 ], lamp: 'lamp_globes' },
			// Docklands and Southbank's towers.
			{ in: [ - 37.8260, 144.9330, - 37.8110, 144.9515 ], canopies: 0.3, solid: 0.2 },
			{ in: [ - 37.8290, 144.9550, - 37.8200, 144.9700 ], canopies: 0.35, solid: 0.3 },
		],
		laid: [
			[ 'setts', 7, - 37.81710, 144.96545, - 37.81790, 144.96580 ],
			[ 'setts', 7, - 37.81610, 144.96555, - 37.81690, 144.96590 ],
			[ 'setts', 7, - 37.81225, 144.96075, - 37.81405, 144.96155 ],
			[ 'setts', 6, - 37.81655, 144.96915, - 37.81590, 144.96885 ],
		],
	},
	// São Paulo: black and white stones underfoot in the old middle, Liberdade's red posts and white lanterns, globes round the cathedral, setts in the lane of painted walls.
	saopaulo: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 23.5640, - 46.6380, - 23.5535, - 46.6310 ], lamp: 'lamp_suzuran' },
			{ in: [ - 23.5535, - 46.6400, - 23.5420, - 46.6310 ], lamp: 'lamp_globes' },
		],
		laid: [
			[ 'calcada', 260, - 23.5505, - 46.6345, - 23.5450, - 46.6365 ],
			[ 'calcada', 150, - 23.5455, - 46.6425, - 23.5435, - 46.6410 ],
			[ 'setts', 7, - 23.55650, - 46.68640, - 23.55500, - 46.68600 ],
		],
	},
	// Buenos Aires: the old lanterns along Avenida de Mayo and in San Telmo and La Boca, and granite setts in their streets.
	buenosaires: {
		paving: 'tiles',
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 34.6280, - 58.3790, - 34.6135, - 58.3660 ], lamp: 'lamp_lantern' },
			{ in: [ - 34.6420, - 58.3680, - 34.6350, - 58.3580 ], lamp: 'lamp_lantern' },
			{ in: [ - 34.6105, - 58.3930, - 34.6070, - 58.3700 ], lamp: 'lamp_globes' },
			{ in: [ - 34.5920, - 58.3960, - 34.5830, - 58.3850 ], lamp: 'lamp_acorn' },
		],
		laid: [
			[ 'setts', 9, - 34.61280, - 58.37130, - 34.62200, - 58.37180, - 34.62800, - 58.37020 ],
			[ 'setts', 60, - 34.62080, - 58.37300, - 34.62080, - 58.37000 ],
			[ 'setts', 70, - 34.63980, - 58.36310, - 34.63840, - 58.36190 ],
			[ 'setts', 9, - 34.58800, - 58.43060, - 34.58400, - 58.42600 ],
		],
	},
	// Chicago: steel posts with an arm, and State Street's green ones with two lanterns through the Loop and up Michigan Avenue; low ones by the old shops.
	chicago: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 41.8670, - 87.6400, 41.8890, - 87.6165 ], lamp: 'lamp_state' }, { in: [ 41.8890, - 87.6262, 41.9012, - 87.6225 ], lamp: 'lamp_state' },
			{ in: [ 41.9008, - 87.6400, 41.9200, - 87.6240 ], lamp: 'lamp_acorn' }, { in: [ 41.9420, - 87.6620, 41.9545, - 87.6480 ], lamp: 'lamp_banner' }, { in: [ 41.8480, - 87.6360, 41.8560, - 87.6300 ], lamp: 'lamp_dragon' },
		],
	},
	// Los Angeles: steel posts with an arm; white globes, two to a post, on Broadway, Wilshire and Hollywood Boulevard; low ones in Beverly Hills' and Westwood's villages.
	losangeles: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 34.0590, - 118.2450, 34.0700, - 118.2340 ], lamp: 'lamp_dragon' }, { in: [ 34.0350, - 118.2660, 34.0580, - 118.2380 ], lamp: 'lamp_twin' }, { in: [ 34.0990, - 118.3560, 34.1040, - 118.3080 ], lamp: 'lamp_twin' },
			{ in: [ 34.0640, - 118.4110, 34.0745, - 118.3960 ], lamp: 'lamp_acorn' }, { in: [ 34.0580, - 118.4500, 34.0660, - 118.4400 ], lamp: 'lamp_acorn' }, { in: [ 34.0850, - 118.3930, 34.0985, - 118.3560 ], lamp: 'lamp_banner' }, { in: [ 34.0050, - 118.5050, 34.0220, - 118.4850 ], lamp: 'lamp_acorn' },
		],
		along: [ { line: [ 34.0500, - 118.2600, 34.0580, - 118.2780, 34.0618, - 118.3000, 34.0622, - 118.3600 ], reach: 26, lamp: 'lamp_twin' } ],
	},
	// Las Vegas: tall posts with banners down the Strip and Fremont Street, steel ones with an arm everywhere else.
	vegas: { lamp: 'lamp_cobra', areas: [ { in: [ 36.0850, - 115.1790, 36.1500, - 115.1500 ], lamp: 'lamp_banner' }, { in: [ 36.1650, - 115.1500, 36.1745, - 115.1320 ], lamp: 'lamp_banner' } ] },
	vancouver: {
		canopies: 0.35, solid: 0.35, fill: true,
		trolley: () => import( './looks/vancouver-trolley.js' ),
		areas: [
			// Gastown: iron posts with five globes, brick underfoot, cloth awnings more than glass.
			{ in: [ 49.2822, - 123.1118, 49.2862, - 123.0992 ], lamp: 'lamp_globes', canopies: 0.15 },
			// Chinatown: red posts with a gold dragon.
			{ in: [ 49.2772, - 123.1068, 49.2822, - 123.0958 ], lamp: 'lamp_dragon', canopies: 0.3 },
			// Yaletown: steel canopies over the old loading docks.
			{ in: [ 49.2722, - 123.1245, 49.2782, - 123.1165 ], lamp: 'lamp_acorn', canopies: 0.85, solid: 0.6 },
			// Granville Island and the West End's side streets: low posts.
			{ in: [ 49.2675, - 123.1385, 49.2735, - 123.1295 ], lamp: 'lamp_acorn', canopies: 0.2 },
			// Robson, Denman and Davie, and all of downtown: tall posts with banners and baskets of flowers.
			{ in: [ 49.2852, - 123.1405, 49.2925, - 123.1262 ], lamp: 'lamp_banner', canopies: 0.6 },
			{ in: [ 49.2735, - 123.1290, 49.2915, - 123.0990 ], lamp: 'lamp_banner', canopies: 0.68, solid: 0.25 },
			{ in: [ 49.2770, - 123.1480, 49.2935, - 123.1262 ], lamp: 'lamp_acorn', canopies: 0.4 },
			// North Vancouver's Lower Lonsdale.
			{ in: [ 49.3085, - 123.0860, 49.3230, - 123.0690 ], lamp: 'lamp_banner', canopies: 0.5 },
			// Central Lonsdale, up the hill to the highway: the same posts and their banners.
			{ in: [ 49.3230, - 123.0765, 49.3345, - 123.0685 ], lamp: 'lamp_banner', canopies: 0.45, solid: 0.5 },
			// The District's villages, by its own list of light poles: Edgemont's low red ones, Deep Cove's black ones.
			{ in: [ 49.3345, - 123.1050, 49.3395, - 123.0975 ], lamp: 'lamp_dome_red', canopies: 0.3, solid: 0.8 },
			{ in: [ 49.3262, - 122.9570, 49.3305, - 122.9455 ], lamp: 'lamp_dome', canopies: 0.25, solid: 0.8 },
			// The Village at Park Royal.
			{ in: [ 49.3243, - 123.1450, 49.3263, - 123.1405 ], lamp: 'lamp_lantern', canopies: 0.7, solid: 0.8 },
			// Ambleside and Dundarave, along Marine Drive in West Vancouver.
			{ in: [ 49.3250, - 123.1640, 49.3295, - 123.1470 ], lamp: 'lamp_banner', canopies: 0.45 },
			{ in: [ 49.3325, - 123.1880, 49.3365, - 123.1790 ], lamp: 'lamp_acorn', canopies: 0.35, solid: 0.6 },
		],
		laid: [
			// Water Street, Alexander and Carrall Streets, from Maple Tree Square: red brick; Granville Street's mall: grey stone.
			[ 'brick', 12, 49.28467, - 123.11095, 49.28432, - 123.10881, 49.28388, - 123.10640, 49.28349, - 123.10433 ],
			[ 'brick', 10, 49.28349, - 123.10433, 49.28355, - 123.10349, 49.28377, - 123.10218, 49.28411, - 123.10029 ],
			[ 'brick', 10, 49.28399, - 123.10430, 49.28248, - 123.10431, 49.28148, - 123.10434 ],
			[ 'stone', 13, 49.27926, - 123.12304, 49.28249, - 123.11814, 49.28532, - 123.11388 ],
		],
	},
};

const DEGREE = 111195;

/**
 * A city's character with its own metres: { lampAt( e, n ), canopiesAt( e, n ), trolley: [ [ e, n, ... ] ], ... }, or null.
 * @param city its record: region, origin [ lat, lon ], cos
 */
const known = new WeakMap(), lines = new Map();
export function characterOf( city ) {

	const own = CHARACTER[ city?.region ];
	if ( ! own ) return null;
	if ( known.has( city ) ) return known.get( city );
	const [ lat0, lon0 ] = city.origin, cos = city.cos ?? Math.cos( lat0 * Math.PI / 180 );
	const metres = line => { const out = []; for ( let i = 0; i + 1 < line.length; i += 2 ) out.push( ( line[ i + 1 ] - lon0 ) * DEGREE * cos, ( line[ i ] - lat0 ) * DEGREE ); return out; };
	const areaAt = ( e, n ) => {

		const lat = lat0 + n / DEGREE, lon = lon0 + e / ( DEGREE * cos );
		return own.areas?.find( ( { in: [ s, w, north, east ] } ) => lat >= s && lat <= north && lon >= w && lon <= east ) ?? own;

	};
	const along = ( own.along ?? [] ).map( way => ( { ...way, line: metres( way.line ) } ) );
	const alongAt = ( e, n ) => along.find( ( { line, reach } ) => { for ( let i = 2; i + 1 < line.length; i += 2 ) { const x = line[ i - 2 ], y = line[ i - 1 ], u = line[ i ] - x, v = line[ i + 1 ] - y, t = Math.max( 0, Math.min( 1, ( ( e - x ) * u + ( n - y ) * v ) / ( u * u + v * v || 1 ) ) ); if ( Math.hypot( e - x - u * t, n - y - v * t ) < reach ) return true; } return false; } );
	const made = {
		paving: own.paving, fill: !! own.fill, canopies: own.canopies !== undefined || !! own.areas?.some( area => area.canopies ),
		lampAt: ( e, n ) => alongAt( e, n )?.lamp ?? areaAt( e, n ).lamp ?? own.lamp ?? 'lamp',
		canopiesAt: ( e, n ) => { const area = areaAt( e, n ); return [ area.canopies ?? own.canopies ?? 0, area.solid ?? own.solid ?? 0 ]; },
		deep: own.deep,
		get trolley() { return ( lines.get( city.region ) ?? [] ).map( metres ); },
		// (Only what's near: a region can have several cities.)
		laid: ( own.laid ?? [] ).map( ( [ kind, wide, ...line ] ) => ( { kind, wide, line: metres( line ) } ) ).filter( ( { line } ) => line.some( ( v, i ) => i % 2 === 0 && Math.hypot( v, line[ i + 1 ] ) < 30000 ) ),
	};
	known.set( city, made );
	return made;

}

// The files it needs, before the city's built (once a region; the squares past the first have them then).
export async function loadCharacter( region ) {

	const own = CHARACTER[ region ];
	if ( ! own?.trolley || lines.has( region ) ) return;
	try { lines.set( region, ( await own.trolley() ).default ); } catch ( err ) { console.warn( 'City Drive: no trolley wires', err ); }

}
