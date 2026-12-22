import axios from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import ChoosePlatformBanner from '@/components/ChoosePlatformBanner';
import ChooseSubjectButton from '@/components/ChooseSubjectButton';
import ChooseSubjectsWrapper from '@/components/ChooseSubjectsWrapper';
import SubjectCard from '@/components/SubjectCard';
import MainModal from '@/components/MainModal';
import SubjectItem from '@/components/SubjectItem';
import { getStudentChoosableSubjects } from '@/services/subjectService';
import { useLoaderData } from 'react-router-dom';
import RegistrationClosed from '@/components/RegistrationClosed';
import type { RegistrationPeriodLoaderData } from '@/routes/routeLoaders';

import {
    addStudentPriority,
    deleteStudentPriority,
    getStudentAllowance,
    getStudentPriorities,
} from '@/services/priorityService';
import type {
    ChoosableSubjectResponse,
    Lecturer,
    StudentPriority,
    StudentSubjectAllowance,
    Subject,
    SubjectGroup,
    SubjectType,
} from '@/models/api';

const DAY_NAMES: Record<number, string> = {
    1: 'ორშაბათი',
    2: 'სამშაბათი',
    3: 'ოთხშაბათი',
    4: 'ხუთშაბათი',
    5: 'პარასკევი',
    6: 'შაბათი',
    7: 'კვირა',
};

const MAX_PRIORITIES_PER_SLOT = 3;

type RawChoosableItem = ChoosableSubjectResponse & {
    subject_data?: Subject;
    subject_groups?: SubjectGroup[];
};

type LecturerInfo = Lecturer & {
    FirstName?: string;
    LastName?: string;
    Description?: string;
    PhotoUrl?: string | null;
};

function unwrapSubject(item: RawChoosableItem): Subject | undefined {
    return item.subject_data ?? item.subjectData;
}

function unwrapGroups(item: RawChoosableItem): SubjectGroup[] {
    const raw = item.subject_groups ?? item.subjectGroups;
    return Array.isArray(raw) ? raw : [];
}

function getSubjectId(subject: Subject | undefined): number {
    return subject?.id ?? subject?.ID ?? 0;
}

function getSubjectName(subject: Subject | undefined): string {
    return subject?.name ?? subject?.Name ?? '';
}

function getSubjectCredit(subject: Subject | undefined): number {
    return subject?.credit ?? subject?.Credit ?? 0;
}

function getGroupId(group: SubjectGroup): number {
    return group.id ?? (group as unknown as { ID?: number }).ID ?? 0;
}

function getGroupNo(group: SubjectGroup): number {
    return group.group_no ?? (group as unknown as { GroupNo?: number }).GroupNo ?? 0;
}

function getGroupDay(group: SubjectGroup): number {
    return group.day ?? (group as unknown as { Day?: number }).Day ?? 0;
}

function getGroupFrom(group: SubjectGroup): string {
    return group.from ?? (group as unknown as { From?: string }).From ?? '';
}

function getGroupTo(group: SubjectGroup): string {
    return group.to ?? (group as unknown as { To?: string }).To ?? '';
}

function getGroupLectureType(group: SubjectGroup): string {
    return (
        group.lecture_type ??
        (group as unknown as { LectureType?: string }).LectureType ??
        'lecture'
    );
}

function getGroupLecturer(group: SubjectGroup): LecturerInfo | undefined {
    const raw = group.lecturer ?? (group as unknown as { Lecturer?: LecturerInfo }).Lecturer;
    return raw as LecturerInfo | undefined;
}

function getLecturerFirstName(lecturer: LecturerInfo): string {
    return lecturer.first_name ?? lecturer.FirstName ?? '';
}

function getLecturerLastName(lecturer: LecturerInfo): string {
    return lecturer.last_name ?? lecturer.LastName ?? '';
}

function getLecturerDescription(lecturer: LecturerInfo): string {
    return lecturer.description ?? lecturer.Description ?? '';
}

