"""Top owner's interface choices (written to out/intake_bolts.json). Everything as offsets from the bank centre x = side*BANK_OFF."""
import json,os
from layout import *
# Pushrods run at x = valve x, v 94..105, i.e. straight through layout's intake port mouths. Ports therefore sit side by side BETWEEN the intake pushrods, as on the real engine.
PORT_W=25.; PORT_H=50.; PORT_U=272.; PORT_OFF=14.2          # port centres at pair centre +/- PORT_OFF
PAIR=PITCH                                                   # pair centre offset (+/-111.76)
def port_off(c):
    xo=valve_x(c,'I')-side(c)*BANK_OFF; s=np.sign(xo); return float(s*(PAIR+(PORT_OFF if abs(xo)>PAIR else -PORT_OFF)))
BOLT_X=[-215.,-171.,-52.6,52.6,171.,215.]; BOLT_U=244.
COOL=dict(x=[-213.,213.],u=272.,w=17.,h=26.,r=5.)
HEAD_LIP=307.                                                # above this u the head carries the cover rail lip out to v=124
if __name__=='__main__':
    os.makedirs('out',exist_ok=True)
    json.dump(dict(note='bank coords; x = side*BANK_OFF + offset; face plane v=106, bolts screw in along -v',
      bolts=[dict(x_off=x,u=BOLT_U,d=10,depth=18) for x in BOLT_X],
      ports=[dict(c=c,x_off=port_off(c),x=side(c)*BANK_OFF+port_off(c),u=PORT_U,w=PORT_W,h=PORT_H,r=8) for c in range(1,9)],
      ports_note='OVERRIDES layout.PORT_IN/intake_port_x: at layout x the pushrods pass through the port mouths',
      coolant=[dict(x_off=x,u=COOL['u'],w=COOL['w'],h=COOL['h'],r=COOL['r'],open=x>0) for x in COOL['x']],
      coolant_note='open=True is the FRONT pair (feeds thermostat); rear pair blocked by the gasket. Smaller than 24x24 to clear the end pushrods',
      pushrod_holes=[dict(c=c,k=k,x_off=valve_x(c,k)-side(c)*BANK_OFF,r=6.1,note='break through the face above u~280, manifold flange or gasket covers them') for c in range(1,9) for k in 'IE'],
      flange_u_max=304.,flange_note='keep the manifold flange between u=233 and u=304; head/cover rail lip overhangs to v=126 above u=306'),open('out/intake_bolts.json','w'),indent=1)
    print(open('out/intake_bolts.json').read()[:1500])
