// The boards on India's shops and houses (src/drive-app/city/india-signs.js hangs them): printed and painted signs in Hindi,
// Marathi and English, upright ones that stand out from a wall, and big hoardings. Made-up names and pictures of our own.
//
//   node scripts/india/signs.mjs FONTS_FOLDER
//
// Drawn by a browser, which joins Devanagari's letters as they should be. Fonts (Open Font Licence, from npm's @expo-google-fonts
// packages, not kept here): Baloo 2, Yatra One, Rozha One, Teko, Khand.
// Writes drive/public/cities/kit/india-signs.webp, and a small one for phones.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const OUT = join( import.meta.dirname, '../../drive/public/cities/kit' );
const files = readdirSync( process.argv[ 2 ], { recursive: true } );
const face = ( name, file ) => `@font-face{font-family:${ name };src:url(data:font/ttf;base64,${ readFileSync( join( process.argv[ 2 ], files.find( f => f.endsWith( `${ file }.ttf` ) ) ) ).toString( 'base64' ) })}`;

// [ big line, small line, ground, ink, second ink, font, style ]
const BOARDS = [
	[ 'श्री गणेश ज्वेलर्स', 'SHREE GANESH JEWELLERS', '#7a0f1c', '#ffd766', '#fff1c4', 'yatra', 'gold' ], [ 'महालक्ष्मी साड़ी', 'MAHALAXMI SAREES · SILKS · SUITS', '#c2185b', '#ffffff', '#ffe082', 'baloo', 'burst' ],
	[ 'CHAI POINT', 'चाय · समोसा · वडा पाव', '#e8a313', '#5a1a0c', '#7a2412', 'teko', 'split' ], [ 'गुप्ता जनरल स्टोर', 'GUPTA GENERAL STORE', '#0f4fa8', '#ffffff', '#ffe34d', 'baloo', 'plain' ],
	[ 'मेडिकल स्टोर', '24 HRS CHEMIST & DRUGGIST', '#ffffff', '#0a7a3c', '#d0202a', 'khand', 'cross' ], [ 'MOBILE WORLD', 'रिचार्ज · रिपेयर · कवर', '#e4202c', '#ffffff', '#ffe34d', 'teko', 'stripe' ],
	[ 'राज मिठाई भंडार', 'RAJ SWEETS & NAMKEEN', '#f7e6b0', '#a3161c', '#1c5a34', 'rozha', 'frame' ], [ 'SHARMA ELECTRICALS', 'पंखे · तार · एल.ई.डी.', '#f4c20d', '#111111', '#c01818', 'khand', 'plain' ],
	[ 'अन्नपूर्णा भोजनालय', 'PURE VEG · शुद्ध शाकाहारी', '#1c7a3e', '#ffffff', '#ffe34d', 'baloo', 'veg' ], [ 'ROYAL TAILORS', 'सूट · शेरवानी · कोट पैंट', '#1b1b2c', '#e7c66a', '#ffffff', 'rozha', 'frame' ],
	[ 'पुस्तक भवन', 'BOOKS · STATIONERY · XEROX', '#ffffff', '#1c3f94', '#d0202a', 'baloo', 'stripe' ], [ 'BOMBAY HARDWARE', 'PAINTS · PIPES · SANITARY', '#d9480f', '#ffffff', '#ffe34d', 'teko', 'split' ],
	[ 'कृष्णा डेयरी', 'MILK · PANEER · LASSI', '#e8f4fb', '#0c5fa5', '#e06b12', 'baloo', 'plain' ], [ 'STAR HAIR SALOON', 'केश कर्तनालय · A/C', '#101820', '#ff5fa8', '#7fe4ff', 'teko', 'burst' ],
	[ 'न्यू इंडिया बैंगल्स', 'BANGLES · COSMETICS · BINDI', '#6a1b9a', '#ffe082', '#ffffff', 'yatra', 'burst' ], [ 'JUICE CENTRE', 'ताज़ा रस · गन्ना · फालूदा', '#f57c00', '#ffffff', '#0b5a2a', 'teko', 'split' ],
	[ 'पान भंडार', 'COLD DRINKS · मिनरल वॉटर', '#0b6b3a', '#ffe34d', '#ffffff', 'yatra', 'stripe' ], [ 'CITY OPTICALS', 'चश्मा घर · EYE TESTING', '#ffffff', '#111111', '#0f4fa8', 'khand', 'frame' ],
	[ 'सागर रेस्टोरेंट', 'SOUTH INDIAN · CHINESE · TANDOOR', '#b71c1c', '#fff4d0', '#ffd766', 'baloo', 'gold' ], [ 'KHAN BIRYANI HOUSE', 'दम बिरयानी · कबाब', '#063a2a', '#ffd766', '#ffffff', 'rozha', 'gold' ],
	[ 'विजय फुटवियर', 'SHOES · CHAPPAL · BAGS', '#ffe34d', '#c01818', '#1c3f94', 'khand', 'plain' ], [ 'PHOTO STUDIO', 'पासपोर्ट फोटो · 5 मिनट', '#2a2f7a', '#ffffff', '#ffb300', 'teko', 'stripe' ],
	[ 'मसाला मंडी', 'SPICES · DRY FRUITS', '#8a2f12', '#ffe0a0', '#ffffff', 'yatra', 'frame' ], [ 'CYBER CAFE', 'INTERNET · PRINT · TICKETS', '#0288a7', '#ffffff', '#ffe34d', 'khand', 'split' ],
	[ 'लक्ष्मी बेकरी', 'CAKES · PAV · KHARI', '#fff3e0', '#a3401c', '#c2185b', 'baloo', 'stripe' ], [ 'PATEL TRAVELS', 'पुणे · नासिक · गोवा · A/C BUS', '#ffffff', '#d0202a', '#1c3f94', 'teko', 'split' ],
	[ 'दर्ज़ी घर', 'LADIES TAILOR · BLOUSE · FALL', '#00796b', '#ffffff', '#ffe082', 'yatra', 'plain' ], [ 'HOTEL SURYA', 'LODGING · BOARDING', '#1a237e', '#ffd766', '#ffffff', 'rozha', 'frame' ],
	[ 'किराना दुकान', 'आटा · चावल · दाल · तेल', '#c62828', '#ffffff', '#ffe34d', 'baloo', 'split' ], [ 'SAI COMPUTERS', 'SALES & SERVICE', '#e3f2fd', '#0d47a1', '#e65100', 'khand', 'stripe' ],
	[ 'घड़ी घर', 'WATCHES · CLOCKS · REPAIR', '#263238', '#ffffff', '#ffb300', 'yatra', 'plain' ], [ 'DOSA CORNER', 'इडली · वडा · उत्तपम', '#f9a825', '#1b5e20', '#a3161c', 'teko', 'veg' ],
];
const BLADES = [ [ 'होटल', '#c01818', '#ffffff' ], [ 'HOTEL', '#101a4a', '#ffd766' ], [ 'क्लिनिक', '#ffffff', '#0a7a3c' ], [ 'JEWEL', '#6a0f1c', '#ffd766' ], [ 'मोबाइल', '#0f4fa8', '#ffffff' ], [ 'DENTAL', '#ffffff', '#0b6fb0' ], [ 'साड़ी', '#c2185b', '#ffe082' ], [ 'COACHING', '#ffe34d', '#c01818' ],
	[ 'दवाई', '#0a7a3c', '#ffffff' ], [ 'LODGE', '#1b1b1b', '#ffb300' ], [ 'पुस्तक', '#ffffff', '#1c3f94' ], [ 'TOURS', '#e65100', '#ffffff' ], [ 'मिठाई', '#ffe9b0', '#a3161c' ], [ 'BANK', '#0d3f8a', '#ffffff' ], [ 'चाय', '#5a1a0c', '#ffcf5a' ] ];
