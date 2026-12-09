"""SQLite backup/restore and first-admin provisioning. Run from backend."""
import argparse
import getpass
import sqlite3
import time
from contextlib import closing
from pathlib import Path

def copy_database(source, destination):
    source, destination = Path(source).resolve(), Path(destination).resolve()
    if not source.is_file(): raise ValueError("Source database does not exist")
    if destination.exists(): raise ValueError("Destination already exists; choose a new path")
    destination.parent.mkdir(parents=True, exist_ok=True)
    start=time.monotonic()
    with closing(sqlite3.connect(source.as_uri()+"?mode=ro",uri=True)) as src, closing(sqlite3.connect(destination)) as dst:
        src.backup(dst)
        result=dst.execute("PRAGMA integrity_check").fetchone()[0]
        if result!="ok": raise ValueError("Database integrity check failed: "+result)
    return {"source":str(source),"destination":str(destination),"seconds":round(time.monotonic()-start,3),"integrity":"ok"}

def import_kaffe_menu(update_prices=False,remove_others=False):
    from .database import engine,SessionLocal
    from .migrations import upgrade
    from .data.kaffe007_menu import MENU,PENDING
    from .services.menu_import import import_menu,remove_other_items
    upgrade(engine)
    with SessionLocal() as db:
        result=import_menu(db,MENU,update_prices=update_prices)
        removed=remove_other_items(db,MENU) if remove_others else None
        db.commit()
    if removed is not None:
        print(f"Removed {len(removed['deleted'])} items not on the Kaffe 007 menu: {', '.join(removed['deleted']) or 'none'}")
        print(f"Switched off {len(removed['switched_off'])} sold items (kept for old bills): {', '.join(removed['switched_off']) or 'none'}")
    print(f"Menu: {result['created']} added, {result['updated']} prices updated, {result['unchanged']} already there.")
    print(f"{len(PENDING)} items wait for a confirmed price (see PENDING in app/data/kaffe007_menu.py).")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="command",required=True)
    for name in ("backup","restore"):
        p=sub.add_parser(name);p.add_argument("source");p.add_argument("destination")
    admin=sub.add_parser("create-admin",help="Create the owner's director account; the director then creates the managers")
    admin.add_argument("--role",choices=("director","manager"),default="director",help="a manager is placed in the first open branch")
    menu=sub.add_parser("import-menu",help="Load the Kaffe 007 menu (app/data/kaffe007_menu.py); existing items are kept")
    menu.add_argument("--update-prices",action="store_true",help="also set existing items to the prices in the file")
    menu.add_argument("--remove-others",action="store_true",help="take every item that is not on the Kaffe 007 menu off the menu (sold items are switched off, unsold ones deleted)")
    args=parser.parse_args()
    if args.command in ("backup","restore"):
        print(copy_database(args.source,args.destination));return
    if args.command=="import-menu":
        import_kaffe_menu(args.update_prices,args.remove_others);return
    from sqlalchemy import select
    from .database import engine,SessionLocal
    from .migrations import upgrade
    from .models import Branch,User
    from .middleware.auth import hash_password
    upgrade(engine)
    username=input("Admin email: ").strip().lower()
    password=getpass.getpass("Password (at least 12 characters): ")
    if not username or len(password)<12: raise ValueError("Email and a password of at least 12 characters are required")
    if password!=getpass.getpass("Confirm password: "): raise ValueError("Passwords do not match")
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.username==username)): raise ValueError("Account already exists")
        # Managers work in a branch; a director with no branch reads every branch.
        branch=None if args.role=="director" else db.scalar(select(Branch).where(Branch.is_active.is_(True)).order_by(Branch.id))
        if args.role=="manager" and branch is None: raise ValueError("No open branch found")
        db.add(User(username=username,password_hash=hash_password(password),role=args.role,full_name=args.role.title(),branch_id=branch.id if branch else None))
        db.commit()
    print(f"{args.role.title()} account created.")

if __name__=="__main__": main()
