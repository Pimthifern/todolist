# todolist (Next.js + Server Actions + shadcn/ui)

โปรเจกต์ตัวอย่างสำหรับพัฒนา **React + Next.js (App Router)** เวอร์ชันล่าสุด โดยเน้นแนวทางแบบ Vercel:

- **Server Actions** เป็นหลัก (ฟอร์ม/ปุ่มเรียก action ได้โดยตรง)
- UI ด้วย **shadcn/ui** + Tailwind
- ใช้ **Yarn** เป็น package manager
- เตรียม **Docker** (dev/prod) ให้พร้อมใช้งาน

## Requirements

- **Node.js 20+** (แนะนำ LTS)
- **Yarn 1.x** (โปรเจกต์ pin ไว้ที่ `yarn@1.22.22`)
- (ถ้าจะใช้ Docker) Docker Desktop

## Run แบบ local (ไม่ใช้ Docker)

```bash
yarn install
yarn dev
```

เข้า `http://localhost:3000`

## Run ด้วย Docker

ดูรายละเอียดใน `docs/DOCKER.md`

## โครงสร้างโปรเจกต์

- `src/app/` : App Router routes + Server Components
- `src/app/actions.ts` : Server Actions (ตัวอย่างเก็บข้อมูลด้วย cookie สำหรับเดโม)
- `src/components/ui/` : shadcn/ui components
- `src/lib/` : utilities (เช่น `cn()` จาก shadcn)

## หมายเหตุเรื่อง storage

เดโมนี้เก็บ todos ใน **HTTP-only cookie** เพื่อให้เห็น Server Actions ทำงาน end-to-end แบบไม่ต้องมี DB ก่อน

- งานจริงควรเปลี่ยนเป็น DB (เช่น Postgres) + schema/migrations

## เอกสารอื่น ๆ

- `docs/DOCKER.md`
- `docs/SERVER_ACTIONS.md`
- `docs/CONVENTIONS.md`

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
