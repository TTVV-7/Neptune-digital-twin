import earcut from 'earcut';

// Triangles, growing: position, colour, and what pattern with where on it ( u, v ).
export class Tris {

	constructor() { this.n = 0; this.room = 0; this.grow( 3072 ); }
	grow( room ) {

		const old = this;
		const pos = new Float32Array( room * 3 ), col = new Uint8Array( room * 4 ), uv = new Float32Array( room * 3 );
		if ( old.pos ) { pos.set( old.pos ); col.set( old.col ); uv.set( old.uv ); }
		this.pos = pos; this.col = col; this.uv = uv; this.room = room;

	}
	at( x, y, z, c, pat, u = x, v = y, shade = 1 ) {

		if ( this.n === this.room ) this.grow( this.room * 2 );
		const n = this.n ++;
		this.pos[ n * 3 ] = x; this.pos[ n * 3 + 1 ] = y; this.pos[ n * 3 + 2 ] = z;
		this.col[ n * 4 ] = c[ 0 ] * shade; this.col[ n * 4 + 1 ] = c[ 1 ] * shade; this.col[ n * 4 + 2 ] = c[ 2 ] * shade; this.col[ n * 4 + 3 ] = 255;
		this.uv[ n * 3 ] = u; this.uv[ n * 3 + 1 ] = v; this.uv[ n * 3 + 2 ] = pat;

	}
	quad( a, b, c, d, z, col, pat ) { for ( const p of [ a, b, c, a, c, d ] ) this.at( p[ 0 ], p[ 1 ], z, col, pat ); }
	poly( rings, z, col, pat, ux = 1, uy = 0, shade = 1 ) {

		const flat = [], holes = [];
		rings.forEach( ( ring, i ) => { if ( i ) holes.push( flat.length / 2 ); for ( const [ x, y ] of ring ) flat.push( x, y ); } );
		for ( const i of earcut( flat, holes.length ? holes : undefined ) ) { const x = flat[ i * 2 ], y = flat[ i * 2 + 1 ]; this.at( x, y, z, col, pat, x * ux + y * uy, - x * uy + y * ux, shade ); }

	}
	// A line with a width, round at its corners and ends.
	ribbon( line, half, z, col, pat, round = true ) {

		for ( let i = 0; i < line.length; i ++ ) {

			const a = line[ i ], b = line[ i + 1 ];
			if ( b ) {

				const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy ) || 1, nx = - dy / l * half, ny = dx / l * half;
				this.quad( [ a[ 0 ] + nx, a[ 1 ] + ny ], [ a[ 0 ] - nx, a[ 1 ] - ny ], [ b[ 0 ] - nx, b[ 1 ] - ny ], [ b[ 0 ] + nx, b[ 1 ] + ny ], z, col, pat );

			}

			if ( ! round || half < 0.6 ) continue;
			const n = half > 5 ? 14 : 9;
			for ( let k = 0; k < n; k ++ ) {

				const s = k / n * Math.PI * 2, e = ( k + 1 ) / n * Math.PI * 2;
				this.at( a[ 0 ], a[ 1 ], z, col, pat ); this.at( a[ 0 ] + Math.cos( s ) * half, a[ 1 ] + Math.sin( s ) * half, z, col, pat ); this.at( a[ 0 ] + Math.cos( e ) * half, a[ 1 ] + Math.sin( e ) * half, z, col, pat );

			}

		}

	}
	done() { const n = this.n; return { pos: this.pos.slice( 0, n * 3 ), col: this.col.slice( 0, n * 4 ), uv: this.uv.slice( 0, n * 3 ) }; }

}
