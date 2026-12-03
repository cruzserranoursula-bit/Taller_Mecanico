"""Pruebas de integración de los módulos activos de Taller Mecánico 3."""

from app.core.module_registry import module_inventory


def create_user(client, headers, *, username="tecnico.prueba", email="tecnico@example.com"):
    response = client.post(
        "/api/users",
        headers=headers,
        json={
            "full_name": "Técnico Prueba López",
            "phone": "5523456789",
            "age": 30,
            "username": username,
            "email": email,
            "password": "Taller2026",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_user_request(client, headers):
    return client.post(
        "/api/users",
        headers=headers,
        json={
            "full_name": "Técnico Prueba López",
            "phone": "5523456789",
            "age": 30,
            "username": "tecnico.prueba",
            "email": "tecnico@example.com",
            "password": "Taller2026",
        },
    )


def test_admin_can_create_user_and_assign_multiple_roles(client, admin_headers):
    user = create_user(client, admin_headers)

    technician = client.post(
        "/api/roles/assignments",
        headers=admin_headers,
        json={"user_id": user["id"], "role_name": "TECNICO"},
    )
    assert technician.status_code == 201, technician.text
    assert "TECNICO" in technician.json()["roles"]

    receptionist = client.post(
        "/api/roles/assignments",
        headers=admin_headers,
        json={"user_id": user["id"], "role_name": "RECEPCIONISTA"},
    )
    assert receptionist.status_code == 201, receptionist.text
    assert {"TECNICO", "RECEPCIONISTA"}.issubset(receptionist.json()["roles"])


def test_duplicate_user_returns_readable_business_error(client, admin_headers):
    create_user(client, admin_headers)
    duplicate = create_user_request(client, admin_headers)
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] in {"El correo ya está registrado.", "El username ya está registrado."}


def test_workshop_client_vehicle_complete_flow(client, admin_headers):
    technician = create_user(client, admin_headers)
    role = client.post(
        "/api/roles/assignments",
        headers=admin_headers,
        json={"user_id": technician["id"], "role_name": "TECNICO"},
    )
    assert role.status_code == 201, role.text

    workshop = client.post(
        "/api/workshops",
        headers=admin_headers,
        data={
            "name": "Taller Central de Prueba",
            "rfc": "TCP010203AB1",
            "contact_email": "contacto@example.com",
            "street": "Avenida Principal",
            "street_number": "100",
            "neighborhood": "Centro",
            "postal_code": "06000",
            "state": "Ciudad de México",
            "municipality": "Cuauhtémoc",
        },
    )
    assert workshop.status_code == 201, workshop.text

    client_response = client.post(
        "/api/clients",
        headers=admin_headers,
        json={
            "workshop_id": workshop.json()["id"],
            "first_name": "Ana",
            "paternal_surname": "Beltrán",
            "maternal_surname": "García",
            "email": "ana.cliente@example.com",
            "phone_primary": "5545678901",
            "phone_secondary": "5545678902",
            "worker_phone": "5545678903",
            "street": "Calle Uno",
            "street_number": "25",
            "state": "Ciudad de México",
            "municipality": "Cuauhtémoc",
            "postal_code": "06700",
            "neighborhood": "Roma Norte",
        },
    )
    assert client_response.status_code == 201, client_response.text

    vehicle = client.post(
        "/api/vehicles",
        headers=admin_headers,
        data={
            "vin": "1HGCM82633A004352",
            "client_id": str(client_response.json()["id"]),
            "plate": "ABC-123-A",
            "brand": "Honda",
            "model": "Accord",
            "vehicle_year": "2020",
            "version": "EX",
            "color": "Blanco",
            "assigned_technician_user_id": str(technician["id"]),
        },
    )
    assert vehicle.status_code == 201, vehicle.text
    assert vehicle.json()["client_id"] == client_response.json()["id"]
    assert vehicle.json()["is_saved"] is True

    deactivated = client.patch(
        "/api/vehicles/1hgcm82633a004352/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert deactivated.status_code == 200, deactivated.text
    assert deactivated.json()["is_active"] is False


def test_protected_routes_require_a_valid_session(client):
    assert client.get("/api/users").status_code == 401
    assert client.get("/api/roles").status_code == 401
    assert client.get("/api/workshops").status_code == 401
    assert client.get("/api/clients").status_code == 401
    assert client.get("/api/vehicles").status_code == 401


def test_module_registry_connects_every_active_module(client):
    modules = module_inventory()
    assert {module["name"] for module in modules} == {
        "autenticacion", "usuarios", "roles", "talleres", "clientes", "vehiculos"
    }
    registered_prefixes = {
        getattr(getattr(route, "original_router", None), "prefix", None)
        for route in client.app.routes
    }
    for module in modules:
        assert module["prefix"] in registered_prefixes


def test_empty_file_inputs_and_edge_cases_work_cleanly(client, admin_headers):
    # Crear usuario técnico y validar nombre en blanco -> 422 legible (no 500).
    blank_user = client.post(
        "/api/users",
        headers=admin_headers,
        json={
            "full_name": "   ",
            "phone": "5523456789",
            "age": 30,
            "username": "blank.user",
            "email": "blank@example.com",
            "password": "Taller2026",
        },
    )
    assert blank_user.status_code == 422

    tech = create_user(client, admin_headers, username="tech.files", email="techfiles@example.com")
    client.post("/api/roles/assignments", headers=admin_headers, json={"user_id": tech["id"], "role_name": "TECNICO"})

    # Simula FormData de navegador sin archivo seleccionado en taller y vehículo.
    workshop = client.post(
        "/api/workshops",
        headers=admin_headers,
        data={
            "name": "Taller Sin Foto",
            "rfc": "TSF010203AB1",
            "contact_email": "sinfoto@example.com",
            "street": "Calle Dos",
            "street_number": "s/n",
            "neighborhood": "Centro",
            "postal_code": "06000",
            "state": "Ciudad de México",
            "municipality": "Cuauhtémoc",
        },
        files={"photo": ("", b"", "application/octet-stream")},
    )
    assert workshop.status_code == 201, workshop.text

    customer = client.post(
        "/api/clients",
        headers=admin_headers,
        json={
            "workshop_id": workshop.json()["id"],
            "first_name": "Luis",
            "paternal_surname": "Mora",
            "maternal_surname": "Díaz",
            "email": "luis.mora@example.com",
            "phone_primary": "5511223344",
            "phone_secondary": "5511223345",
            "worker_phone": "5511223346",
            "street": "Calle Tres",
            "street_number": "12",
            "state": "Nuevo León",
            "municipality": "Monterrey",
            "postal_code": "64000",
            "neighborhood": "Centro",
        },
    )
    assert customer.status_code == 201, customer.text

    vehicle = client.post(
        "/api/vehicles",
        headers=admin_headers,
        data={
            "vin": "2HGCM82633A004353",
            "client_id": str(customer.json()["id"]),
            "plate": "XYZ-987-B",
            "brand": "Nissan",
            "model": "Versa",
            "vehicle_year": "2022",
            "version": "Sense",
            "color": "Gris",
            "assigned_technician_user_id": str(tech["id"]),
        },
        files=[("photos", ("", b"", "application/octet-stream"))],
    )
    assert vehicle.status_code == 201, vehicle.text

    # Desasociar taller del cliente y eliminar taller sin errores de integridad.
    unlinked = client.put(
        f"/api/clients/{customer.json()['id']}/workshop",
        headers=admin_headers,
        json={"workshop_id": None},
    )
    assert unlinked.status_code == 200 and unlinked.json()["workshop_id"] is None

    deleted_workshop = client.delete(f"/api/workshops/{workshop.json()['id']}", headers=admin_headers)
    assert deleted_workshop.status_code == 204

    # Eliminar técnico asignado desvincula el vehículo limpiamente.
    deleted_tech = client.delete(f"/api/users/{tech['id']}", headers=admin_headers)
    assert deleted_tech.status_code == 204

    vehicles_after = client.get("/api/vehicles", headers=admin_headers).json()
    assert vehicles_after[0]["assigned_technician_user_id"] is None
