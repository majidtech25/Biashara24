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


def test_remove_others_deletes_unsold_and_switches_off_sold_items():
    from uuid import uuid4
    from app.models import Category, Department, Order, OrderItem, User
    from app.services.menu_import import remove_other_items
    with TestClient(app):
        with SessionLocal() as db:
            import_menu(db, MENU)
            cat, dep = db.scalar(select(Category)), db.scalar(select(Department))
            tusker = MenuItem(name="Tusker " + uuid4().hex[:6], price=Decimal("300"), category_id=cat.id, department_id=dep.id)
            sold = MenuItem(name="Old Soda " + uuid4().hex[:6], price=Decimal("80"), category_id=cat.id, department_id=dep.id)
            db.add_all([tusker, sold]); db.flush()
            waiter = db.scalar(select(User).where(User.username == "waiter@gmail.com"))
            order = Order(order_number="T-" + uuid4().hex[:8], waiter_id=waiter.id, branch_id=waiter.branch_id)
            order.items.append(OrderItem(menu_item_id=sold.id, quantity=1, price_at_time=Decimal("80")))
            db.add(order); db.commit()
            result = remove_other_items(db, MENU); db.commit()
            assert tusker.name in result["deleted"] and sold.name in result["switched_off"]
            assert db.scalar(select(MenuItem).where(MenuItem.name == tusker.name)) is None
            assert db.scalar(select(MenuItem).where(MenuItem.name == sold.name)).active is False
            kaffe = set(r[2] for r in MENU)
            assert set(db.scalars(select(MenuItem.name).where(MenuItem.active.is_(True)))) <= kaffe
