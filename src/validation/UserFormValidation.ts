import { z } from 'zod';

export const userSchema = z
    .object({
        email: z.string().trim().email('ელფოსტა არასწორია').max(254),
        // Required for creation; optional when editing.
        password: z.string().trim(),
        role: z.enum(['student', 'admin', 'manager', 'coordinator', 'superadmin']),
        firstName: z.string().trim().min(1, 'სახელი აუცილებელია').max(255),
        lastName: z.string().trim().min(1, 'გვარი აუცილებელია').max(255),
        gender: z.enum(['male', 'female']),
        personalNo: z.string().trim().min(1, 'პირადი ნომერი აუცილებელია').max(255),
        phoneNumber: z.string().trim().min(1, 'ტელეფონის ნომერი აუცილებელია').max(255),
        studentStatus: z.enum(['active', 'inactive', 'academicPause']).nullable(),
        photoUrl: z.string().trim(),
        courseId: z.number().nullable(),
        courseIds: z.array(z.number()),
    })
    .superRefine((data, ctx) => {
        if (data.role === 'student' && data.studentStatus === null) {
            ctx.addIssue({
                code: 'custom',
                path: ['studentStatus'],
                message: 'აირჩიეთ სტუდენტის სტატუსი',
            });
        }

        if (data.role !== 'student' && data.studentStatus !== null) {
            ctx.addIssue({
                code: 'custom',
                path: ['studentStatus'],
                message: 'მხოლოდ სტუდენტს შეიძლება ჰქონდეს სტატუსი',
            });
        }

        if ((data.role === 'student' || data.role === 'manager') && !data.courseId) {
            ctx.addIssue({
                code: 'custom',
                path: ['courseId'],
                message: 'აირჩიეთ პროგრამა / კურსი',
            });
        }

        if (data.role === 'coordinator' && data.courseIds.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['courseIds'],
                message: 'აირჩიეთ მინიმუმ ერთი კურსი',
            });
        }
    });

export type UserFormData = z.infer<typeof userSchema>;
