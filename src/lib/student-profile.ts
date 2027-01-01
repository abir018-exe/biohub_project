import * as z from 'zod';

export const ACADEMIC_CATEGORIES = [
  { value: 'CLASS_9', label: 'Class 9' },
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_11', label: 'Class 11' },
  { value: 'CLASS_12', label: 'Class 12' },
  { value: 'NEET_FOUNDATION', label: 'NEET Foundation' },
  { value: 'NEET_DROPPER', label: 'NEET Dropper' },
  { value: 'NEET_TARGET', label: 'NEET Target' },
  { value: 'JENPAS_UG', label: 'JENPAS UG' },
  { value: 'BSC_ZOOLOGY', label: 'B. Sc. Zoology' },
] as const;

export const studentProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(10, 'Please enter a valid mobile number'),
  dateOfBirth: z.string().trim().min(1, 'Date of birth is required'),
  guardianName: z.string().trim().min(2, "Guardian's name is required"),
  guardianPhone: z.string().trim().min(10, 'Guardian contact is required'),
  academicCategory: z.enum([
    'CLASS_9',
    'CLASS_10',
    'CLASS_11',
    'CLASS_12',
    'NEET_FOUNDATION',
    'NEET_DROPPER',
    'NEET_TARGET',
    'JENPAS_UG',
    'BSC_ZOOLOGY',
  ]),
  preferredMode: z.enum(['ONLINE', 'OFFLINE']),
  preferredBatchId: z.string().optional().nullable(),
  address: z.string().trim().min(5, 'Please enter your address'),
});

export type StudentProfileInput = z.infer<typeof studentProfileSchema>;

export interface StudentProfileSnapshot {
  name: string | null;
  email: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  academicCategory: string | null;
  preferredMode: string | null;
  preferredBatchId: string | null;
  address: string | null;
}

export function isStudentProfileComplete(user: {
  name?: string | null;
  phone?: string | null;
  dateOfBirth?: Date | string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  academicCategory?: string | null;
  preferredMode?: string | null;
  address?: string | null;
} | null | undefined): boolean {
  if (!user) return false;
  return Boolean(
    user.name?.trim() &&
      user.phone?.trim() &&
      user.dateOfBirth &&
      user.guardianName?.trim() &&
      user.guardianPhone?.trim() &&
      user.academicCategory &&
      user.preferredMode &&
      user.address?.trim()
  );
}
