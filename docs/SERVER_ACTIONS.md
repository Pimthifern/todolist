# Server Actions

โค้ดตัวอย่างอยู่ที่ `src/app/actions.ts`

## แนวทางที่ใช้ในโปรเจกต์นี้

- ใช้ `"use server"` ในไฟล์ action
- หน้า `src/app/page.tsx` เป็น Server Component และผูก action ผ่าน `<form action={...}>`
- หลังทำงานให้เรียก `revalidatePath("/")` เพื่อให้ UI อัปเดต

## ข้อควรรู้ (งานจริง)

- เดโมนี้เก็บข้อมูลใน **HTTP-only cookie** เพื่อให้เห็น flow เร็วที่สุด
- งานจริงควรย้ายไป DB แล้วทำ validation (เช่น Zod) + auth/authorization
- ถ้า action ต้อง redirect ให้ใช้ `redirect()` จาก `next/navigation`

