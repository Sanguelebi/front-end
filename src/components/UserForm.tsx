import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Icon } from '@iconify/react';
import MainModal from './MainModal';
import { type UserFormData, userSchema } from '@/validation/UserFormValidation';
import type { Course } from '@/models/api';

interface UserFormProps {
    id?: number;
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: UserFormData) => void | Promise<void>;
    onDelete?: (id: number) => void | Promise<void>;
    initialValues?: Partial<UserFormData>;
    courses: Course[];
    apiError?: string | null;
}

const defaultValues: UserFormData = {
    email: '',
    password: '',
    role: 'student',
    firstName: '',
    lastName: '',
    gender: 'male',
    personalNo: '',
    phoneNumber: '',
    studentStatus: 'active',
    photoUrl: '',
    courseId: null,
    courseIds: [],
};

const fieldClass =
    'h-11 w-full rounded-md border border-black border-2 bg-[#FBF0DF] px-3 text-base text-[#29231d] outline-none placeholder:text-[#8f8578] focus:border-[#a83238] focus:ring-1 focus:ring-[#a83238]';

const labelClass = 'flex min-w-0 flex-col gap-1 text-sm font-medium';

function UserForm({
    id,
    isOpen,
    onClose,
    onSubmit,
    onDelete,
    initialValues,
    courses,
    apiError,
}: UserFormProps) {
    const [imgError, setImgError] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<UserFormData>({
        resolver: zodResolver(userSchema),
        defaultValues,
    });

    const role = watch('role');
    const photoUrl = watch('photoUrl');
    const selectedCourseIds = watch('courseIds') ?? [];

    useEffect(() => {
        if (!isOpen) return;
        setImgError(false);

        reset({
            ...defaultValues,
            ...initialValues,
            // Don’t display a previous password when editing.
            password: '',
        });
    }, [isOpen, initialValues, reset]);

    useEffect(() => {
        setImgError(false);
    }, [photoUrl]);

    useEffect(() => {
        if (role !== 'student') {
            setValue('studentStatus', null, { shouldDirty: true });
        } else if (watch('studentStatus') === null) {
            setValue('studentStatus', 'active', { shouldDirty: true });
        }

        if (role === 'admin') {
            setValue('courseId', null, { shouldDirty: true });
            setValue('courseIds', [], { shouldDirty: true });
        } else if (role === 'coordinator') {
            setValue('courseId', null, { shouldDirty: true });
        } else {
            setValue('courseIds', [], { shouldDirty: true });
        }
    }, [role, setValue, watch]);

    const toggleCoordinatorCourse = (courseId: number) => {
        const exists = selectedCourseIds.includes(courseId);
        const next = exists
            ? selectedCourseIds.filter((c) => c !== courseId)
            : [...selectedCourseIds, courseId];
        setValue('courseIds', next, { shouldDirty: true, shouldValidate: true });
    };

    const submitForm = async (data: UserFormData) => {
        if (!id && data.password.length < 8) {
            return;
        }

        await onSubmit({
            ...data,
            password: id && !data.password ? '' : data.password,
        });
    };

    const handleDelete = async () => {
        if (id !== undefined) {
            await onDelete?.(id);
        }
    };

    const hasValidImage = Boolean(photoUrl && photoUrl.trim().length > 0 && !imgError);

    return (
        <MainModal
            title={id ? 'რედაქტირება' : 'დამატება'}
            isOpen={isOpen}
            onClose={onClose}
            child={
                <form
                    onSubmit={handleSubmit(submitForm)}
                    className="flex mx-auto w-full max-w-lg flex-col gap-4 bg-transparent px-2 pb-4 pt-2 text-[#29231d] sm:px-4"
                >
                    <div className="mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#a83238] bg-[#FBF0DF] overflow-hidden">
                        {hasValidImage ? (
                            <img
                                src={photoUrl}
                                alt="მომხმარებლის ფოტო"
                                onError={() => setImgError(true)}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <Icon icon="mdi:account-circle" className="h-14 w-14 text-[#a83238]" />
                        )}
                    </div>

                    {apiError && (
                        <div className="rounded-lg border border-red-400 bg-red-100 px-3 py-2 text-sm font-medium text-red-800">
                            {apiError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                            სახელი
                            <input
                                {...register('firstName')}
                                placeholder="ჩაწერეთ სახელი"
                                className={fieldClass}
                            />
                            {errors.firstName && (
                                <span className="text-xs text-red-700">
                                    {errors.firstName.message}
                                </span>
                            )}
                        </label>

                        <label className={labelClass}>
                            გვარი
                            <input
                                {...register('lastName')}
                                placeholder="ჩაწერეთ გვარი"
                                className={fieldClass}
                            />
                            {errors.lastName && (
                                <span className="text-xs text-red-700">
                                    {errors.lastName.message}
                                </span>
                            )}
                        </label>
                    </div>

                    <label className={labelClass}>
                        ელფოსტა
                        <input
                            type="email"
                            {...register('email')}
                            placeholder="ჩაწერეთ ელფოსტა"
                            className={fieldClass}
                        />
                        {errors.email && (
                            <span className="text-xs text-red-700">{errors.email.message}</span>
                        )}
                    </label>

                    <label className={labelClass}>
                        პაროლი
                        <input
                            type="password"
                            {...register('password', {
                                validate: (value) =>
                                    id !== undefined ||
                                    value.length >= 8 ||
                                    'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს',
                            })}
                            placeholder={id ? 'ახალი პაროლი (არასავალდებულო)' : 'ჩაწერეთ პაროლი'}
                            autoComplete="new-password"
                            className={fieldClass}
                        />
                        {errors.password && (
                            <span className="text-xs text-red-700">{errors.password.message}</span>
                        )}
                    </label>

                    <label className={labelClass}>
                        ფოტოს URL
                        <input
                            type="url"
                            {...register('photoUrl')}
                            placeholder="https://example.com/photo.jpg"
                            className={fieldClass}
                        />
                        {errors.photoUrl && (
                            <span className="text-xs text-red-700">{errors.photoUrl.message}</span>
                        )}
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                            სქესი
                            <select {...register('gender')} className={fieldClass}>
                                <option value="male">მამრობითი</option>
                                <option value="female">მდედრობითი</option>
                            </select>
                            {errors.gender && (
                                <span className="text-xs text-red-700">
                                    {errors.gender.message}
                                </span>
                            )}
                        </label>

                        <label className={labelClass}>
                            როლი
                            <select {...register('role')} className={fieldClass}>
                                <option value="student">სტუდენტი</option>
                                <option value="coordinator">პროგრამის კოორდინატორი</option>
                                <option value="manager">პროგრამის ხელმძღვანელი</option>
                                <option value="admin">ადმინისტრატორი</option>
                            </select>
                            {errors.role && (
                                <span className="text-xs text-red-700">{errors.role.message}</span>
                            )}
                        </label>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                            პირადი ნომერი
                            <input
                                {...register('personalNo')}
                                placeholder="ჩაწერეთ პირადი ნომერი"
                                className={fieldClass}
                            />
                            {errors.personalNo && (
                                <span className="text-xs text-red-700">
                                    {errors.personalNo.message}
                                </span>
                            )}
                        </label>

                        <label className={labelClass}>
                            ტელეფონის ნომერი
                            <input
                                type="tel"
                                {...register('phoneNumber')}
                                placeholder="ჩაწერეთ ტელეფონის ნომერი"
                                className={fieldClass}
                            />
                            {errors.phoneNumber && (
                                <span className="text-xs text-red-700">
                                    {errors.phoneNumber.message}
                                </span>
                            )}
                        </label>
                    </div>

                    {(role === 'student' || role === 'manager') && (
                        <label className={labelClass}>
                            კურსი / პროგრამა
                            <select
                                {...register('courseId', {
                                    setValueAs: (value: string) => (value ? Number(value) : null),
                                })}
                                className={fieldClass}
                            >
                                <option value="">აირჩიეთ კურსი</option>
                                {courses.map((course) => (
                                    <option key={course.id} value={course.id}>
                                        {course.name}
                                    </option>
                                ))}
                            </select>
                            {errors.courseId && (
                                <span className="text-xs text-red-700">
                                    {errors.courseId.message}
                                </span>
                            )}
                        </label>
                    )}

                    {role === 'coordinator' && (
                        <div className={labelClass}>
                            <span>კურსები (კოორდინატორისთვის)</span>
                            <div className="flex flex-col gap-2 rounded-md border-2 border-black bg-[#FBF0DF] p-3 max-h-36 overflow-y-auto">
                                {courses.map((course) => {
                                    const checked = selectedCourseIds.includes(course.id);
                                    return (
                                        <label
                                            key={course.id}
                                            className="flex items-center gap-2 text-sm cursor-pointer select-none"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleCoordinatorCourse(course.id)}
                                                className="h-4 w-4 accent-[#a83238] cursor-pointer"
                                            />
                                            <span>{course.name}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.courseIds && (
                                <span className="text-xs text-red-700">
                                    {errors.courseIds.message}
                                </span>
                            )}
                        </div>
                    )}

                    {role === 'student' && (
                        <label className={labelClass}>
                            სტუდენტის სტატუსი
                            <select
                                {...register('studentStatus', {
                                    setValueAs: (value: string) => value || null,
                                })}
                                className={fieldClass}
                            >
                                <option value="active">აქტიური</option>
                                <option value="inactive">არააქტიური</option>
                                <option value="academicPause">აკადემიური პაუზა</option>
                            </select>
                            {errors.studentStatus && (
                                <span className="text-xs text-red-700">
                                    {errors.studentStatus.message}
                                </span>
                            )}
                        </label>
                    )}

                    <div className="mt-2 flex justify-center gap-4">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="min-w-28 rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#88282e] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                        >
                            {isSubmitting ? 'იგზავნება...' : id ? 'შენახვა' : 'დამატება'}
                        </button>

                        {id !== undefined && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="min-w-28 rounded-lg bg-red-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 cursor-pointer"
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

export default UserForm;
