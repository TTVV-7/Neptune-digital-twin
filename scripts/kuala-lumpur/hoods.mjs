// What each part of Kuala Lumpur is built of, for all the buildings nothing else is known of (see ../singapore/hoods.mjs for how
// this list goes: the first ring a building's in is its own). CITY_LOOKS=kuala-lumpur node scripts/make-looks.mjs puts these in the game's file.

const TILES = [ '#a65f45', '#9b5a42', '#b36b4e', '#8f5240', '#a97459' ], RUST = [ '#8a6a58', '#9a5a44', '#8f8a84', '#6f7f86', '#a0826c' ];
const shophouses = { shops: true, busy: true, homes: false, typical: 10.5, broad: 1, low: [ 'sg_shophouse' ], shop: [ 'sg_shophouse' ], brick: [ 'sg_shophouse' ], roof: { low: [ 8, 'hipped', 0.5, TILES ] } };
const glass = { homes: false, offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_blue' ], towers: [ 'glass_blue', 'glass_fins', 'balcony_tower', 'tower_white' ] };

export default [
	// The old Secretariat's end of the padang: brick and white bands.
	{ name: 'Merdeka Square', ring: [ [ 3.1510, 101.6915 ], [ 3.1510, 101.6955 ], [ 3.1462, 101.6955 ], [ 3.1462, 101.6915 ] ], look: { homes: false, typical: 11, broad: 1.2, low: [ 'pale' ], mid: [ 'pale', 'concrete_office' ], paint: { pale: [ '#efe6d2', '#d9a58a', '#c98468', '#f4efe2' ] }, roof: { low: [ 7, 'hipped', 0.5, TILES ] } } },
	{ name: 'Petaling Street and Chinatown', ring: [ [ 3.1478, 101.6950 ], [ 3.1478, 101.7005 ], [ 3.1435, 101.7020 ], [ 3.1385, 101.7000 ], [ 3.1390, 101.6955 ] ], look: { ...shophouses, mid: [ 'concrete_office', 'tower_white' ] } },
	{ name: 'Masjid India and Tuanku Abdul Rahman', ring: [ [ 3.1610, 101.6935 ], [ 3.1610, 101.7005 ], [ 3.1478, 101.7005 ], [ 3.1478, 101.6955 ] ], look: { ...shophouses, typical: 12, mid: [ 'concrete_office', 'tower_white' ] } },
	{ name: 'Brickfields', ring: [ [ 3.1345, 101.6845 ], [ 3.1345, 101.6925 ], [ 3.1240, 101.6900 ], [ 3.1240, 101.6830 ] ], look: { ...shophouses, paint: { sg_shophouse: [ '#f4c95a', '#7fb8d8', '#e87f6a', '#b7d08a', '#f2a45a', '#d98ab0', '#f1e6cc', '#a99ad0' ] } } },
	{ name: 'KL Sentral', ring: [ [ 3.1375, 101.6825 ], [ 3.1375, 101.6900 ], [ 3.1300, 101.6860 ], [ 3.1300, 101.6825 ] ], look: { ...glass, typical: 45, broad: 1.2, mid: [ 'glass_banded', 'concrete_office' ] } },
	{ name: 'KLCC and Ampang Road', ring: [ [ 3.1650, 101.7055 ], [ 3.1630, 101.7230 ], [ 3.1510, 101.7230 ], [ 3.1510, 101.7055 ] ], look: { ...glass, typical: 55, broad: 1.2, mid: [ 'glass_banded', 'tower_white' ], low: [ 'concrete_office', 'glass_banded' ] } },
	{ name: 'Bukit Bintang', ring: [ [ 3.1510, 101.7060 ], [ 3.1510, 101.7180 ], [ 3.1405, 101.7180 ], [ 3.1405, 101.7060 ] ], look: { shops: true, busy: true, typical: 17, broad: 1.6, low: [ 'sg_shophouse', 'concrete_office' ], mid: [ 'concrete_office', 'glass_banded', 'tower_white' ], towers: [ 'glass_blue', 'tower_white', 'balcony_tower' ] } },
	{ name: 'Tun Razak Exchange', ring: [ [ 3.1460, 101.7150 ], [ 3.1460, 101.7240 ], [ 3.1375, 101.7240 ], [ 3.1375, 101.7150 ] ], look: { ...glass, typical: 60, broad: 1.2, mid: [ 'glass_banded' ] } },
	{ name: 'The Golden Triangle', ring: [ [ 3.1610, 101.7005 ], [ 3.1580, 101.7055 ], [ 3.1510, 101.7060 ], [ 3.1478, 101.7060 ], [ 3.1478, 101.7005 ] ], look: { ...glass, typical: 32, broad: 1.4, mid: [ 'concrete_office', 'glass_banded', 'tower_white' ], low: [ 'concrete_office', 'sg_shophouse' ] } },
	// The Malay village in the towers' shadow: wooden houses on stilts, tin roofs gone to rust.
	{ name: 'Kampung Baru', ring: [ [ 3.1705, 101.6995 ], [ 3.1690, 101.7135 ], [ 3.1610, 101.7090 ], [ 3.1595, 101.7000 ] ], look: { typical: 6, broad: 1.7, low: [ 'house_siding', 'pale' ], house: [ 'house_siding' ], paint: { house_siding: [ '#8a6446', '#5f8fae', '#7fa89a', '#c9b48a', '#6f5440', '#9fb9c4', '#a9835a', '#e0d8c4' ], pale: [ '#efe0a8', '#f1e6cc', '#e6d2a0' ] }, roof: { house: [ 10, 'gabled', 0.6, RUST ], low: [ 8, 'gabled', 0.5, RUST ] } } },
	{ name: 'Chow Kit', ring: [ [ 3.1740, 101.6920 ], [ 3.1740, 101.7000 ], [ 3.1610, 101.7000 ], [ 3.1610, 101.6920 ] ], look: { ...shophouses, typical: 12.5, mid: [ 'concrete_office', 'tower_white' ] } },
	{ name: 'Pudu and Imbi', ring: [ [ 3.1405, 101.7020 ], [ 3.1405, 101.7180 ], [ 3.1280, 101.7180 ], [ 3.1280, 101.7050 ] ], look: { ...shophouses, busy: false, typical: 11.5 } },
	// Villas on the green hills west of the river.
	{ name: 'The Lake Gardens and Kenny Hills', ring: [ [ 3.1790, 101.6680 ], [ 3.1790, 101.6900 ], [ 3.1530, 101.6905 ], [ 3.1380, 101.6890 ], [ 3.1380, 101.6750 ] ], look: { typical: 8.5, broad: 1.3, low: [ 'pale' ], roof: { house: [ 10, 'hipped', 0.55, TILES ] } } },
	{ name: 'Bangsar', ring: [ [ 3.1380, 101.6620 ], [ 3.1380, 101.6825 ], [ 3.1170, 101.6825 ], [ 3.1170, 101.6620 ] ], look: { typical: 9, broad: 1.7, low: [ 'pale', 'sg_shophouse' ], towers: [ 'balcony_tower', 'tower_white' ] } },
	{ name: 'Mont Kiara', ring: [ [ 3.1790, 101.6420 ], [ 3.1790, 101.6630 ], [ 3.1580, 101.6630 ], [ 3.1580, 101.6420 ] ], look: { typical: 30, broad: 1.6, towers: [ 'balcony_tower', 'tower_white', 'balcony_tower' ], mid: [ 'balcony_tower', 'tower_white' ] } },
];
