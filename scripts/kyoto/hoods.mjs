// What each part of Kyoto is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read; how high they are and what they're for is on record, scripts/japan/). CITY_LOOKS=kyoto node scripts/make-looks.mjs puts them in the game's file.

const DARK = [ '#4d5155', '#565a5d', '#43474a', '#505459' ];
const EARTH = [ '#e2d4b4', '#d6c49e', '#ece3cf', '#c9b48c', '#b5674a', '#dccba8' ];
const wooden = { shops: true, homes: false, typical: 6.5, broad: 1, low: [ 'machiya' ], shop: [ 'machiya' ], mid: [ 'tokyo_office', 'machiya' ], house: [ 'machiya' ], brick: [ 'machiya' ], stone: [ 'machiya' ], paint: { machiya: EARTH } };
const mixed = { low: [ 'machiya', 'japan_flats', 'tokyo_office', 'machiya' ], house: [ 'machiya', 'machiya', 'house_japan' ], shop: [ 'machiya', 'tokyo_office' ] };
const offices = { homes: false, offices: [ 'concrete_office', 'glass_banded' ], mid: [ 'concrete_office', 'tokyo_office', 'glass_banded', 'concrete_office' ], low: [ 'tokyo_office', 'machiya', 'concrete_office' ], shop: [ 'tokyo_office', 'machiya' ] };
// A temple's or a palace's own ground: halls of plaster and dark timber under great grey roofs.
const halls = ( name, ring, bark = false ) => ( { name, ring, look: { halls: true, homes: false, typical: 6.5, broad: 1.4, gables: {}, low: [ 'machiya' ], mid: [ 'machiya' ], shop: [ 'machiya' ], brick: [ 'machiya' ], stone: [ 'machiya' ], paint: { machiya: [ '#ece5d4', '#e6dcc4', '#f0eadc' ] }, roof: { low: [ 10, 'hipped', 0.62, bark ? [ '#5e5145', '#6a5b4d', '#54483d' ] : DARK ], mid: [ 10, 'hipped', 0.62, bark ? [ '#5e5145' ] : DARK ] } } } );
const box = ( s, n, w, e ) => [ [ n, w ], [ n, e ], [ s, e ], [ s, w ] ];

