"""Timing cover bolt pattern (y,z) on the block front face, shared with the block"""
import numpy as np
COVERB=[(84.*np.sin(a),114.8+84.*np.cos(a)) for a in np.radians([0,42,-42,82,-82])]+[(76.,60.),(-76.,60.),(72.,2.),(-72.,2.),(60.,-48.),(-60.,-48.)]
