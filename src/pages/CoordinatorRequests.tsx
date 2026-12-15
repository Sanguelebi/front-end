import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Icon } from '@iconify/react';
import {
    getCoordinatorStudentPriorities,
    toggleConfirmSubject,
} from '@/services/coordinatorService';
import type { StudentPriority } from '@/models/api';

type TabType = 'confirmed' | 'unconfirmed';

const DAY_NAMES: Record<number, string> = {
    1: 'ორშაბათი',
    2: 'სამშაბათი',
    3: 'ოთხშაბათი',
    4: 'ხუთშაბათი',
    5: 'პარასკევი',
    6: 'შაბათი',
    7: 'კვირა',
};

function getPriorityLabel(priority: number): string {
    switch (priority) {
        case 1:
            return 'ძირითადი';
        case 2:
            return 'სარეზერვო #1';
        case 3:
            return 'სარეზერვო #2';
        default:
            return `პრიორიტეტი #${priority}`;
    }
}

interface SlotGroup {
    key: string;
    slotId: number;
    subjectType: StudentPriority['subject_type'];
    items: StudentPriority[];
    hasConfirmed: boolean;
}

interface StudentGroup {
    studentId: number;
    studentName: string;
    professionalSlots: SlotGroup[];
    freeSlots: SlotGroup[];
    allSlotsConfirmed: boolean;
    totalCount: number;
}

function buildStudentGroupsForItems(items: StudentPriority[]): StudentGroup[] {
    const byStudent = new Map<number, StudentPriority[]>();
    for (const item of items) {
        const list = byStudent.get(item.student_id) ?? [];
        list.push(item);
        byStudent.set(item.student_id, list);
    }

    const result: StudentGroup[] = [];

    for (const [studentId, studentItems] of byStudent.entries()) {
        const firstStudent = studentItems[0]?.student;
        const studentName =
            firstStudent && (firstStudent.first_name || firstStudent.last_name)
                ? `${firstStudent.first_name} ${firstStudent.last_name}`.trim()
                : `სტუდენტი #${studentId}`;

        // Group by BOTH subject_type and slot_id so free slot #1 and professional slot #1 never collide
        const byCompositeSlot = new Map<string, SlotGroup>();

        for (const item of studentItems) {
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
                    hasConfirmed: false,
                });
            }
        }

        const allSlots = Array.from(byCompositeSlot.values())
            .sort((a, b) => a.slotId - b.slotId)
            .map((slot) => {
                const sortedItems = [...slot.items].sort((a, b) => a.priority - b.priority);
                return {
                    ...slot,
                    items: sortedItems,
                    hasConfirmed: sortedItems.some((it) => Boolean(it.confirm)),
                };
            });

        const professionalSlots = allSlots.filter((s) => s.subjectType !== 'free');
        const freeSlots = allSlots.filter((s) => s.subjectType === 'free');
        const allSlotsConfirmed =
            allSlots.length > 0 && allSlots.every((slot) => slot.hasConfirmed);

        result.push({
            studentId,
            studentName,
            professionalSlots,
            freeSlots,
            allSlotsConfirmed,
            totalCount: studentItems.length,
        });
    }

    return result.sort((a, b) => a.studentId - b.studentId);
}

