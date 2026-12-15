import type { SubjectType } from '@/models/api';

interface ChoosePlatformBannerProps {
    selectedType: SubjectType;
    onSelectType: (type: SubjectType) => void;
}

function ChoosePlatformBanner({ selectedType, onSelectType }: ChoosePlatformBannerProps) {
    return (
        <div className="relative text-center">
            <img
                className="h-[19.5rem] w-full object-cover sm:h-[22.5rem] md:h-[27rem]"
                src="/choose.webp"
                alt="choose"
                loading="eager"
                fetchPriority="high"
            />

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-6 text-white md:gap-4">
                <h1 className="text-4xl font-bold md:text-6xl">საგნების არჩევის სივრცე</h1>
                <h3 className="text-xl md:text-3xl">თქვენი თავისუფალი არჩევანი</h3>

                <div className="mt-2.5 flex flex-row flex-wrap items-center justify-center gap-3.5 md:mt-3 md:gap-6">
                    <button
                        type="button"
                        onClick={() => onSelectType('free')}
                        className={`px-5 py-2.5 text-sm md:px-7 md:py-3 md:text-lg text-center border-2 border-white rounded-md font-semibold transition-all cursor-pointer ${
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
                        className={`px-5 py-2.5 text-sm md:px-7 md:py-3 md:text-lg text-center border-2 border-white rounded-md font-semibold transition-all cursor-pointer ${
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
