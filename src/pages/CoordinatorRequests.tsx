import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Icon } from '@iconify/react';
import {
    getCoordinatorStudentPriorities,
    toggleConfirmSubject,
} from '@/services/coordinatorService';
import type { StudentPriority } from '@/models/api';

type TabType = 'confirmed' | 'unconfirmed';

// Optional nested/capacity fields in case the API returns joined subject/group details
type EnrichedStudentPriority = StudentPriority & {
    subject_name?: string;
    subject_code?: string;
    lecturer_name?: string;
    day_of_week?: string;
    start_time?: string;
    end_time?: string;
    enrolled_count?: number;
    capacity?: number;
    max_students?: number;
    subject?: {
        name?: string;
        code?: string;
    };
    subject_group?: {
        lecturer_name?: string;
        day_of_week?: string;
        start_time?: string;
        end_time?: string;
        enrolled_count?: number;
        current_count?: number;
        capacity?: number;
        max_students?: number;
        subject?: {
            name?: string;
            code?: string;
        };
    };
};

interface SlotGroup {
    key: string;
    slotId: number;
    subjectType: StudentPriority['subject_type'];
    items: EnrichedStudentPriority[];
}

interface StudentGroup {
    studentId: number;
    studentName?: string;
    professionalSlots: SlotGroup[];
    freeSlots: SlotGroup[];
    allSlotsConfirmed: boolean;
    totalCount: number;
}

