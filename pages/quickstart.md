# Quickstart

Run the Spring Boot app with its local MySQL and JWT configuration. Use an existing test account and replace the example values below.

```bash
curl --request POST http://localhost:8185/api/pos/auth/login \
  --header 'Content-Type: application/json' \
  --data '{"username":"cashier-demo","password":"replace-with-test-password"}'
```

In Windows PowerShell, use `Invoke-RestMethod`.

```powershell
$body = @{ username = 'cashier-demo'; password = 'replace-with-test-password' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:8185/api/pos/auth/login' -ContentType 'application/json' -Body $body
```

A successful login returns HTTP `200`. The access token is in `data.token`. Invalid credentials return `401` with `status: false`.

Run the example from a terminal. The current browser CORS configuration covers the frontend on port `5173`.
