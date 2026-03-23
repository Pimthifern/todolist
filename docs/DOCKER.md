# Docker

ไฟล์ที่เกี่ยวข้อง:

- `Dockerfile` (production build แบบ Next.js standalone)
- `docker-compose.yml` (มีทั้ง prod และ dev service)
- `.dockerignore`

## Production

```bash
docker compose build web
docker compose up web
```

เข้า `http://localhost:3000`

## Dev (hot reload)

```bash
docker compose up web-dev
```

เข้า `http://localhost:3001`

## Notes

- Dev service จะ mount โค้ดจากเครื่องเข้า container และใช้ volume แยกสำหรับ `node_modules` เพื่อให้เร็วและไม่ปนกับเครื่อง host
- Production image ใช้ `nextConfig.output = "standalone"` (ดู `next.config.ts`)

