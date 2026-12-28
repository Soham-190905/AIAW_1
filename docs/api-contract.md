# API Contract (MVP)

Web and API are built against this file at the same time. To change it, open a small PR and tell everyone who uses the endpoint.

- **Base URL:** `http://localhost:4000/api/v1`
- **Dates:** ISO-8601 text in UTC. The web app shows local time.
- **Login:** every endpoint except signup and login needs the header `Authorization: Bearer <token>`.

## Response format

```text
One item   { "data": { ... } }
List       { "data": [ ... ], "meta": { "page", "pageSize", "total", "totalPages" } }
Error      { "error": { "code", "message", "details", "requestId" } }
```

For `VALIDATION_ERROR`, `details` is a list of `{ "field", "message" }`.

Lists accept `page` (default 1), `pageSize` (default 12, at most 100), `search`, `sortBy` and `order` (`asc` or `desc`).

## Endpoints

### Login (FR-06)

| Method and path | Who | Send | Receive |
|---|---|---|---|
| `POST /auth/signup` | Everyone | name, email, password, role; optional phone, organization, designation | `201` token, expiresAt, user |
| `POST /auth/login` | Everyone | email, password | token, expiresAt, user |
| `GET /auth/me` | Logged in | – | user |
| `POST /auth/logout` | Logged in | – | `204` |

### Events (FR-02, FR-03)

| Method and path | Who | Notes | Task |
|---|---|---|---|
| `GET /events` | Logged in | T3: paging and `owner=me`. T13: `search`, `category`, `status`, `from`, `to`, `sortBy=startAt\|name\|capacity`, `order` | T3, T13 |
| `GET /events/:id` | Logged in | For participants also `myRegistration` (`id`, `status`) or `null` | T3 |
| `POST /events` | Organizer | `201` with the event | T7 |
| `PUT /events/:id` | Owner | The updated event | T7 |
| `POST /events/:id/cancel` | Owner | Optional `reason`. Also cancels active registrations | T12 |
| `DELETE /events/:id` | Owner | `204` | T12 |

`category` and `status` accept several values separated by commas, for example `category=WORKSHOP,MEETUP`.

### Registrations (FR-04, FR-05)

| Method and path | Who | Notes | Task |
|---|---|---|---|
| `POST /events/:id/registrations` | Participant | `201` with the registration | T14 |
| `GET /events/:id/registrations` | Owner | `search`, `status=ACTIVE\|CANCELLED`, `sortBy=registeredAt\|fullName`, paging | T10 |
| `GET /events/:id/registrations/export` | Owner | Same filters without paging. Returns CSV | T15 |
| `POST /registrations/:id/cancel` | Owner of the event | The updated registration | T15 |

### Dashboard (FR-01)

| Method and path | Who | Task |
|---|---|---|
| `GET /dashboard` | Organizer | T16 |

## Data shapes

**Event**

```json
{
  "id": "", "name": "", "description": "", "category": "WORKSHOP", "venue": "",
  "startAt": "", "endAt": "", "status": "UPCOMING",
  "capacity": 50, "activeRegistrations": 12, "availableSeats": 38, "isFull": false,
  "cancelledAt": null, "cancellationReason": null,
  "organizer": { "id": "", "name": "" }, "createdAt": "", "updatedAt": ""
}
```

**Create or update an event:** `name`, `description`, `category`, `venue`, `startAt`, `endAt`, `capacity`

**Registration**

```json
{
  "id": "", "eventId": "", "fullName": "", "email": "", "phone": "",
  "organization": "", "designation": "", "status": "ACTIVE",
  "registeredAt": "", "cancelledAt": null
}
```

**Register:** `fullName`, `phone`, `organization`, `designation`, `consentAccepted: true`. The API takes the email from the account.

**Dashboard**

```json
{
  "stats": { "totalEvents": 0, "upcoming": 0, "ongoing": 0, "completed": 0, "cancelled": 0, "totalRegistrations": 0 },
  "registrationsPerEvent": [{ "eventId": "", "name": "", "active": 0, "capacity": 0 }],
  "upcomingEvents": []
}
```

**CSV columns:** Registration ID, Full Name, Email, Phone, Organization, Designation, Status, Registered At, Cancelled At. Values that start with `=`, `+`, `-` or `@` get a leading `'`, so a spreadsheet doesn't run them as formulas.

**User:** `id`, `name`, `email`, `role`, `phone`, `organization`, `designation`. The last three can be `null`.

## Error codes

| HTTP | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | A field is missing or invalid |
| 401 | `UNAUTHENTICATED` | No valid token |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `FORBIDDEN` | Wrong role, or not the owner |
| 404 | `NOT_FOUND` | It doesn't exist |
| 409 | `EMAIL_ALREADY_EXISTS` | Signup with a used email |
| 409 | `DUPLICATE_REGISTRATION` | Already registered for this event |
| 409 | `EVENT_FULL` | No seats left |
| 409 | `EVENT_NOT_OPEN` | Registering for an event that isn't upcoming |
| 409 | `EVENT_NOT_EDITABLE` | Editing a cancelled or completed event |
| 409 | `EVENT_NOT_CANCELLABLE` | Cancelling a cancelled or completed event |
| 409 | `EVENT_HAS_ACTIVE_REGISTRATIONS` | Deleting an event with active registrations |
| 409 | `CAPACITY_BELOW_ACTIVE_REGISTRATIONS` | Capacity set too low |
| 409 | `REGISTRATION_NOT_CANCELLABLE` | Already cancelled, or the event is completed |
| 429 | `RATE_LIMITED` | Too many login attempts |
| 500 | `INTERNAL_ERROR` | Unexpected error |
