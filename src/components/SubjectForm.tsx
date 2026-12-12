import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import MainModal from './MainModal';
import type { Subject } from '@/models/api';
import { getSubjects } from '@/services/subjectService';
import { type SubjectFormData, subjectSchema } from '@/validation/SubjectValidation';

interface SubjectFormProps {
    id?: number;
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: SubjectFormData) => void | Promise<void>;
}

const emptyGroup = {
    groupNo: 1,
    day: 1,
    from: '',
    to: '',
    maxStudent: 30,
    lectureType: 'lecture' as const,
    lecturerId: 0,
};

const defaultValues: SubjectFormData = {
    name: '',
    description: '',
    credit: 5,
    facultyId: 0,
    syllabusPdfUrl: null,
    groups: [],
};

const fieldClass =
    'h-11 w-full rounded-md border-2 border-black bg-[#FBF0DF] px-3 text-base text-[#29231d] outline-none focus:border-[#a83238]';
const labelClass = 'flex min-w-0 flex-col gap-1 text-sm font-medium';

function SubjectForm({ id, isOpen, onClose, onSubmit }: SubjectFormProps) {
    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isSubmitting },
    } = useForm<SubjectFormData>({
        resolver: zodResolver(subjectSchema),
        defaultValues,
    });

    const { fields, append, remove } = useFieldArray({ control, name: 'groups' });

    useEffect(() => {
        if (!isOpen) return;

        if (id === undefined) {
            reset(defaultValues);
            return;
        }

        let cancelled = false;

        (async () => {
            let page = 1;
            let subject: Subject | undefined;
            let hasMore = true;

            while (!subject && hasMore) {
                const response = await getSubjects({ page, page_size: 50 });
                subject = response.subjects.find((s) => s.ID === id);
                hasMore = response.has_more;
                page += 1;
            }

            if (cancelled || !subject) return;

            reset({
                name: subject.Name,
                description: subject.Description,
                credit: subject.Credit,
                facultyId: subject.FacultyID,
                syllabusPdfUrl: subject.SyllabusPdfURL,
                groups: [],
            });
        })();

        return () => {
            cancelled = true;
        };
    }, [id, isOpen, reset]);

    return (
        <MainModal
            title={id !== undefined ? 'საგნის რედაქტირება' : 'საგნის დამატება'}
            isOpen={isOpen}
            onClose={onClose}
            child={
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="mx-auto flex w-full max-w-[40rem] flex-col gap-4 px-6 pb-6"
                >
                    <label className={labelClass}>
                        სახელი
                        <input {...register('name')} className={fieldClass} />
                        {errors.name && (
                            <span className="text-xs text-red-700">{errors.name.message}</span>
                        )}
                    </label>

                    <label className={labelClass}>
                        აღწერა
                        <textarea
                            {...register('description')}
                            className={`${fieldClass} h-24 py-2`}
                        />
                        {errors.description && (
                            <span className="text-xs text-red-700">
                                {errors.description.message}
                            </span>
                        )}
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                            კრედიტი
                            <input
                                type="number"
                                {...register('credit', { valueAsNumber: true })}
                                className={fieldClass}
                            />
                            {errors.credit && (
                                <span className="text-xs text-red-700">
                                    {errors.credit.message}
                                </span>
                            )}
                        </label>
                        <label className={labelClass}>
                            ფაკულტეტის ID
                            <input
                                type="number"
                                {...register('facultyId', { valueAsNumber: true })}
                                className={fieldClass}
                            />
                            {errors.facultyId && (
                                <span className="text-xs text-red-700">
                                    {errors.facultyId.message}
                                </span>
                            )}
                        </label>
                    </div>

                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">ჯგუფები</h3>
                        <button
                            type="button"
                            onClick={() => append({ ...emptyGroup, groupNo: fields.length + 1 })}
                            className="rounded-lg bg-[#a83238] px-4 py-2 text-sm font-semibold text-white hover:bg-[#88282e]"
                        >
                            + ჯგუფის დამატება
                        </button>
                    </div>

                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="grid grid-cols-2 gap-3 rounded-lg border-2 border-[#a83238] p-3"
                        >
                            <label className={labelClass}>
                                ჯგუფის №
                                <input
                                    type="number"
                                    {...register(`groups.${index}.groupNo`, {
                                        valueAsNumber: true,
                                    })}
                                    className={fieldClass}
                                />
                            </label>
                            <label className={labelClass}>
                                დღე (1-7)
                                <input
                                    type="number"
                                    {...register(`groups.${index}.day`, { valueAsNumber: true })}
                                    className={fieldClass}
                                />
                            </label>
                            <label className={labelClass}>
                                დან
                                <input
                                    type="time"
                                    {...register(`groups.${index}.from`)}
                                    className={fieldClass}
                                />
                            </label>
                            <label className={labelClass}>
                                მდე
                                <input
                                    type="time"
                                    {...register(`groups.${index}.to`)}
                                    className={fieldClass}
                                />
                            </label>
                            <label className={labelClass}>
                                მაქს. სტუდენტი
                                <input
                                    type="number"
                                    {...register(`groups.${index}.maxStudent`, {
                                        valueAsNumber: true,
                                    })}
                                    className={fieldClass}
                                />
                            </label>
                            <label className={labelClass}>
                                ტიპი
                                <select
                                    {...register(`groups.${index}.lectureType`)}
                                    className={fieldClass}
                                >
                                    <option value="lecture">ლექცია</option>
                                    <option value="seminar">სემინარი</option>
                                </select>
                            </label>
                            <label className={labelClass}>
                                ლექტორის ID
                                <input
                                    type="number"
                                    {...register(`groups.${index}.lecturerId`, {
                                        valueAsNumber: true,
                                    })}
                                    className={fieldClass}
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                className="self-end rounded-lg border-2 border-[#a83238] px-4 py-2 text-sm font-semibold text-[#a83238]"
                            >
                                წაშლა
                            </button>
                            {errors.groups?.[index] && (
                                <span className="col-span-2 text-xs text-red-700">
                                    ჯგუფის ყველა ველი შეავსეთ სწორად
                                </span>
                            )}
                        </div>
                    ))}

                    <div className="mt-2 flex justify-center">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="min-w-28 rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#88282e] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Submit
                        </button>
                    </div>
                </form>
            }
        />
    );
}

export default SubjectForm;
