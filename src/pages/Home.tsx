import { useEffect, useMemo, useState } from 'react';
import ImageCarousel from '@/components/ImageCarousel';
import CourseSearch from '@/components/CourseSearch';
import SubjectCard from '@/components/SubjectCard';
import MainModal from '@/components/MainModal';
import { Icon } from '@iconify/react';
import { getCourses, getFaculties, getSubjects } from '@/services/subjectService';
import type { Course, Faculty, GetSubjectsParams, Subject } from '@/models/api';
import Pagination from '@/components/Pagination';

const PAGE_SIZE = 9;
const MAX_FILTER_PAGES = 50;

function getTotalPagesFromResponse(
    data: unknown,
    incomingLength: number,
    currentPage: number
): number | undefined {
    const responseData = data as {
        total_pages?: number;
        totalPages?: number;
        total?: number;
    };

    if (typeof responseData.total_pages === 'number') {
        return Math.max(1, responseData.total_pages);
    }
    if (typeof responseData.totalPages === 'number') {
        return Math.max(1, responseData.totalPages);
    }
    if (typeof responseData.total === 'number') {
        return Math.max(1, Math.ceil(responseData.total / PAGE_SIZE));
    }
    return incomingLength < PAGE_SIZE ? currentPage : undefined;
}

function Home() {
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [debouncedQuery, setDebouncedQuery] = useState<string>('');
    const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
    const [selectedCourseId, setSelectedCourseId] = useState<string>('');
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
    const [page, setPage] = useState<number>(1);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState<number>(0);
    const [totalPages, setTotalPages] = useState<number>(1);

    const hasClientFilter = Boolean(selectedCourseId || selectedFacultyId);
    const fetchPage = hasClientFilter ? 1 : page;

    // Debounce search input to avoid excessive API calls
    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = searchQuery.trim();
            if (trimmed !== debouncedQuery) {
                setDebouncedQuery(trimmed);
                setPage(1);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery, debouncedQuery]);

    // Load faculties and courses once for hierarchy resolution & filtering
    useEffect(() => {
        let cancelled = false;

        getFaculties()
            .then((data) => {
                if (!cancelled) {
                    setFaculties(data ?? []);
                }
            })
            .catch(() => {
                // Non-fatal
            });

        getCourses()
            .then((data) => {
                if (!cancelled) {
                    setCourses(data ?? []);
                }
            })
            .catch(() => {
                // Non-fatal
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const facultyMap = useMemo(() => {
        return new Map<number, Faculty>(faculties.map((f) => [f.ID ?? f.id ?? 0, f]));
    }, [faculties]);

    const courseMap = useMemo(() => {
        return new Map<number, Course>(courses.map((c) => [c.id ?? c.ID ?? 0, c]));
    }, [courses]);

    const filteredCourses = useMemo(() => {
        if (!selectedFacultyId) return courses;
        return courses.filter(
            (c) => String(c.faculty_id ?? c.FacultyID ?? '') === selectedFacultyId
        );
    }, [courses, selectedFacultyId]);

    // Load subjects
    useEffect(() => {
        let cancelled = false;

        const isFirstPage = fetchPage === 1;
        if (isFirstPage) {
            setIsLoading(true);
        } else {
            setIsLoadingMore(true);
        }
        setError(null);

        const loadSubjects = async () => {
            try {
                if (!hasClientFilter) {
                    const params: GetSubjectsParams = {
                        page: fetchPage,
                        page_size: PAGE_SIZE,
                    };

                    if (debouncedQuery) {
                        params.name = debouncedQuery;
                    }

                    const data = await getSubjects(params);
                    if (cancelled) return;

                    const incoming = data.subjects ?? [];
                    setSubjects(incoming);

                    const rawTotalPages = getTotalPagesFromResponse(
                        data,
                        incoming.length,
                        fetchPage
                    );
                    setTotalPages(rawTotalPages ?? fetchPage + 1);
                    return;
                }

                const collected: Subject[] = [];
                const seenIds = new Set<number>();

                for (let currentPage = 1; currentPage <= MAX_FILTER_PAGES; currentPage += 1) {
                    const params: GetSubjectsParams = {
                        page: currentPage,
                        page_size: PAGE_SIZE,
                    };

                    if (debouncedQuery) {
                        params.name = debouncedQuery;
                    }

                    const data = await getSubjects(params);
                    if (cancelled) return;

                    const incoming = data.subjects ?? [];
                    if (incoming.length === 0) break;

                    let newItemsCount = 0;
                    for (const item of incoming) {
                        const sid = item.id ?? item.ID;
                        if (typeof sid === 'number' && sid !== 0) {
                            if (seenIds.has(sid)) continue;
                            seenIds.add(sid);
                        }
                        collected.push(item);
                        newItemsCount += 1;
                    }

                    if (newItemsCount === 0) break;

                    const rawTotalPages = getTotalPagesFromResponse(
                        data,
                        incoming.length,
                        currentPage
                    );
                    if (rawTotalPages !== undefined && currentPage >= rawTotalPages) {
                        break;
                    }
                }

                if (cancelled) return;
                setSubjects(collected);
            } catch {
                if (cancelled) return;
                setError('საგნების ჩატვირთვა ვერ მოხერხდა.');
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                    setIsLoadingMore(false);
                }
            }
        };

        loadSubjects();

        return () => {
            cancelled = true;
        };
    }, [debouncedQuery, hasClientFilter, fetchPage, retryCount]);

    const filteredSubjects = useMemo(() => {
        if (!hasClientFilter) return subjects;

        return subjects.filter((subject) => {
            const subjectCourseId = subject.course_id ?? subject.CourseID ?? 0;
            if (selectedCourseId && String(subjectCourseId) !== selectedCourseId) {
                return false;
            }
            if (selectedFacultyId && courses.length > 0) {
                const course = courseMap.get(subjectCourseId);
                const courseFacultyId = course?.faculty_id ?? course?.FacultyID;
                if (!course || String(courseFacultyId ?? '') !== selectedFacultyId) {
                    return false;
                }
            }
            return true;
        });
    }, [subjects, hasClientFilter, courses.length, courseMap, selectedCourseId, selectedFacultyId]);

    const effectiveTotalPages = hasClientFilter
        ? Math.max(1, Math.ceil(filteredSubjects.length / PAGE_SIZE))
        : totalPages;

    const displayedSubjects = useMemo(() => {
        if (!hasClientFilter) return filteredSubjects;
        const start = (page - 1) * PAGE_SIZE;
        return filteredSubjects.slice(start, start + PAGE_SIZE);
    }, [filteredSubjects, hasClientFilter, page]);

    const handleFacultyChange = (facultyId: string) => {
        setSelectedFacultyId(facultyId);
        if (selectedCourseId) {
            const currentCourse = courseMap.get(Number(selectedCourseId));
            const currentFacultyId = currentCourse?.faculty_id ?? currentCourse?.FacultyID;
            if (facultyId && currentCourse && String(currentFacultyId ?? '') !== facultyId) {
                setSelectedCourseId('');
            }
        }
        setPage(1);
    };

    const handleCourseChange = (courseId: string) => {
        setSelectedCourseId(courseId);
        setPage(1);
    };

    const handleResetFilters = () => {
        setSearchQuery('');
        setDebouncedQuery('');
        setSelectedFacultyId('');
        setSelectedCourseId('');
        setPage(1);
    };

    const selectedSubjectTitle = selectedSubject?.name ?? selectedSubject?.Name ?? '';
    const selectedSubjectCredits = selectedSubject?.credit ?? selectedSubject?.Credit ?? 0;
    const selectedSubjectDescription = selectedSubject?.description ?? selectedSubject?.Description;
    const selectedSubjectCourse = selectedSubject
        ? courseMap.get(selectedSubject.course_id ?? selectedSubject.CourseID ?? 0)
        : undefined;
    const selectedSubjectCourseName = selectedSubjectCourse?.name ?? selectedSubjectCourse?.Name;
    const selectedSubjectFacultyId =
        selectedSubjectCourse?.faculty_id ?? selectedSubjectCourse?.FacultyID;
    const selectedSubjectFaculty =
        selectedSubjectFacultyId !== undefined
            ? facultyMap.get(selectedSubjectFacultyId)
            : undefined;
    const selectedSubjectFacultyName = selectedSubjectFaculty?.Name ?? selectedSubjectFaculty?.name;
    const selectedHierarchyLabel =
        [selectedSubjectFacultyName, selectedSubjectCourseName].filter(Boolean).join(' • ') ||
        'საგანი';

    return (
        <main className="min-h-screen bg-background py-8 px-4 md:px-8 flex flex-col gap-8 md:gap-10">
            <ImageCarousel
                faculties={faculties}
                selectedFacultyId={selectedFacultyId}
                onFacultyChange={handleFacultyChange}
            />

            {/* Search Bar & Course Filter */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between w-full max-w-[1240px] mx-auto">
                <div className="w-full sm:flex-1">
                    <CourseSearch
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ძებნა..."
                    />
                </div>

                <div className="relative w-full sm:w-72 shrink-0">
                    <select
                        aria-label="პროგრამის ფილტრი"
                        value={selectedCourseId}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        className="w-full h-11 appearance-none rounded-full border border-[#d8b49c] bg-[#faebd7] pl-4 pr-10 text-sm font-medium text-[#2b211b] shadow-sm transition-colors hover:bg-[#f5dec2] focus:outline-none focus:ring-2 focus:ring-[#b86b43]/50 focus:border-[#b86b43] cursor-pointer truncate"
                    >
                        <option value="">ყველა პროგრამა</option>
                        {filteredCourses.map((course) => {
                            const cid = course.id ?? course.ID ?? 0;
                            const cname = course.name ?? course.Name ?? '';
                            return (
                                <option key={cid} value={String(cid)}>
                                    {cname}
                                </option>
                            );
                        })}
                    </select>

                    <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c3d2e]"
                    >
                        <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                        />
                    </svg>
                </div>
            </div>

            {/* Subjects Grid */}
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
                            onClick={() => {
                                setPage(1);
                                setRetryCount((prev) => prev + 1);
                            }}
                            className="mt-1 px-5 py-2 rounded-full bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                        >
                            თავიდან ცდა
                        </button>
                    </div>
                ) : displayedSubjects.length > 0 ? (
                    <div className="flex flex-col items-center gap-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 w-full">
                            {displayedSubjects.map((subject) => {
                                const sid = subject.id ?? subject.ID ?? 0;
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
                                        image="subject-banners/8953bc43-785a-4e53-89bb-8397701ef7f4.png"
                                        onClick={() => setSelectedSubject(subject)}
                                    />
                                );
                            })}
                        </div>

                        {effectiveTotalPages > 1 && (
                            <Pagination
                                currentPage={page}
                                totalPages={effectiveTotalPages}
                                disabled={isLoadingMore}
                                onPageChange={(nextPage) => setPage(nextPage)}
                            />
                        )}
                    </div>
                ) : (
                    /* Empty State when no subjects match */
                    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                        <Icon
                            icon="mdi:magnify-remove-outline"
                            className="size-16 text-primary/60"
                        />
                        <h3 className="text-2xl font-bold text-primary">საგანი ვერ მოიძებნა</h3>
                        <p className="text-gray-600">
                            {debouncedQuery
                                ? `მოთხოვნით „${debouncedQuery}“ შედეგი არ არის. სცადეთ სხვა საძიებო სიტყვა.`
                                : 'ამ ფილტრით საგნები არ მოიძებნა.'}
                        </p>
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="mt-2 text-primary underline font-medium hover:opacity-80 cursor-pointer"
                        >
                            ფილტრის გასუფთავება
                        </button>
                    </div>
                )}
            </div>

            <MainModal
                title={selectedSubjectTitle}
                isOpen={selectedSubject !== null}
                onClose={() => setSelectedSubject(null)}
            >
                {selectedSubject && (
                    <>
                        {/* სურათი */}
                        <div className="rounded-xl overflow-hidden aspect-[4/3] w-full bg-gray-100 shrink-0">
                            <img
                                src="/course.svg"
                                alt={selectedSubjectTitle}
                                className="w-full h-full object-cover"
                            />
                        </div>

                        {/* ინფორმაცია */}
                        <div className="flex flex-col items-center text-center gap-1.5">
                            <p className="text-[#666] text-sm">{selectedHierarchyLabel}</p>

                            <div className="flex items-center gap-1.5 text-primary text-sm font-medium mt-0.5">
                                <Icon
                                    icon="mdi:school-outline"
                                    className="text-primary w-4 h-4 shrink-0"
                                />
                                <span>{selectedSubjectCredits} კრედიტი</span>
                            </div>
                        </div>

                        {/* გამყოფი ხაზი */}
                        <hr className="border-dashed border-gray-300" />

                        {/* აღწერა */}
                        <p className="text-[#444] text-sm leading-relaxed">
                            {selectedSubjectDescription ||
                                'ამ სასწავლო კურსის დეტალური აღწერა ჯერ არ არის დამატებული.'}
                        </p>
                    </>
                )}
            </MainModal>
        </main>
    );
}

export default Home;
