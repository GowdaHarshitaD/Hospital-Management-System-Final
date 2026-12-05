# API testing examples

Base URL: `http://localhost:8080/api/v1/patients`

## Create a patient

`POST /api/v1/patients`

```json
{
  "patientName": "Riya Sharma",
  "age": 35,
  "gender": "Female",
  "admissionDate": "2026-11-24",
  "ailment": "Viral Fever",
  "assignedDoctor": "Dr. Greeshma"
}
```

Expected success: `201 Created` with the saved patient JSON and a `Location` header.

## List all patients

`GET /api/v1/patients` — expected `200 OK`.

## Get one patient

`GET /api/v1/patients/1` — expected `200 OK`; unknown IDs return `404 Not Found`.

## Update a patient

`PUT /api/v1/patients/1`

Use the same JSON shape as the create request. Expected success: `200 OK`.

## Delete a patient

`DELETE /api/v1/patients/1` — expected `204 No Content`.

## Reports

- `GET /api/v1/patients/reports/admissions?start=2026-01-01&end=2026-12-31`
- `GET /api/v1/patients/reports/ailment?ailment=fever`
- `GET /api/v1/patients/reports/doctor?doctor=Dr.%20Greeshma`
- `GET /api/v1/patients/reports/metrics/doctors`
- `GET /api/v1/patients/reports/metrics/ailments`

Validation failures return `400 Bad Request` with a JSON body containing `timestamp`, `status`, `error`, and `message`.
