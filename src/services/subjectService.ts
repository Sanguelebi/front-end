import apiClient from '@/services/app.client';
import type {
    ChoosableSubjectResponse,
    Course,
    Faculty,
    GetChoosableSubjectsResponse,
    GetCoursesResponse,
    GetFacultiesResponse,
    GetSubjectsParams,
    GetSubjectsResponse,
    Subject,
    SubjectGroup,
    SubjectType,
} from '@/models/api';

function normalizeFaculty(raw: Faculty): Faculty {
    const resolvedId = raw.ID ?? raw.id ?? 0;
    const resolvedName = raw.Name ?? raw.name ?? '';
    const resolvedDescription = raw.Description ?? raw.description ?? '';
    const resolvedPhotoUrl = raw.PhotoURL ?? raw.photo_url ?? null;

    return {
        ...raw,
        ID: resolvedId,
        Name: resolvedName,
        Description: resolvedDescription,
        PhotoURL: resolvedPhotoUrl,
        id: resolvedId,
        name: resolvedName,
        description: resolvedDescription,
        photo_url: resolvedPhotoUrl,
    };
}

function normalizeCourse(raw: Course): Course {
    const resolvedId = raw.id ?? raw.ID ?? 0;
    const resolvedName = raw.name ?? raw.Name ?? '';
    const resolvedFacultyId = raw.faculty_id ?? raw.FacultyID ?? 0;

    return {
        ...raw,
        id: resolvedId,
        name: resolvedName,
        description: raw.description ?? '',
        faculty_id: resolvedFacultyId,
        ID: resolvedId,
        Name: resolvedName,
        FacultyID: resolvedFacultyId,
    };
}

function normalizeSubject(raw?: Partial<Subject> | null): Subject {
    const safeRaw = raw ?? {};
    const resolvedId = safeRaw.id ?? safeRaw.ID ?? 0;
    const resolvedName = safeRaw.name ?? safeRaw.Name ?? '';
    const resolvedDescription = safeRaw.description ?? safeRaw.Description ?? '';
    const resolvedCredit = safeRaw.credit ?? safeRaw.Credit ?? 0;
    const resolvedCourseId = safeRaw.course_id ?? safeRaw.CourseID ?? 0;
    const resolvedSyllabus = safeRaw.syllabus_pdf_url ?? safeRaw.SyllabusPdfURL ?? null;

    return {
        ...safeRaw,
        id: resolvedId,
        name: resolvedName,
        description: resolvedDescription,
        credit: resolvedCredit,
        course_id: resolvedCourseId,
        syllabus_pdf_url: resolvedSyllabus,
        ID: resolvedId,
        Name: resolvedName,
        Description: resolvedDescription,
        Credit: resolvedCredit,
        CourseID: resolvedCourseId,
        SyllabusPdfURL: resolvedSyllabus,
    } as Subject;
}

export async function getSubjects(params: GetSubjectsParams = {}): Promise<GetSubjectsResponse> {
    const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
            ([, v]) => v !== undefined && v !== null && v !== '' && !Number.isNaN(v)
        )
    );

    const response = await apiClient.get<GetSubjectsResponse>('/subjects', {
        params: cleanParams,
    });
    return {
        ...response.data,
        subjects: (response.data.subjects ?? []).map(normalizeSubject),
    };
}

export async function getFaculties(): Promise<Faculty[]> {
    const response = await apiClient.get<GetFacultiesResponse>('/faculties');
    return (response.data.faculties ?? []).map(normalizeFaculty);
}

export async function getCourses(params?: { faculty_id?: number | string }): Promise<Course[]> {
    const cleanParams = params
        ? Object.fromEntries(
              Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
          )
        : undefined;

    const response = await apiClient.get<Course[] | GetCoursesResponse>('/courses', {
        params: cleanParams,
    });
    const list = Array.isArray(response.data)
        ? response.data
        : (response.data.courses ?? response.data.data ?? []);
    return list.map(normalizeCourse);
}

export async function getStudentChoosableSubjects(
    subjectType: SubjectType
): Promise<ChoosableSubjectResponse[]> {
    const response = await apiClient.get<{
        message?: string;
        subjects?: Array<{
            subject_data?: Subject;
            subjectData?: Subject;
            subject_groups?: SubjectGroup[];
            subjectGroups?: SubjectGroup[];
        }>;
    }>('/student/choosable-subjects', {
        params: { subjectType },
    });

    return (response.data.subjects ?? []).map((item) => {
        const rawSubject = item.subject_data ?? item.subjectData;
        const rawGroups = item.subject_groups ?? item.subjectGroups ?? [];
        const normalizedSubject = normalizeSubject(rawSubject);

        return {
            ...item,
            subjectData: normalizedSubject,
            subjectGroups: rawGroups,
            subject_data: normalizedSubject,
            subject_groups: rawGroups,
        } as ChoosableSubjectResponse;
    });
}
