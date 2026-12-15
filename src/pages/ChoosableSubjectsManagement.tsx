import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Icon } from '@iconify/react';
import SubjectCard from '@/components/SubjectCard';
import ChoosableSubjectFormModal from '@/components/ChoosableSubjectFormModal';
import {
    addChoosableSubject,
    deleteChoosableSubject,
    editChoosableSubject,
    getChoosableSubjectsList,
} from '@/services/choosableSubjectService';
import { getCourses, getSubjects } from '@/services/subjectService';
import type { RootState } from '@/store/store';
import type {
    ChoosableSubjectPayload,
    ChoosableSubjectRecord,
    Course,
    Subject,
    SubjectType,
} from '@/models/api';

function ChoosableSubjectsManagement() {
    const user = useSelector((state: RootState) => state.user);

    const [items, setItems] = useState<ChoosableSubjectRecord[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [courseFilter, setCourseFilter] = useState<string>('');
    const [typeFilter, setTypeFilter] = useState<SubjectType>('professional');
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [editingItem, setEditingItem] = useState<ChoosableSubjectRecord | null>(null);

    const loadAll = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [choosables, coursesList, subjectsRes] = await Promise.all([
                getChoosableSubjectsList(typeFilter),
                getCourses(),
                getSubjects({ page: 1, page_size: 100 }),
            ]);
            setItems(choosables);
            setCourses(coursesList);
            setSubjects(subjectsRes.subjects ?? []);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? (err.response?.data?.error as string | undefined) ||
                          'არჩევითი საგნების ჩატვირთვა ვერ მოხერხდა.'
                    : 'არჩევითი საგნების ჩატვირთვა ვერ მოხერხდა.'
            );
        } finally {
            setIsLoading(false);
        }
    }, [typeFilter]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const allowedCourses = useMemo(() => {
        if (user.role === 'coordinator' && user.course_ids?.length) {
            return courses.filter((c) => user.course_ids!.includes(c.id));
        }
        if (user.role === 'manager' && user.course_id) {
            return courses.filter((c) => c.id === user.course_id);
        }
        return courses;
    }, [courses, user]);

    const allowedCourseIds = useMemo(
        () => new Set(allowedCourses.map((c) => c.id)),
        [allowedCourses]
    );

    const filteredItems = useMemo(() => {
        return items.filter((item) => {
            if (allowedCourseIds.size > 0 && !allowedCourseIds.has(item.course_id)) return false;
            if (courseFilter && String(item.course_id) !== courseFilter) return false;
            if (item.subject_type !== typeFilter) return false;
            return true;
        });
    }, [items, allowedCourseIds, courseFilter, typeFilter]);

    const handleSave = async (payload: ChoosableSubjectPayload, editId?: number) => {
        try {
            if (editId) {
                await editChoosableSubject(editId, payload);
            } else {
                await addChoosableSubject(payload);
            }
            setItems(await getChoosableSubjectsList(typeFilter));
            setIsModalOpen(false);
            setEditingItem(null);
        } catch (err) {
            const msg = axios.isAxiosError(err)
                ? (err.response?.data?.error as string | undefined)
                : undefined;
            throw new Error(msg || 'შენახვა ვერ მოხერხდა.');
        }
    };

    const handleDelete = async (id: number) => {
        await deleteChoosableSubject(id);
        setItems(await getChoosableSubjectsList(typeFilter));
        setIsModalOpen(false);
        setEditingItem(null);
    };

    return (
        <main className="min-h-screen bg-background py-10 px-4 md:px-8">
            <div className="w-full max-w-[1100px] mx-auto flex flex-col gap-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-primary">
                            არჩევითი საგნების მართვა
                        </h1>
                        <p className="text-sm text-gray-600 mt-1">
                            დააკლიკეთ საგანს რედაქტირებისთვის ან წაშლისთვის
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingItem(null);
                            setIsModalOpen(true);
                        }}
                        className="flex items-center gap-2 self-start md:self-auto bg-primary text-white font-semibold px-6 py-2.5 rounded-full hover:opacity-90 transition cursor-pointer shadow"
                    >
                        <Icon icon="mdi:plus" className="size-5" />
                        დამატება
                    </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {(
                            [
                                { label: 'პროფესიული', value: 'professional' },
                                { label: 'თავისუფალი', value: 'free' },
                            ] as const
                        ).map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setTypeFilter(opt.value)}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition cursor-pointer ${
                                    typeFilter === opt.value
                                        ? 'bg-primary text-white'
                                        : 'bg-white/70 text-[#3a2010] hover:bg-white'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    {allowedCourses.length > 1 && (
                        <select
                            value={courseFilter}
                            onChange={(e) => setCourseFilter(e.target.value)}
                            className="h-10 rounded-full border-2 border-primary bg-white px-4 text-sm font-medium text-[#3a2010] outline-none"
                        >
                            <option value="">ყველა კურსი</option>
                            {allowedCourses.map((c) => (
                                <option key={c.id} value={String(c.id)}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-primary">
                        <Icon icon="mdi:loading" className="size-10 animate-spin" />
                        <p className="font-medium">იტვირთება...</p>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                        <p className="text-red-700 font-medium">{error}</p>
                        <button
                            type="button"
                            onClick={loadAll}
                            className="px-5 py-2 rounded-full bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                        >
                            თავიდან ცდა
                        </button>
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="bg-white/60 border-2 border-primary/20 rounded-3xl p-10 text-center text-gray-600">
                        არჩევითი საგნები ვერ მოიძებნა.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredItems.map((item) => {
                            const subj =
                                item.subject ?? subjects.find((s) => s.id === item.subject_id);
                            const courseName =
                                item.course?.name ??
                                courses.find((c) => c.id === item.course_id)?.name ??
                                `კურსი #${item.course_id}`;
                            const typeLabel =
                                item.subject_type === 'free' ? 'თავისუფალი' : 'პროფესიული';

                            return (
                                <SubjectCard
                                    key={item.id}
                                    title={subj?.name ?? `საგანი #${item.subject_id}`}
                                    credits={subj?.credit ?? 0}
                                    facultyName={`${typeLabel} • სემ. ${item.from_semester}-${item.to_semester}`}
                                    courseName={courseName}
                                    image="/course.svg"
                                    onClick={() => {
                                        setEditingItem(item);
                                        setIsModalOpen(true);
                                    }}
                                />
                            );
                        })}
                    </div>
                )}
            </div>

            <ChoosableSubjectFormModal
                isOpen={isModalOpen}
                editingItem={editingItem}
                courses={allowedCourses}
                subjects={subjects}
                defaultCourseId={
                    courseFilter
                        ? Number(courseFilter)
                        : (allowedCourses[0]?.id ?? courses[0]?.id ?? 0)
                }
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingItem(null);
                }}
                onSubmit={handleSave}
                onDelete={handleDelete}
            />
        </main>
    );
}

export default ChoosableSubjectsManagement;
