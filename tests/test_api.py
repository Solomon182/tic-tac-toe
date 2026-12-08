import sqlite3
import pytest
from server.main import app

@pytest.fixture
def client(tmp_path):
    app.config.update(TESTING=True, SCORE_DB=str(tmp_path / 'test-wins.sqlite3'))
    return app.test_client()


def test_wins_start_at_zero(client):
    assert client.get('/wins').json == {'x': 0, 'o': 0}


def test_posts_increment_independently(client):
    assert client.post('/win/x').json == {'x': 1, 'o': 0}
    assert client.post('/win/o').json == {'x': 1, 'o': 1}
    assert client.post('/win/X').json == {'x': 2, 'o': 1}
    assert client.get('/wins').json == {'x': 2, 'o': 1}


def test_invalid_player(client):
    response = client.post('/win/z')
    assert response.status_code == 400
    assert client.get('/wins').json == {'x': 0, 'o': 0}


def test_wins_persist_to_sqlite(client):
    client.post('/win/o')
    with sqlite3.connect(app.config['SCORE_DB']) as db:
        assert db.execute("SELECT count FROM wins WHERE player='o'").fetchone()[0] == 1
    assert client.get('/wins').json == {'x': 0, 'o': 1}


def test_frontend_served(client):
    assert client.get('/').status_code == 200
    assert client.get('/static/app.js').status_code == 200
