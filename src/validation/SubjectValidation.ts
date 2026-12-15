import { z } from 'zod';

export const subjectGroupSchema = z.object({
    groupNo: z.number().int().min(1, 'ჯგუფის ნომერი სავალდებულოა'),
    day: z.number().int().min(1, 'აირჩიეთ დღე').max(7, 'აირჩიეთ დღე'),
    from: z.string().trim().min(1, 'დაწყების დრო სავალდებულოა'),
    to: z.string().trim().min(1, 'დასრულების დრო სავალდებულოა'),
    maxStudent: z.number().int().min(1, 'მინიმუმ 1 სტუდენტი'),
    lectureType: z.enum(['lecture', 'seminar']),
    lecturerId: z.number().int().min(1, 'აირჩიეთ ლექტორი'),
});

export const subjectSchema = z.object({
    name: z.string().trim().min(1, 'სახელი სავალდებულოა').max(255),
    description: z.string().trim().min(1, 'აღწერა სავალდებულოა'),
    credit: z.number().int().min(1, 'კრედიტი მინიმუმ 1').max(30, 'მაქსიმუმ 30'),
    facultyId: z.number().int().min(1, 'აირჩიეთ ფაკულტეტი'),
    syllabusPdfUrl: z.string().trim().nullable(),
    groups: z.array(subjectGroupSchema),
});

export type SubjectFormData = z.infer<typeof subjectSchema>;
