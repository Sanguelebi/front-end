import type { Subject, SubjectGroup } from '../models/api';
import MainModal from './MainModal';

interface SelectedSubjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    subject: Subject | null;
    selectedGroup: SubjectGroup | null;
}

const DAY_NAMES: Record<number, string> = {
    1: 'ორშაბათი',
    2: 'სამშაბათი',
    3: 'ოთხშაბათი',
    4: 'ხუთშაბათი',
    5: 'პარასკევი',
    6: 'შაბათი',
    7: 'კვირა',
};

function SelectedSubjectModal({
    isOpen,
    onClose,
    subject,
    selectedGroup,
}: SelectedSubjectModalProps) {
    if (!subject) return null;

    const lecturerName = selectedGroup?.Lecturer
        ? `${selectedGroup.Lecturer.FirstName} ${selectedGroup.Lecturer.LastName}`
        : null;

    return (
        <MainModal title={subject.Name} isOpen={isOpen} onClose={onClose}>
            <div className="flex flex-col gap-4 text-left text-primary">
                <p className="text-sm leading-relaxed text-black/85">
                    {subject.Description || 'აღწერა მითითებული არ არის.'}
                </p>

                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <span className="rounded-lg border border-[#A98B5F] bg-background px-3 py-1">
                        კრედიტი: {subject.Credit}
                    </span>
                </div>

                {selectedGroup && (
                    <div className="rounded-2xl border-2 border-[#A98B5F] bg-background p-4">
                        <p className="text-base font-bold">
                            არჩეული ჯგუფი: #{selectedGroup.GroupNo}
                        </p>
                        <div className="mt-2 flex flex-col gap-1 text-sm text-black/85">
                            <p>
                                დღე: {DAY_NAMES[selectedGroup.Day] ?? `დღე ${selectedGroup.Day}`} (
                                {selectedGroup.From} - {selectedGroup.To})
                            </p>
                            <p>
                                ტიპი:{' '}
                                {selectedGroup.LectureType === 'lecture' ? 'ლექცია' : 'სემინარი'}
                            </p>
                            {lecturerName && <p>ლექტორი: {lecturerName}</p>}
                        </div>
                    </div>
                )}
            </div>
        </MainModal>
    );
}

export default SelectedSubjectModal;
