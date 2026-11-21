# Student Shop

A small full-stack store for learning React and Spring Boot. The React app keeps
the cart in the browser; the API remains responsible for validating products,
prices, stock, authentication, and orders.

## Requirements

- Node.js 18 or newer
- Java 17
- Maven 3.6 or newer
- MySQL 8

## Start the backend

Create a MySQL database named `student_ecommerce`, then configure credentials.
The default connection uses `root` with an empty password, which is only suitable
for a local learning setup.

In PowerShell:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-mysql-password"
# Optional: configure an admin account on first startup.
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "choose-a-strong-local-password"
Set-Location .\backend
mvn spring-boot:run
```

Hibernate creates or updates the tables and `data.sql` adds the sample
categories and products. Set `JWT_SECRET` to a new Base64-encoded secret (at
least 32 decoded bytes) before sharing or deploying the app; the default value
is for local learning only. Do not commit credentials or production secrets.

If you do not set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, registration only creates
customer accounts. Configure those variables and restart the API to create the
first administrator account.

## Start the frontend

In a second PowerShell window:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).
To point the frontend at another API URL, copy `.env.example` to `.env.local`
and set `VITE_API_URL`.

## API overview

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/products?search=notebook` | Public |
| GET | `/api/products/{id}` | Public |
| POST | `/api/orders` | Signed in |
| GET | `/api/orders/me` | Signed in |
| POST | `/api/admin/products` | Admin |
| PUT | `/api/admin/products/{id}` | Admin |
| DELETE | `/api/admin/products/{id}` | Admin |

Authentication endpoints return a JWT and a safe user summary. Send the token
as `Authorization: Bearer <token>` for protected API requests.

## Run everything with Docker Compose

Install Docker Desktop, then copy `.env.example` to `.env`. Set unique local
database passwords and a Base64-encoded JWT secret. For example, in
PowerShell generate a 32-byte random secret with:

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Paste the result into `.env` as `JWT_SECRET`, then build and start the three
containers:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Open `http://localhost:5173`. Nginx serves the built React app and forwards
`/api` requests to Spring Boot; MySQL is available on port `3306`, and the API
is also published on port `8080`. Set both `ADMIN_EMAIL` and `ADMIN_PASSWORD`
in `.env` before first startup if you want the app to create an administrator.

Stop the containers with `docker compose down`. The named MySQL volume keeps
your data; `docker compose down -v` also removes that data.
