// A PDF reader for underlays: one page of a vector PDF (a structural drawing plotted from CAD) as
// plain 2D linework, in the same model as dxf.js's parseDxf, so cad-underlay-design.js stores it and
// the MCP server (worker/drive/mcp-shapes.js) and the editor (cad-underlays.js) use it as they do a
// DXF. No three.js, no page, no canvas and no PDF library: a small reader of its own (the file's
// objects, Flate through DecompressionStream, which Workers, browsers and Node all have) and of the
// page's content stream's path, colour, transform, marked content and text operators.
//
// parsePdf( bytes, { page = 1 } ) -> Promise of {
//   version: '1.7' (the header's), units: null (it's in PDF points, 1/72 in, on the sheet),
//   layers: [ { name, colour, aci: null, on, frozen: false, locked: false } ]: one per optional
//          content group when the page has them (AutoCAD's "include layer information"; on as the
//          file's default view has it), with what's outside any group on PDF; else one per stroke
//          colour, PDF for black, 'PDF #rrggbb' for the others (white: off, as it's not seen on
//          paper). colour is as it's drawn on the map: black as white,
//   lines: [ { layer, points, closed, from: 'line' | 'polyline' | 'hatch', smooth? } ] every
//          stroked subpath (and filled ones, as hatch, or as lines on a page with no strokes);
//          curves as short lines with their inner points in smooth,
//   circles: [ { layer, centre, radius } ] closed paths of curves that are circles (also in lines),
//   texts: [ { layer, at, height, rotation (° counterclockwise), text, align: 'left', valign:
//          'baseline' } ] each run of text (fonts with a ToUnicode map, or single-byte ones),
//   points: [],
//   extents: { min, max }, counts: { [ layer ]: paths and texts }, warnings: [ ... ],
//   page: { number, count, width, height (as shown, /Rotate applied), images },
// }
// in points from the page's bottom left corner as it's shown (its crop box, turned by /Rotate).
// A page with images and no linework (a scan) is refused with a PdfError (scanned: true; the editor
// then draws it as a picture, pdf-render.js), as is an encrypted file
// (even one that opens without a password), one that isn't a PDF and a page that isn't there.
//
// pdfScale( '1:50' | 50 | '1/4" = 1\'-0"' | '1" = 20\'' ) -> the ratio (50, 48, 240) or null.
// pdfInMillimetres( drawing, mm a point ) -> the drawing at that scale in millimetres on the site.
// pdfReferences( [ { page: [ x, y ], site: [ east, north ] }, two of them ] ) -> { mmPerPoint,
// ratio, heading (° clockwise, an underlay's), base: page point, at: site point }: two points of
// the page where they are on the site fix its scale, turn and place.

export class PdfError extends Error {

	constructor( message ) {

		super( message );
		this.name = 'PdfError';

	}

}

// Millimetres a PDF point is on paper.
export const POINT_MM = 25.4 / 72;
// The most points a page's linework may come to, and the most bytes its decoded streams may.
const MOST_POINTS = 2000000;
const MOST_DECODED = 96 * 1024 * 1024;
// The most content operators a page is read for, forms drawn within forms counted each time they're
// drawn (a form drawing itself many times over grows as a power of its depth).
const MOST_OPERATORS = 4000000;
const NO_LINEWORK = 'export it from CAD as DXF or vector PDF';

class Name {

	constructor( name ) {

		this.name = name;

	}

}

class Ref {

	constructor( num, gen ) {

		this.num = num;
		this.gen = gen;

	}

}

class Stream {

	constructor( dict, bytes ) {

		this.dict = dict;
		this.bytes = bytes;

	}

}

class Word {

	constructor( word ) {

		this.word = word;

	}

}

const EOF = new Word( '' );
const nameOf = v => v instanceof Name ? v.name : null;
const isDict = v => v !== null && typeof v === 'object' && v.constructor === Object;

// Bytes as a string, a character a byte.
function latin1( bytes ) {

	let out = '';
	for ( let i = 0; i < bytes.length; i += 32768 ) out += String.fromCharCode.apply( null, bytes.subarray( i, i + 32768 ) );
	return out;

}

// --- tokens and objects --------------------------------------------------------------------------

const SPACE = new Uint8Array( 256 );
for ( const c of [ 0, 9, 10, 12, 13, 32 ] ) SPACE[ c ] = 1;
const DELIM = new Uint8Array( 256 );
for ( const c of '()<>[]{}/%' ) DELIM[ c.charCodeAt( 0 ) ] = 1;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const ESCAPES = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };

class Lexer {

	constructor( s, pos = 0, refs = true ) {

		this.s = s;
		this.pos = pos;
		this.refs = refs;

	}

	skip() {

		const s = this.s;
		let p = this.pos;
		for ( ;; ) {

			while ( p < s.length && SPACE[ s.charCodeAt( p ) ] ) p ++;
			if ( s.charCodeAt( p ) !== 37 ) break;
			while ( p < s.length && s.charCodeAt( p ) !== 10 && s.charCodeAt( p ) !== 13 ) p ++;

		}

		this.pos = p;

	}

