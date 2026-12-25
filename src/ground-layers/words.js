// The soil survey's and the drillers' codes in plain words, and what each is painted with. No page needed.

// What a soil or a driller's layer mostly is: the colours of the paint, the core and the wells.
export const STUFF = {
	fill: { name: 'Fill', colour: 0x8c7f8f },
	organic: { name: 'Peat and topsoil', colour: 0x4a3526 },
	clay: { name: 'Clay', colour: 0x6f86a0 },
	silt: { name: 'Silt and loam', colour: 0xb39a72 },
	sand: { name: 'Sand', colour: 0xe0bf62 },
	gravel: { name: 'Gravel', colour: 0xd08a3e },
	till: { name: 'Till, hardpan', colour: 0x7f8a5a },
	rock: { name: 'Bedrock', colour: 0x8f8f96 },
	unknown: { name: 'Not said', colour: 0x5c6670 },
};

const TEXTURES = {
	S: [ 'sand', 'sand' ], LS: [ 'loamy sand', 'sand' ], SL: [ 'sandy loam', 'sand' ], L: [ 'loam', 'silt' ], SIL: [ 'silt loam', 'silt' ], SI: [ 'silt', 'silt' ],
	SCL: [ 'sandy clay loam', 'silt' ], CL: [ 'clay loam', 'clay' ], SICL: [ 'silty clay loam', 'clay' ], SC: [ 'sandy clay', 'clay' ], SIC: [ 'silty clay', 'clay' ], C: [ 'clay', 'clay' ], HC: [ 'heavy clay', 'clay' ],
};
const DRAINAGE = { VR: 'very fast', R: 'fast', W: 'good', MW: 'fairly good', I: 'slow', P: 'poor', VP: 'very poor, often wet' };
const LAID = {
	FLUV: 'river deposits', TILL: 'glacial till', COLL: 'slope debris', GLFL: 'glacial river deposits', GLLC: 'glacial lake deposits', MARI: 'old sea floor', GLMA: 'glacial sea floor', LACU: 'lake deposits',
	EOLI: 'windblown', ANTH: 'made or moved by people', FNPT: 'fen peat', SPPT: 'sphagnum peat', FOPT: 'forest peat', VOLC: 'volcanic', RESD: 'weathered rock', UNDO: 'peat or other organic', LATL: 'beach or delta deposits',
};
const TABLES = { YU: 'some of the year', YB: 'some of the year', YG: 'all year', YN: 'some of the year', YR: 'all year', NO: 'not within reach' };
const STOPS = { LI: 'bedrock', CT: 'a cemented layer', DU: 'a hard cemented pan', UN: 'dense ground', BN: 'dense clay', FP: 'a brittle pan', SA: 'salt' };

const code = v => String( v ?? '' ).trim().toUpperCase();
export const textureName = v => TEXTURES[ code( v ) ]?.[ 0 ] ?? null;
export const drainageName = v => DRAINAGE[ code( v ) ] ?? null;
export const laidDown = v => LAID[ code( v ) ] ?? ( /^RK/.test( code( v ) ) ? 'bedrock' : null );
export const waterTable = v => TABLES[ code( v ) ] ?? null;
export const stopsRoots = v => STOPS[ code( v ) ] ?? null;

// A soil layer's: [ words, stuff ]. layer: soils.json's.
export function soilLayer( [ , , horizon, texture, , , , stones, carbon ] ) {

	if ( /^(R|D)$/.test( horizon ) ) return [ 'bedrock', 'rock' ];
	if ( horizon === 'W' ) return [ 'water', 'unknown' ];
	if ( /^(O|LFH|LF|L|FH|F|H)$/.test( horizon ) || carbon >= 17 ) return [ horizon === 'O' || carbon >= 17 && ! /[LFH]/.test( horizon ) ? 'peat or other organic soil' : 'leaves and humus', 'organic' ];
	const [ name, stuff ] = TEXTURES[ code( texture ) ] ?? [ null, 'unknown' ];
	if ( ! name ) return [ 'texture not given', 'unknown' ];
	const stony = stones >= 60 ? 'mostly stones, ' : stones >= 35 ? 'very stony ' : stones >= 15 ? 'stony ' : '';
	const top = horizon === 'A' && carbon >= 2 ? ', topsoil' : '';
	return [ `${ stony }${ name }${ top }`, stones >= 35 && stuff !== 'clay' ? 'gravel' : stuff ];

}

// A driller's words for a layer: what it mostly is. They write as they like: "SAND & GRAVEL W.B.", "Blue clay".
export function drilled( text ) {

	const t = ` ${ String( text ?? '' ).toLowerCase() } `;
	// (What it's "with some" of comes second: "silty sand w trace of gravel" is sand.)
	const cut = t.search( /\b(with|w|w\/|some|trace|traces|few|occasional|odd|lenses|seams?)\b(?!\.)/ );
	if ( cut > 1 ) {

		const main = drilled( t.slice( 0, cut ) );
		if ( main !== 'unknown' ) return main;

	}

	if ( /hard ?pan|\btill\b/.test( t ) ) return 'till';
	if ( /\b(bed ?rock|granite|granit\w*|sandstone|siltstone|mudstone|claystone|shale|basalt|conglomerate|limestone|quartz\w*|diorite|gneiss|schist|andesite|volcanics?|argillite|slate|coal|greenstone)\b/.test( t ) ) return 'rock';
	if ( /\bfill\b/.test( t ) ) return 'fill';
	const all = [
		[ 'organic', /\b(peat|top ?soil|organics?|muskeg|overburden soil|loam|wood)\b/ ], [ 'clay', /\bclay(?!ey)/ ], [ 'silt', /\bsilts?\b/ ],
		[ 'gravel', /\b(gravels?|cobbles?|boulders?|stones?|rocks)\b/ ], [ 'sand', /(\b|quick)sands?\b/ ],
	].map( ( [ stuff, word ] ) => [ stuff, t.search( word ) ] ).filter( ( [ , at ] ) => at >= 0 );
	if ( ! all.length ) return /\brock\b/.test( t ) ? 'rock' : /\bsoil\b/.test( t ) ? 'organic' : 'unknown';
	const has = name => all.some( ( [ stuff ] ) => stuff === name );
	// (Sand and gravel together dig, stand and drain as gravel.)
	if ( has( 'sand' ) && has( 'gravel' ) && ! has( 'clay' ) && ! has( 'silt' ) ) return 'gravel';
	return all.sort( ( a, b ) => a[ 1 ] - b[ 1 ] )[ 0 ][ 0 ];

}
