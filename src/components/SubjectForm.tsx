import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Icon } from '@iconify/react';
import MainModal from './MainModal';
import {
    type PrerequisiteRule,
    type SubjectFormData,
    type SubjectFormInput,
    subjectFormSchema,
} from '@/validation/SubjectFormValidation';
import type { Course, Subject } from '@/models/api';

interface SubjectFormProps {
    id?: number;
    isOpen: boolean;
    onClose: () => void;
    courses: Course[];
    allCourses?: Course[];
    allSubjects: Subject[];
    defaultCourseId?: number;
    initialValues?: Partial<SubjectFormInput>;
    isLoadingPrerequisites?: boolean;
    onSubmitSubject: (data: SubjectFormData) => Promise<Subject | void>;
    onAddPrerequisite?: (payload: {
        subject_id: number;
        prerequisite_id: number;
        bucket_id: number;
    }) => Promise<void>;
}

interface FlatPrereqItem {
    prerequisite_id: number;
    bucket_id: number;
}

const defaultValues: SubjectFormInput = {
    name: '',
    description: '',
    credit: 5,
    course_id: 0,
    syllabus_pdf_url: '',
    prerequisite_rules: [],
};

const fieldClass =
    'h-11 w-full rounded-md border-2 border-black bg-[#FBF0DF] px-3 text-base text-[#29231d] outline-none placeholder:text-[#8f8578] focus:border-[#a83238] focus:ring-1 focus:ring-[#a83238]';

const textareaClass =
    'min-h-24 w-full rounded-md border-2 border-black bg-[#FBF0DF] p-3 text-base text-[#29231d] outline-none placeholder:text-[#8f8578] focus:border-[#a83238] focus:ring-1 focus:ring-[#a83238]';

const labelClass = 'flex min-w-0 flex-col gap-1 text-sm font-medium';

function rulesToFlatItems(rules: PrerequisiteRule[]): FlatPrereqItem[] {
    const items: FlatPrereqItem[] = [];
    for (const rule of rules) {
        for (const pid of rule.prerequisite_ids) {
            items.push({ prerequisite_id: pid, bucket_id: rule.bucket_id });
        }
    }
    return items;
}

function flatItemsToRules(items: FlatPrereqItem[]): PrerequisiteRule[] {
    const map = new Map<number, number[]>();
    for (const item of items) {
        const list = map.get(item.bucket_id) ?? [];
        list.push(item.prerequisite_id);
        map.set(item.bucket_id, list);
    }
    return Array.from(map.entries()).map(([bucket_id, prerequisite_ids]) => ({
        bucket_id,
        prerequisite_ids,
    }));
}

function extractSubjectIdFromResult(savedSubject: unknown, fallbackId?: number): number {
    const obj = savedSubject as
        | {
              id?: number;
              ID?: number;
              message?: string;
              data?: { id?: number; ID?: number };
          }
        | undefined;

    const direct = Number(obj?.id ?? obj?.ID ?? obj?.data?.id ?? obj?.data?.ID ?? 0);
    if (direct > 0) return direct;

    const match = obj?.message?.match(/\bId:\s*(\d+)/i);
    if (match) return Number(match[1]);

    return fallbackId ?? 0;
}

