import { useCallback, useEffect, useMemo, useState } from 'react';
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
}

interface StudentGroup {
    studentId: number;
    studentName: string;
    professionalSlots: SlotGroup[];
    freeSlots: SlotGroup[];
    totalCount: number;
}

function CoordinatorRequests() {
    const [priorities, setPriorities] = useState<StudentPriority[]>([]);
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
            setPriorities(data);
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
        const wantConfirmed = activeTab === 'confirmed';
        const filtered = priorities.filter((p) => p.confirm === wantConfirmed);

        const byStudent = new Map<number, StudentPriority[]>();
        for (const item of filtered) {
            const list = byStudent.get(item.student_id) ?? [];
            list.push(item);
            byStudent.set(item.student_id, list);
        }

        const result: StudentGroup[] = [];

        for (const [studentId, items] of byStudent.entries()) {
            const firstStudent = items[0]?.student;
            const studentName =
                firstStudent && (firstStudent.first_name || firstStudent.last_name)
                    ? `${firstStudent.first_name} ${firstStudent.last_name}`.trim()
                    : `სტუდენტი #${studentId}`;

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
                studentName,
                professionalSlots,
                freeSlots,
                totalCount: items.length,
            });
        }

        return result.sort((a, b) => a.studentId - b.studentId);
    }, [priorities, activeTab]);

    const statusLabel = activeTab === 'confirmed' ? 'დადასტურებული' : 'დაუდასტურებელი';

    const renderSlotBlock = (slot: SlotGroup, slotIdx: number, labelPrefix: string) => (
        <div key={slot.key} className="mb-1">
            <div className="flex items-center justify-between px-1">
                <h4 className="text-background font-bold text-2xl mb-3">
                    {slotIdx + 1}. {labelPrefix}
                </h4>
            </div>

            <div className="flex flex-col gap-2">
                {slot.items.map((item) => {
                    const isBusy = togglingId === item.id;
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
                        <div
                            key={item.id}
                            className="rounded-full shadow-[4px_4px_0px_0px_#751f20]"
                        >
                            <div className="border-3 border-solid border-[#9c784e] bg-background rounded-2xl md:rounded-full px-4 md:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-primary shadow-sm">
                                {/* Left: Priority Badge + Subject / Lecturer / Schedule */}
                                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                                    <span className="bg-primary text-background text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0">
                                        {getPriorityLabel(item.priority)}
                                    </span>

                                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2.5 text-sm">
                                        <h4 className="font-bold">
                                            {subjectTitle}
                                            {credit ? ` (${credit} კრ.)` : ''}
                                        </h4>

                                        {(lecturer || day || timeRange) && (
                                            <span className="text-xs text-primary/80 font-medium">
                                                {[lecturer, day, timeRange]
                                                    .filter(Boolean)
                                                    .join(' • ')}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Right: Group, Capacity, Action Button */}
                                <div className="flex items-center ml-auto gap-3">
                                    <span className="font-bold text-sm">
                                        ჯგუფი {groupNo}
                                        {maxStudent !== undefined ? ` • მაქს. ${maxStudent}` : ''}
                                    </span>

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
                                            <span className="text-lg md:text-lg">
                                                {student.studentName}
                                            </span>

                                            <div className="flex items-center gap-3">
                                                <span className="text-lg md:text-xl font-bold">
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
                                        <div className="border-2 border-t-0 border-background rounded-b-3xl mx-2 px-4 pt-7 pb-5 md:px-6 -mt-3 flex flex-col gap-3">
                                            {/* Professional Subjects Section */}
                                            {student.professionalSlots.length > 0 && (
                                                <section className="flex flex-col gap-3">
                                                    <div className="flex items-center gap-2 px-1">
                                                        <span />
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
                                                        <span />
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
