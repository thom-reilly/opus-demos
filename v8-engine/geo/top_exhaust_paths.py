"""Exhaust manifold centre lines, head-local. Shared by the casting and the flow lines."""
from top_lib import *
P1=[(194.14,79,262),(194.1,92,262),(192.5,108,262.5),(184,126,260),(166,139,254.5),(138,147.5,250),(100,151.5,247.5),(62,155,245),(28,159,240.5),(2,162.5,235.5)]
P2=[(29.38,79,262),(29.4,92,262),(28.5,108,259.5),(24,127,253),(14,146,244),(2,161,235)]
OD=np.array([0,S45,-S45])                                    # straight down in the world, in head-local axes
OC=np.array([0,160,238.]);OUTL=OC+OD*58                       # outlet flange face
