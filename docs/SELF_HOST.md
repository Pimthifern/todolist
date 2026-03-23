# Self-host (Docker Compose)

บริการที่ compose เปิดให้:

- **web-dev**: Next.js dev server (เข้า `http://localhost:3001`)
- **postgres**: DB (port `5432`)
- **minio**: S3-compatible storage (API `9000`, console `9001`)
- **mailhog**: SMTP + inbox UI (SMTP `1025`, UI `http://localhost:8025`)
- **realtime**: WebSocket gateway (port `4000`)
- **worker**: background jobs (outbox/automations)

## Start

```bash
docker-compose up web-dev
```

ถ้าเครื่องคุณรองรับ Compose V2 ก็ใช้:

```bash
docker compose up web-dev
```

## Environment

คัดลอก `.env.example` เป็น `.env.local` (สำหรับรันแบบ local ไม่ใช้ docker) หรือใส่ค่าใน compose ได้เลย

## MinIO setup

ครั้งแรกให้สร้าง bucket `todolist` ใน MinIO console:

- เปิด `http://localhost:9001`
- login: `minioadmin` / `minioadmin`
- สร้าง bucket `todolist`

## Migrations

dev services จะรัน `yarn db:migrate` อัตโนมัติ\n
ถ้ารันบนเครื่อง:

```bash
yarn db:generate
yarn db:migrate
```

