import { Icon } from '@iconify/react';

function Footer() {
    return (
        <footer className="bg-primary text-background">
            <div className="max-w-3xl mx-auto px-6 py-10 flex flex-col items-center text-center gap-4">
                <h3 className="text-3xl font-semibold tracking-tight">Course Selection Platform</h3>

                <p className="text-sm sm:text-base opacity-90 max-w-xl leading-relaxed">
                    Course Selection Platform allows Students, Coordinators and Program Managers to
                    have an easier time with choosing courses or managing the registration periods.
                </p>

                <div className="flex items-center justify-center gap-5 my-2">
                    <a
                        href="https://www.facebook.com/sanguofficial/?locale=ka_GE"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Facebook"
                    >
                        <Icon
                            icon="ri:facebook-fill"
                            className="text-background size-5 hover:opacity-80 transition-opacity"
                        />
                    </a>

                    <a
                        href="https://www.linkedin.com/school/sangu/?originalSubdomain=ge"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="LinkedIn"
                    >
                        <Icon
                            icon="ri:linkedin-fill"
                            className="text-background size-5 hover:opacity-80 transition-opacity"
                        />
                    </a>

                    <a
                        href="https://www.youtube.com/@sanguofficial/videos"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="YouTube"
                    >
                        <Icon
                            icon="ri:youtube-fill"
                            className="text-background size-5 hover:opacity-80 transition-opacity"
                        />
                    </a>

                    <a
                        href="https://www.instagram.com/sangu_uni/"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Instagram"
                    >
                        <Icon
                            icon="ri:instagram-line"
                            className="text-background size-5 hover:opacity-80 transition-opacity"
                        />
                    </a>
                </div>

                <p className="text-sm opacity-80 mt-2">All rights reserved.</p>
            </div>
        </footer>
    );
}

export default Footer;