	// The next token: a number, a string (a PDF string, its bytes), a Name or a Word (a keyword, an
	// operator or [ ] << >>); EOF at the end.
	token() {

		this.skip();
		const s = this.s;
		const p = this.pos;
		if ( p >= s.length ) return EOF;
		const c = s.charCodeAt( p );
		if ( c === 47 ) {

			let q = p + 1;
			while ( q < s.length && ! SPACE[ s.charCodeAt( q ) ] && ! DELIM[ s.charCodeAt( q ) ] ) q ++;
			this.pos = q;
			const name = s.slice( p + 1, q );
			return new Name( name.includes( '#' ) ? name.replace( /#([0-9a-fA-F]{2})/g, ( _, h ) => String.fromCharCode( parseInt( h, 16 ) ) ) : name );

		}

		if ( c === 40 ) return this.literal();
		if ( c === 60 ) {

			if ( s.charCodeAt( p + 1 ) === 60 ) {

				this.pos = p + 2;
				return new Word( '<<' );

			}

			let q = s.indexOf( '>', p );
			if ( q < 0 ) q = s.length;
			const hex = s.slice( p + 1, q ).replace( /[^0-9a-fA-F]/g, '' );
			this.pos = q + 1;
			let out = '';
			for ( let i = 0; i < hex.length; i += 2 ) out += String.fromCharCode( parseInt( hex.slice( i, i + 2 ).padEnd( 2, '0' ), 16 ) );
			return out;

		}

		if ( c === 62 && s.charCodeAt( p + 1 ) === 62 ) {

			this.pos = p + 2;
			return new Word( '>>' );

		}

		if ( c === 91 || c === 93 ) {

			this.pos = p + 1;
			return new Word( c === 91 ? '[' : ']' );

		}

		if ( DELIM[ c ] ) {

			// A stray ) > { or }: passed over.
			this.pos = p + 1;
			return this.token();

		}

		let q = p;
		while ( q < s.length && ! SPACE[ s.charCodeAt( q ) ] && ! DELIM[ s.charCodeAt( q ) ] ) q ++;
		this.pos = q;
		const word = s.slice( p, q );
		return NUMBER.test( word ) ? Number( word ) : new Word( word );

	}

	literal() {

		const s = this.s;
		let p = this.pos + 1, depth = 1, out = '';
		while ( p < s.length ) {

			const ch = s[ p ++ ];
			if ( ch === '\\' ) {

				const next = s[ p ++ ];
				if ( next in ESCAPES ) out += ESCAPES[ next ];
				else if ( next >= '0' && next <= '7' ) {

					let oct = next;
					while ( oct.length < 3 && s[ p ] >= '0' && s[ p ] <= '7' ) oct += s[ p ++ ];
					out += String.fromCharCode( parseInt( oct, 8 ) & 255 );

				} else if ( next === '\r' ) {

					if ( s[ p ] === '\n' ) p ++;

				} else if ( next !== '\n' && next !== undefined ) out += next;
				continue;

			}

			if ( ch === '(' ) depth ++;
			else if ( ch === ')' && -- depth === 0 ) break;
			out += ch;

		}

		this.pos = p;
		return out;

	}

	// An object from its first token: numbers (and n g R references), strings, names, arrays,
	// dictionaries, true, false, null; any other word as itself.
	value( t = this.token() ) {

		if ( typeof t === 'number' ) {

			if ( this.refs && Number.isInteger( t ) && t >= 0 ) {

				const save = this.pos;
				const gen = this.token();
				if ( typeof gen === 'number' && Number.isInteger( gen ) ) {

					const r = this.token();
					if ( r instanceof Word && r.word === 'R' ) return new Ref( t, gen );

				}

				this.pos = save;

			}

			return t;

		}

		if ( ! ( t instanceof Word ) ) return t;
		if ( t.word === '[' ) {

			const list = [];
			for ( ;; ) {

				const u = this.token();
				if ( u === EOF || ( u instanceof Word && ( u.word === ']' || u.word === 'endobj' ) ) ) break;
				list.push( this.value( u ) );

			}

			return list;

		}

		if ( t.word === '<<' ) {

			const dict = {};
			for ( ;; ) {

				const key = this.token();
				if ( key === EOF || ( key instanceof Word && ( key.word === '>>' || key.word === 'endobj' ) ) ) break;
				if ( ! ( key instanceof Name ) ) continue;
				dict[ key.name ] = this.value();

			}

			return dict;

		}

		if ( t.word === 'true' ) return true;
		if ( t.word === 'false' ) return false;
		if ( t.word === 'null' ) return null;
		return t;

	}

}

// --- decoding streams -------------------------------------------------------------------------------

async function pipe( bytes, format ) {

	const ds = new DecompressionStream( format );
	const writer = ds.writable.getWriter();
	writer.write( bytes ).catch( () => {} );
	writer.close().catch( () => {} );
	const reader = ds.readable.getReader();
	const chunks = [];
	let total = 0;
	try {

		for ( ;; ) {

			const { done, value } = await reader.read();
			if ( done ) break;
			chunks.push( value );
			total += value.length;
			if ( total > MOST_DECODED ) throw new PdfError( 'a stream in it unpacks to more than can be read here' );

		}

	} catch ( err ) {

		// Cut short or with junk after its end: what came is kept.
		if ( err instanceof PdfError ) throw err;
		reader.cancel().catch( () => {} );

	}

	const out = new Uint8Array( total );
	let at = 0;
	for ( const chunk of chunks ) {

		out.set( chunk, at );
		at += chunk.length;

	}

	return out;

}

async function inflate( bytes ) {

	const out = await pipe( bytes, 'deflate' );
	return out.length || ! bytes.length ? out : pipe( bytes, 'deflate-raw' );

}

// PNG predictors (10 and up), as xref and object streams and some content use.
function unpredict( bytes, parms ) {

	const predictor = Number( parms?.Predictor ) || 1;
	if ( predictor < 10 ) return bytes;
	const colors = Number( parms.Colors ) || 1, bpc = Number( parms.BitsPerComponent ) || 8, columns = Number( parms.Columns ) || 1;
	const bpp = Math.max( 1, Math.ceil( colors * bpc / 8 ) ), row = Math.ceil( columns * colors * bpc / 8 );
	const rows = Math.floor( bytes.length / ( row + 1 ) );
	const out = new Uint8Array( rows * row );
	for ( let r = 0; r < rows; r ++ ) {

		const type = bytes[ r * ( row + 1 ) ];
		const src = r * ( row + 1 ) + 1, dst = r * row;
		for ( let i = 0; i < row; i ++ ) {

			const a = i >= bpp ? out[ dst + i - bpp ] : 0, b = r ? out[ dst - row + i ] : 0, c = r && i >= bpp ? out[ dst - row + i - bpp ] : 0;
			let v = bytes[ src + i ];
			if ( type === 1 ) v += a;
			else if ( type === 2 ) v += b;
			else if ( type === 3 ) v += ( a + b ) >> 1;
			else if ( type === 4 ) {

				const p = a + b - c, pa = Math.abs( p - a ), pb = Math.abs( p - b ), pc = Math.abs( p - c );
				v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;

			}

			out[ dst + i ] = v & 255;

		}

	}

	return out;

}

// LZW, as older PDFs (Acrobat 2 and 3) packed their content.
export function lzwDecode( bytes, early = 1, most = MOST_DECODED ) {

	const out = [];
	let table = [], prev = null, bits = 9, buf = 0, have = 0, i = 0;
	const reset = () => {

		table = [];
		for ( let c = 0; c < 256; c ++ ) table.push( [ c ] );
		table.push( null, null );
		bits = 9;
		prev = null;

	};
	reset();
	for ( ;; ) {

		while ( have < bits && i < bytes.length ) {

			buf = ( ( buf << 8 ) | bytes[ i ++ ] ) & 0xffffff;
			have += 8;

		}

		if ( have < bits ) break;
		have -= bits;
		const code = ( buf >> have ) & ( ( 1 << bits ) - 1 );
		if ( code === 256 ) {

			reset();
			continue;

		}

		if ( code === 257 ) break;
		let entry = table[ code ];
		if ( ! entry ) {

			if ( ! prev || code !== table.length ) break;
			entry = [ ...prev, prev[ 0 ] ];

		}

		if ( out.length + entry.length > most ) throw new PdfError( 'a stream in it unpacks to more than can be read here' );
		for ( const b of entry ) out.push( b );
		if ( prev && table.length < 4096 ) table.push( [ ...prev, entry[ 0 ] ] );
		prev = entry;
		const next = table.length + early;
		bits = next >= 2048 ? 12 : next >= 1024 ? 11 : next >= 512 ? 10 : 9;

	}

	return Uint8Array.from( out );

}

function ascii85( s ) {

	const out = [];
	let group = [];
	const text = s.replace( /\s/g, '' ).replace( /^<~/, '' ).replace( /~>.*$/, '' );
	for ( const ch of text ) {

		if ( ch === 'z' && ! group.length ) {

			out.push( 0, 0, 0, 0 );
			continue;

		}

		group.push( ch.charCodeAt( 0 ) - 33 );
		if ( group.length === 5 ) {

			const v = group.reduce( ( a, d ) => a * 85 + d, 0 );
			out.push( ( v >>> 24 ) & 255, ( v >>> 16 ) & 255, ( v >>> 8 ) & 255, v & 255 );
			group = [];

		}

	}

	if ( group.length > 1 ) {

		const n = group.length;
		while ( group.length < 5 ) group.push( 84 );
		const v = group.reduce( ( a, d ) => a * 85 + d, 0 );
		out.push( ...[ ( v >>> 24 ) & 255, ( v >>> 16 ) & 255, ( v >>> 8 ) & 255, v & 255 ].slice( 0, n - 1 ) );

	}

	return Uint8Array.from( out );

}

function runLength( bytes, most = MOST_DECODED ) {

	const out = [];
	for ( let i = 0; i < bytes.length; ) {

		if ( out.length > most ) throw new PdfError( 'a stream in it unpacks to more than can be read here' );
		const n = bytes[ i ++ ];
		if ( n === 128 ) break;
		if ( n < 128 ) {

			for ( let j = 0; j <= n && i < bytes.length; j ++ ) out.push( bytes[ i ++ ] );

		} else {

			const b = bytes[ i ++ ];
			for ( let j = 0; j < 257 - n; j ++ ) out.push( b );

		}

	}

	return Uint8Array.from( out );

}

// --- the file -----------------------------------------------------------------------------------

class PdfFile {

	constructor( bytes ) {

		this.bytes = bytes;
		this.s = latin1( bytes );
		this.objects = new Map();
		this.decoded = 0;

	}

	resolve( v, depth = 0 ) {

		while ( v instanceof Ref && depth ++ < 32 ) v = this.objects.get( v.num ) ?? null;
		return v instanceof Ref ? null : v;

	}

	get( dict, key ) {

		return isDict( dict ) ? this.resolve( dict[ key ] ) : null;

	}

	// Every object, found by its "n g obj" rather than the cross-reference table (which is so often
	// off in files that have been edited), streams passed over; the later of two with one number
	// kept (an incremental update's); then those in object streams that weren't found so.
	async read() {

		const s = this.s;
		const head = s.slice( 0, 1024 ).match( /%PDF-(\d\.\d)/ );
		if ( ! head ) throw new PdfError( 'it isn\'t a PDF' );
		this.version = head[ 1 ];
		const at = /(\d+)\s+(\d+)\s+obj\b/g;
		const trailers = [];
		let m;
		while ( ( m = at.exec( s ) ) ) {

			const lx = new Lexer( s, at.lastIndex );
			let value;
			try {

				value = lx.value();

			} catch {

				continue;

			}

			if ( value instanceof Word ) continue;
			const save = lx.pos;
			const next = lx.token();
			if ( isDict( value ) && next instanceof Word && next.word === 'stream' ) {

				let start = lx.pos;
				if ( s[ start ] === '\r' ) start ++;
				if ( s[ start ] === '\n' ) start ++;
				let end = - 1;
				const length = value.Length;
				if ( typeof length === 'number' && length >= 0 && /^\s*endstream/.test( s.slice( start + length, start + length + 32 ) ) ) end = start + length;
				if ( end < 0 ) {

					end = s.indexOf( 'endstream', start );
					if ( end < 0 ) end = s.length;
					if ( s[ end - 1 ] === '\n' ) end --;
					if ( s[ end - 1 ] === '\r' ) end --;

				}

				value = new Stream( value, this.bytes.subarray( start, Math.max( start, end ) ) );
				at.lastIndex = Math.max( end, start );

			} else lx.pos = save;

			this.objects.set( Number( m[ 1 ] ), value );
			if ( value instanceof Stream && nameOf( value.dict.Type ) === 'XRef' ) trailers.push( value.dict );

		}

		for ( const t of s.matchAll( /trailer\s*<</g ) ) {

			const value = new Lexer( s, t.index + 7 ).value();
			if ( isDict( value ) ) trailers.push( value );

		}

		const trailer = trailers.filter( t => t.Root ).at( - 1 ) ?? {};
		if ( trailers.some( t => t.Encrypt ) ) throw new PdfError( 'it\'s encrypted (secured: even one that opens without a password, with printing or editing restricted, is). Save or print it as a new PDF without security, or export it again from CAD' );
		for ( const value of [ ...this.objects.values() ] ) {

			if ( ! ( value instanceof Stream ) || nameOf( value.dict.Type ) !== 'ObjStm' ) continue;
			let text;
			try {

				text = latin1( await this.decode( value ) );

			} catch ( err ) {

				if ( err instanceof PdfError ) throw err;
				continue;

			}

			const first = Number( this.resolve( value.dict.First ) ) || 0;
			// No more pairs than its text holds (N is the file's word for it).
			const n = Math.min( Number( this.resolve( value.dict.N ) ) || 0, text.length );
			const lx = new Lexer( text, 0, false );
			const pairs = [];
			for ( let i = 0; i < n; i ++ ) {

				const pair = [ lx.token(), lx.token() ];
				if ( pair[ 1 ] === EOF ) break;
				pairs.push( pair );

			}
			for ( const [ objNum, offset ] of pairs ) {

				if ( typeof objNum !== 'number' || typeof offset !== 'number' || this.objects.has( objNum ) ) continue;
				try {

					this.objects.set( objNum, new Lexer( text, first + offset ).value() );

				} catch {

					// Passed over.

				}

			}

		}

		let root = this.resolve( trailer.Root );
		if ( ! isDict( root ) ) root = [ ...this.objects.values() ].find( v => isDict( v ) && nameOf( v.Type ) === 'Catalog' ) ?? null;
		if ( ! root ) throw new PdfError( 'it has no pages that can be found (it may be damaged)' );
		this.root = root;
		this.pages = [];
		const seen = new Set();
		const walk = ( node, inherited ) => {

			if ( ! isDict( node ) || seen.has( node ) || this.pages.length > 10000 ) return;
			seen.add( node );
			const here = { ...inherited };
			for ( const key of [ 'Resources', 'MediaBox', 'CropBox', 'Rotate' ] ) if ( node[ key ] !== undefined ) here[ key ] = this.resolve( node[ key ] );
			const kids = this.get( node, 'Kids' );
			if ( Array.isArray( kids ) && nameOf( node.Type ) !== 'Page' ) for ( const kid of kids ) walk( this.resolve( kid ), here );
			else this.pages.push( { node, ...here } );

		};
		walk( this.get( root, 'Pages' ), {} );
		if ( ! this.pages.length ) throw new PdfError( 'it has no pages that can be found (it may be damaged)' );

	}

	// A stream's bytes, its filters undone; null for one packed as a picture (DCT, JPX, CCITT, JBIG2).
	async decode( stream ) {

		let bytes = stream.bytes;
		const filters = [ this.get( stream.dict, 'Filter' ) ].flat().map( f => nameOf( this.resolve( f ) ) ).filter( Boolean );
		const parms = [ this.get( stream.dict, 'DecodeParms' ) ].flat().map( p => this.resolve( p ) );
		for ( let i = 0; i < filters.length; i ++ ) {

			const f = filters[ i ];
			if ( f === 'FlateDecode' || f === 'Fl' ) bytes = unpredict( await inflate( bytes ), parms[ i ] );
			else if ( f === 'LZWDecode' || f === 'LZW' ) bytes = unpredict( lzwDecode( bytes, parms[ i ]?.EarlyChange ?? 1, MOST_DECODED - this.decoded ), parms[ i ] );
			else if ( f === 'ASCIIHexDecode' || f === 'AHx' ) {

				const hex = latin1( bytes ).replace( />.*$/s, '' ).replace( /[^0-9a-fA-F]/g, '' );
				bytes = Uint8Array.from( { length: Math.ceil( hex.length / 2 ) }, ( _, j ) => parseInt( hex.slice( j * 2, j * 2 + 2 ).padEnd( 2, '0' ), 16 ) );

			} else if ( f === 'ASCII85Decode' || f === 'A85' ) bytes = ascii85( latin1( bytes ) );
			else if ( f === 'RunLengthDecode' || f === 'RL' ) bytes = runLength( bytes, MOST_DECODED - this.decoded );
			else return null;

		}

		this.decoded += bytes.length;
		if ( this.decoded > MOST_DECODED ) throw new PdfError( 'it unpacks to more than can be read here' );
		return bytes;

	}

}

// A PDF text string (a layer's name): UTF-16 with its byte order mark, else as its bytes.
function textString( s ) {

	if ( typeof s !== 'string' ) return '';
	if ( s.startsWith( '\xfe\xff' ) ) {

		let out = '';
		for ( let i = 2; i + 1 < s.length; i += 2 ) out += String.fromCharCode( ( s.charCodeAt( i ) << 8 ) | s.charCodeAt( i + 1 ) );
		return out;

	}

	return s.startsWith( '\xef\xbb\xbf' ) ? new TextDecoder().decode( Uint8Array.from( s.slice( 3 ), c => c.charCodeAt( 0 ) ) ) : s;

}

// --- fonts (for text only) ------------------------------------------------------------------------

const GLYPHS = { space: ' ', period: '.', comma: ',', hyphen: '-', minus: '-', slash: '/', colon: ':', parenleft: '(', parenright: ')', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', degree: '°', plusminus: '±', multiply: '×', quoteright: '\'', quotesingle: '\'', quotedbl: '"', underscore: '_', ampersand: '&', at: '@', numbersign: '#', percent: '%', plus: '+', equal: '=', less: '<', greater: '>', bracketleft: '[', bracketright: ']', asterisk: '*', exclam: '!', question: '?', semicolon: ';', Oslash: 'Ø', oslash: 'ø' };

// A ToUnicode CMap's bfchar and bfrange: Map( code -> text ).
function toUnicode( text ) {

	const map = new Map();
	const hex = h => parseInt( h, 16 );
	const utf16 = h => {

		let out = '';
		for ( let i = 0; i + 3 < h.length; i += 4 ) out += String.fromCharCode( hex( h.slice( i, i + 4 ) ) );
		return out;

	};
	for ( const block of text.matchAll( /beginbfchar([\s\S]*?)endbfchar/g ) ) {

		for ( const [ , code, to ] of block[ 1 ].matchAll( /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g ) ) map.set( hex( code ), utf16( to ) );

	}

	for ( const block of text.matchAll( /beginbfrange([\s\S]*?)endbfrange/g ) ) {

		for ( const [ , lo, hi, rest ] of block[ 1 ].matchAll( /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g ) ) {

			const [ a, b ] = [ hex( lo ), Math.min( hex( hi ), hex( lo ) + 65535 ) ];
			if ( rest.startsWith( '[' ) ) [ ...rest.matchAll( /<([0-9a-fA-F]*)>/g ) ].forEach( ( [ , to ], i ) => a + i <= b && map.set( a + i, utf16( to ) ) );
			else {

				const to = rest.slice( 1, - 1 );
				const start = utf16( to );
				for ( let c = a; c <= b; c ++ ) map.set( c, start.slice( 0, - 1 ) + String.fromCharCode( start.charCodeAt( start.length - 1 ) + c - a ) );

			}

		}

	}

	return map;

}

// --- the page ------------------------------------------------------------------------------------

const mul = ( a, b ) => [
	a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 2 ], a[ 0 ] * b[ 1 ] + a[ 1 ] * b[ 3 ],
	a[ 2 ] * b[ 0 ] + a[ 3 ] * b[ 2 ], a[ 2 ] * b[ 1 ] + a[ 3 ] * b[ 3 ],
	a[ 4 ] * b[ 0 ] + a[ 5 ] * b[ 2 ] + b[ 4 ], a[ 4 ] * b[ 1 ] + a[ 5 ] * b[ 3 ] + b[ 5 ],
];
const apply = ( m, x, y ) => [ m[ 0 ] * x + m[ 2 ] * y + m[ 4 ], m[ 1 ] * x + m[ 3 ] * y + m[ 5 ] ];
const hex2 = v => Math.round( Math.min( 1, Math.max( 0, v ) ) * 255 ).toString( 16 ).padStart( 2, '0' );
const cmyk = ( c, m, y, k ) => [ ( 1 - c ) * ( 1 - k ), ( 1 - m ) * ( 1 - k ), ( 1 - y ) * ( 1 - k ) ];

export async function parsePdf( input, { page: number = 1 } = {} ) {

	const bytes = input instanceof Uint8Array ? input : input instanceof ArrayBuffer ? new Uint8Array( input ) : Uint8Array.from( String( input ), c => c.charCodeAt( 0 ) & 255 );
	const file = new PdfFile( bytes );
	await file.read();
	const count = file.pages.length;
	if ( ! Number.isInteger( number ) || number < 1 || number > count ) throw new PdfError( `page ${ number }: it has ${ count } page${ count === 1 ? '' : 's' }` );
	const page = file.pages[ number - 1 ];
	const box = ( Array.isArray( page.CropBox ) && page.CropBox.length === 4 ? page.CropBox : Array.isArray( page.MediaBox ) && page.MediaBox.length === 4 ? page.MediaBox : [ 0, 0, 612, 792 ] ).map( v => Number( file.resolve( v ) ) || 0 );
	const [ bx0, by0, bx1, by1 ] = [ Math.min( box[ 0 ], box[ 2 ] ), Math.min( box[ 1 ], box[ 3 ] ), Math.max( box[ 0 ], box[ 2 ] ), Math.max( box[ 1 ], box[ 3 ] ) ];
	const [ W, H ] = [ bx1 - bx0, by1 - by0 ];
	const rotate = ( ( Math.round( ( Number( page.Rotate ) || 0 ) / 90 ) * 90 ) % 360 + 360 ) % 360;
	// The page's own space to as it's shown: from its box's corner, turned clockwise by /Rotate.
	const shown = ( [ x, y ] ) => {

		const u = x - bx0, v = y - by0;
		return rotate === 90 ? [ v, W - u ] : rotate === 180 ? [ W - u, H - v ] : rotate === 270 ? [ H - v, u ] : [ u, v ];

	};

	// What the page draws, before it's put in layers.
	const paths = [];
	const texts = [];
	const warnings = [];
	let images = 0, points = 0, unreadText = 0, tooMany = false, operators = 0;

	// Optional content: groups by object, their names, and those off in the default view.
	const ocNames = new Map();
	const ocOrder = [];
	const ocOff = new Set();
	const ocProps = file.get( file.root, 'OCProperties' );
	const ocName = ref => {

		const key = ref instanceof Ref ? ref.num : ref;
		if ( ocNames.has( key ) ) return ocNames.get( key );
		let group = file.resolve( ref );
		// A membership dictionary: its first group.
		if ( isDict( group ) && nameOf( group.Type ) === 'OCMD' ) {

			const of = file.get( group, 'OCGs' );
			return ocName( Array.isArray( of ) ? of[ 0 ] : group.OCGs );

		}

		const name = isDict( group ) ? textString( file.get( group, 'Name' ) ).trim() || 'Layer' : null;
		ocNames.set( key, name );
		if ( name && ! ocOrder.includes( name ) ) ocOrder.push( name );
		return name;

	};
	if ( isDict( ocProps ) ) {

		for ( const g of file.get( ocProps, 'OCGs' ) ?? [] ) ocName( g );
		const d = file.get( ocProps, 'D' );
		for ( const g of file.get( d, 'OFF' ) ?? [] ) {

			const name = ocName( g );
			if ( name ) ocOff.add( name );

		}

	}

	const fonts = new Map();
	const fontOf = async ref => {

		const dict = file.resolve( ref );
		if ( ! isDict( dict ) ) return null;
		if ( fonts.has( dict ) ) return fonts.get( dict );
		const font = { twoByte: nameOf( dict.Subtype ) === 'Type0', map: null, widths: new Map(), missing: 500 };
		const tu = file.get( dict, 'ToUnicode' );
		if ( tu instanceof Stream ) {

			const data = await file.decode( tu ).catch( () => null );
			if ( data ) font.map = toUnicode( latin1( data ) );

		}

		if ( font.twoByte ) {

			const cid = file.resolve( ( file.get( dict, 'DescendantFonts' ) ?? [] )[ 0 ] );
			font.missing = Number( file.get( cid, 'DW' ) ) || 1000;
			const w = file.get( cid, 'W' ) ?? [];
			for ( let i = 0; i < w.length; ) {

				const first = file.resolve( w[ i ] ), next = file.resolve( w[ i + 1 ] );
				if ( Array.isArray( next ) ) {

					next.forEach( ( v, j ) => font.widths.set( first + j, Number( file.resolve( v ) ) || 0 ) );
					i += 2;

				} else {

					const v = Number( file.resolve( w[ i + 2 ] ) ) || 0;
					for ( let c = first; c <= next && c - first < 65536; c ++ ) font.widths.set( c, v );
					i += 3;

				}

			}

		} else {

			const first = Number( file.get( dict, 'FirstChar' ) ) || 0;
			( file.get( dict, 'Widths' ) ?? [] ).forEach( ( v, j ) => font.widths.set( first + j, Number( file.resolve( v ) ) || 0 ) );
			font.missing = Number( file.get( file.get( dict, 'FontDescriptor' ), 'MissingWidth' ) ) || ( font.widths.size ? 0 : 500 );
			const enc = file.get( dict, 'Encoding' );
			const diffs = file.get( enc, 'Differences' );
			if ( Array.isArray( diffs ) ) {

				font.diffs = new Map();
				let code = 0;
				for ( const d of diffs ) {

					if ( typeof d === 'number' ) code = d;
					else if ( d instanceof Name ) font.diffs.set( code ++, d.name );

				}

			}

		}

		fonts.set( dict, font );
		return font;

	};
	const charOf = ( font, code ) => {

		if ( font.map?.has( code ) ) return font.map.get( code );
		if ( font.twoByte ) return null;
		const glyph = font.diffs?.get( code );
		if ( glyph ) {

			if ( glyph.length === 1 ) return glyph;
			if ( GLYPHS[ glyph ] ) return GLYPHS[ glyph ];
			const uni = /^uni([0-9A-Fa-f]{4})$/.exec( glyph );
			if ( uni ) return String.fromCharCode( parseInt( uni[ 1 ], 16 ) );

		}

		return code >= 32 ? String.fromCharCode( code ) : null;

	};

	const forms = new Map();
	const interpret = async ( content, resources, gs, depth ) => {

		const stack = [];
		const marked = [];
		let subpaths = [], current = null, clip = false, reopen = null;
		let text = null;
		const lx = new Lexer( content, 0, false );
		const ops = [];
		const res = key => file.get( resources, key );
		const layerNow = () => {

			for ( let i = marked.length - 1; i >= 0; i -- ) if ( marked[ i ] ) return marked[ i ];
			return gs.oc ?? null;

		};
		const point = ( x, y ) => apply( gs.ctm, x, y );
		const begin = p => {

			current = { points: [ p ], smooth: [], closed: false, curves: 0, segments: 0 };
			reopen = null;
			subpaths.push( current );

		};
		const lineTo = p => {

			if ( ! current && reopen ) begin( reopen );
			if ( ! current ) begin( p );
			else {

				current.points.push( p );
				current.segments ++;

			}

		};
		const curveTo = ( p1, p2, p3 ) => {

			if ( ! current ) begin( reopen ?? p1 );
			const p0 = current.points.at( - 1 );
			const length = Math.hypot( p1[ 0 ] - p0[ 0 ], p1[ 1 ] - p0[ 1 ] ) + Math.hypot( p2[ 0 ] - p1[ 0 ], p2[ 1 ] - p1[ 1 ] ) + Math.hypot( p3[ 0 ] - p2[ 0 ], p3[ 1 ] - p2[ 1 ] );
			const n = Math.max( 2, Math.min( 24, Math.ceil( Math.sqrt( length ) * 1.5 ) ) );
			// The joint with the curve before, when they meet smoothly, is along a curve too.
			const last = current.lastTangent;
			const start = [ p1[ 0 ] - p0[ 0 ], p1[ 1 ] - p0[ 1 ] ];
			if ( last && current.lastWasCurve && smoothJoint( last, start ) ) current.smooth.push( current.points.length - 1 );
			if ( current.segments === 0 ) current.firstTangent = start;
			for ( let i = 1; i <= n; i ++ ) {

				const t = i / n, s = 1 - t;
				const a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
				if ( i < n ) current.smooth.push( current.points.length );
				current.points.push( [ a * p0[ 0 ] + b * p1[ 0 ] + c * p2[ 0 ] + d * p3[ 0 ], a * p0[ 1 ] + b * p1[ 1 ] + c * p2[ 1 ] + d * p3[ 1 ] ] );

			}

			current.lastTangent = [ p3[ 0 ] - p2[ 0 ], p3[ 1 ] - p2[ 1 ] ];
			if ( ! current.lastTangent[ 0 ] && ! current.lastTangent[ 1 ] ) current.lastTangent = [ p3[ 0 ] - p1[ 0 ], p3[ 1 ] - p1[ 1 ] ];
			if ( ! start[ 0 ] && ! start[ 1 ] && current.segments === 0 ) current.firstTangent = [ p2[ 0 ] - p0[ 0 ], p2[ 1 ] - p0[ 1 ] ];
			current.segments ++;
			current.curves ++;
			current.lastWasCurve = true;

		};
		const paint = ( kind, close ) => {

			if ( clip ) {

				clip = false;
				if ( kind === null ) {

					subpaths = [];
					current = null;
					return;

				}

			}

			if ( kind !== null ) for ( const sp of subpaths ) {

				if ( close ) sp.closed = true;
				emit( sp, kind );

			}

			subpaths = [];
			current = null;
			reopen = null;

		};
		const emit = ( sp, kind ) => {

			let pts = sp.points;
			const smooth = new Set( sp.smooth );
			// Closed by its last point on its first.
			if ( pts.length > 2 && Math.hypot( pts[ 0 ][ 0 ] - pts.at( - 1 )[ 0 ], pts[ 0 ][ 1 ] - pts.at( - 1 )[ 1 ] ) < 1e-6 ) {

				pts = pts.slice( 0, - 1 );
				sp.closed = true;

			}

			// The first point of a closed loop of curves meeting smoothly is along the curve too.
			if ( sp.closed && sp.lastWasCurve && sp.firstTangent && sp.lastTangent && sp.points.length > 2 && smoothJoint( sp.lastTangent, sp.firstTangent ) ) smooth.add( 0 );
			// Points on the same spot are one.
			const kept = [], keptSmooth = [];
			pts.forEach( ( p, i ) => {

				const last = kept.at( - 1 );
				if ( last && Math.abs( last[ 0 ] - p[ 0 ] ) < 1e-9 && Math.abs( last[ 1 ] - p[ 1 ] ) < 1e-9 ) return;
				if ( smooth.has( i ) ) keptSmooth.push( kept.length );
				kept.push( p );

			} );
			if ( kept.length < 2 ) return;
			if ( points + kept.length > MOST_POINTS ) {

				tooMany = true;
				return;

			}

			points += kept.length;
			const path = { kind, oc: layerNow(), colour: kind === 'fill' ? gs.fill : gs.stroke, points: kept, closed: sp.closed && kept.length > 2, smooth: keptSmooth, curves: sp.curves, segments: sp.segments };
			paths.push( path );

		};
		const colourFrom = ( ops, space ) => {

			const nums = ops.filter( v => typeof v === 'number' );
			if ( space === 'other' || space === 'tint' ) return [ 0, 0, 0 ];
			if ( nums.length >= 4 ) return cmyk( ...nums.slice( 0, 4 ) );
			if ( nums.length === 3 ) return nums;
			if ( nums.length === 1 && space !== 'tint' ) return [ nums[ 0 ], nums[ 0 ], nums[ 0 ] ];
			return [ 0, 0, 0 ];

		};
		const spaceOf = op => {

			const name = nameOf( op );
			if ( [ 'DeviceGray', 'DeviceRGB', 'DeviceCMYK', 'CalRGB', 'CalGray', 'Lab' ].includes( name ) ) return 'device';
			const cs = file.resolve( file.get( res( 'ColorSpace' ), name ) );
			const family = Array.isArray( cs ) ? nameOf( file.resolve( cs[ 0 ] ) ) : nameOf( cs );
			if ( family === 'ICCBased' || [ 'DeviceGray', 'DeviceRGB', 'DeviceCMYK', 'CalRGB', 'CalGray' ].includes( family ) ) return 'device';
			// Separation and DeviceN: a tint of ink, drawn black; Pattern and Indexed likewise.
			return family === 'Separation' || family === 'DeviceN' ? 'tint' : 'other';

		};
		// Text: a run of what's shown on one line, joined while each piece starts where the last ended.
		const flush = () => {

			if ( text?.run && text.run.words.trim() ) texts.push( { ...text.run, text: text.run.words.trim().replace( /\s+/g, ' ' ) } );
			if ( text ) text.run = null;

		};
		const show = ( s, spacing = [] ) => {

			if ( ! text?.font || text.mode === 3 || text.mode === 7 ) {

				// Invisible (OCR under a scan) or without a font: nothing shown, but it still moves on.
				return;

			}

			const { font, size } = text;
			const m = mul( text.tm, gs.ctm );
			const height = size * Math.hypot( m[ 2 ], m[ 3 ] );
			const start = apply( mul( [ 1, 0, 0, 1, 0, text.rise ], m ), 0, 0 );
			let words = '';
			let unread = false;
			const advance = tx => text.tm = mul( [ 1, 0, 0, 1, tx, 0 ], text.tm );
			const pieces = spacing.length ? spacing : [ s ];
			for ( const piece of pieces ) {

				if ( typeof piece === 'number' ) {

					advance( - piece / 1000 * size * text.th );
					if ( - piece / 1000 > 0.25 ) words += ' ';
					continue;

				}

				for ( let i = 0; i < piece.length; ) {

					const code = font.twoByte ? ( piece.charCodeAt( i ) << 8 ) | ( piece.charCodeAt( i + 1 ) || 0 ) : piece.charCodeAt( i );
					i += font.twoByte ? 2 : 1;
					const ch = charOf( font, code );
					if ( ch === null ) unread = true;
					else words += ch;
					const w = font.widths.get( code ) ?? font.missing;
					advance( ( w / 1000 * size + text.tc + ( ! font.twoByte && code === 32 ? text.tw : 0 ) ) * text.th );

				}

			}

			if ( unread && ! words.trim() ) {

				unreadText ++;
				return;

			}

			const end = apply( mul( [ 1, 0, 0, 1, 0, text.rise ], mul( text.tm, gs.ctm ) ), 0, 0 );
			const rotation = Math.round( Math.atan2( m[ 1 ], m[ 0 ] ) / Math.PI * 180 * 100 ) / 100;
			const run = text.run;
			const gap = run ? Math.hypot( start[ 0 ] - run.end[ 0 ], start[ 1 ] - run.end[ 1 ] ) : Infinity;
			// Along the line from where the run ended (not back, not above or below it).
			const along = run ? ( ( start[ 0 ] - run.end[ 0 ] ) * Math.cos( run.rotation / 180 * Math.PI ) + ( start[ 1 ] - run.end[ 1 ] ) * Math.sin( run.rotation / 180 * Math.PI ) ) : 0;
			if ( run && Math.abs( rotation - run.rotation ) < 1 && Math.abs( height - run.height ) < height * 0.2 && gap < height * 1.2 && along > - height * 0.3 && Math.abs( gap - Math.abs( along ) ) < height * 0.2 ) {

				run.words += ( gap > height * 0.2 && ! /\s$/.test( run.words ) ? ' ' : '' ) + words;
				run.end = end;

			} else {

				flush();
				text.run = { oc: layerNow(), colour: gs.fill, at: start, height, rotation, words, end };

			}

		};
		const XOBJECT = async name => {

			const xo = file.get( res( 'XObject' ), name );
			if ( ! ( xo instanceof Stream ) ) return;
			const type = nameOf( file.resolve( xo.dict.Subtype ) );
			if ( type === 'Image' ) {

				images ++;
				return;

			}

			if ( type !== 'Form' || depth > 12 || operators > MOST_OPERATORS ) return;
			let data = forms.get( xo );
			if ( data === undefined ) {

				const decoded = await file.decode( xo );
				data = decoded ? latin1( decoded ) : null;
				forms.set( xo, data );

			}

			if ( data === null ) return;
			const matrix = file.get( xo.dict, 'Matrix' );
			const inner = { ...gs, ctm: Array.isArray( matrix ) && matrix.length === 6 ? mul( matrix.map( v => Number( file.resolve( v ) ) || 0 ), gs.ctm ) : gs.ctm };
			const oc = xo.dict.OC !== undefined ? ocName( xo.dict.OC ) : null;
			if ( oc ) inner.oc = oc;
			else inner.oc = layerNow();
			await interpret( data, file.get( xo.dict, 'Resources' ) ?? resources, inner, depth + 1 );

		};

		for ( ;; ) {

			const t = lx.token();
			if ( t === EOF ) break;
			if ( ! ( t instanceof Word ) || t.word === '[' || t.word === '<<' || t.word === 'true' || t.word === 'false' || t.word === 'null' ) {

				ops.push( lx.value( t ) );
				continue;

			}

			const op = t.word;
			// So much read: the rest left (said in its warnings).
			if ( ++ operators > MOST_OPERATORS ) break;
			const a = ops;
			const n = i => Number( a[ a.length - i ] ) || 0;
			switch ( op ) {

				case 'q': stack.push( { ...gs } ); break;
				case 'Q': if ( stack.length ) gs = stack.pop(); break;
				case 'cm': if ( a.length >= 6 ) gs.ctm = mul( a.slice( - 6 ).map( v => Number( v ) || 0 ), gs.ctm ); break;
				case 'm': begin( point( n( 2 ), n( 1 ) ) ); break;
				case 'l': lineTo( point( n( 2 ), n( 1 ) ) ); if ( current ) current.lastWasCurve = false; break;
				case 'c': curveTo( point( n( 6 ), n( 5 ) ), point( n( 4 ), n( 3 ) ), point( n( 2 ), n( 1 ) ) ); break;
				case 'v': {

					const p0 = current?.points.at( - 1 ) ?? point( n( 4 ), n( 3 ) );
					curveTo( p0, point( n( 4 ), n( 3 ) ), point( n( 2 ), n( 1 ) ) );
					break;

				}

				case 'y': {

					const p3 = point( n( 2 ), n( 1 ) );
					curveTo( point( n( 4 ), n( 3 ) ), p3, p3 );
					break;

				}

				case 'h':
					if ( current ) {

						// A path going on after h starts again from this one's first point.
						current.closed = true;
						reopen = current.points[ 0 ];
						current = null;

					}

					break;
				case 're': {

					const [ x, y, w, h ] = [ n( 4 ), n( 3 ), n( 2 ), n( 1 ) ];
					begin( point( x, y ) );
					lineTo( point( x + w, y ) );
					lineTo( point( x + w, y + h ) );
					lineTo( point( x, y + h ) );
					current.closed = true;
					current = null;
					break;

				}

				case 'S': paint( 'stroke', false ); break;
				case 's': paint( 'stroke', true ); break;
				case 'f': case 'F': case 'f*': paint( 'fill', true ); break;
				case 'B': case 'B*': paint( 'stroke', false ); break;
				case 'b': case 'b*': paint( 'stroke', true ); break;
				case 'n': paint( null, false ); break;
				case 'W': case 'W*': clip = true; break;
				case 'G': gs.stroke = [ n( 1 ), n( 1 ), n( 1 ) ]; gs.strokeSpace = 'device'; break;
				case 'g': gs.fill = [ n( 1 ), n( 1 ), n( 1 ) ]; gs.fillSpace = 'device'; break;
				case 'RG': gs.stroke = [ n( 3 ), n( 2 ), n( 1 ) ]; gs.strokeSpace = 'device'; break;
				case 'rg': gs.fill = [ n( 3 ), n( 2 ), n( 1 ) ]; gs.fillSpace = 'device'; break;
				case 'K': gs.stroke = cmyk( n( 4 ), n( 3 ), n( 2 ), n( 1 ) ); gs.strokeSpace = 'device'; break;
				case 'k': gs.fill = cmyk( n( 4 ), n( 3 ), n( 2 ), n( 1 ) ); gs.fillSpace = 'device'; break;
				case 'CS': gs.strokeSpace = spaceOf( a.at( - 1 ) ); gs.stroke = [ 0, 0, 0 ]; break;
				case 'cs': gs.fillSpace = spaceOf( a.at( - 1 ) ); gs.fill = [ 0, 0, 0 ]; break;
				case 'SC': case 'SCN': gs.stroke = colourFrom( a, gs.strokeSpace ); break;
				case 'sc': case 'scn': gs.fill = colourFrom( a, gs.fillSpace ); break;
				case 'BDC': {

					const props = a.at( - 1 );
					const raw = props instanceof Name ? res( 'Properties' )?.[ props.name ] : props;
					marked.push( nameOf( a.at( - 2 ) ) === 'OC' && raw ? ocName( raw ) : null );
					break;

				}

				case 'BMC': marked.push( null ); break;
				case 'EMC': marked.pop(); break;
				case 'Do': if ( a.at( - 1 ) instanceof Name ) await XOBJECT( a.at( - 1 ).name ); break;
				case 'BI': {

					// An inline image: its data passed over to EI.
					images ++;
					const id = content.indexOf( 'ID', lx.pos );
					const ei = id < 0 ? - 1 : content.slice( id + 3 ).search( /\sEI(?=\s|$)/ );
					lx.pos = ei < 0 ? content.length : id + 3 + ei + 3;
					break;

				}

				case 'BT': text = { tm: [ 1, 0, 0, 1, 0, 0 ], tlm: [ 1, 0, 0, 1, 0, 0 ], font: gs.font, size: gs.fontSize ?? 0, tc: gs.tc ?? 0, tw: gs.tw ?? 0, th: gs.th ?? 1, tl: gs.tl ?? 0, rise: gs.rise ?? 0, mode: gs.mode ?? 0, run: null }; break;
				case 'ET': flush(); text = null; break;
				case 'Tf': {

					gs.font = await fontOf( file.get( res( 'Font' ), nameOf( a.at( - 2 ) ) ) );
					gs.fontSize = n( 1 );
					if ( text ) [ text.font, text.size ] = [ gs.font, gs.fontSize ];
					break;

				}

				case 'Tc': gs.tc = n( 1 ); if ( text ) text.tc = gs.tc; break;
				case 'Tw': gs.tw = n( 1 ); if ( text ) text.tw = gs.tw; break;
				case 'Tz': gs.th = n( 1 ) / 100; if ( text ) text.th = gs.th; break;
				case 'TL': gs.tl = n( 1 ); if ( text ) text.tl = gs.tl; break;
				case 'Ts': gs.rise = n( 1 ); if ( text ) text.rise = gs.rise; break;
				case 'Tr': gs.mode = n( 1 ); if ( text ) text.mode = gs.mode; break;
				case 'Td': case 'TD': if ( text ) {

					if ( op === 'TD' ) text.tl = gs.tl = - n( 1 );
					text.tlm = mul( [ 1, 0, 0, 1, n( 2 ), n( 1 ) ], text.tlm );
					text.tm = text.tlm;

				}

					break;
				case 'Tm': if ( text && a.length >= 6 ) text.tm = text.tlm = a.slice( - 6 ).map( v => Number( v ) || 0 ); break;
				case 'T*': if ( text ) text.tm = text.tlm = mul( [ 1, 0, 0, 1, 0, - text.tl ], text.tlm ); break;
				case 'Tj': if ( text && typeof a.at( - 1 ) === 'string' ) show( a.at( - 1 ) ); break;
				case 'TJ': if ( text && Array.isArray( a.at( - 1 ) ) ) show( '', a.at( - 1 ).length ? a.at( - 1 ) : [ '' ] ); break;
				case '\'': case '"': if ( text ) {

					if ( op === '"' ) [ text.tw, text.tc ] = [ n( 3 ), n( 2 ) ];
					text.tm = text.tlm = mul( [ 1, 0, 0, 1, 0, - text.tl ], text.tlm );
					if ( typeof a.at( - 1 ) === 'string' ) show( a.at( - 1 ) );

				}

					break;
				default: break;

			}

			ops.length = 0;

		}

		flush();

	};

	const contents = [ file.get( page.node, 'Contents' ) ].flat().map( c => file.resolve( c ) ).filter( c => c instanceof Stream );
	let content = '';
	for ( const c of contents ) {

		const data = await file.decode( c );
		if ( data ) content += latin1( data ) + '\n';

	}

	await interpret( content, page.Resources ?? null, { ctm: [ 1, 0, 0, 1, 0, 0 ], stroke: [ 0, 0, 0 ], fill: [ 0, 0, 0 ], strokeSpace: 'device', fillSpace: 'device', oc: null }, 0 );

	// Fills are hatch, unless nothing's stroked (then they're the drawing).
	const stroked = paths.some( p => p.kind === 'stroke' );
	if ( ! paths.length ) {

		if ( images ) throw Object.assign( new PdfError( `page ${ number } has no vector linework: it's a scanned or raster drawing (${ images } image${ images === 1 ? '' : 's' }) — ${ NO_LINEWORK }` ), { scanned: true } );
		throw new PdfError( `page ${ number } has no vector linework — ${ NO_LINEWORK }` );

	}

	// Layers: by optional content group, else by colour.
	const byGroup = paths.some( p => p.oc ) || texts.some( t => t.oc );
	const colourHex = c => `#${ c.map( hex2 ).join( '' ) }`;
	const dark = c => Math.max( ...c ) < 0.16;
	const layerOf = item => byGroup ? item.oc ?? 'PDF' : dark( item.colour ) ? 'PDF' : `PDF ${ colourHex( item.colour ) }`;
	const layers = new Map();
	const addLayer = ( name, colour ) => {

		if ( layers.has( name ) ) return;
		const white = Math.min( ...colour ) > 0.94;
		layers.set( name, { name, colour: dark( colour ) ? '#ffffff' : colourHex( colour ), aci: null, on: ! ( byGroup ? ocOff.has( name ) : white ), frozen: false, locked: false } );

	};
	if ( byGroup ) for ( const name of ocOrder ) if ( paths.some( p => p.oc === name ) || texts.some( t => t.oc === name ) ) addLayer( name, paths.find( p => p.oc === name )?.colour ?? [ 0, 0, 0 ] );
	const out = { lines: [], circles: [], texts: [] };
	const counts = {};
	for ( const p of paths ) {

		const layer = layerOf( p );
		addLayer( layer, p.colour );
		const pts = p.points.map( shown );
		const line = { layer, points: pts, closed: p.closed, from: p.kind === 'fill' && stroked ? 'hatch' : pts.length === 2 ? 'line' : 'polyline' };
		if ( p.smooth.length ) line.smooth = p.smooth;
		out.lines.push( line );
		counts[ layer ] = ( counts[ layer ] ?? 0 ) + 1;
		// A closed path all of curves, every point the same way from its middle: a circle as well.
		if ( p.closed && p.curves >= 2 && p.curves === p.segments && pts.length >= 8 ) {

			const cx = pts.reduce( ( s, q ) => s + q[ 0 ], 0 ) / pts.length, cy = pts.reduce( ( s, q ) => s + q[ 1 ], 0 ) / pts.length;
			const radii = pts.map( q => Math.hypot( q[ 0 ] - cx, q[ 1 ] - cy ) );
			const r = radii.reduce( ( s, v ) => s + v, 0 ) / radii.length;
			if ( r > 0 && radii.every( v => Math.abs( v - r ) <= r * 0.01 ) ) out.circles.push( { layer, centre: [ cx, cy ], radius: r } );

		}

	}

	for ( const t of texts ) {

		const layer = layerOf( t );
		addLayer( layer, t.colour );
		out.texts.push( { layer, at: shown( t.at ), height: Math.round( t.height * 1000 ) / 1000, rotation: t.rotation - rotate, text: t.text, align: 'left', valign: 'baseline' } );
		counts[ layer ] = ( counts[ layer ] ?? 0 ) + 1;

	}

	let [ x0, y0, x1, y1 ] = [ Infinity, Infinity, - Infinity, - Infinity ];
	const grow = ( [ x, y ] ) => {

		[ x0, y0, x1, y1 ] = [ Math.min( x0, x ), Math.min( y0, y ), Math.max( x1, x ), Math.max( y1, y ) ];

	};
	for ( const l of out.lines ) l.points.forEach( grow );
	for ( const t of out.texts ) grow( t.at );
	if ( images ) warnings.push( `Left out: ${ images } image${ images === 1 ? '' : 's' }` );
	if ( unreadText ) warnings.push( `Left out: ${ unreadText } run${ unreadText === 1 ? '' : 's' } of text in fonts it doesn't say the letters of` );
	if ( tooMany ) warnings.push( `Only the first ${ MOST_POINTS } points of its linework read` );
	if ( operators > MOST_OPERATORS ) warnings.push( `Only the first ${ MOST_OPERATORS } drawing operations read (forms drawn within forms over and over)` );
	return {
		version: file.version,
		units: null,
		layers: [ ...layers.values() ],
		lines: out.lines,
		circles: out.circles,
		texts: out.texts,
		points: [],
		extents: { min: [ x0, y0 ], max: [ x1, y1 ] },
		counts,
		warnings,
		page: { number, count, width: rotate % 180 ? H : W, height: rotate % 180 ? W : H, images },
	};

}

// Whether a curve meets the next smoothly: their tangents within 10° of each other.
function smoothJoint( a, b ) {

	const la = Math.hypot( ...a ), lb = Math.hypot( ...b );
	return la > 0 && lb > 0 && ( a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] ) / ( la * lb ) > Math.cos( 10 / 180 * Math.PI );

}

