"""Places on the block that other owners bolt things to. Writes out/block_points.json (world coordinates, mm)."""
import json,os
from layout import *
from parts_bottom_deck import CHINA_Z
MOUNT=dict(x=45.,z=-8.,y=124.,bolts=[(-34.,-16.),(34.,-16.),(0.,24.)],r=5.)      # pad faces at y=+-124, M10 holes (dx,dz)
WPORT=dict(y=108.,z=112.,r=15.,x=BLOCK_X[1],bolts_dz=27.,bolt_r=5.)              # water inlets on the front face, one per bank
FPUMP=dict(c=(205.,-124.,36.),n=(0.,-.891,-.454),r=14.,bolts_dx=28.,bolt_r=4.)   # fuel pump pad centre, outward normal, opening radius
STARTP=dict(z=-39.,x=(-246.,-212.),y=(-212.,-120.),bolts=[(-229.,-150.),(-229.,-200.)],r=5.)  # underside pad, bolts go straight up
FILT=dict(x=-150.,y=168.,z=-54.,r=46.)                                          # filter gasket face, filter hangs down
BELL=dict(bolts=[(60.,200.),(158.,122.),(186.,10.)],dowel=(176.,60.),r=5.)       # both sides (+-y), x face BLOCK_X[0]
THRUST=dict(bolts=[(-27.,CAM_Z-19.),(27.,CAM_Z-19.),(0.,CAM_Z+33.)],r=4.)       # cam thrust plate screws on the front face (y,z)
CAMBORE=25.7
if __name__=='__main__':
    os.makedirs('out',exist_ok=True);json.dump(dict(
     note='World mm. Everything the block offers to other owners. Holes in the block are drilled about 0.3 over the bolt radius.',
     engine_mount=dict(MOUNT,note='pad face y=+-124, 3 M10 holes each at (x+dx, z+dz), pad radius about 46'),
     water_pump_ports=dict(WPORT,note='front face, y=+-108; two M10 per port at z +-27'),
     fuel_pump_pad=dict(FPUMP,note='right side; arm must stay above radius 83 from the crank axis and below bank u=95 on its way to the cam at y=0,z=114.8'),
     starter_pad=dict(STARTP),oil_filter=dict(FILT),bellhousing=dict(BELL),cam_thrust_plate=dict(THRUST,note='block front face x=246, screws M8 (y,z)'),
     cam_bearing_bore=dict(shell_inner=CAM_JR+.05,x=MAIN_X,width=CAM_JW),
     distributor_bore=dict(x=DIST['x'],y=DIST['y'],r=16.2,top_z=CHINA_Z,clamp_bolt=[-243.,-58.],gear_pocket_r=20.,note='housing below z=214 must be r<=16; gear at cam height sits in a pocket r 20; the oil pump shaft (mine) takes over below z=88, r 5'),
     intake_end_walls=dict(z=CHINA_Z,front_x=[232.,246.],rear_x=[-262.,-226.])),open('out/block_points.json','w'),indent=1)
