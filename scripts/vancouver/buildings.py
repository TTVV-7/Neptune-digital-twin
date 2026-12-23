"""The City of Vancouver's own building outlines (2015), in the tiles' frame, kept in
<work>/city-buildings.pkl for tiles.py.

    python scripts/vancouver/buildings.py <work folder>
"""

import json
import pickle
import sys

import numpy as np
import shapely
from frame import xy
from shapely.geometry import shape

if __name__ == '__main__':

	work = sys.argv[ 1 ]
	found = []
	for feature in json.load( open( f'{ work }/building-footprints-2015.geojson' ) )[ 'features' ]:
		if not feature[ 'geometry' ]:
			continue
		outline = shapely.transform( shape( feature[ 'geometry' ] ), lambda c: np.column_stack( xy( c[ :, 0 ], c[ :, 1 ] ) ) )
		found += list( outline.geoms ) if outline.geom_type == 'MultiPolygon' else [ outline ]
	pickle.dump( found, open( f'{ work }/city-buildings.pkl', 'wb' ) )
	print( len( found ), 'buildings' )
