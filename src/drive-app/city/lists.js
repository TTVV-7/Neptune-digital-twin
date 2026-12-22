// A builder's list of numbers as the array the graphics card takes, and the list let go: the builders
// outlive their meshes (things placed later hold on to them), and a plain list is twice the size.
export function taken( owner, name, Kind = Float32Array ) {

	const array = new Kind( owner[ name ] );
	owner[ name ] = [];
	return array;

}
