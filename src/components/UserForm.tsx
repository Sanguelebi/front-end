import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import MainModal from './MainModal';
import { type UserFormData, userSchema } from '@/validation/UserFormValidation';

interface UserFormProps {
    id?: number;
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: UserFormData) => void | Promise<void>;
    onDelete?: (id: number) => void | Promise<void>;
    initialValues?: Partial<UserFormData>;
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
};

const fieldClass =
    'h-11 w-full rounded-md border border-black border-2 bg-[#FBF0DF] px-3 text-base text-[#29231d] outline-none placeholder:text-[#8f8578] focus:border-[#a83238] focus:ring-1 focus:ring-[#a83238]';

const labelClass = 'flex min-w-0 flex-col gap-1 text-sm font-medium';

function UserForm({ id, isOpen, onClose, onSubmit, onDelete, initialValues }: UserFormProps) {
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

    useEffect(() => {
        if (!isOpen) return;

        reset({
            ...defaultValues,
            ...initialValues,
            // Don’t display a previous password when editing.
            password: '',
        });
    }, [isOpen, initialValues, reset]);

    useEffect(() => {
        if (role !== 'student') {
            setValue('studentStatus', null, { shouldDirty: true });
        } else if (watch('studentStatus') === null) {
            setValue('studentStatus', 'active', { shouldDirty: true });
        }
    }, [role, setValue, watch]);

    const submitForm = async (data: UserFormData) => {
        if (!id && data.password.length < 8) {
            // Password length is checked below in the schema refinement.
            return;
        }

        await onSubmit({
            ...data,
            // Omit an empty password on edits; the API can keep the existing one.
            password: id && !data.password ? '' : data.password,
        });
    };

    const handleDelete = async () => {
        if (id !== undefined) {
            await onDelete?.(id);
        }
    };

    return (
        <MainModal
            title={id ? 'რედაქტირება' : 'დამატება'}
            isOpen={isOpen}
            onClose={onClose}
            child={
                <form
                    onSubmit={handleSubmit(submitForm)}
                    className="flex mx-auto w-125 flex-col gap-4 bg-transparent px-6 pb-6 pt-4 text-[#29231d] sm:px-8"
                >
                    <div className="mx-auto mb-1 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#a83238] bg-transparent text-4xl">
                        👤
                    </div>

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
                        სქესი
                        <select {...register('gender')} className={fieldClass}>
                            <option value="male">მამრობითი</option>
                            <option value="female">მდედრობითი</option>
                        </select>
                        {errors.gender && (
                            <span className="text-xs text-red-700">{errors.gender.message}</span>
                        )}
                    </label>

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

                    <label className={labelClass}>
                        როლი
                        <select {...register('role')} className={fieldClass}>
                            <option value="student">სტუდენტი</option>
                            <option value="admin">ადმინისტრატორი</option>
                            <option value="manager">პროგრამის ხელმძღვანელი</option>
                            <option value="coordinator">პროგრამის კოორდინატორი</option>
                        </select>
                        {errors.role && (
                            <span className="text-xs text-red-700">{errors.role.message}</span>
                        )}
                    </label>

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
                            className="min-w-28 rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#88282e] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Submit
                        </button>

                        {id !== undefined && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="min-w-28 rounded-lg bg-[#a83238] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#88282e]"
                            >
                                Delete
                            </button>
                        )}
                    </div>
                </form>
            }
        />
    );
}

export default UserForm;