function CoordinatorRequests() {
    const [priorities, setPriorities] = useState<StudentPriority[]>([]);
    const [activeTab, setActiveTab] = useState<TabType>('unconfirmed');
    const [sessionStudentIds, setSessionStudentIds] = useState<Set<number> | null>(null);
    const [openStudentId, setOpenStudentId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);

    const hasInitializedSnapshot = useRef(false);

    const computeSnapshotForTab = useCallback(
        (source: StudentPriority[], tab: TabType): Set<number> => {
            const groups = buildStudentGroupsForItems(source);
            const wantConfirmed = tab === 'confirmed';
            return new Set<number>(
                groups.filter((g) => g.allSlotsConfirmed === wantConfirmed).map((g) => g.studentId)
            );
        },
        []
    );

    const loadPriorities = useCallback(
        async (resetSnapshot = false) => {
            setIsLoading(true);
            setError(null);
            try {
                const data = await getCoordinatorStudentPriorities();
                setPriorities(data);
                if (!hasInitializedSnapshot.current || resetSnapshot) {
                    hasInitializedSnapshot.current = true;
                    setSessionStudentIds(computeSnapshotForTab(data, activeTab));
                }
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
        },
        [activeTab, computeSnapshotForTab]
    );

    useEffect(() => {
        loadPriorities(true);
    }, [loadPriorities]);

    const handleTabChange = (nextTab: TabType) => {
        if (nextTab === activeTab) return;
        setActiveTab(nextTab);
        setOpenStudentId(null);
        setSessionStudentIds(computeSnapshotForTab(priorities, nextTab));
    };

    const handleToggleConfirm = async (priorityId: number) => {
        setTogglingId(priorityId);
        setActionError(null);
        try {
            await toggleConfirmSubject(priorityId);
            const updated = await getCoordinatorStudentPriorities();
            setPriorities(updated);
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
        const allGroups = buildStudentGroupsForItems(priorities);
        if (!sessionStudentIds) {
            const wantConfirmed = activeTab === 'confirmed';
            return allGroups.filter((g) => g.allSlotsConfirmed === wantConfirmed);
        }
        return allGroups.filter((g) => sessionStudentIds.has(g.studentId));
    }, [priorities, activeTab, sessionStudentIds]);

    const renderSlotBlock = (slot: SlotGroup, slotIdx: number, labelPrefix: string) => (
        <div
            key={slot.key}
            className="rounded-2xl border-2 border-background/45 bg-black/10 p-4 md:p-5 flex flex-col gap-3.5"
        >
            <div className="flex items-center justify-between px-1">
                <h4 className="text-background font-bold text-xl md:text-2xl tracking-tight">
                    {slotIdx + 1}. {labelPrefix}
                </h4>
            </div>

            <div className="flex flex-col gap-3">
                {slot.items.map((item) => {
                    const isBusy = togglingId === item.id;
                    const isConfirmed = Boolean(item.confirm);
                    const group = item.subject_group;
                    const subjectTitle =
                        group?.subject?.name ||
                        group?.subject?.Name ||
                        `საგანი (ჯგუფი #${item.subject_group_id})`;
                    const lecturerObj = group?.lecturer ?? group?.Lecturer;
                    const lecturer = lecturerObj
                        ? `${lecturerObj.first_name ?? lecturerObj.FirstName ?? ''} ${lecturerObj.last_name ?? lecturerObj.LastName ?? ''}`.trim()
                        : null;
                    const dayNum = group?.day ?? group?.Day;
                    const day = dayNum ? (DAY_NAMES[dayNum] ?? `დღე ${dayNum}`) : null;
                    const fromTime = group?.from ?? group?.From;
                    const toTime = group?.to ?? group?.To;
                    const timeRange = fromTime && toTime ? `${fromTime} - ${toTime}` : null;
                    const groupNo = group?.group_no ?? group?.GroupNo ?? item.subject_group_id;
                    const maxStudent = group?.max_student ?? group?.MaxStudent;
                    const credit = group?.subject?.credit ?? group?.subject?.Credit;

                    return (
                        <div key={item.id} className="rounded-2xl shadow-[4px_4px_0px_0px_#751f20]">
                            <div className="border-3 border-solid border-[#9c784e] bg-background rounded-2xl px-5 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-primary shadow-sm">
                                {/* Left: Priority Badge + Subject / Lecturer / Schedule */}
                                <div className="flex flex-col gap-1.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="bg-primary text-background text-xs font-bold px-3 py-1 rounded-lg shrink-0">
                                            {getPriorityLabel(item.priority)}
                                        </span>

                                        <h4 className="font-bold text-base md:text-lg leading-snug">
                                            {subjectTitle}
                                            {credit ? ` (${credit} კრ.)` : ''}
                                        </h4>
                                    </div>

                                    {(lecturer || day || timeRange) && (
                                        <p className="text-xs md:text-sm text-primary/80 font-medium pl-0.5">
                                            {[lecturer, day, timeRange].filter(Boolean).join(' • ')}
                                        </p>
                                    )}
                                </div>

                                {/* Right: Group, Capacity, Action Button */}
                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-primary/15">
                                    <span className="font-bold text-sm text-primary/90">
                                        ჯგუფი {groupNo}
                                        {maxStudent !== undefined ? ` • მაქს. ${maxStudent}` : ''}
                                    </span>

                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleToggleConfirm(item.id)}
                                        aria-label={isConfirmed ? 'დადასტურებულია' : 'დადასტურება'}
                                        className={`h-9 min-w-28 px-4 rounded-xl border-2 border-primary text-xs md:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50 ${
                                            isConfirmed
                                                ? 'bg-primary text-background hover:opacity-90'
                                                : 'text-primary hover:bg-primary hover:text-background'
                                        }`}
                                    >
                                        {isBusy ? (
                                            <Icon
                                                icon="mdi:loading"
                                                className="size-4 animate-spin"
                                            />
                                        ) : isConfirmed ? (
                                            <Icon icon="mdi:check" className="size-5" />
                                        ) : (
                                            'დადასტურება'
                                        )}
                                    </button>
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
            <div className="w-full max-w-[920px] mx-auto flex flex-col items-center gap-8">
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
                <div className="w-full bg-primary border-4 border-red-900 rounded-3xl p-5 md:p-8 shadow-xl flex flex-col gap-5">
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
                                onClick={() => loadPriorities(true)}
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
                            const statusLabel = student.allSlotsConfirmed
                                ? 'დადასტურებული'
                                : 'დაუდასტურებელი';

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
                                            className="border-3 border-solid border-[#9c784e] w-full bg-background rounded-full px-6 py-3.5 flex items-center justify-between gap-4 text-primary font-bold shadow-sm hover:opacity-95 transition cursor-pointer z-10"
                                        >
                                            <span className="text-lg truncate">
                                                {student.studentName}
                                            </span>

                                            <div className="flex items-center gap-3 shrink-0">
                                                <span className="text-base md:text-lg font-bold">
                                                    {statusLabel}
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
                                        <div className="border-2 border-t-0 border-background rounded-b-3xl mx-2 px-4 pt-7 pb-6 md:px-6 -mt-3 flex flex-col gap-6">
                                            {/* Professional Subjects Section */}
                                            {student.professionalSlots.length > 0 && (
                                                <section className="flex flex-col gap-4">
                                                    {student.professionalSlots.map((slot, idx) =>
                                                        renderSlotBlock(
                                                            slot,
                                                            idx,
                                                            'პროფესიული არჩევანი'
                                                        )
                                                    )}
                                                </section>
                                            )}

                                            {/* Free Credit Subjects Section */}
                                            {student.freeSlots.length > 0 && (
                                                <section className="flex flex-col gap-4">
                                                    {student.freeSlots.map((slot, idx) =>
                                                        renderSlotBlock(
                                                            slot,
                                                            idx,
                                                            'თავისუფალი არჩევანი'
                                                        )
                                                    )}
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
