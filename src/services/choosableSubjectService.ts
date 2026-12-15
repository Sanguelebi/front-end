import apiClient from '@/services/app.client';
import type {
    ChoosableSubjectPayload,
    ChoosableSubjectRecord,
    Course,
    Subject,
    SubjectType,
} from '@/models/api';

// TODO: FIX THIS ENTIRE THING.

interface RawChoosableSubject {
    ID?: number;
    id?: number;
    CourseID?: number;
    course_id?: number;
    Course?: Course;
    course?: Course;
    SubjectID?: number;
    subject_id?: number;
    Subject?: Subject;
    subject?: Subject;
    SubjectType?: SubjectType;
    subject_type?: SubjectType;
    FromSemester?: number;
    from_semester?: number;
    ToSemester?: number;
    to_semester?: number;
}

function normalizeChoosable(raw: RawChoosableSubject): ChoosableSubjectRecord {
    const rawCourse = raw.Course ?? raw.course;
    const rawSubject = raw.Subject ?? raw.subject;

    return {
        id: raw.ID ?? raw.id ?? 0,
        course_id: raw.CourseID ?? raw.course_id ?? 0,
        course: rawCourse
            ? {
                  ...rawCourse,
                  id: rawCourse.id ?? rawCourse.ID ?? 0,
                  name: rawCourse.name ?? rawCourse.Name ?? '',
                  faculty_id: rawCourse.faculty_id ?? rawCourse.FacultyID ?? 0,
              }
            : undefined,
        subject_id: raw.SubjectID ?? raw.subject_id ?? 0,
        subject: rawSubject
            ? {
                  ...rawSubject,
                  id: rawSubject.id ?? rawSubject.ID ?? 0,
                  name: rawSubject.name ?? rawSubject.Name ?? '',
                  description: rawSubject.description ?? rawSubject.Description ?? '',
                  credit: rawSubject.credit ?? rawSubject.Credit ?? 0,
                  course_id: rawSubject.course_id ?? rawSubject.CourseID ?? 0,
              }
            : undefined,
        subject_type: raw.SubjectType ?? raw.subject_type ?? 'professional',
        from_semester: raw.FromSemester ?? raw.from_semester ?? 1,
        to_semester: raw.ToSemester ?? raw.to_semester ?? 1,
    };
}

export type ChoosableSubjectTier = 'free' | 'professional';

export async function getChoosableSubjectsList(
    subjectType?: ChoosableSubjectTier
): Promise<ChoosableSubjectRecord[]> {
    const response = await apiClient.get<{ choosable_subjects?: RawChoosableSubject[] }>(
        '/student/choosable-subjects',
        {
            params: subjectType ? { subjectType } : undefined,
        }
    );
    return (response.data.choosable_subjects ?? []).map(normalizeChoosable);
}

export async function addChoosableSubject(payload: ChoosableSubjectPayload): Promise<void> {
    await apiClient.post('/student/choosable-subjects', payload);
}

export async function editChoosableSubject(
    id: number,
    payload: Partial<ChoosableSubjectPayload>
): Promise<void> {
    await apiClient.patch('/student/choosable-subjects', payload, {
        params: { id },
    });
}

export async function deleteChoosableSubject(id: number): Promise<void> {
    await apiClient.delete('/student/choosable-subjects', {
        params: { id },
    });
}
