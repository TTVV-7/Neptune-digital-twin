// Which of a mesh's pipes a triangle belongs to: starts[ k ] is the first triangle of items[ k ].
export function itemAt( starts, face ) {

	let low = 0, high = starts.length - 1;
	while ( low < high ) {

		const middle = ( low + high + 1 ) >> 1;
		if ( starts[ middle ] <= face ) low = middle;
		else high = middle - 1;

	}

	return low;

}

export function hitsUtility( mesh, face ) {

	const { items, starts } = mesh.userData;
	const k = itemAt( starts, face );
	return { mesh, item: items[ k ], first: starts[ k ], last: starts[ k + 1 ] ?? mesh.geometry.index.count / 3 };

}
