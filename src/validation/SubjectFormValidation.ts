import { z } from 'zod';

export const prerequisiteRuleSchema = z.object({
    bucket_id: z.number().int().positive(),
    prerequisite_ids: z.array(z.number().int().positive()),
});

export const subjectFormSchema = z.object({
    name: z.string().trim().min(1, 'საგნის სახელი სავალდებულოა'),
    description: z.string().trim().min(1, 'აღწერა სავალდებულოა'),
    credit: z.coerce
        .number({ error: 'კრედიტი უნდა იყოს რიცხვი' })
        .int('კრედიტი უნდა იყოს მთელი რიცხვი')
        .min(1, 'მინიმუმ 1 კრედიტი')
        .max(30, 'მაქსიმუმ 30 კრედიტი'),
    course_id: z.coerce.number({ error: 'აირჩიეთ პროგრამა' }).int().min(1, 'პროგრამა სავალდებულოა'),
    syllabus_pdf_url: z.string().trim().optional().or(z.literal('')),
    // Each entry is one OR-branch containing AND-combined subjects (mapped to bucket_id on submit)
    prerequisite_rules: z
        .array(prerequisiteRuleSchema)
        .default([{ bucket_id: 1, prerequisite_ids: [] }]),
});

export type PrerequisiteRule = z.infer<typeof prerequisiteRuleSchema>;
export type SubjectFormInput = z.input<typeof subjectFormSchema>;
export type SubjectFormData = z.output<typeof subjectFormSchema>;
