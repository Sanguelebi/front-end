import type { SubjectType } from '@/models/api';

interface ChoosePlatformBannerProps {
    selectedType: SubjectType;
    onSelectType: (type: SubjectType) => void;
}

function ChoosePlatformBanner({ selectedType, onSelectType }: ChoosePlatformBannerProps) {
    return (
        <div className="relative text-center">
            <img
                className="h-[18rem] w-full object-cover sm:h-[22rem] md:h-auto"
                src="/choose.webp"
                alt="choose"
                loading="eager"
                fetchPriority="high"
            />

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-white md:gap-4">
                <h1 className="text-3xl font-bold md:text-6xl">საგნების არჩევის სივრცე</h1>
                <h3 className="text-base md:text-2xl">თქვენი თავისუფალი არჩევანი</h3>

                <div className="mt-2 flex flex-row flex-wrap items-center justify-center gap-3 md:mt-4 md:gap-7">
                    <button
                        type="button"
                        onClick={() => onSelectType('free')}
                        className={`px-4 py-2 text-sm md:p-4 md:text-base text-center border-2 border-white rounded-md font-semibold transition-all cursor-pointer ${
                            selectedType === 'free'
                                ? 'bg-white text-primary shadow-lg'
                                : 'bg-transparent text-white hover:bg-white/15'
                        }`}
                    >
                        თავისუფალი კრედიტი
                    </button>
                    <button
                        type="button"
                        onClick={() => onSelectType('professional')}
                        className={`px-4 py-2 text-sm md:p-4 md:text-base text-center border-2 border-white rounded-md font-semibold transition-all cursor-pointer ${
                            selectedType === 'professional'
                                ? 'bg-white text-primary shadow-lg'
                                : 'bg-transparent text-white hover:bg-white/15'
                        }`}
                    >
                        პროფესიული არჩევითი
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ChoosePlatformBanner;
