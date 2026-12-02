# PROJECT HANDOFF DOCUMENT

## Project
Professional Biology Learning Management System (LMS).

## Client
Biology Teacher / Educational Institute.

## Project Objective
Build a professional, production-ready LMS supporting both online and offline teaching.

## Target Students
1. School students (Classes 9–12).
2. NEET aspirants.

## Required Features

### Student Dashboard
- Student registration and login.
- Personal student profile.
- Course and batch access.
- PPT and notes access.
- Recorded lecture access.
- Continue watching lectures.
- Learning progress tracking.
- Online fee payment.
- Payment history.
- Notifications.
- Exam results.

### Admin Dashboard
- Admin authentication.
- Student management.
- Student details and records.
- Course and batch management.
- PPT uploads.
- Notes uploads.
- Video uploads.
- Fee monitoring.
- Payment verification.
- Revenue analytics.
- Student notifications.
- Exam and result management.

### Online & Offline Learning
Support both online classes and offline classroom batches.

## Recommended Technology Stack
- Frontend: Next.js + TypeScript.
- Backend: Supabase.
- Database: PostgreSQL.
- Authentication: Supabase Auth.
- Storage: Supabase Storage.
- Payment Gateway: Razorpay.
- Styling: Tailwind CSS + shadcn/ui.
- Deployment: Vercel.

## Design Direction
- Professional educational platform.
- Modern and premium UI.
- Forest green: #153D32.
- Emerald green: #21866A.
- Background: #F6F8F6.
- Typography: Manrope and Inter.
- Responsive desktop, tablet and mobile layouts.
- Consistent spacing, typography and components.

## IMPORTANT DEVELOPMENT INSTRUCTIONS

1. First inspect the entire existing codebase.
2. Understand the existing architecture.
3. Identify completed and incomplete features.
4. Do not unnecessarily rewrite existing working code.
5. Preserve existing functionality.
6. Fix existing errors before introducing new features.
7. Never expose API keys or environment secrets.
8. Implement proper authentication and role-based access control.
9. Validate all payment transactions on the server.
10. Test every major feature before considering it complete.

## CURRENT PROJECT STATUS

The previous coding agent was working on this project.

You MUST independently inspect the existing workspace to determine:
- What is already implemented.
- What is partially implemented.
- What is missing.
- What errors currently exist.
- What needs improvement.

Do not assume that any feature is completed just because it is mentioned in this document.

## FINAL OBJECTIVE

Continue development from the exact existing workspace state.

Do not start from scratch.

Your responsibility is to complete the remaining work, fix bugs, improve the UI/UX, test all features and make the LMS production-ready.