const CLOTHS = [ '#c0392b', '#f0ebe0', '#2f6fb0', '#e0a92e', '#3a8a5a', '#8a3f8a', '#5a5f66', '#e57f9a' ];

const fit = 'white-space:nowrap;line-height:1;transform-origin:center';
const board = ( [ big, small, ground, ink, second, font, style ] ) => {

	const under = { gold: `linear-gradient(#0000,#0005),repeating-linear-gradient(90deg,${ ground } 0 6px,#0002 6px 7px),${ ground }`, burst: `radial-gradient(circle at 12% 50%,#ffffff55,#0000 30%),linear-gradient(100deg,${ ground },${ ground } 55%,#0006),${ ground }`, split: `linear-gradient(${ ground } 0 66%,${ ink } 66%)`, stripe: `linear-gradient(${ ground } 0 88%,${ second } 88%)` }[ style ] ?? ground;
	const mark = { cross: `<i style="position:absolute;left:16px;top:26px;width:76px;height:76px;background:linear-gradient(90deg,#0000 32%,${ second } 32% 68%,#0000 68%),linear-gradient(#0000 32%,${ second } 32% 68%,#0000 68%)"></i>`, veg: '<i style="position:absolute;left:16px;top:18px;width:40px;height:40px;border:5px solid #0a7a3c;background:radial-gradient(circle,#0a7a3c 45%,#fff 48%)"></i>' }[ style ] ?? '';
	const rim = style === 'frame' || style === 'gold' ? `box-shadow:inset 0 0 0 5px ${ second }` : 'box-shadow:inset 0 0 0 3px #0003';
	return `<div class="b" style="background:${ under };${ rim }">${ mark }<span class="fit" data-w="${ mark ? 380 : 470 }" style="left:${ mark ? 296 : 256 }px;top:${ font === 'teko' ? 48 : /[ऀ-ॿ]/.test( big ) ? 50 : 44 }px;font:${ /[ऀ-ॿ]/.test( big ) ? 62 : 78 }px ${ font };color:${ ink };${ style === 'gold' ? 'text-shadow:0 3px 0 #0007' : '' };${ fit }">${ big }</span><span class="fit" data-w="${ mark ? 380 : 470 }" style="left:${ mark ? 296 : 256 }px;top:${ style === 'stripe' ? 97 : 106 }px;font:29px khand;color:${ style === 'split' ? ground : second };${ fit }">${ small }</span></div>`;

};
const blade = ( [ word, ground, ink ] ) => `<div class="v" style="background:linear-gradient(90deg,#0002,#0000 20% 80%,#0002),${ ground };box-shadow:inset 0 0 0 5px ${ ink }"><span class="fit" data-turn="90" data-w="440" style="left:64px;top:256px;font:92px baloo;color:${ ink };${ fit }">${ word }</span></div>`;
// Hoardings: a film, a flat to buy, soap, a cricket sale.
const HOARDINGS = [
	`<div class="h" style="background:radial-gradient(circle at 50% 38%,#ffd24a,#e8501e 45%,#5a0f2a 80%)"><b style="left:150px;top:92px;width:96px;height:150px;border-radius:46% 46% 40% 40%;background:#8a4a2c;box-shadow:0 -22px 0 6px #17100e,0 140px 0 60px #1d2c5a"></b><b style="left:286px;top:120px;width:84px;height:132px;border-radius:46%;background:#b8693f;box-shadow:0 -14px 0 14px #1a0f12,0 140px 0 52px #c2185b"></b><span class="fit" data-w="480" style="left:256px;top:404px;font:130px yatra;color:#fff;text-shadow:0 7px 0 #8a0f12,0 0 22px #000;${ fit }">दिल का सफ़र</span><span class="fit" data-w="440" style="left:256px;top:482px;font:32px khand;color:#ffe34d;${ fit }">IN CINEMAS THIS DIWALI</span></div>`,
	`<div class="h" style="background:linear-gradient(#5fb4e8,#d8f0fb 62%,#4a9a4c 62%)">${ [ 60, 180, 300 ].map( ( x, i ) => `<b style="left:${ x }px;top:${ 120 - i * 24 }px;width:96px;height:${ 206 + i * 24 }px;background:repeating-linear-gradient(#fff 0 13px,#7aa6bd 13px 25px)"></b>` ).join( '' ) }<span class="fit" data-w="480" style="left:256px;top:392px;font:84px baloo;color:#fff;text-shadow:0 4px 0 #0b5a2a;${ fit }">2 & 3 BHK FLATS</span><span class="fit" data-w="470" style="left:256px;top:464px;font:50px baloo;color:#ffe34d;text-shadow:0 3px 0 #0b5a2a;${ fit }">सपनों का घर · 95 लाख से</span></div>`,
	`<div class="h" style="background:conic-gradient(from 10deg at 30% 45%,#1c7fd6 0 12%,#2f97ee 12% 25%,#1c7fd6 25% 37%,#2f97ee 37% 50%,#1c7fd6 50% 62%,#2f97ee 62% 75%,#1c7fd6 75% 87%,#2f97ee 87%)"><b style="left:72px;top:96px;width:210px;height:270px;border-radius:26px;background:linear-gradient(#ffe34d 0 52%,#e4202c 52%);transform:rotate(-9deg);box-shadow:12px 14px 0 #0004"></b><span class="fit" data-w="190" style="left:178px;top:180px;font:92px yatra;color:#0d3f8a;rotate:-9deg;${ fit }">चमक</span><span class="fit" data-w="210" style="left:396px;top:170px;font:120px teko;color:#fff;${ fit }">₹10</span><span class="fit" data-w="470" style="left:256px;top:440px;font:74px baloo;color:#fff;${ fit }">कपड़े धोए, मन मोहे</span></div>`,
	`<div class="h" style="background:linear-gradient(135deg,#0b5a2a 50%,#ff8f1f 50%)"><b style="left:300px;top:60px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff6a55,#a3161c);box-shadow:0 0 0 6px #fff3"></b><b style="left:120px;top:40px;width:60px;height:300px;border-radius:14px 14px 26px 26px;background:linear-gradient(#222 0 26%,#e8c48a 26%);transform:rotate(38deg)"></b><span class="fit" data-w="470" style="left:256px;top:380px;font:150px teko;color:#fff;text-shadow:0 5px 0 #0007;${ fit }">MAHA SALE</span><span class="fit" data-w="450" style="left:256px;top:468px;font:50px baloo;color:#fff;${ fit }">50% तक की छूट</span></div>`,
];
const html = `<style>${ face( 'baloo', 'Baloo2_800ExtraBold' ) }${ face( 'yatra', 'YatraOne_400Regular' ) }${ face( 'rozha', 'RozhaOne_400Regular' ) }${ face( 'teko', 'Teko_700Bold' ) }${ face( 'khand', 'Khand_600SemiBold' ) }
body{margin:0;width:2048px;height:2048px;display:flex;flex-wrap:wrap;align-content:flex-start}div{position:relative;overflow:hidden}.b{width:512px;height:128px}.v{width:128px;height:512px}.h{width:512px;height:512px}b,span{position:absolute;display:block}</style>
${ BOARDS.map( board ).join( '' ) }${ BLADES.map( blade ).join( '' ) }<div class="v" style="background:linear-gradient(${ CLOTHS.map( ( c, i ) => `${ c } ${ i * 12.5 }% ${ i * 12.5 + 12.5 }%` ).join() })"></div>${ HOARDINGS.join( '' ) }`;

const browser = await chromium.launch(), page = await browser.newPage( { viewport: { width: 2048, height: 2048 } } );
await page.setContent( html );
await page.evaluate( async () => {

	await document.fonts.ready;
	for ( const s of document.querySelectorAll( '.fit' ) ) s.style.transform = `translate(-50%,-50%) rotate(${ s.dataset.turn ?? 0 }deg) scale(${ Math.min( 1, s.dataset.w / s.offsetWidth ) })`;

} );
const shot = await page.screenshot();
await browser.close();
for ( const [ name, size, quality ] of [ [ 'india-signs', 2048, 74 ], [ 'india-signs-small', 1024, 70 ] ] ) {

	const path = join( OUT, `${ name }.webp` );
	await sharp( shot ).resize( size, size ).webp( { quality, effort: 6 } ).toFile( path );
	console.log( path, statSync( path ).size );

}
