// A builder's list of numbers as the array the graphics card takes, and the list let go: the builders
// outlive their meshes (things placed later hold on to them), and a plain list is twice the size.
export function taken( owner, name, Kind = Float32Array ) {

	const array = owner[ name ] instanceof Numbers ? owner[ name ].taken() : new Kind( owner[ name ] );
	if ( ! ( owner[ name ] instanceof Numbers ) ) owner[ name ] = [];
	return array;

}

// A list of numbers kept from the start as the graphics card takes them, for the builders that make
// millions: a plain list of those is slow to grow, slow to turn into an array and slow to clear away.
export class Numbers {

	constructor( Kind = Float32Array ) {

		this.Kind = Kind;
		this.list = new Kind( 3072 );
		this.length = 0;

	}

	// Room for `more` numbers; where to put the first of them in `list`.
	add( more ) {

		const at = this.length, length = at + more;
		if ( length > this.list.length ) {

			const list = new this.Kind( Math.max( length, this.list.length * 2 ) );
			list.set( this.list );
			this.list = list;

		}

		this.length = length;
		return at;

	}

	two( a, b ) { const i = this.add( 2 ), { list } = this; list[ i ] = a; list[ i + 1 ] = b; }

	three( a, b, c ) { const i = this.add( 3 ), { list } = this; list[ i ] = a; list[ i + 1 ] = b; list[ i + 2 ] = c; }

	four( a, b, c, d ) { const i = this.add( 4 ), { list } = this; list[ i ] = a; list[ i + 1 ] = b; list[ i + 2 ] = c; list[ i + 3 ] = d; }

	push( ...values ) { for ( let i = this.add( values.length ), k = 0; k < values.length; k ++ ) this.list[ i + k ] = values[ k ]; }

	// The numbers as an array of their own, and the list empty again.
	taken() {

		const array = this.list.slice( 0, this.length );
		this.empty();
		return array;

	}

	empty() {

		this.list = new this.Kind( 3072 );
		this.length = 0;

	}

}