// --- scale -----------------------------------------------------------------------------------------

// A drawing's scale as its ratio: '1:50' (or 1 : 50, or 50), or an architect's or engineer's scale
// in inches to feet ('1/4" = 1\'-0"', '1" = 20\'', '3/32" = 1\'-0"'). null if it isn't one.
export function pdfScale( value ) {

	if ( typeof value === 'number' ) return Number.isFinite( value ) && value > 0 ? value : null;
	if ( typeof value !== 'string' ) return null;
	const s = value.trim().replace( /[“”″]/g, '"' ).replace( /[‘’′]/g, '\'' );
	const ratio = /^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/.exec( s );
	if ( ratio ) return Number( ratio[ 1 ] ) > 0 && Number( ratio[ 2 ] ) > 0 ? Number( ratio[ 2 ] ) / Number( ratio[ 1 ] ) : null;
	if ( /^\d+(?:\.\d+)?$/.test( s ) ) return Number( s ) > 0 ? Number( s ) : null;
	const imperial = /^(?:(\d+)\s*(?:-|\s)\s*)?(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?\s*(?:"|in)\s*=\s*(\d+(?:\.\d+)?)\s*(?:'|ft)\s*(?:-?\s*(\d+(?:\.\d+)?)\s*(?:"|in))?$/i.exec( s );
	if ( imperial ) {

		const [ , whole, num, den, feet, inches ] = imperial;
		const paper = ( Number( whole ) || 0 ) + Number( num ) / ( den ? Number( den ) : 1 );
		const real = Number( feet ) * 12 + ( Number( inches ) || 0 );
		return paper > 0 && real > 0 ? Math.round( real / paper * 1e6 ) / 1e6 : null;

	}

	return null;

}