function CoordinatorRequests() {
    const [priorities, setPriorities] = useState<EnrichedStudentPriority[]>([]);
    const [activeTab, setActiveTab] = useState<TabType>('unconfirmed');
    // Track students whose readiness state changed in this session so they don't vanish mid-interaction
    const [sessionMovedStudentIds, setSessionMovedStudentIds] = useState<Set<number>>(
        () => new Set()
    );
    const [openStudentId, setOpenStudentId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);

    const loadPriorities = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await getCoordinatorStudentPriorities();
            setPriorities(data as EnrichedStudentPriority[]);
            setSessionMovedStudentIds(new Set());
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const apiErr = err.response?.data?.error as string | undefined;
                setError(apiErr || 'სტუდენტების არჩევანის ჩატვირთვა ვერ მოხერხდა.');
            } else {
                setError('სტუდენტების არჩევანის ჩატვირთვა ვერ მოხერხდა.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPriorities();
    }, [loadPriorities]);

    const handleTabChange = (nextTab: TabType) => {
        if (nextTab === activeTab) return;
        setActiveTab(nextTab);
        setSessionMovedStudentIds(new Set());
        setOpenStudentId(null);
    };

    const isStudentReady = (items: EnrichedStudentPriority[]): boolean => {
        const byCompositeSlot = new Map<string, EnrichedStudentPriority[]>();
        for (const item of items) {
            const key = `${item.subject_type}-${item.slot_id}`;
            const list = byCompositeSlot.get(key) ?? [];
            list.push(item);
            byCompositeSlot.set(key, list);
        }

        const slots = Array.from(byCompositeSlot.values());
        if (slots.length === 0) return false;

        // Every slot (across both professional and free sections) must have >= 1 confirmed item
        return slots.every((slotItems) => slotItems.some((item) => Boolean(item.confirm)));
    };

    const handleToggleConfirm = async (studentId: number, priorityId: number) => {
        setTogglingId(priorityId);
        setActionError(null);

        const prevItems = priorities.filter((p) => p.student_id === studentId);
        const wasReady = isStudentReady(prevItems);

        try {
            await toggleConfirmSubject(priorityId);
            const updated = (await getCoordinatorStudentPriorities()) as EnrichedStudentPriority[];
            setPriorities(updated);

            const nextItems = updated.filter((p) => p.student_id === studentId);
            const isNowReady = isStudentReady(nextItems);

            // Only mark student as moved when crossing the "all sections have >= 1 confirmed" threshold
            if (wasReady !== isNowReady) {
                setSessionMovedStudentIds((prev) => {
                    const next = new Set(prev);
                    next.add(studentId);
                    return next;
                });
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const apiErr = err.response?.data?.error as string | undefined;
                setActionError(apiErr || 'სტატუსის შეცვლა ვერ მოხერხდა.');
            } else {
                setActionError('სტატუსის შეცვლა ვერ მოხერხდა.');
            }
        } finally {
            setTogglingId(null);
        }
    };

    const toggleStudentAccordion = (studentId: number) => {
        setOpenStudentId((prev) => (prev === studentId ? null : studentId));
    };

    const studentGroups: StudentGroup[] = useMemo(() => {
        const byStudent = new Map<number, EnrichedStudentPriority[]>();
        for (const item of priorities) {
            const list = byStudent.get(item.student_id) ?? [];
            list.push(item);
            byStudent.set(item.student_id, list);
        }

        const allGroups: StudentGroup[] = [];

        for (const [studentId, items] of byStudent.entries()) {
            const byCompositeSlot = new Map<string, SlotGroup>();

            for (const item of items) {
                const compositeKey = `${item.subject_type}-${item.slot_id}`;
                const existing = byCompositeSlot.get(compositeKey);
                if (existing) {
                    existing.items.push(item);
                } else {
                    byCompositeSlot.set(compositeKey, {
                        key: compositeKey,
                        slotId: item.slot_id,
                        subjectType: item.subject_type,
                        items: [item],
                    });
                }
            }

            const allSlots = Array.from(byCompositeSlot.values())
                .sort((a, b) => a.slotId - b.slotId)
                .map((slot) => ({
                    ...slot,
                    items: [...slot.items].sort((a, b) => a.priority - b.priority),
                }));

            const professionalSlots = allSlots.filter((s) => s.subjectType !== 'free');
            const freeSlots = allSlots.filter((s) => s.subjectType === 'free');

            // Every slot in every section has at least one confirmed subject
            const allSlotsConfirmed =
                allSlots.length > 0 &&
                allSlots.every((slot) => slot.items.some((item) => Boolean(item.confirm)));

            allGroups.push({
                studentId,
                professionalSlots,
                freeSlots,
                allSlotsConfirmed,
                totalCount: items.length,
            });
        }

        const wantConfirmed = activeTab === 'confirmed';

        return allGroups
            .filter(
                (student) =>
                    student.allSlotsConfirmed === wantConfirmed ||
                    sessionMovedStudentIds.has(student.studentId)
            )
            .sort((a, b) => a.studentId - b.studentId);
    }, [priorities, activeTab, sessionMovedStudentIds]);

    const getCapacityText = (item: EnrichedStudentPriority): string | null => {
        const current =
            item.enrolled_count ??
            item.subject_group?.enrolled_count ??
            item.subject_group?.current_count;
        const max =
            item.capacity ??
            item.max_students ??
            item.subject_group?.capacity ??
            item.subject_group?.max_students;

        if (typeof current === 'number' && typeof max === 'number') {
            return `${current}/${max}`;
        }
        return null;
    };

    const renderSlotBlock = (
        studentId: number,
        slot: SlotGroup,
        slotIdx: number,
        labelPrefix: string
    ) => (
        <div key={slot.key} className="mb-1">
            <div className="flex items-center justify-between px-1">
                <h4 className="text-background font-bold text-xl md:text-2xl mb-3">
                    {slotIdx + 1}. {labelPrefix}
                </h4>
            </div>

            <div className="flex flex-col gap-2.5">
                {slot.items.map((item) => {
                    const isBusy = togglingId === item.id;
                    const isConfirmed = Boolean(item.confirm);
                    const subjectTitle =
                        item.subject_name ||
                        item.subject?.name ||
                        item.subject_group?.subject?.name ||
                        'კრიპტოგრაფია';
                    const capacityText = getCapacityText(item);

                    return (
                        <div
                            key={item.id}
                            className="rounded-full shadow-[4px_4px_0px_0px_#751f20]"
                        >
                            <div className="border-2 border-solid border-[#9c784e] bg-background rounded-full px-5 md:px-6 py-2.5 flex items-center justify-between gap-4 text-primary shadow-sm">
                                {/* Left: Subject Name */}
                                <div className="min-w-0">
                                    <h4 className="font-semibold text-base md:text-lg truncate">
                                        {subjectTitle}
                                    </h4>
                                </div>

                                {/* Right: Group, Optional Capacity, Checkmark Box or Confirm Pill */}
                                <div className="flex items-center gap-4 md:gap-6 shrink-0">
                                    <span className="font-medium text-base md:text-lg">
                                        ჯგუფი {item.subject_group_id}
                                    </span>

                                    {capacityText && (
                                        <span className="font-medium text-base md:text-lg tabular-nums">
                                            {capacityText}
                                        </span>
                                    )}

                                    {isConfirmed ? (
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            aria-label="დადასტურებულია (გაუქმება)"
                                            title="გაუქმება"
                                            onClick={() => handleToggleConfirm(studentId, item.id)}
                                            className="w-12 h-8 md:w-14 md:h-9 rounded-md border-2 border-primary flex items-center justify-center text-primary hover:bg-primary/10 disabled:opacity-50 transition cursor-pointer"
                                        >
                                            {isBusy ? (
                                                <Icon
                                                    icon="mdi:loading"
                                                    className="size-4 animate-spin"
                                                />
                                            ) : (
                                                <Icon
                                                    icon="mdi:check"
                                                    className="size-5 stroke-[2.5]"
                                                />
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleToggleConfirm(studentId, item.id)}
                                            className="border-2 border-primary text-primary rounded-full px-5 md:px-6 py-1 text-sm md:text-base font-semibold hover:bg-primary hover:text-background disabled:opacity-50 transition cursor-pointer"
                                        >
                                            {isBusy ? '...' : 'დადასტურება'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    return (
        <main className="min-h-screen bg-background py-10 px-4 md:px-8">
            <div className="w-full max-w-[900px] mx-auto flex flex-col items-center gap-8">
                {/* Two Pill Tabs: დადასტურებული / დაუდასტურებელი */}
                <div className="flex flex-wrap items-center justify-center gap-6">
                    <button
                        type="button"
                        onClick={() => handleTabChange('confirmed')}
                        className={`px-8 py-2.5 rounded-full font-bold text-base transition cursor-pointer ${
                            activeTab === 'confirmed'
                                ? 'bg-primary text-background shadow-md'
                                : 'bg-transparent border-2 border-primary text-primary hover:bg-primary/10'
                        }`}
                    >
                        დადასტურებული
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('unconfirmed')}
                        className={`px-8 py-2.5 rounded-full font-bold text-base transition cursor-pointer ${
                            activeTab === 'unconfirmed'
                                ? 'bg-primary text-background shadow-md'
                                : 'bg-transparent border-2 border-primary text-primary hover:bg-primary/10'
                        }`}
                    >
                        დაუდასტურებელი
                    </button>
                </div>

                {actionError && (
                    <div className="w-full bg-red-100 border border-red-400 text-red-800 px-4 py-3 rounded-2xl text-sm font-medium flex items-center justify-between">
                        <span>{actionError}</span>
                        <button
                            type="button"
                            onClick={() => setActionError(null)}
                            className="hover:opacity-70 cursor-pointer"
                        >
                            <Icon icon="mdi:close" className="size-4" />
                        </button>
                    </div>
                )}

                {/* Main Primary Container */}
                <div className="w-full bg-primary border-4 border-red-900 rounded-3xl p-5 md:p-8 shadow-xl flex flex-col gap-4">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-14 gap-3 text-background">
                            <Icon icon="mdi:loading" className="size-10 animate-spin" />
                            <p className="font-medium">მონაცემები იტვირთება...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center gap-3 text-background">
                            <Icon icon="mdi:alert-circle-outline" className="size-12" />
                            <p className="font-medium">{error}</p>
                            <button
                                type="button"
                                onClick={loadPriorities}
                                className="px-5 py-2 rounded-full bg-background text-primary text-sm font-bold hover:opacity-90 cursor-pointer"
                            >
                                თავიდან ცდა
                            </button>
                        </div>
                    ) : studentGroups.length === 0 ? (
                        <div className="py-12 text-center text-background/90 font-medium">
                            {activeTab === 'confirmed'
                                ? 'დადასტურებული მოთხოვნები ჯერ არ არის.'
                                : 'დაუდასტურებელი მოთხოვნები არ არის.'}
                        </div>
                    ) : (
                        studentGroups.map((student) => {
                            const isExpanded = openStudentId === student.studentId;
                            const showConfirmedBadge =
                                activeTab === 'confirmed' || student.allSlotsConfirmed;

                            return (
                                <div key={student.studentId} className="flex flex-col">
                                    {/* Student Accordion Header Pill */}
                                    <div className="rounded-full shadow-[4px_4px_0px_0px_#751f20]">
                                        <button
                                            type="button"
                                            aria-expanded={isExpanded}
                                            onClick={() =>
                                                toggleStudentAccordion(student.studentId)
                                            }
                                            className="border-3 border-solid border-[#9c784e] w-full bg-background rounded-full px-6 py-3 flex items-center justify-between gap-4 text-primary font-bold shadow-sm hover:opacity-95 transition cursor-pointer z-10"
                                        >
                                            <span className="text-lg md:text-lg">
                                                სტუდენტი #{student.studentId}
                                            </span>

                                            <div className="flex items-center gap-3">
                                                <span className="text-lg md:text-xl font-bold text-primary">
                                                    {showConfirmedBadge
                                                        ? 'დადასტურებული'
                                                        : 'დაუდასტურებელი'}
                                                </span>
                                                <Icon
                                                    icon={isExpanded ? 'mdi:play' : 'mdi:menu-down'}
                                                    className="size-6 text-primary transition-transform"
                                                />
                                            </div>
                                        </button>
                                    </div>

                                    {/* Expanded Student Slots */}
                                    {isExpanded && (
                                        <div className="border-2 border-t-0 border-background rounded-b-3xl mx-2 px-4 pt-7 pb-5 md:px-6 -mt-3 flex flex-col gap-3">
                                            {student.professionalSlots.length > 0 && (
                                                <section className="flex flex-col gap-3">
                                                    <div className="flex flex-col gap-3">
                                                        {student.professionalSlots.map(
                                                            (slot, idx) =>
                                                                renderSlotBlock(
                                                                    student.studentId,
                                                                    slot,
                                                                    idx,
                                                                    'პროფესიული საგანი'
                                                                )
                                                        )}
                                                    </div>
                                                </section>
                                            )}

                                            {student.freeSlots.length > 0 && (
                                                <section className="flex flex-col gap-3">
                                                    <div className="flex flex-col gap-3">
                                                        {student.freeSlots.map((slot, idx) =>
                                                            renderSlotBlock(
                                                                student.studentId,
                                                                slot,
                                                                idx,
                                                                'თავისუფალი საგანი'
                                                            )
                                                        )}
                                                    </div>
                                                </section>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </main>
    );
}

export default CoordinatorRequests;
