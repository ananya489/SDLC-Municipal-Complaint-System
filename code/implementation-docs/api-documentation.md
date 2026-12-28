# MCMS API documentation

All success and error responses use JSON. The response format is `{ success, data/message, errors }`.

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a Citizen |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET/PATCH | `/api/auth/profile` | Authenticated | View or update profile |
| POST | `/api/complaints` | Citizen | Submit complaint with evidence |
| GET | `/api/complaints` | Authenticated | Role-filtered complaint list |
| GET | `/api/complaints/:id` | Authorized user | Complaint details and history |
| PATCH | `/api/complaints/:id/verify` | Municipal Officer | Verify or reject |
| PATCH | `/api/complaints/:id/assign` | Municipal Officer | Department and worker assignment |
| PATCH | `/api/complaints/:id/progress` | Field Worker | Progress or resolution submission |
| PATCH | `/api/complaints/:id/review-resolution` | Municipal Officer | Approve or reject resolution |
| POST | `/api/complaints/:id/feedback` | Citizen | Submit rating |
| POST | `/api/complaints/:id/reopen` | Citizen | Request reopening |
| GET | `/api/complaints/departments` | Officer/Admin | Active departments |
| GET | `/api/complaints/workers` | Officer/Admin | Active field workers |
| GET/PATCH | `/api/notifications` | Authenticated | List or mark notifications read |
| GET | `/api/dashboard` | Authenticated | Role-specific statistics |
| CRUD routes | `/api/admin/users`, `/api/admin/departments` | Administrator | User and department management |
| GET | `/api/admin/complaints`, `/api/admin/reports` | Administrator | System complaint/report statistics |

Example login:

```json
{ "email": "citizen@mcms.local", "password": "Demo@123" }
```

Send authenticated requests with `Authorization: Bearer <JWT>`.
