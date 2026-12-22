// ==========================================
// 1. src/models/api.ts
// ==========================================
export type Role = 'student' | 'coordinator' | 'manager' | 'admin' | 'superadmin';
export type Gender = 'male' | 'female';
export type StudentStatus = 'active' | 'inactive' | 'academicPause';
export type SubjectType = 'professional' | 'free';
export type LectureType = 'lecture' | 'seminar';

export interface Faculty {
    ID: number;
    Name: string;
    Description: string;
    PhotoURL: string | null;
    id?: number;
    name?: string;
    description?: string;
    photo_url?: string | null;
}

export interface Course {
    id: number;
    name: string;
    description?: string;
    faculty_id: number;
    ID?: number;
    Name?: string;
    FacultyID?: number;
}

export interface Subject {
    id: number;
    name: string;
    description: string;
    credit: number;
    course_id: number;
    syllabus_pdf_url?: string | null;
    SubjectUUID?: string;
    ID?: number;
    Name?: string;
    Description?: string;
    Credit?: number;
    CourseID?: number;
    SyllabusPdfURL?: string | null;
}

export interface Lecturer {
    id: number;
    first_name: string;
    last_name: string;
    description: string;
    photo_url?: string | null;
    FirstName?: string;
    LastName?: string;
    Description?: string;
    PhotoUrl?: string | null;
}

export interface SubjectGroup {
    id: number;
    group_no: number;
    subject_id: number;
    day: number;
    from: string;
    to: string;
    max_student: number;
    lecture_type: LectureType;
    lecturer_id: number;
    lecturer?: Lecturer;
    ID?: number;
    GroupNo?: number;
    SubjectId?: number;
    Day?: number;
    From?: string;
    To?: string;
    MaxStudent?: number;
    LectureType?: LectureType;
    LecturerId?: number;
    Lecturer?: Lecturer;
}

export interface LoginRequest {
    email: string;
    password: string;
    remember_me: boolean;
}

export interface LoginUser {
    id: number;
    email: string;
    role: Role;
    first_name: string;
    last_name: string;
    photo_url: string;
    course_id?: number | null;
    course_ids?: number[];
    student_status?: StudentStatus | null;
}

export interface LoginResponse {
    message: string;
    user: LoginUser;
}

export interface User extends LoginUser {
    gender?: Gender;
    personal_no?: string;
    phone_number?: string;
    faculty_id?: number | null;
}

export interface RegisterUserRequest {
    email: string;
    password: string;
    role: Role;
    first_name: string;
    last_name: string;
    gender: Gender;
    personal_no: string;
    phone_number: string;
    photo_url: string;
    student_status?: StudentStatus;
    course_id?: number;
    course_ids?: number[];
}

export interface EditUserRequest {
    email?: string;
    first_name?: string;
    last_name?: string;
    gender?: Gender;
    personal_no?: string;
    phone_number?: string;
    photo_url?: string;
    student_status?: StudentStatus;
    role?: Role;
    course_id?: number;
    course_ids?: number[];
}

export interface GetUsersResponse {
    message: string;
    users: User[];
}

export interface GetSubjectsParams {
    faculty?: number;
    course_id?: number;
    name?: string;
    page?: number;
    page_size?: number;
}

export interface GetSubjectsResponse {
    message: string;
    subjects: Subject[];
    has_more: boolean;
}

export interface GetFacultiesResponse {
    faculties: Faculty[];
}

export interface GetCoursesResponse {
    courses?: Course[];
    data?: Course[];
}

export interface ChoosableSubjectResponse {
    subjectData: Subject;
    subjectGroups: SubjectGroup[];
}

export interface GetChoosableSubjectsResponse {
    message: string;
    subjects: ChoosableSubjectResponse[];
}

export interface StudentSummary {
    id: number;
    first_name: string;
    last_name: string;
}

export interface StudentPriority {
    id: number;
    priority: number;
    slot_id: number;
    subject_group_id: number;
    student_id: number;
    confirm: boolean;
    subject_type: SubjectType;
    subject_group?: SubjectGroup & {
        subject?: Subject;
    };
    student?: StudentSummary;
}

export interface ChoosableSubjectRecord {
    id: number;
    course_id: number;
    course?: Course;
    subject_id: number;
    subject?: Subject;
    subject_type: SubjectType;
    from_semester: number;
    to_semester: number;
}

export interface ChoosableSubjectPayload {
    course_id: number;
    subject_id: number;
    subject_type: SubjectType;
    from_semester: number;
    to_semester: number;
}

export interface GetPrioritiesResponse {
    message: string;
    priorities: StudentPriority[];
}

export interface PriorityRequest {
    subject_group_id: number;
    slot_id: number;
    subject_type: SubjectType;
}

export interface StudentSubjectAllowance {
    student_id: number;
    professional_subject_allowance: number;
    free_subject_allowance: number;
    semester: number;
}

export interface GetStudentAllowanceResponse {
    message: string;
    allowance: StudentSubjectAllowance;
}

export interface GetCoordinatorPrioritiesResponse {
    message: string;
    data: StudentPriority[];
}

export interface SubjectGroupOverview {
    group_id: number;
    group_no: number;
    student_ids: number[];
    amount_of_students: number;
    max_amount: number;
}

export interface SubjectStudentOverviewResponse {
    subject: Subject;
    subject_groups: SubjectGroupOverview[];
}

export interface GetSubjectStudentOverviewResponse {
    message: string;
    overview: SubjectStudentOverviewResponse[];
}

export interface RegistrationPeriod {
    id: number;
    from: string;
    to: string;
}

export interface GetActiveRegistrationResponse {
    message: string;
    data: RegistrationPeriod;
}
