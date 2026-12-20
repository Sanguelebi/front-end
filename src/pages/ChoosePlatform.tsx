import axios from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import ChoosePlatformBanner from '@/components/ChoosePlatformBanner';
import ChooseSubjectButton from '@/components/ChooseSubjectButton';
import ChooseSubjectsWrapper from '@/components/ChooseSubjectsWrapper';
import CourseCard from '@/components/CourseCard';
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
    StudentPriority,
    StudentSubjectAllowance,
    Subject,
    SubjectGroup,
    SubjectType,
} from '@/models/api';

// This will allow you to just convert the numbers coming from the
// API to actual days of the week.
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

function ChoosePlatform() {
    // This data allows us to store all the data from our back-end APis.
    // Specifically, associated with the selected type of the
    // Choosable Subjects, Student Priorities and Student Allowance.
    const { isRegistrationOpen, status, startsAt } =
        useLoaderData() as RegistrationPeriodLoaderData;

    const [selectedType, setSelectedType] = useState<SubjectType>('free');
    const [priorities, setPriorities] = useState<StudentPriority[]>([]);
    const [choosableSubjects, setChoosableSubjects] = useState<ChoosableSubjectResponse[]>([]);
    const [allowance, setAllowance] = useState<StudentSubjectAllowance | null>(null);
    const [selectedLecturer, setSelectedLecturer] = useState<SubjectGroup['Lecturer']>();

    const [addingSlotId, setAddingSlotId] = useState<number | null>(null);
    const [activeSubject, setActiveSubject] = useState<ChoosableSubjectResponse | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // Utilize a useCallback, so that we can keep a copy of this function in memory
    // and not create/call it again, if the SubjectType hasn't changed.
    const loadData = useCallback(async (type: SubjectType) => {
        setIsLoading(true);
        setError(null);

        try {
            const [priorityList, choosableList, allowanceData] = await Promise.all([
                getStudentPriorities(),
                getStudentChoosableSubjects(type),
                getStudentAllowance(),
            ]);

            // Set the data coming from the APi's.
            setPriorities(priorityList);
            setChoosableSubjects(choosableList);
            setAllowance(allowanceData);
        } catch {
            setError('მონაცემების ჩატვირთვა ვერ მოხერხდა.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isRegistrationOpen) return;
        loadData(selectedType);
    }, [isRegistrationOpen, selectedType, loadData]);

    // Filter it by the select button property, which is either
    // 'free' or 'professional'.
    const filteredPriorities = useMemo(
        () => priorities.filter((p) => p.subject_type === selectedType),
        [priorities, selectedType]
    );

    // TODO: Update this to also include the information about the professor.
    const groupLookup = useMemo(() => {
        const map = new Map<
            number,
            {
                subject: Subject;
                group: SubjectGroup;
                lecturer: SubjectGroup['Lecturer'];
            }
        >();

        for (const item of choosableSubjects) {
            for (const group of item.subjectGroups) {
                map.set(group.ID, {
                    subject: item.subjectData,
                    group,
                    lecturer: group.Lecturer,
                });
            }
        }

        return map;
    }, [choosableSubjects]);

    // Store the chosen group IDs in a Set, for it will be faster.
    const chosenGroupIds = useMemo(
        () => new Set<number>(priorities.map((p) => p.subject_group_id)),
        [priorities]
    );

    const slotIds = useMemo(() => {
        const existing = [...new Set(filteredPriorities.map((p) => p.slot_id))].sort(
            (a, b) => a - b
        );

        if (!allowance) return existing;

        const count =
            selectedType === 'free'
                ? allowance.free_subject_allowance
                : allowance.professional_subject_allowance;

        return Array.from({ length: count }, (_, i) => i + 1);
    }, [allowance, selectedType, filteredPriorities]);

    // This could've been a function, but sure, let's not bloat up the code with
    // any unnecessary impractical stuff.
    const slotTitlePrefix = selectedType === 'free' ? 'თავისუფალი არჩევანი' : 'პროფესიული არჩევანი';
    const categoryLabel = selectedType === 'free' ? 'თავისუფალი კრედიტი' : 'პროფესიული არჩევითი';

    // When opening modal, set the Slot ID the user is trying to add stuff to.
    // Set the active subject to null, as the user must choose an a choosable subject.
    const openAddModal = (slotId: number) => {
        setAddingSlotId(slotId);
        setActiveSubject(null);
        setModalError(null);
    };

    const closeModals = () => {
        setAddingSlotId(null);
        setActiveSubject(null);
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
            setPriorities(updated);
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
            setPriorities(updated);
        } catch {
            setError('პრიორიტეტის წაშლა ვერ მოხერხდა.');
        } finally {
            setDeletingId(null);
        }
    };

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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-primary">
                            ჩემი პრიორიტეტების სია — {categoryLabel}
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                            თითოეულ სლოტში შეგიძლიათ აირჩიოთ მაქსიმუმ {MAX_PRIORITIES_PER_SLOT}{' '}
                            პრიორიტეტი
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
                        <Icon icon="mdi:alert-circle-outline" className="size-14 text-red-600/80" />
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
                                    <h3 className="text-xl font-bold text-primary">{slotLabel}</h3>

                                    <ChooseSubjectsWrapper>
                                        {slotItems.map((item, itemIndex) => {
                                            const info = groupLookup.get(item.subject_group_id);
                                            const subjectName =
                                                info?.subject.Name ??
                                                `საგნის ჯგუფი #${item.subject_group_id}`;
                                            const groupNo =
                                                info?.group.GroupNo ?? item.subject_group_id;

                                            return (
                                                <SubjectItem
                                                    key={item.id}
                                                    index={itemIndex + 1}
                                                    subject={subjectName}
                                                    group={groupNo}
                                                    onDelete={() => handleDeletePriority(item.id)}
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
            </div>

            {/* Modal 1: Choosable Subject Cards */}
            <MainModal
                title={`აირჩიე საგანი (${slotTitlePrefix} #${addingSlotId !== null ? slotIds.indexOf(addingSlotId) + 1 : ''})`}
                isOpen={addingSlotId !== null && activeSubject === null}
                onClose={closeModals}
                child={
                    choosableSubjects.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {choosableSubjects.map((item) => {
                                const { subjectData, subjectGroups } = item;
                                return (
                                    <CourseCard
                                        key={subjectData.ID}
                                        title={subjectData.Name}
                                        instructor={`${subjectData.Credit} კრედიტი · ${subjectGroups.length} ჯგუფი`}
                                        category={categoryLabel}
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
                title={activeSubject?.subjectData.Name ?? 'აირჩიე ჯგუფი'}
                isOpen={addingSlotId !== null && activeSubject !== null}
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

                        {activeSubject && activeSubject.subjectGroups.length > 0 ? (
                            activeSubject.subjectGroups.map((group) => {
                                const lecturerName = group.Lecturer
                                    ? `${group.Lecturer.FirstName} ${group.Lecturer.LastName}`
                                    : 'ლექტორი მითითებული არ არის';
                                const dayName = DAY_NAMES[group.Day] ?? `დღე ${group.Day}`;
                                const lectureTypeLabel =
                                    group.LectureType === 'seminar' ? 'სემინარი' : 'ლექცია';
                                const alreadyChosen = chosenGroupIds.has(group.ID);

                                return (
                                    <div
                                        key={group.ID}
                                        className="flex flex-col text-center sm:flex-row sm:items-center justify-between gap-3 bg-[#FDEACC] border-[2.5px] border-[#9c784e] rounded-2xl px-6 py-4 shadow-sm"
                                    >
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-bold text-lg text-[#3a2010]">
                                                ჯგუფი #{group.GroupNo} ({lectureTypeLabel})
                                            </span>
                                            <span className="text-sm text-[#3a2010]/80">
                                                {dayName} · {group.From} - {group.To}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={!group.Lecturer}
                                            onClick={() => setSelectedLecturer(group.Lecturer)}
                                            className="font-bold text-base text-[#3a2010] enabled:underline enabled:cursor-pointer disabled:cursor-default text-center"
                                        >
                                            {lecturerName}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isSubmitting || alreadyChosen}
                                            onClick={() => handleSelectGroup(group.ID)}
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
            {/* 4. Lecturer Modal */}
            <MainModal
                title={
                    selectedLecturer
                        ? `${selectedLecturer.FirstName} ${selectedLecturer.LastName}`
                        : 'ლექტორის ინფორმაცია'
                }
                isOpen={!!selectedLecturer}
                onClose={() => setSelectedLecturer(undefined)}
                child={
                    selectedLecturer && (
                        <div className="flex flex-col items-center gap-4 text-center">
                            {selectedLecturer.PhotoUrl && (
                                <img
                                    src={selectedLecturer.PhotoUrl}
                                    alt={`${selectedLecturer.FirstName} ${selectedLecturer.LastName}`}
                                    className="size-28 rounded-full object-cover"
                                />
                            )}

                            <p className="text-gray-700">
                                {selectedLecturer.Description || 'აღწერა მითითებული არ არის.'}
                            </p>
                        </div>
                    )
                }
            />
        </main>
    );
}

export default ChoosePlatform;