export default [
	halls( 'The Imperial Palace', box( 35.0170, 35.0300, 135.7590, 135.7665 ), true ),
	halls( 'Nijo Castle', box( 35.0118, 35.0160, 135.7455, 135.7512 ) ),
	halls( 'Nishi Honganji', box( 34.9895, 34.9935, 135.7502, 135.7535 ) ),
	halls( 'Higashi Honganji', box( 34.9890, 34.9927, 135.7566, 135.7595 ) ),
	halls( 'Toji', box( 34.9785, 34.9826, 135.7455, 135.7495 ) ),
	halls( 'Kenninji', box( 34.9985, 35.0017, 135.7720, 135.7748 ) ),
	halls( 'Kiyomizu-dera', box( 34.9930, 34.9965, 135.7832, 135.7875 ), true ),
	halls( 'Kodaiji', box( 34.9992, 35.0022, 135.7815, 135.7835 ) ),
	halls( 'Yasaka Shrine', box( 35.0024, 35.0052, 135.7774, 135.7800 ), true ),
	halls( 'Chion-in and Shoren-in', box( 35.0040, 35.0078, 135.7805, 135.7850 ) ),
	halls( 'Nanzenji', box( 35.0095, 35.0145, 135.7905, 135.7955 ) ),
	halls( 'Eikando and Ginkakuji', [ [ 35.0155, 135.7940 ], [ 35.0155, 135.7965 ], [ 35.0130, 135.7965 ], [ 35.0130, 135.7940 ] ] ),
	halls( 'Heian Shrine', box( 35.0150, 35.0185, 135.7805, 135.7845 ) ),
	halls( 'Tofukuji', box( 34.9745, 34.9790, 135.7705, 135.7760 ) ),
	halls( 'Daitokuji', box( 35.0405, 35.0450, 135.7430, 135.7475 ) ),
	halls( 'Myoshinji', box( 35.0205, 35.0260, 135.7175, 135.7225 ) ),
	halls( 'Kinkakuji and Ryoanji', box( 35.0330, 35.0410, 135.7170, 135.7310 ), true ),
	halls( 'Ninnaji', box( 35.0285, 35.0325, 135.7115, 135.7160 ) ),
	halls( 'Kitano Tenmangu', box( 35.0290, 35.0325, 135.7335, 135.7365 ), true ),
	halls( 'Shimogamo Shrine', box( 35.0360, 35.0405, 135.7710, 135.7745 ), true ),
	halls( 'Shokokuji', box( 35.0315, 35.0350, 135.7605, 135.7655 ) ),
	halls( 'Tenryuji', box( 35.0140, 35.0170, 135.6725, 135.6765 ) ),
	halls( 'Sanjusangendo', box( 34.9865, 34.9890, 135.7700, 135.7730 ) ),
	halls( 'Fushimi Inari', box( 34.9660, 34.9685, 135.7722, 135.7760 ), true ),
	// Wooden streets, whole.
	{ name: 'Gion', ring: [ [ 35.0066, 135.7722 ], [ 35.0066, 135.7772 ], [ 35.0040, 135.7778 ], [ 34.9995, 135.7770 ], [ 34.9995, 135.7735 ], [ 35.0030, 135.7735 ], [ 35.0040, 135.7722 ] ], look: wooden },
	{ name: 'The lanes to Kiyomizu-dera', ring: [ [ 35.0025, 135.7775 ], [ 35.0025, 135.7820 ], [ 34.9945, 135.7845 ], [ 34.9945, 135.7775 ] ], look: wooden },
	{ name: 'Pontocho and Kiyamachi', ring: [ [ 35.0100, 135.7693 ], [ 35.0100, 135.7716 ], [ 35.0036, 135.7714 ], [ 35.0036, 135.7690 ] ], look: { ...wooden, typical: 9 } },
	{ name: 'Before Fushimi Inari', ring: box( 34.9655, 34.9700, 135.7690, 135.7722 ), look: wooden },
	{ name: 'Arashiyama', ring: box( 35.0120, 35.0180, 135.6755, 135.6800 ), look: { ...wooden, low: [ 'machiya', 'machiya', 'tokyo_office' ] } },
	{ name: 'Nishijin and Kamishichiken', ring: [ [ 35.0380, 135.7350 ], [ 35.0380, 135.7560 ], [ 35.0240, 135.7560 ], [ 35.0240, 135.7350 ] ], look: { typical: 7, ...mixed, house: [ 'machiya', 'machiya', 'machiya', 'house_japan' ], low: [ 'machiya', 'machiya', 'japan_flats' ] } },
	// The middle: offices and flats to 31 m along the wide streets, townhouses in behind.
	{ name: 'Shijo Kawaramachi', ring: [ [ 35.0095, 135.7645 ], [ 35.0095, 135.7693 ], [ 35.0020, 135.7690 ], [ 35.0020, 135.7645 ] ], look: { shops: true, ...offices, typical: 14, low: [ 'tokyo_office', 'machiya', 'tokyo_office', 'concrete_office' ] } },
	{ name: 'Shijo Karasuma', ring: [ [ 35.0115, 135.7565 ], [ 35.0115, 135.7625 ], [ 34.9995, 135.7625 ], [ 34.9995, 135.7565 ] ], look: { ...offices, typical: 24 } },
	{ name: 'Round Kyoto Station', ring: [ [ 34.9895, 135.7535 ], [ 34.9895, 135.7650 ], [ 34.9820, 135.7650 ], [ 34.9820, 135.7535 ] ], look: { shops: true, ...offices, typical: 24, low: [ 'tokyo_office', 'concrete_office' ], shop: [ 'tokyo_office' ] } },
	{ name: 'Inside the four big streets', ring: [ [ 35.0175, 135.7490 ], [ 35.0175, 135.7690 ], [ 34.9890, 135.7680 ], [ 34.9890, 135.7490 ] ], look: { typical: 9, ...mixed } },
	{ name: 'Higashiyama and Gojo', ring: [ [ 35.0095, 135.7690 ], [ 35.0095, 135.7850 ], [ 34.9800, 135.7850 ], [ 34.9800, 135.7650 ] ], look: { typical: 7, ...mixed } },
	{ name: 'Fushimi', ring: [ [ 34.9700, 135.7500 ], [ 34.9700, 135.7800 ], [ 34.9280, 135.7800 ], [ 34.9280, 135.7500 ] ], look: { typical: 7, house: [ 'house_japan', 'machiya', 'house_japan' ] } },
	{ name: 'South of the station', ring: [ [ 34.9820, 135.7300 ], [ 34.9820, 135.7650 ], [ 34.9280, 135.7550 ], [ 34.9280, 135.7100 ] ], look: { typical: 9, works: [ 'industrial', 'tokyo_office' ], house: [ 'house_japan' ] } },
];