// A drawing parsePdf read (in points) at mm millimetres a point: in millimetres, as a DXF in mm.
export function pdfInMillimetres( drawing, mm ) {

	const at = ( [ x, y ] ) => [ x * mm, y * mm ];
	return {
		...drawing,
		units: { key: 'mm', name: 'millimetres', metres: 0.001 },
		lines: drawing.lines.map( l => ( { ...l, points: l.points.map( at ) } ) ),
		circles: drawing.circles.map( c => ( { ...c, centre: at( c.centre ), radius: c.radius * mm } ) ),
		texts: drawing.texts.map( t => ( { ...t, at: at( t.at ), height: t.height * mm } ) ),
		points: drawing.points.map( p => ( { ...p, at: at( p.at ) } ) ),
		extents: { min: at( drawing.extents.min ), max: at( drawing.extents.max ) },
	};

}

// Two points of the page ([ x, y ] in points as it's shown) where they are on the site ([ east,
// north ] or { east, north }): the scale (mm a point, and as 1:ratio), the turn (an underlay's
// heading, ° clockwise) and the first point as the base, where it goes.
export function pdfReferences( refs ) {

	if ( ! Array.isArray( refs ) || refs.length !== 2 ) throw new PdfError( 'ref: two points, each { page: [ x, y ], site: [ east, north ] }' );
	const pair = ( v, what ) => {

		const p = Array.isArray( v ) ? v : v && typeof v === 'object' ? [ v.east ?? v.x, v.north ?? v.y ] : null;
		if ( ! p || p.length < 2 || ! p.slice( 0, 2 ).every( n => Number.isFinite( Number( n ) ) ) ) throw new PdfError( `ref: ${ what } [ x, y ] of numbers` );
		return [ Number( p[ 0 ] ), Number( p[ 1 ] ) ];

	};
	const [ a, b ] = refs.map( r => ( { page: pair( r?.page, 'page' ), site: pair( r?.site, 'site' ) } ) );
	const dp = [ b.page[ 0 ] - a.page[ 0 ], b.page[ 1 ] - a.page[ 1 ] ], ds = [ b.site[ 0 ] - a.site[ 0 ], b.site[ 1 ] - a.site[ 1 ] ];
	const lp = Math.hypot( ...dp ), ls = Math.hypot( ...ds );
	if ( lp < 1 || ls < 0.01 ) throw new PdfError( 'ref: its two points must be apart, on the page (a point at least) and on the site' );
	const mmPerPoint = ls * 1000 / lp;
	const heading = ( ( ( Math.atan2( dp[ 1 ], dp[ 0 ] ) - Math.atan2( ds[ 1 ], ds[ 0 ] ) ) * 180 / Math.PI ) % 360 + 360 ) % 360;
	return { mmPerPoint, ratio: mmPerPoint / POINT_MM, heading, base: a.page, at: a.site };

}
