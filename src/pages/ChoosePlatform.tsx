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
import { getRegistrationPeriod } from '@/services/registrationService';
import { useLoaderData } from 'react-router-dom';
import RegistrationClosed from '@/components/RegistrationClosed';
import type { RegistrationPeriodLoaderData } from '@/routes/routeLoaders';
import { store } from '@/store/store';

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

type LecturerInfo = Lecturer & {
    FirstName?: string;
    LastName?: string;
    Description?: string;
    PhotoUrl?: string | null;
};

type RawSubjectInfo = Omit<Subject, 'description' | 'syllabus_pdf_url'> & {
    description?: string | null;
    Description?: string | null;
    syllabus_pdf_url?: string | null;
    SyllabusPdfURL?: string | null;
    syllabusPdfUrl?: string | null;
    SyllabusPdfUrl?: string | null;
};

type RawSubjectGroupSession = {
    id?: number;
    ID?: number;
    subject_group_id?: number;
    SubjectGroupId?: number;
    SubjectGroupID?: number;
    day?: number;
    Day?: number;
    from?: string;
    From?: string;
    to?: string;
    To?: string;
    lecture_type?: string;
    LectureType?: string;
    lecturer?: LecturerInfo;
    Lecturer?: LecturerInfo;
};

type RawSubjectGroup = Omit<SubjectGroup, 'day' | 'from' | 'to' | 'lecture_type' | 'lecturer'> & {
    id?: number;
    ID?: number;
    group_no?: number;
    GroupNo?: number;
    max_student?: number;
    MaxStudent?: number;
    sessions?: RawSubjectGroupSession[];
    Sessions?: RawSubjectGroupSession[];
    subject_group_sessions?: RawSubjectGroupSession[];
    SubjectGroupSessions?: RawSubjectGroupSession[];
};

type RawChoosableItem = Omit<
    ChoosableSubjectResponse,
    'subject_data' | 'subjectData' | 'subject_groups' | 'subjectGroups'
> & {
    subject_data?: RawSubjectInfo;
    subjectData?: RawSubjectInfo;
    subject_groups?: RawSubjectGroup[];
    subjectGroups?: RawSubjectGroup[];
};

function unwrapSubject(item: RawChoosableItem): RawSubjectInfo | undefined {
    return item.subject_data ?? item.subjectData;
}

function unwrapGroups(item: RawChoosableItem): RawSubjectGroup[] {
    const raw = item.subject_groups ?? item.subjectGroups;
    return Array.isArray(raw) ? raw : [];
}

function getSubjectId(subject: RawSubjectInfo | undefined): number {
    return subject?.id ?? subject?.ID ?? 0;
}

function getSubjectName(subject: RawSubjectInfo | undefined): string {
    return subject?.name ?? subject?.Name ?? '';
}

function getSubjectCredit(subject: RawSubjectInfo | undefined): number {
    return subject?.credit ?? subject?.Credit ?? 0;
}

function getSubjectDescription(subject: RawSubjectInfo | undefined): string {
    const raw = subject?.description ?? subject?.Description;
    return typeof raw === 'string' ? raw.trim() : '';
}

function getSubjectSyllabusUrl(subject: RawSubjectInfo | undefined): string | null {
    const raw =
        subject?.syllabus_pdf_url ??
        subject?.SyllabusPdfURL ??
        subject?.syllabusPdfUrl ??
        subject?.SyllabusPdfUrl;
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    return trimmed ? trimmed : null;
}

function getGroupId(group: RawSubjectGroup): number {
    return group.id ?? group.ID ?? 0;
}

function getGroupNo(group: RawSubjectGroup): number {
    return group.group_no ?? group.GroupNo ?? 0;
}

function getGroupMaxStudent(group: RawSubjectGroup): number {
    return group.max_student ?? group.MaxStudent ?? 0;
}

function getSessionDay(session: RawSubjectGroupSession): number {
    return session.day ?? session.Day ?? 0;
}

function getSessionFrom(session: RawSubjectGroupSession): string {
    return session.from ?? session.From ?? '';
}

function getSessionTo(session: RawSubjectGroupSession): string {
    return session.to ?? session.To ?? '';
}

function getSessionLectureType(session: RawSubjectGroupSession): string {
    return session.lecture_type ?? session.LectureType ?? 'lecture';
}

function getSessionLecturer(session: RawSubjectGroupSession): LecturerInfo | undefined {
    return session.lecturer ?? session.Lecturer;
}

