# Agent Guide

เอกสารนี้อธิบาย “กติกา” สำหรับเอเจนต์/ผู้ช่วยโค้ดที่ทำงานใน repo นี้

## Goals

- ทำงานตามมาตรฐาน Vercel/Next.js
- เน้น Server Actions และ App Router patterns
- UI ใช้ shadcn/ui และ Tailwind

## Guardrails

- ห้ามสร้าง Client Component โดยไม่จำเป็น (หลีกเลี่ยง `"use client"` ถ้าไม่ต้องใช้)
- ห้ามเก็บ secret ลง repo (เช่น `.env`, credentials)
- เพิ่มไฟล์/โค้ดต้องมีเหตุผลชัดเจน และสอดคล้องกับโครงสร้าง `src/`
- หลังแก้ไฟล์สำคัญให้รัน `yarn lint` (ถ้ารันได้ใน environment)

## File layout

- `src/app/**` routes, layouts, actions
- `src/components/**` UI components
- `src/lib/**` utilities/shared logic