function getLecturerPhotoUrl(lecturer: LecturerInfo): string | null | undefined {
    return lecturer.photo_url ?? lecturer.PhotoUrl;
}

function ChoosePlatform() {
    // This data allows us to store all the data from our back-end APis.
    // Specifically, associated with the selected type of the
    // Choosable Subjects, Student Priorities and Student Allowance.
    const { isRegistrationOpen, status, startsAt } =
        useLoaderData() as RegistrationPeriodLoaderData;

    const [selectedType, setSelectedType] = useState<SubjectType>('free');
    const [priorities, setPriorities] = useState<StudentPriority[]>([]);
    const [choosableSubjects, setChoosableSubjects] = useState<RawChoosableItem[]>([]);
    const [allowance, setAllowance] = useState<StudentSubjectAllowance | null>(null);
    const [selectedLecturer, setSelectedLecturer] = useState<LecturerInfo | undefined>(undefined);

    const [addingSlotId, setAddingSlotId] = useState<number | null>(null);
    const [activeSubject, setActiveSubject] = useState<RawChoosableItem | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const loadData = useCallback(async (type: SubjectType) => {
        setIsLoading(true);
        setError(null);

        try {
            const [priorityRes, choosableRes, allowanceRes] = await Promise.allSettled([
                getStudentPriorities(),
                getStudentChoosableSubjects(type) as Promise<RawChoosableItem[]>,
                getStudentAllowance(),
            ]);

            if (priorityRes.status === 'fulfilled') {
                setPriorities(Array.isArray(priorityRes.value) ? priorityRes.value : []);
            } else {
                console.error('getStudentPriorities failed:', priorityRes.reason);
                setPriorities([]);
            }

            if (choosableRes.status === 'fulfilled') {
                setChoosableSubjects(Array.isArray(choosableRes.value) ? choosableRes.value : []);
            } else {
                console.error('getStudentChoosableSubjects failed:', choosableRes.reason);
                setChoosableSubjects([]);
            }

            if (allowanceRes.status === 'fulfilled') {
                setAllowance(allowanceRes.value ?? null);
            } else {
                console.error('getStudentAllowance failed:', allowanceRes.reason);
                setAllowance(null);
            }

            if (
                priorityRes.status === 'rejected' &&
                choosableRes.status === 'rejected' &&
                allowanceRes.status === 'rejected'
            ) {
                setError('მონაცემების ჩატვირთვა ვერ მოხერხდა.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isRegistrationOpen) {
            setIsLoading(false);
            return;
        }
        loadData(selectedType);
    }, [isRegistrationOpen, selectedType, loadData]);

    const filteredPriorities = useMemo(
        () => priorities.filter((p) => p.subject_type === selectedType),
        [priorities, selectedType]
    );

    const groupLookup = useMemo(() => {
        const map = new Map<
            number,
            {
                subject: Subject | undefined;
                group: SubjectGroup;
                lecturer: LecturerInfo | undefined;
            }
        >();

        for (const item of choosableSubjects) {
            const subj = unwrapSubject(item);
            for (const group of unwrapGroups(item)) {
                const gid = getGroupId(group);
                if (gid) {
                    map.set(gid, {
                        subject: subj,
                        group,
                        lecturer: getGroupLecturer(group),
                    });
                }
            }
        }

        return map;
    }, [choosableSubjects]);

    const chosenGroupIds = useMemo(
        () => new Set<number>(priorities.map((p) => p.subject_group_id)),
        [priorities]
    );

    const chosenSubjectIds = useMemo(() => {
        const ids = new Set<number>();

        for (const groupId of chosenGroupIds) {
            const entry = groupLookup.get(groupId);
            const subjId = getSubjectId(entry?.subject);
            if (subjId) {
                ids.add(subjId);
            }
        }

        return ids;
    }, [chosenGroupIds, groupLookup]);

    const availableChoosableSubjects = useMemo(() => {
        return choosableSubjects.filter((item) => {
            const subj = unwrapSubject(item);
            const subjId = getSubjectId(subj);
            if (subjId && chosenSubjectIds.has(subjId)) {
                return false;
            }

            const groups = unwrapGroups(item);
            const hasChosenGroup = groups.some((g) => chosenGroupIds.has(getGroupId(g)));
            return !hasChosenGroup;
        });
    }, [choosableSubjects, chosenSubjectIds, chosenGroupIds]);

    const slotIds = useMemo(() => {
        const existing = [...new Set(filteredPriorities.map((p) => p.slot_id))].sort(
            (a, b) => a - b
        );

        const count = allowance
            ? selectedType === 'free'
                ? allowance.free_subject_allowance
                : allowance.professional_subject_allowance
            : 0;

        if (count > 0) {
            return Array.from({ length: count }, (_, i) => i + 1);
        }

        return existing.length > 0 ? existing : [1];
    }, [allowance, selectedType, filteredPriorities]);

    const activeGroups = useMemo(
        () => (activeSubject ? unwrapGroups(activeSubject) : []),
        [activeSubject]
    );

    const slotTitlePrefix = selectedType === 'free' ? 'თავისუფალი არჩევანი' : 'პროფესიული არჩევანი';
    const categoryLabel = selectedType === 'free' ? 'თავისუფალი კრედიტი' : 'პროფესიული არჩევითი';

    const openAddModal = (slotId: number) => {
        setAddingSlotId(slotId);
        setActiveSubject(null);
        setModalError(null);
    };

    const closeModals = () => {
        setAddingSlotId(null);
        setActiveSubject(null);
        setSelectedLecturer(undefined);
        setModalError(null);
    };

    const handleSelectGroup = async (groupId: number) => {
        if (addingSlotId === null) return;
        setModalError(null);
        setIsSubmitting(true);

        try {
            await addStudentPriority({
                subject_group_id: groupId,
                slot_id: addingSlotId,
                subject_type: selectedType,
            });
            const updated = await getStudentPriorities();
            setPriorities(Array.isArray(updated) ? updated : []);
            closeModals();
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const apiErr = err.response?.data?.error as string | undefined;
                setModalError(apiErr || 'პრიორიტეტის დამატება ვერ მოხერხდა.');
            } else {
                setModalError('პრიორიტეტის დამატება ვერ მოხერხდა.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeletePriority = async (priorityId: number) => {
        if (deletingId !== null) return;
        setDeletingId(priorityId);
        try {
            await deleteStudentPriority(priorityId);
            const updated = await getStudentPriorities();
            setPriorities(Array.isArray(updated) ? updated : []);
        } catch {
            setError('პრიორიტეტის წაშლა ვერ მოხერხდა.');
        } finally {
            setDeletingId(null);
        }
    };

    const isSubjectPickerOpen =
        Boolean(isRegistrationOpen) && addingSlotId !== null && activeSubject === null;
    const isGroupPickerOpen =
        Boolean(isRegistrationOpen) && addingSlotId !== null && activeSubject !== null;
    const isLecturerModalOpen = Boolean(isRegistrationOpen) && Boolean(selectedLecturer);

    if (!isRegistrationOpen) {
        return (
            <RegistrationClosed
                isRegistrationOpen={isRegistrationOpen}
                status={status}
                startsAt={startsAt}
            />
        );
    }

    return (
        <main className="bg-background min-h-screen pb-16">
            <ChoosePlatformBanner
                selectedType={selectedType}
                onSelectType={(type) => {
                    closeModals();
                    setSelectedType(type);
                }}
            />

            <div className="w-full max-w-[1240px] mx-auto px-4 md:px-8 mt-10 flex flex-col gap-8">
                {!isRegistrationOpen ? (
                    <RegistrationClosed />
                ) : (
                    <>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="text-2xl md:text-3xl font-bold text-primary">
                                    ჩემი პრიორიტეტების სია — {categoryLabel}
                                </h2>
                                <p className="text-sm text-gray-600 mt-1">
                                    თითოეულ სლოტში შეგიძლიათ აირჩიოთ მაქსიმუმ{' '}
                                    {MAX_PRIORITIES_PER_SLOT} პრიორიტეტი
                                </p>
                            </div>
                        </div>

                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center py-16 gap-3 text-primary">
                                <Icon icon="mdi:loading" className="size-12 animate-spin" />
                                <p className="font-medium text-lg">პრიორიტეტები იტვირთება...</p>
                            </div>
                        ) : error ? (
                            <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                                <Icon
                                    icon="mdi:alert-circle-outline"
                                    className="size-14 text-red-600/80"
                                />
                                <p className="text-red-700 font-medium">{error}</p>
                                <button
                                    type="button"
                                    onClick={() => loadData(selectedType)}
                                    className="px-5 py-2 rounded-full bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                                >
                                    თავიდან ცდა
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col justify-center items-center gap-8">
                                {slotIds.map((slotId, index) => {
                                    const slotItems = filteredPriorities
                                        .filter((p) => p.slot_id === slotId)
                                        .sort((a, b) => a.priority - b.priority);
                                    const canAdd = slotItems.length < MAX_PRIORITIES_PER_SLOT;
                                    const slotLabel = `${slotTitlePrefix} #${index + 1}`;

                                    return (
                                        <section
                                            key={slotId}
                                            className="flex w-full flex-col items-center gap-3"
                                        >
                                            <h3 className="text-xl font-bold text-primary">
                                                {slotLabel}
                                            </h3>

                                            <ChooseSubjectsWrapper>
                                                {slotItems.map((item, itemIndex) => {
                                                    const info = groupLookup.get(
                                                        item.subject_group_id
                                                    );
                                                    const subjectName = info
                                                        ? getSubjectName(info.subject)
                                                        : `საგნის ჯგუფი #${item.subject_group_id}`;
                                                    const groupNo = info
                                                        ? getGroupNo(info.group)
                                                        : item.subject_group_id;

                                                    return (
                                                        <SubjectItem
                                                            key={item.id}
                                                            index={itemIndex + 1}
                                                            subject={subjectName}
                                                            group={groupNo}
                                                            onDelete={() =>
                                                                handleDeletePriority(item.id)
                                                            }
                                                        />
                                                    );
                                                })}

                                                <ChooseSubjectButton
                                                    hide={!canAdd}
                                                    onClick={() => openAddModal(slotId)}
                                                />
                                            </ChooseSubjectsWrapper>
                                        </section>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Modal 1: Choosable Subject Cards */}
            <MainModal
                title={`აირჩიე საგანი (${slotTitlePrefix} #${addingSlotId !== null ? slotIds.indexOf(addingSlotId) + 1 : ''})`}
                isOpen={isSubjectPickerOpen}
                onClose={closeModals}
                child={
                    availableChoosableSubjects.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {availableChoosableSubjects.map((item, idx) => {
                                const subj = unwrapSubject(item);
                                const groups = unwrapGroups(item);
                                const subjectId = getSubjectId(subj) || idx;
                                const subjectName = getSubjectName(subj);
                                const credits = getSubjectCredit(subj);

                                return (
                                    <SubjectCard
                                        key={subjectId}
                                        title={subjectName}
                                        credits={credits}
                                        courseName={`${groups.length} ჯგუფი`}
                                        facultyName={categoryLabel}
                                        image="/course.svg"
                                        onClick={() => {
                                            setModalError(null);
                                            setActiveSubject(item);
                                        }}
                                    />
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center gap-4">
                            <Icon icon="akar-icons:clock" className="text-primary size-20" />
                            <p className="text-lg text-primary font-medium">
                                თქვენთვის ასარჩევი საგანი ვერ მოიძებნა...
                            </p>
                        </div>
                    )
                }
            />

            {/* Modal 2: Groups for Selected Subject */}
            <MainModal
                title={
                    activeSubject
                        ? getSubjectName(unwrapSubject(activeSubject)) || 'აირჩიე ჯგუფი'
                        : 'აირჩიე ჯგუფი'
                }
                isOpen={isGroupPickerOpen}
                onClose={closeModals}
                child={
                    <div className="flex flex-col gap-4">
                        <button
                            type="button"
                            onClick={() => {
                                setModalError(null);
                                setActiveSubject(null);
                            }}
                            className="self-start flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer text-sm"
                        >
                            <Icon icon="mdi:arrow-left" className="size-4" />
                            საგნებზე დაბრუნება
                        </button>

                        {modalError && (
                            <div className="bg-red-100 border border-red-400 text-red-800 px-4 py-2.5 rounded-xl text-sm font-medium">
                                {modalError}
                            </div>
                        )}

                        {activeGroups.length > 0 ? (
                            activeGroups.map((group) => {
                                const groupId = getGroupId(group);
                                const groupNo = getGroupNo(group);
                                const day = getGroupDay(group);
                                const from = getGroupFrom(group);
                                const to = getGroupTo(group);
                                const lectureType = getGroupLectureType(group);
                                const lecturer = getGroupLecturer(group);

                                const lecturerName = lecturer
                                    ? `${getLecturerFirstName(lecturer)} ${getLecturerLastName(lecturer)}`.trim()
                                    : 'ლექტორი მითითებული არ არის';
                                const dayName = DAY_NAMES[day] ?? `დღე ${day}`;
                                const lectureTypeLabel =
                                    lectureType === 'seminar' ? 'სემინარი' : 'ლექცია';
                                const alreadyChosen = chosenGroupIds.has(groupId);

                                return (
                                    <div
                                        key={groupId}
                                        className="flex flex-col text-center sm:flex-row sm:items-center justify-between gap-3 bg-[#FDEACC] border-[2.5px] border-[#9c784e] rounded-2xl px-6 py-4 shadow-sm"
                                    >
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-bold text-lg text-[#3a2010]">
                                                ჯგუფი #{groupNo} ({lectureTypeLabel})
                                            </span>
                                            <span className="text-sm text-[#3a2010]/80">
                                                {dayName} · {from} - {to}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={!lecturer}
                                            onClick={() => setSelectedLecturer(lecturer)}
                                            className="font-bold text-base text-[#3a2010] enabled:underline enabled:cursor-pointer disabled:cursor-default text-center"
                                        >
                                            {lecturerName}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isSubmitting || alreadyChosen}
                                            onClick={() => handleSelectGroup(groupId)}
                                            className="bg-primary text-white font-bold px-6 py-2 rounded-full hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all shadow cursor-pointer text-sm shrink-0"
                                        >
                                            {alreadyChosen
                                                ? 'არჩეულია'
                                                : isSubmitting
                                                  ? 'ემატება...'
                                                  : 'აირჩიე'}
                                        </button>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-center text-gray-600 py-4">
                                ამ საგნისთვის ჯგუფები ჯერ არ არის დამატებული.
                            </p>
                        )}
                    </div>
                }
            />

            {/* 3. Lecturer Modal */}
            <MainModal
                title={
                    selectedLecturer
                        ? `${getLecturerFirstName(selectedLecturer)} ${getLecturerLastName(selectedLecturer)}`.trim()
                        : 'ლექტორის ინფორმაცია'
                }
                isOpen={isLecturerModalOpen}
                onClose={() => setSelectedLecturer(undefined)}
                child={
                    selectedLecturer && (
                        <div className="flex flex-col items-center gap-4 text-center">
                            {getLecturerPhotoUrl(selectedLecturer) && (
                                <img
                                    src={getLecturerPhotoUrl(selectedLecturer)!}
                                    alt={`${getLecturerFirstName(selectedLecturer)} ${getLecturerLastName(selectedLecturer)}`.trim()}
                                    className="size-28 rounded-full object-cover"
                                />
                            )}

                            <p className="text-gray-700">
                                {getLecturerDescription(selectedLecturer) ||
                                    'აღწერა მითითებული არ არის.'}
                            </p>
                        </div>
                    )
                }
            />
        </main>
    );
}

export default ChoosePlatform;