function unwrapSessions(group: RawSubjectGroup): RawSubjectGroupSession[] {
    const raw =
        group.sessions ??
        group.Sessions ??
        group.subject_group_sessions ??
        group.SubjectGroupSessions;
    if (!Array.isArray(raw)) return [];

    return [...raw].sort((a, b) => {
        const dayDiff = getSessionDay(a) - getSessionDay(b);
        if (dayDiff !== 0) return dayDiff;
        return getSessionFrom(a).localeCompare(getSessionFrom(b));
    });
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
    const { isRegistrationOpen, status, startsAt } =
        useLoaderData() as RegistrationPeriodLoaderData;

    const [selectedType, setSelectedType] = useState<SubjectType>('free');
    const [priorities, setPriorities] = useState<StudentPriority[]>([]);
    const [choosableSubjects, setChoosableSubjects] = useState<RawChoosableItem[]>([]);
    const [allowance, setAllowance] = useState<StudentSubjectAllowance | null>(null);
    const [selectedLecturer, setSelectedLecturer] = useState<LecturerInfo | undefined>(undefined);

    const [addingSlotId, setAddingSlotId] = useState<number | null>(null);
    const [activeSubject, setActiveSubject] = useState<RawChoosableItem | null>(null);
    const [viewingGroupId, setViewingGroupId] = useState<number | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);
    const [submittingGroupId, setSubmittingGroupId] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const refreshIfRegistrationEnded = useCallback(
        async (err: unknown): Promise<boolean> => {
            if (!isRegistrationOpen || store.getState().user.role !== 'student') {
                return false;
            }
            if (!axios.isAxiosError(err)) return false;

            const apiErr = String(
                (err.response?.data as { error?: unknown } | undefined)?.error ?? ''
            );
            const isClosedMessage =
                /not started|has ended|is closed|not open|not active|not scheduled|no registration/i.test(
                    apiErr
                );

            if (err.response?.status !== 403 && !isClosedMessage) return false;

            try {
                const period = await getRegistrationPeriod();
                if (!period) {
                    window.location.reload();
                    return true;
                }
                if (typeof period === 'object') {
                    const data = period as unknown as Record<string, unknown>;
                    const hasError = typeof data.error === 'string' && data.error.trim().length > 0;
                    if (data.isOpen === false || data.isRegistrationOpen === false || hasError) {
                        window.location.reload();
                        return true;
                    }
                }
                return false;
            } catch (periodErr) {
                if (
                    axios.isAxiosError(periodErr) &&
                    [403, 500, 503].includes(periodErr.response?.status ?? 0)
                ) {
                    window.location.reload();
                    return true;
                }
                return false;
            }
        },
        [isRegistrationOpen]
    );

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
                subject: RawSubjectInfo | undefined;
                group: RawSubjectGroup;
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

    const viewedEntry = viewingGroupId !== null ? groupLookup.get(viewingGroupId) : undefined;
    const isViewingChosenGroup = Boolean(viewedEntry);

    const activeSubjectData = isViewingChosenGroup
        ? viewedEntry?.subject
        : activeSubject
          ? unwrapSubject(activeSubject)
          : undefined;
    const activeSubjectDescription = getSubjectDescription(activeSubjectData);
    const activeSubjectSyllabusUrl = getSubjectSyllabusUrl(activeSubjectData);

    const activeGroups = useMemo(() => {
        if (viewedEntry) return [viewedEntry.group];
        if (!activeSubject) return [];
        return [...unwrapGroups(activeSubject)].sort((a, b) => getGroupNo(a) - getGroupNo(b));
    }, [viewedEntry, activeSubject]);

    const slotTitlePrefix = selectedType === 'free' ? 'თავისუფალი არჩევანი' : 'პროფესიული არჩევანი';
    const categoryLabel = selectedType === 'free' ? 'თავისუფალი კრედიტი' : 'პროფესიული არჩევითი';

    const openAddModal = (slotId: number) => {
        if (!isRegistrationOpen) return;
        setViewingGroupId(null);
        setAddingSlotId(slotId);
        setActiveSubject(null);
        setModalError(null);
    };

    const openPriorityDetails = (groupId: number) => {
        if (!isRegistrationOpen || !groupLookup.has(groupId)) return;
        setAddingSlotId(null);
        setActiveSubject(null);
        setModalError(null);
        setViewingGroupId(groupId);
    };

    const closeModals = () => {
        setAddingSlotId(null);
        setActiveSubject(null);
        setViewingGroupId(null);
        setSelectedLecturer(undefined);
        setModalError(null);
    };

    const handleSelectGroup = async (groupId: number) => {
        if (
            !isRegistrationOpen ||
            isViewingChosenGroup ||
            addingSlotId === null ||
            submittingGroupId !== null
        ) {
            return;
        }
        setModalError(null);
        setSubmittingGroupId(groupId);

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
            if (await refreshIfRegistrationEnded(err)) return;

            if (axios.isAxiosError(err)) {
                const apiErr = err.response?.data?.error as string | undefined;
                setModalError(apiErr || 'პრიორიტეტის დამატება ვერ მოხერხდა.');
            } else {
                setModalError('პრიორიტეტის დამატება ვერ მოხერხდა.');
            }
        } finally {
            setSubmittingGroupId(null);
        }
    };

    const handleDeletePriority = async (priorityId: number) => {
        if (!isRegistrationOpen || deletingId !== null) return;
        setDeletingId(priorityId);
        try {
            await deleteStudentPriority(priorityId);
            const updated = await getStudentPriorities();
            setPriorities(Array.isArray(updated) ? updated : []);
        } catch (err) {
            if (await refreshIfRegistrationEnded(err)) return;
            setError('პრიორიტეტის წაშლა ვერ მოხერხდა.');
        } finally {
            setDeletingId(null);
        }
    };

    const isSubjectPickerOpen =
        Boolean(isRegistrationOpen) && addingSlotId !== null && activeSubject === null;
    const isGroupPickerOpen =
        Boolean(isRegistrationOpen) &&
        ((addingSlotId !== null && activeSubject !== null) || isViewingChosenGroup);
    const isLecturerModalOpen = Boolean(isRegistrationOpen) && Boolean(selectedLecturer);

    return (
        <main className="bg-background min-h-screen pb-16">
            <ChoosePlatformBanner
                selectedType={selectedType}
                onSelectType={(type) => {
                    if (!isRegistrationOpen) return;
                    closeModals();
                    setSelectedType(type);
                }}
            />

            <div className="w-full max-w-[1240px] mx-auto px-4 md:px-8 mt-10 flex flex-col gap-8">
                {!isRegistrationOpen ? (
                    <RegistrationClosed
                        isRegistrationOpen={isRegistrationOpen}
                        status={status}
                        startsAt={startsAt}
                    />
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
                                                            onSelect={
                                                                info
                                                                    ? () =>
                                                                          openPriorityDetails(
                                                                              item.subject_group_id
                                                                          )
                                                                    : undefined
                                                            }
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

            {isRegistrationOpen && (
                <>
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
                                    <Icon
                                        icon="akar-icons:clock"
                                        className="text-primary size-20"
                                    />
                                    <p className="text-lg text-primary font-medium">
                                        თქვენთვის ასარჩევი საგანი ვერ მოიძებნა...
                                    </p>
                                </div>
                            )
                        }
                    />

                    {/* Modal 2: Groups & Sessions (All Groups when picking, Chosen Group only when viewing) */}
                    <MainModal
                        title={
                            activeSubjectData
                                ? getSubjectName(activeSubjectData) || 'აირჩიე ჯგუფი'
                                : 'აირჩიე ჯგუფი'
                        }
                        isOpen={isGroupPickerOpen}
                        onClose={closeModals}
                        child={
                            <div className="flex flex-col gap-3.5">
                                {/* Back Link (hidden in view mode), Syllabus Pill & Description */}
                                <div className="flex flex-col gap-2.5 border-b border-dashed border-[#9c784e]/40 pb-3.5">
                                    <div
                                        className={`flex flex-wrap items-center gap-2 ${
                                            isViewingChosenGroup ? 'justify-end' : 'justify-between'
                                        }`}
                                    >
                                        {!isViewingChosenGroup && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setModalError(null);
                                                    setActiveSubject(null);
                                                }}
                                                className="flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer text-sm shrink-0"
                                            >
                                                <Icon icon="mdi:arrow-left" className="size-4" />
                                                საგნებზე დაბრუნება
                                            </button>
                                        )}

                                        {activeSubjectSyllabusUrl ? (
                                            <a
                                                href={activeSubjectSyllabusUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors shrink-0"
                                            >
                                                <Icon
                                                    icon="mdi:file-pdf-box"
                                                    className="size-4 shrink-0"
                                                />
                                                სილაბუსის ნახვა
                                            </a>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#9c784e]/50 bg-[#FDEACC]/70 px-3.5 py-1 text-xs font-medium leading-snug text-[#3a2010]/70 w-fit">
                                                <Icon
                                                    icon="mdi:file-remove-outline"
                                                    className="size-3.5 shrink-0"
                                                />
                                                სილაბუსი ხელმისაწვდომი არ არის
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-sm leading-relaxed whitespace-pre-line text-[#3a2010]/85">
                                        {activeSubjectDescription ||
                                            'ამ სასწავლო კურსის დეტალური აღწერა ჯერ არ არის დამატებული.'}
                                    </p>
                                </div>

                                {modalError && !isViewingChosenGroup && (
                                    <div className="bg-red-100 border border-red-400 text-red-800 px-4 py-2.5 rounded-xl text-sm font-medium">
                                        {modalError}
                                    </div>
                                )}

                                {activeGroups.length > 0 ? (
                                    activeGroups.map((group) => {
                                        const groupId = getGroupId(group);
                                        const groupNo = getGroupNo(group);
                                        const maxStudent = getGroupMaxStudent(group);
                                        const sessions = unwrapSessions(group);
                                        const alreadyChosen =
                                            chosenGroupIds.has(groupId) || isViewingChosenGroup;
                                        const isThisSubmitting = submittingGroupId === groupId;

                                        return (
                                            <div
                                                key={groupId}
                                                className="flex flex-col gap-3 bg-[#FDEACC] border-[2.5px] border-[#9c784e] rounded-2xl px-5 py-4 shadow-sm"
                                            >
                                                {/* Group Header */}
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-center sm:text-left">
                                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                                        <span className="font-bold text-lg text-[#3a2010]">
                                                            ჯგუფი #{groupNo}
                                                        </span>
                                                        {maxStudent > 0 && (
                                                            <span className="text-xs font-medium text-[#3a2010]/75">
                                                                მაქს. {maxStudent} სტუდენტი
                                                            </span>
                                                        )}
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            submittingGroupId !== null ||
                                                            alreadyChosen
                                                        }
                                                        onClick={() => handleSelectGroup(groupId)}
                                                        className={`bg-primary text-white font-bold px-6 py-2 rounded-full transition-transform shadow text-sm shrink-0 enabled:hover:opacity-90 enabled:active:scale-95 enabled:cursor-pointer disabled:cursor-not-allowed ${
                                                            alreadyChosen || isThisSubmitting
                                                                ? 'opacity-50'
                                                                : ''
                                                        }`}
                                                    >
                                                        {alreadyChosen
                                                            ? 'არჩეულია'
                                                            : isThisSubmitting
                                                              ? 'ემატება...'
                                                              : 'აირჩიე'}
                                                    </button>
                                                </div>

                                                {/* Sessions List */}
                                                <div className="border-t border-dashed border-[#9c784e]/40 pt-3 flex flex-col gap-2">
                                                    {sessions.length > 0 ? (
                                                        sessions.map((session, sIdx) => {
                                                            const day = getSessionDay(session);
                                                            const from = getSessionFrom(session);
                                                            const to = getSessionTo(session);
                                                            const lectureType =
                                                                getSessionLectureType(
                                                                    session
                                                                ).toLowerCase();
                                                            const lecturer =
                                                                getSessionLecturer(session);
                                                            const lecturerName = lecturer
                                                                ? `${getLecturerFirstName(lecturer)} ${getLecturerLastName(lecturer)}`.trim()
                                                                : 'ლექტორი მითითებული არ არის';
                                                            const dayName =
                                                                DAY_NAMES[day] ?? `დღე ${day}`;
                                                            const lectureTypeLabel =
                                                                lectureType === 'seminar'
                                                                    ? 'სემინარი'
                                                                    : 'ლექცია';
                                                            const sessionKey =
                                                                session.id ??
                                                                session.ID ??
                                                                `${groupId}-${sIdx}`;

                                                            return (
                                                                <div
                                                                    key={sessionKey}
                                                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 rounded-xl bg-white/50 px-3.5 py-2 text-center sm:text-left"
                                                                >
                                                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                                                                        <span className="inline-block self-center sm:self-auto rounded-full bg-[#9c784e]/15 px-2.5 py-0.5 text-xs font-semibold text-[#3a2010]">
                                                                            {lectureTypeLabel}
                                                                        </span>
                                                                        <span className="text-sm text-[#3a2010]/85">
                                                                            {dayName} · {from} -{' '}
                                                                            {to}
                                                                        </span>
                                                                    </div>

                                                                    <button
                                                                        type="button"
                                                                        disabled={!lecturer}
                                                                        onClick={() =>
                                                                            setSelectedLecturer(
                                                                                lecturer
                                                                            )
                                                                        }
                                                                        className="font-semibold text-sm text-[#3a2010] enabled:underline enabled:cursor-pointer disabled:cursor-default text-center sm:text-right"
                                                                    >
                                                                        {lecturerName}
                                                                    </button>
                                                                </div>
                                                            );
                                                        })
                                                    ) : (
                                                        <p className="text-center text-sm text-[#3a2010]/70 py-1">
                                                            ამ ჯგუფის განრიგი ჯერ არ არის
                                                            დამატებული.
                                                        </p>
                                                    )}
                                                </div>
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
                </>
            )}
        </main>
    );
}

export default ChoosePlatform;
