import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Icon } from '@iconify/react';
import {
    getCoordinatorStudentPriorities,
    toggleConfirmSubject,
} from '@/services/coordinatorService';
import type { StudentPriority } from '@/models/api';

type TabType = 'confirmed' | 'unconfirmed';

// Optional nested fields in case the API returns joined subject/group details
type EnrichedStudentPriority = StudentPriority & {
    subject_name?: string;
    subject_code?: string;
    lecturer_name?: string;
    day_of_week?: string;
    start_time?: string;
    end_time?: string;
    subject?: {
        name?: string;
        code?: string;
    };
    subject_group?: {
        lecturer_name?: string;
        day_of_week?: string;
        start_time?: string;
        end_time?: string;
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
    totalCount: number;
}

function CoordinatorRequests() {
    const [priorities, setPriorities] = useState<EnrichedStudentPriority[]>([]);
    const [activeTab, setActiveTab] = useState<TabType>('unconfirmed');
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

    const handleToggleConfirm = async (priorityId: number) => {
        setTogglingId(priorityId);
        setActionError(null);
        try {
            await toggleConfirmSubject(priorityId);
            const updated = await getCoordinatorStudentPriorities();
            setPriorities(updated as EnrichedStudentPriority[]);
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
        const wantConfirmed = activeTab === 'confirmed';
        const filtered = priorities.filter((p) => p.confirm === wantConfirmed);

        const byStudent = new Map<number, EnrichedStudentPriority[]>();
        for (const item of filtered) {
            const list = byStudent.get(item.student_id) ?? [];
            list.push(item);
            byStudent.set(item.student_id, list);
        }

        const result: StudentGroup[] = [];

        for (const [studentId, items] of byStudent.entries()) {
            // Group by BOTH subject_type and slot_id so free slot #1 and professional slot #1 never collide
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

            result.push({
                studentId,
                professionalSlots,
                freeSlots,
                totalCount: items.length,
            });
        }

        return result.sort((a, b) => a.studentId - b.studentId);
    }, [priorities, activeTab]);

    const statusLabel = activeTab === 'confirmed' ? 'დადასტურებული' : 'დაუდასტურებელი';

    const renderSlotBlock = (slot: SlotGroup, slotIdx: number, labelPrefix: string) => (
        <div key={slot.key} className="mb-5">
            <div className="flex items-center justify-between px-1">
                <h4 className="text-background font-bold text-sm md:text-base">
                    {labelPrefix} #{slotIdx + 1}
                </h4>
            </div>

            <div className="flex flex-col gap-2">
                {slot.items.map((item) => {
                    const isBusy = togglingId === item.id;
                    const subjectTitle =
                        item.subject_name ||
                        item.subject?.name ||
                        item.subject_group?.subject?.name;
                    const lecturer = item.lecturer_name || item.subject_group?.lecturer_name;
                    const day = item.day_of_week || item.subject_group?.day_of_week;
                    const timeRange =
                        item.start_time && item.end_time
                            ? `${item.start_time} - ${item.end_time}`
                            : item.subject_group?.start_time && item.subject_group?.end_time
                              ? `${item.subject_group.start_time} - ${item.subject_group.end_time}`
                              : null;

                    return (
                        <div className="rounded-full shadow-[4px_4px_0px_0px_#751f20]">
                            <div
                                key={item.id}
                                className="border-3 border-solid border-[#9c784e] bg-background rounded-2xl md:rounded-full px-4 md:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-primary shadow-sm"
                            >
                                {/* Left: Priority Badge + Subject / Group */}
                                <div className=" flex flex-wrap items-center gap-2.5 min-w-0">
                                    <span className="bg-primary text-background text-xs font-bold px-3 py-1 rounded-full shrink-0">
                                        #{item.priority} პრიორიტეტი
                                    </span>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2.5 text-sm">
                                        <span className="font-bold">
                                            {subjectTitle
                                                ? `${subjectTitle} (ჯგუფი #${item.subject_group_id})`
                                                : `ჯგუფი #${item.subject_group_id}`}
                                        </span>

                                        {(lecturer || day || timeRange) && (
                                            <span className="text-xs text-primary/80 font-medium">
                                                {[lecturer, day, timeRange]
                                                    .filter(Boolean)
                                                    .join(' • ')}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Right: Action Button */}
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleToggleConfirm(item.id)}
                                    className="border-2 border-primary text-primary rounded-full px-5 py-1 text-xs md:text-sm font-bold hover:bg-primary hover:text-background disabled:opacity-50 transition cursor-pointer shrink-0 ml-auto md:ml-0"
                                >
                                    {isBusy ? '...' : item.confirm ? 'გაუქმება' : 'დადასტურება'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    return (
        <main className=" min-h-screen bg-background py-10 px-4 md:px-8">
            <div className="w-full max-w-[900px] mx-auto flex flex-col items-center gap-8">
                {/* Two Pill Tabs: დადასტურებული / დაუდასტურებელი */}
                <div className="flex flex-wrap items-center justify-center gap-6">
                    <button
                        type="button"
                        onClick={() => setActiveTab('confirmed')}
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
                        onClick={() => setActiveTab('unconfirmed')}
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

                            return (
                                <div key={student.studentId} className="flex flex-col ">
                                    {/* Student Accordion Header Pill */}
                                    <div className=" rounded-full shadow-[4px_4px_0px_0px_#751f20]">
                                        <button
                                            type="button"
                                            aria-expanded={isExpanded}
                                            onClick={() =>
                                                toggleStudentAccordion(student.studentId)
                                            }
                                            className="border-3 border-solid border-[#9c784e] w-full bg-background rounded-full px-6 py-3 flex items-center justify-between gap-4 text-primary font-bold shadow-sm hover:opacity-95 transition cursor-pointer z-10"
                                        >
                                            <span className="text-base md:text-lg">
                                                სტუდენტი #{student.studentId}
                                            </span>

                                            <div className="flex items-center gap-3">
                                                <span className="text-xs md:text-sm bg-primary/10 px-3 py-0.5 rounded-full">
                                                    {student.totalCount} საგანი
                                                </span>
                                                <span className="text-sm md:text-base font-bold">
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
                                        <div className="border-2 border-t-0 border-background rounded-b-3xl mx-2 px-4 pt-7 pb-5 md:px-6 -mt-3 flex flex-col gap-6">
                                            {/* Professional Subjects Section */}
                                            {student.professionalSlots.length > 0 && (
                                                <section className="flex flex-col gap-3">
                                                    <div className="flex items-center gap-2 px-1">
                                                        <span className="w-2.5 h-2.5 rounded-full bg-background" />
                                                        <h3 className="text-background font-bold text-base md:text-lg">
                                                            პროფესიული საგნები
                                                        </h3>
                                                    </div>

                                                    <div className="flex flex-col gap-3">
                                                        {student.professionalSlots.map(
                                                            (slot, idx) =>
                                                                renderSlotBlock(
                                                                    slot,
                                                                    idx,
                                                                    'პროფესიული არჩევანი'
                                                                )
                                                        )}
                                                    </div>
                                                </section>
                                            )}

                                            {/* Free Credit Subjects Section */}
                                            {student.freeSlots.length > 0 && (
                                                <section className="flex flex-col gap-3">
                                                    <div className="flex items-center gap-2 px-1">
                                                        <span className="w-2.5 h-2.5 rounded-full bg-background" />
                                                        <h3 className="text-background font-bold text-base md:text-lg">
                                                            თავისუფალი კრედიტები
                                                        </h3>
                                                    </div>

                                                    <div className="flex flex-col gap-3">
                                                        {student.freeSlots.map((slot, idx) =>
                                                            renderSlotBlock(
                                                                slot,
                                                                idx,
                                                                'თავისუფალი არჩევანი'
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
