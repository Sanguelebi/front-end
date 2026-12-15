import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Icon } from '@iconify/react';
import SubjectCard from '@/components/SubjectCard';
import SubjectForm from '@/components/SubjectForm';
import {
    addPrerequisite,
    createSubject,
    fetchSubjectPrerequisiteRules,
    getCourses,
    getFaculties,
    getSubjects,
    normalizePrerequisiteRows,
    type SubjectPayload,
    updateSubject,
} from '@/services/subjectService';
import type { RootState } from '@/store/store';
import type { Course, Faculty, Subject } from '@/models/api';
import type { PrerequisiteRule, SubjectFormData } from '@/validation/SubjectFormValidation';

const SUBJECT_BATCH_SIZE = 50;
const PAGE_SIZE = 9;

function extractCreatedSubjectId(saved: unknown): number {
    const res = saved as
        | { id?: number; ID?: number; message?: string; data?: { id?: number; ID?: number } }
        | undefined;

    const directId = Number(res?.id ?? res?.ID ?? res?.data?.id ?? res?.data?.ID ?? 0);
    if (directId > 0) return directId;

    const match = res?.message?.match(/\bId:\s*(\d+)/i);
    return match ? Number(match[1]) : 0;
}

function CourseSubjects() {
    const user = useSelector((state: RootState) => state.user);

    const [courses, setCourses] = useState<Course[]>([]);
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState<string>(''); // '' = all controlled courses
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState<number>(0);

    const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
    const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
    const [editingPrerequisiteRules, setEditingPrerequisiteRules] = useState<PrerequisiteRule[]>(
        []
    );
    const [isLoadingPrerequisites, setIsLoadingPrerequisites] = useState<boolean>(false);

    const handleAddClick = () => {
        setEditingSubject(null);
        setEditingPrerequisiteRules([]);
        setIsLoadingPrerequisites(false);
        setIsFormOpen(true);
    };

    const handleSubjectClick = async (subject: Subject) => {
        const subjId = Number(subject.id ?? subject.ID ?? 0);
        const rawSubj = subject as Subject & {
            prerequisites?: Array<{
                prerequisite_id?: number;
                PrerequisiteID?: number;
                prerequisiteId?: number;
                bucket_id?: number;
                BucketID?: number;
                bucketId?: number;
            }>;
        };
        const inlineRules = Array.isArray(rawSubj.prerequisites)
            ? normalizePrerequisiteRows(rawSubj.prerequisites)
            : [];

        setEditingSubject(subject);
        setEditingPrerequisiteRules(inlineRules);
        setIsFormOpen(true);

        if (subjId > 0) {
            setIsLoadingPrerequisites(true);
            try {
                const rules = await fetchSubjectPrerequisiteRules(subjId);
                setEditingPrerequisiteRules(rules);
            } catch (err) {
                console.warn('Could not fetch existing prerequisites:', err);
            } finally {
                setIsLoadingPrerequisites(false);
            }
        }
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setEditingSubject(null);
        setEditingPrerequisiteRules([]);
        setIsLoadingPrerequisites(false);
    };

    const handleSubmitSubject = async (data: SubjectFormData): Promise<Subject> => {
        const trimmedUrl = data.syllabus_pdf_url?.trim();
        const payload: SubjectPayload = {
            name: data.name,
            description: data.description,
            credit: data.credit,
            course_id: data.course_id,
            ...(trimmedUrl ? { syllabus_pdf_url: trimmedUrl } : {}),
        };

        const editingId = editingSubject ? Number(editingSubject.id ?? editingSubject.ID ?? 0) : 0;

        const saved =
            editingId > 0 ? await updateSubject(editingId, payload) : await createSubject(payload);

        const resolvedId = editingId > 0 ? editingId : extractCreatedSubjectId(saved);
        setRetryCount((prev) => prev + 1);

        return {
            ...(saved ?? ({} as Subject)),
            id: resolvedId || (saved as Subject)?.id,
            ID: resolvedId || (saved as Subject)?.ID,
        };
    };

    const handleAddPrerequisite = async (prereqPayload: {
        subject_id: number;
        prerequisite_id: number;
        bucket_id: number;
    }) => {
        await addPrerequisite(prereqPayload);
    };

    const isCoordinator = user.role === 'coordinator';
    const isManager = user.role === 'manager';
    const hasAccess = isCoordinator || isManager;

    const controlledCourseIds = useMemo(() => {
        const ids: number[] = [];

        if (Array.isArray(user.course_ids)) {
            ids.push(...user.course_ids.map(Number));
        }
        if (user.course_id !== undefined && user.course_id !== null) {
            ids.push(Number(user.course_id));
        }

        return new Set<number>(ids.filter((id) => !Number.isNaN(id) && id > 0));
    }, [user.course_ids, user.course_id]);

    useEffect(() => {
        let cancelled = false;

        async function fetchAllSubjects(): Promise<Subject[]> {
            const collected: Subject[] = [];
            let currentBatchPage = 1;
            let keepFetching = true;

            while (keepFetching) {
                const res = await getSubjects({
                    page: currentBatchPage,
                    page_size: SUBJECT_BATCH_SIZE,
                });
                const batch = res.subjects ?? [];
                collected.push(...batch);

                if (!res.has_more || batch.length === 0) {
                    keepFetching = false;
                } else {
                    currentBatchPage += 1;
                }
            }

            return collected;
        }

        async function loadManagedSubjects() {
            setIsLoading(true);
            setError(null);

            try {
                const [coursesData, facultiesData, subjectsData] = await Promise.all([
                    getCourses(),
                    getFaculties(),
                    fetchAllSubjects(),
                ]);

                if (cancelled) return;
                setCourses(coursesData ?? []);
                setFaculties(facultiesData ?? []);
                setSubjects(subjectsData ?? []);
            } catch {
                if (cancelled) return;
                setError('საგნების ჩატვირთვა ვერ მოხერხდა.');
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        if (!hasAccess) {
            setIsLoading(false);
            return () => {
                cancelled = true;
            };
        }

        loadManagedSubjects();

        return () => {
            cancelled = true;
        };
    }, [hasAccess, retryCount]);

    // If the selected course is no longer in the controlled list, reset to "All"
    useEffect(() => {
        if (selectedCourseId && !controlledCourseIds.has(Number(selectedCourseId))) {
            setSelectedCourseId('');
        }
    }, [selectedCourseId, controlledCourseIds]);

    // Reset to page 1 when switching courses or changing controlled courses
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCourseId, controlledCourseIds]);

    const courseMap = useMemo(() => {
        return new Map<number, Course>(courses.map((c) => [c.id ?? c.ID ?? 0, c]));
    }, [courses]);

    const facultyMap = useMemo(() => {
        return new Map<number, Faculty>(faculties.map((f) => [f.ID ?? f.id ?? 0, f]));
    }, [faculties]);

    const managedSubjects = useMemo(() => {
        if (!hasAccess || controlledCourseIds.size === 0) return [];

        return subjects.filter((subject) => {
            const courseId = Number(subject.course_id ?? subject.CourseID ?? 0);
            if (!controlledCourseIds.has(courseId)) return false;

            if (selectedCourseId) {
                return courseId === Number(selectedCourseId);
            }

            return true;
        });
    }, [hasAccess, controlledCourseIds, subjects, selectedCourseId]);

    const totalPages = Math.max(1, Math.ceil(managedSubjects.length / PAGE_SIZE));

    const safePage = Math.min(currentPage, totalPages);

    const paginatedSubjects = useMemo(() => {
        const startIndex = (safePage - 1) * PAGE_SIZE;
        return managedSubjects.slice(startIndex, startIndex + PAGE_SIZE);
    }, [managedSubjects, safePage]);

    const editingSubjectId = editingSubject
        ? Number(editingSubject.id ?? editingSubject.ID ?? 0)
        : undefined;

    const controlledCourses = useMemo(() => {
        return courses.filter((c) => controlledCourseIds.has(Number(c.id ?? c.ID ?? 0)));
    }, [courses, controlledCourseIds]);

    if (!hasAccess) {
        return (
            <main className="min-h-screen bg-background py-12 px-4 md:px-8">
                <div className="max-w-[1240px] mx-auto flex flex-col items-center justify-center py-20 text-center gap-3">
                    <Icon icon="mdi:lock-outline" className="size-14 text-primary/70" />
                    <h1 className="text-3xl font-bold text-primary">საგნები</h1>
                    <p className="text-gray-600">
                        ეს გვერდი ხელმისაწვდომია მხოლოდ კოორდინატორისა და მენეჯერის როლით.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-background py-10 px-4 md:px-8 flex flex-col gap-8">
            <div className="w-full max-w-[1240px] mx-auto flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-3xl md:text-5xl font-bold text-primary">საგნები</h1>
                    </div>

                    <button
                        type="button"
                        onClick={handleAddClick}
                        className="self-start sm:self-auto flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer shadow-sm shrink-0"
                    >
                        <Icon icon="mdi:plus" className="size-4" />
                        Add
                    </button>
                </div>

                {/* Course Switcher */}
                {controlledCourseIds.size > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setSelectedCourseId('')}
                            className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                                selectedCourseId === ''
                                    ? 'bg-primary text-white shadow-sm'
                                    : 'bg-white text-[#1a1a1a] border border-gray-300 hover:border-primary'
                            }`}
                        >
                            ყველა ({controlledCourseIds.size})
                        </button>

                        {Array.from(controlledCourseIds).map((cid) => {
                            const course = courseMap.get(cid);
                            const label = course?.name ?? course?.Name ?? `პროგრამა #${cid}`;
                            const isActive = selectedCourseId === String(cid);

                            return (
                                <button
                                    key={cid}
                                    type="button"
                                    onClick={() => setSelectedCourseId(String(cid))}
                                    className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                                        isActive
                                            ? 'bg-primary text-white shadow-sm'
                                            : 'bg-white text-[#1a1a1a] border border-gray-300 hover:border-primary'
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="w-full max-w-[1240px] mx-auto">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-primary">
                        <Icon icon="mdi:loading" className="size-10 animate-spin" />
                        <p className="font-medium">საგნები იტვირთება...</p>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                        <Icon icon="mdi:alert-circle-outline" className="size-14 text-red-600/80" />
                        <p className="text-red-700 font-medium">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRetryCount((prev) => prev + 1)}
                            className="mt-1 px-5 py-2 rounded-full bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                        >
                            თავიდან ცდა
                        </button>
                    </div>
                ) : paginatedSubjects.length > 0 ? (
                    <div className="flex flex-col items-center gap-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 w-full">
                            {paginatedSubjects.map((subject, idx) => {
                                const sid = subject.id ?? subject.ID ?? idx;
                                const sname = subject.name ?? subject.Name ?? '';
                                const scredit = subject.credit ?? subject.Credit ?? 0;
                                const scourseId = subject.course_id ?? subject.CourseID ?? 0;

                                const course = courseMap.get(scourseId);
                                const courseFacultyId = course?.faculty_id ?? course?.FacultyID;
                                const faculty =
                                    courseFacultyId !== undefined
                                        ? facultyMap.get(courseFacultyId)
                                        : undefined;

                                return (
                                    <SubjectCard
                                        key={sid}
                                        title={sname}
                                        credits={scredit}
                                        courseName={course?.name ?? course?.Name}
                                        facultyName={faculty?.Name ?? faculty?.name}
                                        image="/course.svg"
                                        onClick={() => handleSubjectClick(subject)}
                                    />
                                );
                            })}
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="px-4 py-2 rounded-full border border-gray-300 bg-white text-sm font-semibold text-[#1a1a1a] hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                                >
                                    წინა
                                </button>

                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                                    (pageNum) => (
                                        <button
                                            key={pageNum}
                                            type="button"
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`w-10 h-10 rounded-full text-sm font-semibold transition cursor-pointer ${
                                                safePage === pageNum
                                                    ? 'bg-primary text-white shadow-sm'
                                                    : 'border border-gray-300 bg-white text-[#1a1a1a] hover:border-primary'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    )
                                )}

                                <button
                                    type="button"
                                    disabled={safePage >= totalPages}
                                    onClick={() =>
                                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    className="px-4 py-2 rounded-full border border-gray-300 bg-white text-sm font-semibold text-[#1a1a1a] hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                                >
                                    შემდეგი
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
                        <Icon icon="mdi:book-off-outline" className="size-14 text-primary/60" />
                        <p className="text-lg font-semibold text-primary">
                            {selectedCourseId
                                ? 'არჩეულ პროგრამაში საგნები ვერ მოიძებნა'
                                : 'კონტროლირებად პროგრამებში საგნები ვერ მოიძებნა'}
                        </p>
                        {selectedCourseId && (
                            <button
                                type="button"
                                onClick={() => setSelectedCourseId('')}
                                className="mt-1 text-primary underline text-sm font-medium hover:opacity-80 cursor-pointer"
                            >
                                ყველა პროგრამის ჩვენება
                            </button>
                        )}
                    </div>
                )}
            </div>

            <SubjectForm
                id={editingSubjectId && editingSubjectId > 0 ? editingSubjectId : undefined}
                isOpen={isFormOpen}
                onClose={handleCloseForm}
                courses={controlledCourses}
                allCourses={courses}
                allSubjects={subjects}
                defaultCourseId={selectedCourseId ? Number(selectedCourseId) : undefined}
                isLoadingPrerequisites={isLoadingPrerequisites}
                initialValues={
                    editingSubject
                        ? {
                              name: editingSubject.name ?? editingSubject.Name ?? '',
                              description:
                                  editingSubject.description ?? editingSubject.Description ?? '',
                              credit: editingSubject.credit ?? editingSubject.Credit ?? 5,
                              course_id: Number(
                                  editingSubject.course_id ?? editingSubject.CourseID ?? 0
                              ),
                              syllabus_pdf_url:
                                  editingSubject.syllabus_pdf_url ??
                                  editingSubject.SyllabusPdfURL ??
                                  '',
                              prerequisite_rules: editingPrerequisiteRules,
                          }
                        : undefined
                }
                onSubmitSubject={handleSubmitSubject}
                onAddPrerequisite={handleAddPrerequisite}
            />
        </main>
    );
}

export default CourseSubjects;
