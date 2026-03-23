# Conventions (แนว Vercel)

## TypeScript

- เปิด `strict: true`
- หลีกเลี่ยง `any` (ถ้าจำเป็นให้จำกัดขอบเขต)
- ชื่อ type ใช้ `PascalCase`

## Next.js App Router

- ใช้ Server Components เป็นค่าเริ่มต้น
- Client Components ใส่ `"use client"` เฉพาะที่ต้องใช้ state/effect/browser API
- Server Actions แยกไว้ในไฟล์ `src/app/actions.ts` หรือ `src/app/**/actions.ts` ตามโดเมน

## UI (shadcn/ui)

- ใช้ component จาก `src/components/ui/`
- ใช้ `cn()` จาก `src/lib/utils.ts` สำหรับ className merge

## Styling

- Tailwind เป็นหลัก
- ใช้ design tokens ที่ shadcn ตั้งให้ผ่าน CSS variables ใน `src/app/globals.css`

## Code review checklist (สั้น ๆ)

- ฟอร์ม/ปุ่มที่ mutate data ใช้ Server Actions หรือ Route Handlers ตามเหมาะสม
- ไม่มีข้อมูลลับถูก commit
- `yarn lint` ผ่าน

