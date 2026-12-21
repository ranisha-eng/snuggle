from datetime import date

import pytest
from fastapi.testclient import TestClient

from app import clock
from app.main import app

BRUNO = {
    "name": "Bruno",
    "species": "Dog",
    "breed": "Labrador",
    "birth_date": "2022-05-01",
    "gender": "Male",
    "blood_group": "DEA 1.1+",
    "allergies": "Chicken",
    "microchip": "123456789012345",
}


def logged_in_client(name):
    client = TestClient(app)
    account = {"name": name, "email": f"{name}@example.com", "password": "12345678"}
    assert client.post("/auth/signup", json=account).status_code == 201
    return client


@pytest.fixture
def sam():
    return logged_in_client("sam")


@pytest.fixture
def asha():
    """Someone in a different household."""
    return logged_in_client("asha")


def add(client, **fields):
    response = client.post("/pets", json={"name": "Pet", "species": "Dog"} | fields)
    assert response.status_code == 201, response.text
    return response.json()


def names(client, **params):
    return [pet["name"] for pet in client.get("/pets", params=params).json()]


def test_add_and_view_a_pet(sam):
    pet = add(sam, **BRUNO)
    assert pet == BRUNO | {"id": pet["id"], "archived": False}
    assert sam.get(f"/pets/{pet['id']}").json() == pet


def test_only_name_and_species_are_needed(sam):
    pet = add(sam, name="  Misty ", species="Cat", breed="", microchip="", allergies="  ")
    assert pet["name"] == "Misty"
    assert pet["blood_group"] == "Unknown"
    for field in ("breed", "microchip", "allergies", "birth_date", "gender"):
        assert pet[field] is None


BAD_VALUES = [
    ("name", " "),
    ("name", None),
    ("species", "Dragon"),
    ("species", None),
    ("gender", "Unknown"),
    ("blood_group", "O+"),
    ("blood_group", None),
    ("birth_date", "yesterday"),
    ("microchip", "12345678901234"),
    ("microchip", "1234567890123456"),
    ("microchip", "12345678901234x"),
]


@pytest.mark.parametrize(("field", "value"), BAD_VALUES)
def test_bad_values_are_refused_when_adding_and_editing(sam, field, value):
    adding = sam.post("/pets", json=BRUNO | {field: value})
    assert adding.status_code == 422
    assert list(adding.json()["fields"]) == [field]
    assert names(sam) == []

    pet = add(sam, **BRUNO)
    editing = sam.patch(f"/pets/{pet['id']}", json={field: value})
    assert editing.status_code == 422
    assert list(editing.json()["fields"]) == [field]
    assert sam.get(f"/pets/{pet['id']}").json() == pet


@pytest.mark.parametrize("field", ["name", "species"])
def test_name_and_species_must_be_sent(sam, field):
    body = {key: value for key, value in BRUNO.items() if key != field}
    assert list(sam.post("/pets", json=body).json()["fields"]) == [field]


def test_microchip_error_is_easy_to_read(sam):
    fields = sam.post("/pets", json=BRUNO | {"microchip": "123"}).json()["fields"]
    assert fields == {"microchip": "Enter the 15 digits of the microchip number"}


def test_birth_date_can_be_today_but_not_tomorrow(sam):
    clock.freeze(date(2026, 12, 10))
    add(sam, birth_date="2026-12-10")
    response = sam.post("/pets", json=BRUNO | {"birth_date": "2026-12-11"})
    assert response.json()["fields"] == {"birth_date": "The birth date cannot be in the future"}


def test_edit_changes_only_the_fields_sent(sam):
    pet = add(sam, **BRUNO)
    response = sam.patch(f"/pets/{pet['id']}", json={"breed": "Beagle", "allergies": None})
    assert response.json() == pet | {"breed": "Beagle", "allergies": None}


def test_edit_cannot_move_or_archive_a_pet(sam, asha):
    pet = add(sam, **BRUNO)
    sam.patch(f"/pets/{pet['id']}", json={"household_id": 2, "archived": True, "id": 99})
    assert sam.get(f"/pets/{pet['id']}").json() == pet
    assert names(asha) == []


def test_search_and_species_filter(sam):
    add(sam, name="bruno", breed="Labrador")
    add(sam, name="Misty", species="Cat", breed="Siamese")
    add(sam, name="Albert")
    assert names(sam) == ["Albert", "bruno", "Misty"]
    assert names(sam, search=" BRU ") == ["bruno"]
    assert names(sam, search="siam") == ["Misty"]
    assert names(sam, species="Cat") == ["Misty"]
    assert names(sam, search="bruno", species="Cat") == []
    assert names(sam, search="%") == []


def test_archive_and_restore(sam):
    pet = add(sam, **BRUNO)
    assert sam.post(f"/pets/{pet['id']}/archive").json() == pet | {"archived": True}
    assert names(sam) == []
    assert names(sam, archived=True) == ["Bruno"]

    assert sam.post(f"/pets/{pet['id']}/restore").json() == pet
    assert names(sam) == ["Bruno"]


def test_delete_a_pet(sam):
    pet = add(sam, name="Bruno")
    add(sam, name="Misty")
    assert sam.delete(f"/pets/{pet['id']}").status_code == 204
    assert sam.get(f"/pets/{pet['id']}").status_code == 404
    assert names(sam) == ["Misty"]


def test_the_only_active_pet_cannot_be_deleted(sam, asha):
    pet = add(sam, name="Bruno")
    archived = add(sam, name="Coco")
    sam.post(f"/pets/{archived['id']}/archive")
    add(asha, name="Not Sam's")  # other households do not count

    response = sam.delete(f"/pets/{pet['id']}")
    assert response.status_code == 409
    assert response.json()["message"] == "Add another pet before deleting your only one"
    assert names(sam) == ["Bruno"]

    # An archived pet can always be deleted.
    assert sam.delete(f"/pets/{archived['id']}").status_code == 204


PET_ROUTES = [
    ("GET", ""),
    ("PATCH", ""),
    ("DELETE", ""),
    ("POST", "/archive"),
    ("POST", "/restore"),
]


@pytest.mark.parametrize(("method", "action"), PET_ROUTES)
def test_another_households_pet_looks_like_it_does_not_exist(sam, asha, method, action):
    pet = add(sam, name="Bruno")
    add(sam, name="Misty")
    body = {"name": "Stolen"} if method == "PATCH" else None

    theirs = asha.request(method, f"/pets/{pet['id']}{action}", json=body)
    missing = asha.request(method, f"/pets/999{action}", json=body)
    assert theirs.status_code == missing.status_code == 404
    assert theirs.json() == missing.json()
    assert sam.get(f"/pets/{pet['id']}").json() == pet


def test_lists_show_only_your_own_household(sam, asha):
    add(sam, name="Bruno")
    archived = add(sam, name="Coco")
    sam.post(f"/pets/{archived['id']}/archive")
    assert names(asha) == names(asha, archived=True) == names(asha, search="bruno") == []


@pytest.mark.parametrize(("method", "path"), [("GET", "/pets"), ("POST", "/pets")] + [
    (method, f"/pets/1{action}") for method, action in PET_ROUTES
])
def test_pet_routes_need_login(client, method, path):
    assert client.request(method, path, json=BRUNO).status_code == 401


def test_sample_pets(client):
    client.post("/auth/login", json=client.post("/test/seed").json())
    assert names(client) == ["Bruno", "Misty"]
    assert names(client, archived=True) == ["Coco"]
