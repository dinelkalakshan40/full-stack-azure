# Azure deployment notes

Recommended services:
- React: Azure Static Web Apps or Azure App Service
- NestJS: Azure App Service
- MySQL: Azure Database for MySQL Flexible Server
- Customer image/PDF files: Azure Blob Storage (private container)

The included upload endpoint writes to local disk for local learning. App Service local storage is not a durable shared file store and may be lost during redeployment/replacement or unavailable across scaled instances. Before using uploads in Azure, implement an Azure Blob Storage adapter and store blob keys in `Attachment`; do not simply deploy this local-disk implementation for important customer documents.

Suggested Blob flow:
1. API validates file type, extension, size, and customer authorization.
2. API uploads file bytes to a private Blob container using a managed identity.
3. API stores blob name, original filename, MIME type, and size in MySQL.
4. On download, API checks authorization and streams the Blob or issues a short-lived read-only SAS URL.
5. Never make customer documents public by default.

Keep production secrets in App Service Configuration or Key Vault. Configure CORS to the exact frontend origin. Run `npx prisma migrate deploy` during release.
