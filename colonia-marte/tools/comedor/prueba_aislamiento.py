"""Pruebas de autorización previa al movimiento, no de dinámica de gases."""
from aislamiento import autorizar

assert autorizar(1,1,True,False,True,True) == 'OPEN'
assert autorizar(1,1,False,True,True,True) == 'OPEN'
for a,b in ((1,.9),(.9,1),(None,1),(1,None),(0,0),(float('nan'),1)):
    assert autorizar(a,b,True,True,True,True) == 'HOLD'
assert autorizar(1,1,False,False,True,True) == 'HOLD'
assert autorizar(1,1,True,True,False,True) == 'HOLD'
assert autorizar(1,1,True,True,True,False) == 'HOLD'
print('11 casos de autorización verificados')
