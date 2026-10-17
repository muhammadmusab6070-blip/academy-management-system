# Academy Management System (frontend)

Next.js + TypeScript + Tailwind. Three portals: Admin, Teacher, Student.
Runs on mock data (`src/lib/mock-data.ts`) and demo login (any credentials, pick a role).

## Run
npm install
npm run dev     # http://localhost:3000

## Structure
src/app/login                   role picker + demo sign-in
src/app/admin|teacher|student   portal pages (each layout is guarded by role)
src/components                  Shell (sidebar), ui kit, TimetableGrid
src/lib/auth.tsx                mock auth (replace with Supabase Auth)
src/lib/mock-data.ts            mock data shaped like schema.sql
schema.sql                      PostgreSQL/Supabase schema (backend step)