function SubjectForm({
    id,
    isOpen,
    onClose,
    courses,
    allCourses,
    allSubjects,
    defaultCourseId,
    initialValues,
    isLoadingPrerequisites = false,
    onSubmitSubject,
    onAddPrerequisite,
}: SubjectFormProps) {
    const [pickedSubjectId, setPickedSubjectId] = useState<string>('');
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [placeholderGroupLabels, setPlaceholderGroupLabels] = useState<string[]>([]);
    const [newGroupDraft, setNewGroupDraft] = useState<string>('');

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<SubjectFormInput, unknown, SubjectFormData>({
        resolver: zodResolver(subjectFormSchema),
        defaultValues,
    });

    const selectedCourseId = watch('course_id');
    const prerequisiteRules = watch('prerequisite_rules') ?? [];

    useEffect(() => {
        if (!isOpen) return;
        setSubmitError(null);
        setPickedSubjectId('');
        setPlaceholderGroupLabels([]);
        setNewGroupDraft('');

        const resolvedCourseId =
            initialValues?.course_id ??
            defaultCourseId ??
            (courses[0] ? Number(courses[0].id ?? courses[0].ID ?? 0) : 0);

        reset({
            ...defaultValues,
            ...initialValues,
            course_id: resolvedCourseId,
            prerequisite_rules: initialValues?.prerequisite_rules ?? [],
        });
    }, [isOpen, id, initialValues, defaultCourseId, courses, reset]);

    useEffect(() => {
        if (!isOpen || !initialValues?.prerequisite_rules) return;
        setValue('prerequisite_rules', initialValues.prerequisite_rules, {
            shouldDirty: false,
            shouldValidate: false,
        });
    }, [isOpen, initialValues?.prerequisite_rules, setValue]);

    const courseCatalog = allCourses && allCourses.length > 0 ? allCourses : courses;

    const facultyCourseIds = useMemo(() => {
        const currentCourse = courseCatalog.find(
            (c) => Number(c.id ?? c.ID ?? 0) === Number(selectedCourseId)
        );
        const facultyId = currentCourse?.faculty_id ?? currentCourse?.FacultyID;
        if (!facultyId) return new Set<number>();

        return new Set<number>(
            courseCatalog
                .filter((c) => (c.faculty_id ?? c.FacultyID) === facultyId)
                .map((c) => Number(c.id ?? c.ID ?? 0))
                .filter((cid) => cid > 0)
        );
    }, [courseCatalog, selectedCourseId]);

    const facultyPrerequisiteOptions = useMemo(() => {
        if (facultyCourseIds.size === 0) return [];

        return allSubjects.filter((subj) => {
            const subjId = Number(subj.id ?? subj.ID ?? 0);
            const subjCourseId = Number(subj.course_id ?? subj.CourseID ?? 0);
            if (id !== undefined && subjId === id) return false;
            return facultyCourseIds.has(subjCourseId);
        });
    }, [allSubjects, facultyCourseIds, id]);

    const subjectNameById = useMemo(() => {
        const map = new Map<number, string>();
        for (const subj of allSubjects) {
            const sid = Number(subj.id ?? subj.ID ?? 0);
            const sname = subj.name ?? subj.Name ?? `საგანი #${sid}`;
            if (sid) map.set(sid, sname);
        }
        return map;
    }, [allSubjects]);

    const flatItems = useMemo(() => rulesToFlatItems(prerequisiteRules), [prerequisiteRules]);

    const selectedIdsSet = useMemo(
        () => new Set<number>(flatItems.map((item) => item.prerequisite_id)),
        [flatItems]
    );

    const setRulesFromFlat = (nextItems: FlatPrereqItem[]) => {
        setValue('prerequisite_rules', flatItemsToRules(nextItems), {
            shouldDirty: true,
            shouldValidate: true,
        });
    };

    const handleAddPickedSubject = (mode: 'and' | 'or') => {
        const pid = Number(pickedSubjectId);
        if (!pid || selectedIdsSet.has(pid)) return;

        let targetBucket = 1;
        if (flatItems.length === 0) {
            targetBucket = 1;
        } else if (mode === 'and') {
            targetBucket = flatItems[flatItems.length - 1].bucket_id;
        } else {
            const maxBucket = flatItems.reduce((m, it) => Math.max(m, it.bucket_id), 0);
            targetBucket = maxBucket + 1;
        }

        setRulesFromFlat([...flatItems, { prerequisite_id: pid, bucket_id: targetBucket }]);
        setPickedSubjectId('');
    };

    const handleToggleConnector = (index: number) => {
        if (index <= 0) return;

        const prevBucket = flatItems[index - 1].bucket_id;
        const currBucket = flatItems[index].bucket_id;
        const isCurrentlyOr = currBucket !== prevBucket;

        const nextItems = flatItems.map((item, idx) => {
            if (idx !== index) return item;
            if (isCurrentlyOr) {
                return { ...item, bucket_id: prevBucket };
            }
            const maxBucket = flatItems.reduce((m, it) => Math.max(m, it.bucket_id), 0);
            return { ...item, bucket_id: maxBucket + 1 };
        });

        setRulesFromFlat(nextItems);
    };

    const handleRemoveItem = (pid: number) => {
        setRulesFromFlat(flatItems.filter((item) => item.prerequisite_id !== pid));
    };

    const summaryText = useMemo(() => {
        if (prerequisiteRules.length === 0) return null;
        const groupStrings = prerequisiteRules
            .filter((r) => r.prerequisite_ids.length > 0)
            .map((r) => {
                const names = r.prerequisite_ids.map(
                    (pid) => subjectNameById.get(pid) ?? `საგანი #${pid}`
                );
                return names.length > 1 ? `(${names.join(' და ')})` : names[0];
            });
        if (groupStrings.length === 0) return null;
        return `სტუდენტს უნდა ჰქონდეს: ${groupStrings.join(' ან ')}`;
    }, [prerequisiteRules, subjectNameById]);

    const onInvalid = (formErrors: unknown) => {
        console.warn('SubjectForm validation failed:', formErrors);
        setSubmitError('გთხოვთ შეამოწმოთ შევსებული ველები.');
    };

    const submitForm = async (data: SubjectFormData) => {
        setSubmitError(null);

        try {
            const savedSubject = await onSubmitSubject({
                ...data,
                syllabus_pdf_url: data.syllabus_pdf_url?.trim() || '',
            });

            const targetSubjectId = extractSubjectIdFromResult(savedSubject, id);

            if (onAddPrerequisite && targetSubjectId > 0) {
                for (const rule of data.prerequisite_rules) {
                    for (const prerequisiteId of rule.prerequisite_ids) {
                        await onAddPrerequisite({
                            subject_id: targetSubjectId,
                            prerequisite_id: prerequisiteId,
                            bucket_id: rule.bucket_id,
                        });
                    }
                }
            }

            onClose();
        } catch (err) {
            console.error('SubjectForm submit error:', err);
            const message =
                err instanceof Error ? err.message : 'მონაცემების შენახვა ვერ მოხერხდა.';
            setSubmitError(message);
        }
    };

    return (
        <MainModal
            title={id !== undefined ? 'საგნის რედაქტირება' : 'საგნის დამატება'}
            isOpen={isOpen}
            onClose={onClose}
            child={
                <form
                    onSubmit={handleSubmit(submitForm, onInvalid)}
                    className="mx-auto flex w-full max-w-lg flex-col gap-4 bg-transparent px-4 pb-6 pt-3 text-[#29231d] sm:px-6"
                >
                    <label className={labelClass}>
                        საგნის სახელი
                        <input
                            {...register('name')}
                            placeholder="მაგ: ალგორითმები და მონაცემთა სტრუქტურები"
                            className={fieldClass}
                        />
                        {errors.name && (
                            <span className="text-xs text-red-700">{errors.name.message}</span>
                        )}
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                            პროგრამა (Course)
                            <select {...register('course_id')} className={fieldClass}>
                                <option value={0}>აირჩიეთ პროგრამა</option>
                                {courses.map((course) => {
                                    const cid = Number(course.id ?? course.ID ?? 0);
                                    const cname = course.name ?? course.Name ?? `პროგრამა #${cid}`;
                                    return (
                                        <option key={cid} value={cid}>
                                            {cname}
                                        </option>
                                    );
                                })}
                            </select>
                            {errors.course_id && (
                                <span className="text-xs text-red-700">
                                    {errors.course_id.message}
                                </span>
                            )}
                        </label>

                        <label className={labelClass}>
                            კრედიტი
                            <input
                                type="number"
                                min={1}
                                max={30}
                                {...register('credit')}
                                className={fieldClass}
                            />
                            {errors.credit && (
                                <span className="text-xs text-red-700">
                                    {errors.credit.message}
                                </span>
                            )}
                        </label>
                    </div>

                    <label className={labelClass}>
                        აღწერა
                        <textarea
                            {...register('description')}
                            placeholder="ჩაწერეთ საგნის აღწერა"
                            className={textareaClass}
                        />
                        {errors.description && (
                            <span className="text-xs text-red-700">
                                {errors.description.message}
                            </span>
                        )}
                    </label>

                    <label className={labelClass}>
                        სილაბუსის URL (არასავალდებულო)
                        <input
                            {...register('syllabus_pdf_url')}
                            placeholder="https://..."
                            className={fieldClass}
                        />
                        {errors.syllabus_pdf_url && (
                            <span className="text-xs text-red-700">
                                {errors.syllabus_pdf_url.message}
                            </span>
                        )}
                    </label>

                    <div className="rounded-xl border-2 border-black/30 bg-[#FBF0DF]/60 p-3.5 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#29231d]">
                                პრერეკვიზიტები (ფაკულტეტის საგნები)
                            </span>
                            {isLoadingPrerequisites && (
                                <span className="text-xs text-[#8f8578]">იტვირთება...</span>
                            )}
                        </div>

                        <select
                            value={pickedSubjectId}
                            onChange={(e) => setPickedSubjectId(e.target.value)}
                            className={fieldClass}
                        >
                            <option value="">
                                {facultyPrerequisiteOptions.length > 0
                                    ? 'აირჩიეთ საგანი...'
                                    : 'ამ ფაკულტეტში სხვა საგნები არ მოიძებნა'}
                            </option>
                            {facultyPrerequisiteOptions.map((subj) => {
                                const sid = Number(subj.id ?? subj.ID ?? 0);
                                const sname = subj.name ?? subj.Name ?? `საგანი #${sid}`;
                                const used = selectedIdsSet.has(sid);
                                return (
                                    <option key={sid} value={sid} disabled={used}>
                                        {sname} {used ? '(უკვე დამატებულია)' : ''}
                                    </option>
                                );
                            })}
                        </select>

                        {flatItems.length === 0 ? (
                            <button
                                type="button"
                                disabled={!pickedSubjectId}
                                onClick={() => handleAddPickedSubject('or')}
                                className="self-start rounded-md border-2 border-black bg-[#a83238] px-4 py-2 text-xs font-semibold text-white hover:bg-[#88282e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                                + დამატება
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={!pickedSubjectId}
                                    onClick={() => handleAddPickedSubject('and')}
                                    className="flex-1 rounded-md border-2 border-black bg-[#FBF0DF] px-3 py-2 text-xs font-bold text-[#29231d] hover:bg-black/5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    + და (ესეც უნდა ჰქონდეს)
                                </button>
                                <button
                                    type="button"
                                    disabled={!pickedSubjectId}
                                    onClick={() => handleAddPickedSubject('or')}
                                    className="flex-1 rounded-md border-2 border-black bg-[#a83238] px-3 py-2 text-xs font-bold text-white hover:bg-[#88282e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    + ან (ალტერნატივაა)
                                </button>
                            </div>
                        )}

                        {flatItems.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {flatItems.map((item, idx) => {
                                    const isOr =
                                        idx > 0 && item.bucket_id !== flatItems[idx - 1].bucket_id;

                                    return (
                                        <span
                                            key={item.prerequisite_id}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            {idx > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleConnector(idx)}
                                                    title="დააჭირეთ „და“-სა და „ან“-ს შორის გადასართავად"
                                                    className={`rounded px-2 py-0.5 text-xs font-extrabold cursor-pointer transition ${
                                                        isOr
                                                            ? 'bg-[#a83238]/15 text-[#a83238] border border-[#a83238]/40'
                                                            : 'bg-black/10 text-[#29231d] border border-black/25'
                                                    }`}
                                                >
                                                    {isOr ? 'ან' : 'და'}
                                                </button>
                                            )}

                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#29231d] px-3 py-1 text-xs font-semibold text-[#FBF0DF]">
                                                {subjectNameById.get(item.prerequisite_id) ??
                                                    `საგანი #${item.prerequisite_id}`}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveItem(item.prerequisite_id)
                                                    }
                                                    aria-label="Remove prerequisite"
                                                    className="hover:opacity-75 cursor-pointer"
                                                >
                                                    <Icon icon="mdi:close" className="size-3.5" />
                                                </button>
                                            </span>
                                        </span>
                                    );
                                })}
                            </div>
                        )}

                        {summaryText && (
                            <p className="rounded-md bg-white/70 px-2.5 py-1.5 text-xs font-medium text-[#29231d]">
                                {summaryText}
                            </p>
                        )}
                    </div>

                    <div className="rounded-xl border border-dashed border-black/40 bg-[#FBF0DF]/40 p-3.5 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#29231d]">
                                ჯგუფები (დროებით უგულებელყოფილია)
                            </span>
                            <span className="text-[11px] text-[#8f8578]">Backend WIP</span>
                        </div>
                        <div className="flex gap-2">
                            <input
                                value={newGroupDraft}
                                onChange={(e) => setNewGroupDraft(e.target.value)}
                                placeholder="მაგ: ჯგუფი #1"
                                className="h-9 flex-1 rounded-md border border-black/60 bg-[#FBF0DF] px-2.5 text-sm outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (!newGroupDraft.trim()) return;
                                    setPlaceholderGroupLabels((prev) => [
                                        ...prev,
                                        newGroupDraft.trim(),
                                    ]);
                                    setNewGroupDraft('');
                                }}
                                className="rounded-md border border-black bg-[#FBF0DF] px-3 text-xs font-semibold hover:bg-black/5 cursor-pointer"
                            >
                                + Group
                            </button>
                        </div>
                        {placeholderGroupLabels.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 text-xs text-[#29231d]/80">
                                {placeholderGroupLabels.map((lbl, i) => (
                                    <span
                                        key={`${lbl}-${i}`}
                                        className="rounded bg-black/10 px-2 py-0.5"
                                    >
                                        {lbl}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {submitError && (
                        <div className="rounded-md border border-red-600 bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
                            {submitError}
                        </div>
                    )}

                    <div className="mt-2 flex justify-center gap-4">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="min-w-28 rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#88282e] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                        >
                            {isSubmitting ? 'იგზავნება...' : 'Submit'}
                        </button>
                    </div>
                </form>
            }
        />
    );
}

export default SubjectForm;
