"""Order calculation and transition rules."""
from uuid import uuid4
from datetime import date

ORDER_TRANSITIONS = {"pending": {"printed"}, "printed": {"ready", "payment_pending"}, "ready": {"payment_pending"}, "payment_pending": {"cleared"}, "cleared": {"completed"}, "completed": set()}

def new_order_number() -> str:
    """A unique placeholder used until the bill has its database id (see short_order_number)."""
    return f"B{date.today():%y%m%d}-{uuid4().hex[:6].upper()}"

def short_order_number(order_id: int) -> str:
    """The bill number people see and type: "B" and the bill's id, e.g. B1042.

    Ids are unique across branches, so the number is too, and it stays short. It is also the
    M-Pesa account number (see services/mpesa.account_for). Older bills keep their long numbers.
    """
    return f"B{order_id}"

def can_transition(current: str, target: str) -> bool:
    return target in ORDER_TRANSITIONS.get(current, set())
