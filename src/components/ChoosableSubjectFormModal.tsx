import { useEffect, useState } from 'react';
import MainModal from '@/components/MainModal';
import type { ChoosableSubjectPayload, ChoosableSubjectRecord, Course, Subject, SubjectType } from '@/models/api';

interface ChoosableSubjectFormModalProps {
    isOpen: boolean;
    editingItem: ChoosableSubjectRecord | null;
    courses: Course[];
    subjects: Subject[];
    defaultCourseId: number;
    onClose: () => void;
    onSubmit: (payload: ChoosableSubjectPayload, editId?: number) => Promise<void>;
    onDelete?: (id: number) => Promise<void>;
}

const fieldClass =
    'h-11 w-full rounded-md border-2 border-black bg-[#FBF0DF] px-3 text-base text-[#29231d] outline-none focus:border-[#a83238]';

function ChoosableSubjectFormModal({
    isOpen,
    editingItem,
    courses,
    subjects,
    defaultCourseId,
    onClose,
    onSubmit,
    onDelete,
}: ChoosableSubjectFormModalProps) {
    const [courseId, setCourseId] = useState<number>(defaultCourseId);
    const [subjectId, setSubjectId] = useState<number>(0);
    const [subjectType, setSubjectType] = useState<SubjectType>('professional');
    const [fromSem, setFromSem] = useState<number>(1);
    const [toSem, setToSem] = useState<number>(1);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen) return;
        setError(null);
        if (editingItem) {
            setCourseId(editingItem.course_id);
            setSubjectId(editingItem.subject_id);
            setSubjectType(editingItem.subject_type);
            setFromSem(editingItem.from_semester);
            setToSem(editingItem.to_semester);
        } else {
            setCourseId(defaultCourseId);
            setSubjectId(subjects[0]?.id ?? 0);
            setSubjectType('professional');
            setFromSem(1);
            setToSem(1);
        }
    }, [isOpen, editingItem, defaultCourseId, subjects]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!courseId || !subjectId) {
            setError('აირჩიეთ კურსი და საგანი.');
            return;
        }
        if (toSem < fromSem) {
            setError('საბოლოო სემესტრი არ შეიძლება იყოს საწყისზე ნაკლები.');
            return;
        }
        setError(null);
        setIsSubmitting(true);
        try {
            await onSubmit(
                {
                    course_id: courseId,
                    subject_id: subjectId,
                    subject_type: subjectType,
                    from_semester: fromSem,
                    to_semester: toSem,
                },
                editingItem?.id
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : 'შენახვა ვერ მოხერხდა.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <MainModal
            title={editingItem ? 'არჩევითი საგნის რედაქტირება' : 'არჩევითი საგნის დამატება'}
            isOpen={isOpen}
            onClose={onClose}
            child={
                <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-[#29231d]">
                    {error && (
                        <div className="rounded-lg border border-red-400 bg-red-100 px-3 py-2 text-sm font-medium text-red-800">
                            {error}
                        </div>
                    )}

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        კურსი
                        <select
                            value={courseId}
                            onChange={(e) => setCourseId(Number(e.target.value))}
                            className={fieldClass}
                        >
                            <option value={0}>აირჩიეთ კურსი</option>
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        საგანი
                        <select
                            value={subjectId}
                            onChange={(e) => setSubjectId(Number(e.target.value))}
                            className={fieldClass}
                        >
                            <option value={0}>აირჩიეთ საგანი</option>
                            {subjects.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        ტიპი
                        <select
                            value={subjectType}
                            onChange={(e) => setSubjectType(e.target.value as SubjectType)}
                            className={fieldClass}
                        >
                            <option value="professional">პროფესიული</option>
                            <option value="free">თავისუფალი კრედიტი</option>
                        </select>
                    </label>

                    <div className="grid grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1 text-sm font-medium">
                            საწყისი სემესტრი
                            <input
                                type="number"
                                min={1}
                                max={16}
                                value={fromSem}
                                onChange={(e) => setFromSem(Number(e.target.value))}
                                className={fieldClass}
                            />
                        </label>
                        <label className="flex flex-col gap-1 text-sm font-medium">
                            საბოლოო სემესტრი
                            <input
                                type="number"
                                min={1}
                                max={16}
                                value={toSem}
                                onChange={(e) => setToSem(Number(e.target.value))}
                                className={fieldClass}
                            />
                        </label>
                    </div>

                    <div className="mt-2 flex justify-center gap-3">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#88282e] disabled:opacity-60 cursor-pointer"
                        >
                            {isSubmitting ? 'იგზავნება...' : editingItem ? 'შენახვა' : 'დამატება'}
                        </button>
                        {editingItem && onDelete && (
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => onDelete(editingItem.id)}
                                className="rounded-lg bg-red-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
                            >
                                წაშლა
                            </button>
                        )}
                    </div>
                </form>
            }
        />
    );
}

export default ChoosableSubjectFormModal;

