from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy import select
from app.main import app
from app.database import SessionLocal
from app.models import Category, MenuItem
from app.data.kaffe007_menu import MENU, PENDING
from app.services.menu_import import import_menu
from conftest import waiter_headers


def test_kaffe_menu_data_is_clean():
    names = [r[2] for r in MENU]
    assert len(names) == len(set(names))
    assert all(Decimal(str(r[3])) > 0 and r[1] in ("Kitchen", "Barista", "Pastry") for r in MENU)
    assert not set(names) & {p[0] for p in PENDING}  # unconfirmed items are never loaded


def test_import_menu_is_repeatable_and_keeps_manager_changes():
    with TestClient(app) as client:
        with SessionLocal() as db:
            first = import_menu(db, MENU); db.commit()
            assert first["created"] == len(MENU) - first["unchanged"]
            latte = db.scalar(select(MenuItem).where(MenuItem.name == "Latte"))
            assert latte.price == Decimal("250") and latte.category.name == "Coffee"
            latte.price = Decimal("270"); db.commit()  # a manager edits a price
            again = import_menu(db, MENU); db.commit()
            assert again["created"] == 0 and db.scalar(select(MenuItem).where(MenuItem.name == "Latte")).price == Decimal("270")
            fixed = import_menu(db, MENU, update_prices=True); db.commit()
            assert fixed["updated"] == 1 and db.scalar(select(MenuItem).where(MenuItem.name == "Latte")).price == Decimal("250")
            assert db.scalar(select(Category).where(Category.name == "Boba Tea"))
        menu = client.get("/api/menu", headers=waiter_headers(client)).json()
        names = {m["name"] for m in menu}
        assert {"Peri Peri Pizza - Twin", "Caramel Ice Cream - Triple", "KFC Chicken (6 pcs)", "Oreo Cake 1/2kg"} <= names
        assert "Orange Cake 1kg" not in names and "Chicken Mushkaki" in names
