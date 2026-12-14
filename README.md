# Simple CRM — Azure Deployment Starter

A beginner-friendly CRM with customer records and image/PDF attachments.

## Stack
- React + Vite + TypeScript
- Tailwind CSS + small shadcn-style Button/Card components
- NestJS REST API
- Prisma ORM + MySQL
- Multer file upload
- Local disk storage for development; Azure Blob Storage is the recommended production storage target.

## Features
- Create and list customers
- View customer contact details
- Upload image (`.png`, `.jpg`, `.jpeg`, `.webp`) and PDF (`.pdf`) attachments
- List and download attachments
- Delete customer records (attachments metadata is removed; local files are not automatically purged)

## 1. Requirements
Node.js 20+, npm, Docker Desktop.

## 2. Start MySQL
From the project root:
```bash
docker compose up -d
```

## 3. Configure backend
Copy `backend/.env.example` to `backend/.env`. The default URL matches the included MySQL container:
```env
DATABASE_URL="mysql://crmuser:crmpassword@localhost:3307/simple_crm"
PORT=3000
CORS_ORIGIN="http://localhost:5173"
UPLOAD_DIR="uploads"
MAX_FILE_SIZE_MB=10
```

Install and initialize:
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

## 4. Start frontend
In another terminal:
```bash
cd frontend
npm install
```
Create `frontend/.env` from `.env.example`, then:
```bash
npm run dev
```
Open http://localhost:5173.

## 5. File upload behavior
The sample saves uploaded files to `backend/uploads` for local development. The API accepts only PDF and common image formats, with a 10 MB limit. The browser UI sends multipart form data.

**For Azure production:** do not rely on App Service local disk for durable customer files. Configure Azure Blob Storage and replace the local `LocalStorageService` implementation with an Azure Blob client. Store blob names/URLs in the database, keep the container private, and issue short-lived SAS URLs or stream files through an authenticated API. The starter deliberately keeps local storage simple so it is easy to run first.

## 6. Azure deployment
Create:
1. Azure Database for MySQL Flexible Server
2. Azure App Service for NestJS API
3. Azure App Service for React frontend, or Azure Static Web Apps for the Vite build
4. Azure Storage Account + private Blob container for production attachments

Backend App Service settings:
- `DATABASE_URL`: Azure MySQL connection string
- `PORT`: supplied by App Service
- `CORS_ORIGIN`: exact deployed frontend origin
- `NODE_ENV`: `production`
- `UPLOAD_DIR`: local-only development setting; use Blob Storage adapter for production

Build backend:
```bash
npm install
npx prisma generate
npm run build
```
Before release, apply migrations:
```bash
npx prisma migrate deploy
```
Startup:
```bash
npm run start:prod
```

Frontend:
- Set `VITE_API_URL` at build time to `https://YOUR-API.azurewebsites.net/api`
- Build with `npm run build`
- Deploy `frontend/dist` to Static Web Apps, or use the included Node static server with App Service.

## 7. Important
This is a learning sample, not a production-ready CRM. Before public use add authentication/roles, DTO validation, audit logging, malware scanning, file content inspection, private download authorization, and Azure Blob Storage integration. Never commit `.env` files or production secrets.
