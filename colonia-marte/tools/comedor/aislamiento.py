"""Modelo didáctico: 1 representa el estado nominal, sin unidades de ingeniería."""
def autorizar(huerto, comedor, principal, reserva, solicitud, operativo):
    if not (principal or reserva) or not solicitud or not operativo:
        return 'HOLD'
    return 'OPEN' if huerto == comedor == 1 else 'HOLD'
