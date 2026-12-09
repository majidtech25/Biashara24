"""Load a ready-made menu (such as app/data/kaffe007_menu.py) into the shared menu.

Safe to run more than once: categories and departments are created only when missing,
and an item whose name already exists is left as it is (a manager may have changed it),
unless update_prices is set. Items are shared by every branch; each branch can still
switch any of them off on the Menu page.
"""
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..models import BranchMenuItem, Category, Department, MenuItem, OrderItem
from ..models.operations import Recipe


def import_menu(db: Session, rows, update_prices: bool = False) -> dict:
    names = [r[2] for r in rows]
    if len(names) != len(set(names)):
        dupes = sorted({n for n in names if names.count(n) > 1})
        raise ValueError("Duplicate item names in menu data: " + ", ".join(dupes))
    categories, departments = {}, {}

    def get(model, cache, name):
        if name not in cache:
            obj = db.scalar(select(model).where(model.name == name))
            if obj is None:
                obj = model(name=name)
                db.add(obj)
                db.flush()
            cache[name] = obj
        return cache[name]

    created = updated = unchanged = 0
    for category, department, name, price in rows:
        price = Decimal(str(price))
        if price <= 0:
            raise ValueError(f"{name}: price must be above zero")
        item = db.scalar(select(MenuItem).where(MenuItem.name == name))
        if item is None:
            db.add(MenuItem(name=name, price=price, category_id=get(Category, categories, category).id,
                            department_id=get(Department, departments, department).id))
            created += 1
        elif update_prices and Decimal(item.price) != price:
            item.price = price
            updated += 1
        else:
            unchanged += 1
    db.flush()
    return {"created": created, "updated": updated, "unchanged": unchanged}


def remove_other_items(db: Session, rows) -> dict:
    """Take every menu item that is not in ``rows`` off the menu.

    An item that was never sold and has no recipe is deleted. An item with sales history
    is switched off instead, so old bills and reports keep their item names.
    """
    keep = {r[2] for r in rows}
    deleted, switched_off = [], []
    for item in db.scalars(select(MenuItem).where(MenuItem.name.not_in(keep)).order_by(MenuItem.name)).all():
        used = db.scalar(select(OrderItem.id).where(OrderItem.menu_item_id == item.id).limit(1)) is not None \
            or db.scalar(select(Recipe.id).where(Recipe.menu_item_id == item.id).limit(1)) is not None
        if used:
            if item.active:
                item.active = False
                switched_off.append(item.name)
        else:
            for row in db.scalars(select(BranchMenuItem).where(BranchMenuItem.menu_item_id == item.id)).all():
                db.delete(row)
            db.delete(item)
            deleted.append(item.name)
    db.flush()
    return {"deleted": deleted, "switched_off": switched_off}
