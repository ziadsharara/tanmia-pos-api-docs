# Authentication

Use `POST /auth/login` with a username and password to obtain a JWT. Send the token from `data.token` as the bearer credential on protected routes.

```http
Authorization: Bearer <token>
```

The backend verifies the token and obtains the user's authorities from their account. The token lifetime comes from `app.jwt.expiration` in milliseconds. Sign in again when the token expires.

Login is public. User registration and password resets require the ADMIN role. Fair Settings writes require ADMIN. ADMIN and CASHIER can read fair settings.
