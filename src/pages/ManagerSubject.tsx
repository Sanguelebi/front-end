import React, { useState } from 'react';

type StudentStatus = 'აქტიური' | 'არააქტიური';

interface StudentItem {
    id: number;
    name: string;
    faculty?: string;
    status: StudentStatus;
}

interface GroupItem {
    id: number;
    name: string;
    lecturer: string;
    enrolled: number;
    capacity: number;
    students: StudentItem[];
}

interface SubjectItem {
    id: number;
    name: string;
    lecturer: string;
    groups: GroupItem[];
}

const initialSubjectsData: SubjectItem[] = [
    {
        id: 1,
        name: 'საგანი 1',
        lecturer: 'ლექტორი 1',
        groups: [
            {
                id: 101,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 1',
                enrolled: 8,
                capacity: 20,
                students: [
                    { id: 1, name: 'მარიამ მიქავა', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 2, name: 'ნიკოლოზ ყიჩიაშვი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 3, name: 'ხატია წიკლაური', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                    { id: 4, name: 'ლუკა მათიაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 102,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 1',
                enrolled: 3,
                capacity: 20,
                students: [
                    { id: 5, name: 'გიორგი ბერიძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 6, name: 'ნინო კაპანაძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 7, name: 'საბა ლომიძე', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                ],
            },
            {
                id: 103,
                name: 'ჯგუფი 3',
                lecturer: 'ლექტორი 1',
                enrolled: 10,
                capacity: 20,
                students: [
                    { id: 8, name: 'ანა ჯაფარიძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 9, name: 'დავით გელაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 10, name: 'ელენე მელაძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
    {
        id: 2,
        name: 'საგანი 2',
        lecturer: 'ლექტორი 2',
        groups: [
            {
                id: 201,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 2',
                enrolled: 12,
                capacity: 20,
                students: [
                    { id: 1, name: 'მარიამ მიქავა', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 4, name: 'ლუკა მათიაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 202,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 2',
                enrolled: 6,
                capacity: 20,
                students: [
                    { id: 2, name: 'ნიკოლოზ ყიჩიაშვი', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                    { id: 3, name: 'ხატია წიკლაური', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
    {
        id: 3,
        name: 'საგანი 3',
        lecturer: 'ლექტორი 3',
        groups: [
            {
                id: 301,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 3',
                enrolled: 15,
                capacity: 20,
                students: [
                    { id: 3, name: 'ხატია წიკლაური', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 4, name: 'ლუკა მათიაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
    {
        id: 4,
        name: 'საგანი 4',
        lecturer: 'ლექტორი 4',
        groups: [
            {
                id: 401,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 4',
                enrolled: 9,
                capacity: 20,
                students: [
                    { id: 1, name: 'მარიამ მიქავა', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 6, name: 'ნინო კაპანაძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 402,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 4',
                enrolled: 7,
                capacity: 20,
                students: [
                    { id: 7, name: 'საბა ლომიძე', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                ],
            },
        ],
    },
    {
        id: 5,
        name: 'საგანი 5',
        lecturer: 'ლექტორი 5',
        groups: [
            {
                id: 501,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 5',
                enrolled: 14,
                capacity: 20,
                students: [
                    { id: 2, name: 'ნიკოლოზ ყიჩიაშვი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 8, name: 'ანა ჯაფარიძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 502,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 5',
                enrolled: 5,
                capacity: 20,
                students: [
                    { id: 10, name: 'ელენე მელაძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
    {
        id: 6,
        name: 'საგანი 6',
        lecturer: 'ლექტორი 6',
        groups: [
            {
                id: 601,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 6',
                enrolled: 11,
                capacity: 20,
                students: [
                    { id: 4, name: 'ლუკა მათიაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 9, name: 'დავით გელაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 602,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 6',
                enrolled: 8,
                capacity: 20,
                students: [
                    { id: 5, name: 'გიორგი ბერიძე', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                ],
            },
        ],
    },
    {
        id: 7,
        name: 'საგანი 7',
        lecturer: 'ლექტორი 7',
        groups: [
            {
                id: 701,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 7',
                enrolled: 13,
                capacity: 20,
                students: [
                    { id: 1, name: 'მარიამ მიქავა', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 3, name: 'ხატია წიკლაური', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
    {
        id: 8,
        name: 'საგანი 8',
        lecturer: 'ლექტორი 8',
        groups: [
            {
                id: 801,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 8',
                enrolled: 10,
                capacity: 20,
                students: [
                    { id: 2, name: 'ნიკოლოზ ყიჩიაშვი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 6, name: 'ნინო კაპანაძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
            {
                id: 802,
                name: 'ჯგუფი 2',
                lecturer: 'ლექტორი 8',
                enrolled: 6,
                capacity: 20,
                students: [
                    { id: 8, name: 'ანა ჯაფარიძე', faculty: 'ფაკულტეტი', status: 'არააქტიური' },
                ],
            },
        ],
    },
    {
        id: 9,
        name: 'საგანი 9',
        lecturer: 'ლექტორი 9',
        groups: [
            {
                id: 901,
                name: 'ჯგუფი 1',
                lecturer: 'ლექტორი 9',
                enrolled: 16,
                capacity: 20,
                students: [
                    { id: 4, name: 'ლუკა მათიაშვილი', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                    { id: 7, name: 'საბა ლომიძე', faculty: 'ფაკულტეტი', status: 'აქტიური' },
                ],
            },
        ],
    },
];

const ManagerSubject: React.FC = () => {
    const [subjectsData, setSubjectsData] = useState<SubjectItem[]>(initialSubjectsData);
    const [openSubjectId, setOpenSubjectId] = useState<number | null>(null);
    const [openGroupId, setOpenGroupId] = useState<number | null>(null);

    const toggleSubject = (subjectId: number) => {
        setOpenSubjectId((prev) => {
            const next = prev === subjectId ? null : subjectId;
            if (next !== prev) {
                setOpenGroupId(null);
            }
            return next;
        });
    };

    const toggleGroup = (groupId: number) => {
        setOpenGroupId((prev) => (prev === groupId ? null : groupId));
    };

    const toggleStudentStatus = (subjectId: number, groupId: number, studentId: number) => {
        setSubjectsData((prevSubjects) =>
            prevSubjects.map((subject) => {
                if (subject.id !== subjectId) return subject;

                return {
                    ...subject,
                    groups: subject.groups.map((group) => {
                        if (group.id !== groupId) return group;

                        return {
                            ...group,
                            students: group.students.map((student) => {
                                if (student.id !== studentId) return student;
                                const nextStatus: StudentStatus =
                                    student.status === 'აქტიური' ? 'არააქტიური' : 'აქტიური';
                                return { ...student, status: nextStatus };
                            }),
                        };
                    }),
                };
            })
        );
    };

    return (
        <div className="min-h-screen w-full bg-[#FBEBD4] text-[#9E3532] px-4 sm:px-8 lg:px-10 py-8 md:py-10 overflow-x-hidden">
            <div className="w-full max-w-[1680px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-start">
                {subjectsData.map((subject) => {
                    const isSubjectOpen = openSubjectId === subject.id;
                    const totalStudents = subject.groups.reduce((acc, g) => acc + g.enrolled, 0);
                    const totalCapacity = subject.groups.reduce((acc, g) => acc + g.capacity, 0);

                    return (
                        <div
                            key={subject.id}
                            className="w-full bg-[#9E3532] rounded-[36px] p-5 md:p-6 flex flex-col gap-4 shadow-sm"
                        >
                            {/* Subject Card Top Header */}
                            <button
                                type="button"
                                onClick={() => toggleSubject(subject.id)}
                                className="w-full bg-[#FBEBD4] text-[#9E3532] rounded-[28px] px-5 md:px-6 py-4 md:py-5 flex items-center justify-between gap-3 text-left transition-opacity hover:opacity-95 cursor-pointer"
                            >
                                <div className="flex flex-col gap-0.5 min-w-0">
                                    <span className="text-xl md:text-2xl font-bold text-[#2C1810] truncate">
                                        {subject.name}
                                    </span>
                                    <span className="text-sm md:text-base text-[#9E3532] font-medium truncate">
                                        {subject.lecturer}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-sm md:text-base font-bold text-[#9E3532]">
                                        {subject.groups.length} ჯგუფი
                                    </span>
                                    <svg
                                        viewBox="0 0 24 24"
                                        className={`w-6 h-6 md:w-7 md:h-7 fill-[#9E3532] transition-transform duration-200 ${
                                            isSubjectOpen ? 'rotate-180' : ''
                                        }`}
                                    >
                                        <path d="M4.5 8.5C4.5 7.6 5.2 7 6.1 7h11.8c.9 0 1.6.6 1.6 1.5 0 .4-.2.8-.5 1.1l-5.9 5.8c-.6.6-1.6.6-2.2 0L5 9.6c-.3-.3-.5-.7-.5-1.1z" />
                                    </svg>
                                </div>
                            </button>

                            {/* Card Body */}
                            <div className="bg-[#FBEBD4] rounded-[28px] p-5 flex flex-col gap-3 text-[#2C1810]">
                                <div className="flex items-center justify-between text-sm md:text-base border-b border-[#9E3532]/30 pb-2">
                                    <span className="font-semibold text-[#3E2419]">ლექტორი:</span>
                                    <span className="font-medium">{subject.lecturer}</span>
                                </div>

                                <div className="flex items-center justify-between text-sm md:text-base border-b border-[#9E3532]/30 pb-2">
                                    <span className="font-semibold text-[#3E2419]">ჯგუფები:</span>
                                    <span className="font-bold text-[#9E3532]">
                                        {subject.groups.length}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-sm md:text-base">
                                    <span className="font-semibold text-[#3E2419]">
                                        სტუდენტები:
                                    </span>
                                    <span className="font-bold text-[#9E3532]">
                                        {totalStudents}/{totalCapacity}
                                    </span>
                                </div>

                                {/* Expanded Groups & Students */}
                                {isSubjectOpen && (
                                    <div className="mt-2 pt-3 border-t-2 border-[#9E3532] flex flex-col gap-3">
                                        {subject.groups.map((group) => {
                                            const isGroupOpen = openGroupId === group.id;

                                            return (
                                                <div
                                                    key={group.id}
                                                    className="border border-[#9E3532] rounded-[20px] overflow-hidden bg-[#FBEBD4]"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleGroup(group.id)}
                                                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-sm md:text-base font-semibold text-[#2C1810] hover:bg-[#9E3532]/5 transition-colors cursor-pointer"
                                                    >
                                                        <span className="truncate">
                                                            {group.name}
                                                        </span>
                                                        <span className="text-xs md:text-sm font-normal text-[#3E2419] truncate">
                                                            {group.lecturer}
                                                        </span>
                                                        <span className="text-xs md:text-sm font-bold text-[#9E3532] shrink-0">
                                                            {group.enrolled}/{group.capacity}
                                                        </span>
                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            className={`w-5 h-5 fill-[#9E3532] shrink-0 transition-transform duration-200 ${
                                                                isGroupOpen ? 'rotate-180' : ''
                                                            }`}
                                                        >
                                                            <path d="M4.5 8.5C4.5 7.6 5.2 7 6.1 7h11.8c.9 0 1.6.6 1.6 1.5 0 .4-.2.8-.5 1.1l-5.9 5.8c-.6.6-1.6.6-2.2 0L5 9.6c-.3-.3-.5-.7-.5-1.1z" />
                                                        </svg>
                                                    </button>

                                                    {isGroupOpen && (
                                                        <div className="border-t border-[#9E3532] px-4 py-3 flex flex-col gap-2.5 bg-[#FBEBD4]">
                                                            {group.students.map((student, idx) => {
                                                                const isActive =
                                                                    student.status === 'აქტიური';

                                                                return (
                                                                    <div
                                                                        key={student.id}
                                                                        className="flex items-center justify-between gap-2 text-xs md:text-sm text-[#3E2419]"
                                                                    >
                                                                        <div className="flex items-center gap-2 min-w-0">
                                                                            <span className="font-bold text-[#9E3532]">
                                                                                {idx + 1}.
                                                                            </span>
                                                                            <span className="truncate">
                                                                                {student.name}
                                                                            </span>
                                                                        </div>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                toggleStudentStatus(
                                                                                    subject.id,
                                                                                    group.id,
                                                                                    student.id
                                                                                )
                                                                            }
                                                                            className={`px-3 py-0.5 rounded-full text-xs font-medium border shrink-0 transition-colors cursor-pointer ${
                                                                                isActive
                                                                                    ? 'bg-[#9E3532] text-[#FBEBD4] border-[#9E3532]'
                                                                                    : 'bg-transparent text-[#9E3532] border-[#9E3532]'
                                                                            }`}
                                                                        >
                                                                            {student.status}
                                                                        </button>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ManagerSubject;
