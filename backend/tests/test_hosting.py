"""Settings and start-up steps for hosted databases (Supabase) and hosts without a shell (Render)."""
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app import database, ops
from app.config import normalise_database_url
from app.models import MenuItem, User


def test_supabase_address_is_accepted_as_shown():
    url = normalise_database_url(
        "postgresql://postgres.abcd:pa%40ss@aws-0-eu-central-1.pooler.supabase.com:5432/postgres")
    assert url == ("postgresql+psycopg://postgres.abcd:pa%40ss@aws-0-eu-central-1.pooler.supabase.com"
                   ":5432/postgres?sslmode=require")
    assert normalise_database_url("postgres://u:p@h.example.com/db?sslmode=verify-full").endswith("?sslmode=verify-full")
    # Local and Docker Compose databases are left without SSL; SQLite is untouched.
    assert normalise_database_url("postgresql+psycopg://u:p@db:5432/biashara") == "postgresql+psycopg://u:p@db:5432/biashara"
    assert normalise_database_url("sqlite:///./x.db") == "sqlite:///./x.db"


def test_transaction_pooler_turns_off_prepared_statements():
    options = database.engine_options("postgresql+psycopg://u:p@aws-0-x.pooler.supabase.com:6543/postgres?sslmode=require")
    assert options["connect_args"] == {"prepare_threshold": None}
    assert "connect_args" not in database.engine_options("postgresql+psycopg://u:p@h.example.com:5432/postgres")


def test_allowed_origins_ignore_trailing_slash(monkeypatch):
    from app.config import Settings
    monkeypatch.setenv("ALLOWED_ORIGINS", "https://biashara24.onrender.com/, https://pos.example.co.ke")
    assert Settings().origins == ["https://biashara24.onrender.com", "https://pos.example.co.ke"]


def test_bootstrap_creates_director_and_menu_once(tmp_path, monkeypatch, capsys):
    engine = create_engine(f"sqlite:///{tmp_path / 'fresh.db'}")
    Session = sessionmaker(bind=engine, expire_on_commit=False)
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(database, "SessionLocal", Session)
    env = {"DIRECTOR_EMAIL": " Owner@Example.com ", "DIRECTOR_PASSWORD": "a-long-password-1"}

    ops.bootstrap(env)
    with Session() as db:
        director = db.scalar(select(User).where(User.role == "director"))
        assert director.username == "owner@example.com" and director.branch_id is None
        items = db.scalar(select(func.count()).select_from(MenuItem))
        assert items > 200
        # A manager's change survives the next start: the menu is not loaded again.
        db.delete(db.scalar(select(MenuItem).limit(1)))
        db.commit()

    ops.bootstrap({**env, "DIRECTOR_PASSWORD": "another-password-2"})
    out = capsys.readouterr().out
    assert "DIRECTOR_PASSWORD is not used" in out
    with Session() as db:
        assert db.scalar(select(func.count()).select_from(MenuItem)) == items - 1
        assert db.scalar(select(func.count()).select_from(User).where(User.role == "director")) == 1
    engine.dispose()


def test_bootstrap_refuses_a_short_password(tmp_path, monkeypatch, capsys):
    engine = create_engine(f"sqlite:///{tmp_path / 'fresh.db'}")
    monkeypatch.setattr(database, "engine", engine)
    monkeypatch.setattr(database, "SessionLocal", sessionmaker(bind=engine))
    ops.bootstrap({"DIRECTOR_EMAIL": "owner@example.com", "DIRECTOR_PASSWORD": "short"})
    assert "at least 12 characters" in capsys.readouterr().out
    with sessionmaker(bind=engine)() as db:
        assert db.scalar(select(func.count()).select_from(User)) == 0
    engine.dispose()
