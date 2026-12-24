// The lamp posts and laid streets of Montreal, Philadelphia, Honolulu and San Diego, as character-america.js has four others'.
export const NORTHERN_CHARACTER = {
	// Montreal: iron lanterns and paving stones by the old port, globes on Mount Royal and round Carré Saint-Louis, plain arms elsewhere.
	montreal: {
		lamp: 'lamp_cobra', canopies: 0.08, solid: 0.5,
		areas: [
			{ in: [ 45.4985, - 73.5605, 45.5128, - 73.5485 ], lamp: 'lamp_lantern', canopies: 0 },
			{ in: [ 45.5140, - 73.5735, 45.5185, - 73.5660 ], lamp: 'lamp_acorn' },
			{ in: [ 45.5000, - 73.5800, 45.5075, - 73.5680 ], lamp: 'lamp_acorn' },
			{ in: [ 45.5050, - 73.5620, 45.5100, - 73.5580 ], lamp: 'lamp_dragon' },
		],
		// (Rue Saint-Paul, Place Jacques-Cartier, Place d'Armes and rue Saint-Amable.)
		laid: [ [ 'setts', 8, 45.50080, - 73.55590, 45.50400, - 73.55440, 45.50730, - 73.55260, 45.50930, - 73.55090 ], [ 'setts', 24, 45.50850, - 73.55370, 45.50720, - 73.55210 ], [ 'setts', 30, 45.50480, - 73.55740, 45.50450, - 73.55690 ], [ 'setts', 5, 45.50740, - 73.55360, 45.50800, - 73.55310 ] ],
	},
	// Philadelphia: lanterns and cobbles round Independence Hall and in Society Hill and Old City, twin globes on the Parkway, Elfreth's Alley.
	philadelphia: {
		lamp: 'lamp_cobra', canopies: 0.12, solid: 0.6,
		areas: [
			{ in: [ 39.9410, - 75.1530, 39.9560, - 75.1390 ], lamp: 'lamp_lantern', canopies: 0.05 },
			{ in: [ 39.9430, - 75.1780, 39.9510, - 75.1600 ], lamp: 'lamp_acorn' },
			{ in: [ 39.9550, - 75.1530, 39.9595, - 75.1570 ], lamp: 'lamp_dragon' },
		],
		along: [ { line: [ 39.9540, - 75.1650, 39.9645, - 75.1795 ], reach: 60, lamp: 'lamp_globes' } ],
		laid: [ [ 'stone', 5, 39.95275, - 75.14140, 39.95290, - 75.14300 ], [ 'stone', 7, 39.94790, - 75.14640, 39.94810, - 75.14480 ], [ 'brick', 12, 39.94830, - 75.14920, 39.94870, - 75.15120 ] ],
	},
	// Honolulu: green iron lanterns in Chinatown, globes along Kalākaua and by the palace, canopies over the walks downtown.
	honolulu: {
		lamp: 'lamp_cobra', canopies: 0.2, solid: 0.6,
		areas: [
			{ in: [ 21.3098, - 157.8655, 21.3150, - 157.8605 ], lamp: 'lamp_lantern', canopies: 0.7 },
			{ in: [ 21.3040, - 157.8620, 21.3098, - 157.8550 ], lamp: 'lamp_acorn' },
			{ in: [ 21.2690, - 157.8420, 21.2880, - 157.8210 ], lamp: 'lamp_acorn', canopies: 0.1 },
		],
	},
	// San Diego: the Gaslamp Quarter's five-globed lamps and brick walks, awnings along Fifth Avenue, Spanish iron in Balboa Park.
	sandiego: {
		lamp: 'lamp_cobra', canopies: 0.15, solid: 0.4,
		areas: [
			{ in: [ 32.7060, - 117.1625, 32.7160, - 117.1575 ], lamp: 'lamp_globes', canopies: 0.45 },
			{ in: [ 32.7280, - 117.1560, 32.7350, - 117.1440 ], lamp: 'lamp_acorn', canopies: 0 },
			{ in: [ 32.7200, - 117.1720, 32.7260, - 117.1650 ], lamp: 'lamp_acorn' },
			{ in: [ 32.7490, - 117.2010, 32.7570, - 117.1930 ], lamp: 'lamp_lantern' },
		],
	},
};
