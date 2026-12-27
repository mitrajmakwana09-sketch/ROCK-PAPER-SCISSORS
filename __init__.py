
from flask import Flask
from pathlib import Path


def create_app():
    project_dir = Path(__file__).resolve().parent.parent

    app = Flask(
        __name__,
        template_folder=str(project_dir / "frontend"),
        static_folder=str(project_dir / "frontend")
    )

    app.config["SECRET_KEY"] = "rps-arena-secret-key"
    app.config["JSON_SORT_KEYS"] = False

    from backend.database import init_db
    from backend.routes import main

    init_db()
    app.register_blueprint(main)

    return app
