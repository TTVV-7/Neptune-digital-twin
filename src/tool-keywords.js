// What else the library's tools (sidebar.js addTool) are called, by the name on the card, so its
// search finds them (library-nav.js): site words, and AutoCAD's commands for the drafting ones. A
// card's hint isn't searched: most say "double-click to end", which would answer "double drum".
// npm run test:library-search-ui fails for a tool with none.
export const TOOL_KEYWORDS = {
	'Flatten area': 'clear remove demolish level grade grading pad surface gravel rock asphalt concrete paving road',
	'Excavation': 'dig pit hole cut earthworks shoring',
	'Stockpile': 'pile spoil heap soil dirt fill earthworks material',
	'Fill in': 'backfill undig restore ground earthworks',
	'Trench': 'dig pipe sewer water main storm drain utility service earthworks',
	'Manhole': 'mh catch basin cb chamber sewer storm sanitary utility',
	'Footing': 'foundation strip pad spread concrete pour forms formwork',
	'Wall': 'concrete pour forms formwork retaining foundation',
	'Slab': 'concrete pour floor pad mat raft slab on grade sog forms formwork',
	'Column': 'concrete pour pier post forms formwork',
	'Extruded pour': 'extrude concrete pedestal pier block plinth foundation steps forms formwork rebar',
	'Existing structure': 'extrude old concrete foundation building as-built',
	'Anchor rods': 'anchor bolts embed embeds rebar dowels threaded rod base plate',
	'Solid': 'extrude box block cad 3d model shape sketch',
	'Sweep': 'solid pipe rail curb path cad 3d model shape',
	'Laydown area': 'storage staging yard zone materials',
	'Measure': 'distance length area path offset ruler tape survey dist',
	'Section': 'cut cross section elevation profile a-a view',
	'Dimension': 'markup annotate distance length dimlinear dimaligned dim',
	'Height': 'markup elevation level rise vertical dimension',
	'Arrow': 'markup annotate leader callout pointer mleader',
	'Note': 'markup annotate text label comment hazard caution mtext',
	'Line': 'markup draw drafting sketch',
	'Polyline': 'markup draw drafting sketch pline polygon outline',
	'Arc': 'markup draw drafting sketch curve radius',
	'Circle': 'markup draw drafting sketch round radius diameter',
	'Rectangle': 'markup draw drafting sketch rec square box',
};
