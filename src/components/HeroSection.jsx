"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
}

const HeroSection = () => {
    const sectionRef = useRef(null);
    const trackRef = useRef(null);
    const carRef = useRef(null);
    const trailRef = useRef(null);
    const valueAddRef = useRef(null);
    const lettersRef = useRef([]);
    const audioRef = useRef(null);
    const playPromiseRef = useRef(null);
    const hasInteracted = useRef(false); // Track user interaction

    useEffect(() => {
        // We will initialize the audio ONLY upon user interaction (in handleStart)
        // to strictly abide by browser autoplay policies.

        // Function to attempt playback safely
        const attemptPlay = () => {
            if (!audioRef.current) return;

            // If they've scrolled, we consider it an interaction
            if (!hasInteracted.current) {
                hasInteracted.current = true;
                audioRef.current.muted = false; // Unmute on first interaction
            }

            // If a play is already in progress, don't trigger another one
            if (playPromiseRef.current !== null) return;

            const promise = audioRef.current.play();
            playPromiseRef.current = promise;

            if (promise !== undefined) {
                promise.then(() => {
                    playPromiseRef.current = null;
                }).catch((error) => {
                    playPromiseRef.current = null;
                    console.log("Audio play failed:", error);
                });
            } else {
                playPromiseRef.current = null;
            }
        };

        const attemptPause = () => {
            if (!audioRef.current) return;

            // If a play promise is pending, we MUST wait for it to resolve before pausing
            if (playPromiseRef.current !== null) {
                playPromiseRef.current.then(() => {
                    audioRef.current?.pause();
                }).catch(() => {
                    // Ignore, play failed anyway
                });
            } else {
                audioRef.current.pause();
            }
        };

        let ctx = gsap.context(() => {
            const car = carRef.current;
            const trail = trailRef.current;
            const valueAdd = valueAddRef.current;
            const letters = lettersRef.current.filter(Boolean);

            if (!car || !trail || !valueAdd || letters.length === 0) return;

            const valueRect = valueAdd.getBoundingClientRect();
            const letterOffsets = letters.map((letter) => letter.offsetLeft);

            // Car image styling / dimensions
            const roadWidth = window.innerWidth;
            const carRealWidth = car.getBoundingClientRect().width || 150;
            const endX = roadWidth - carRealWidth;

            // 1. Initial Load Animation (Smooth headline appear)
            gsap.fromTo(
                letters,
                { opacity: 0, y: 30, color: "#111111" },
                {
                    opacity: 0.15,
                    y: 0,
                    stagger: 0.05,
                    duration: 1.2,
                    ease: "power3.out",
                    delay: 0.2, // slight delay on load
                }
            );

            // 2. Scroll-Based Animation (Car and Letters Reveal)
            gsap.to(car, {
                scrollTrigger: {
                    trigger: sectionRef.current,
                    start: "top top",
                    end: "bottom top",
                    scrub: 1, // scrubbing creates smooth tracking
                    pin: trackRef.current,
                },
                x: endX,
                ease: "none",
                onUpdate: function () {
                    const carX = gsap.getProperty(car, "x") + carRealWidth * 0.5;

                    letters.forEach((letter, i) => {
                        const letterX = valueRect.left + letterOffsets[i];

                        // Premium reveal: letters turn white and fully opaque as car passes
                        if (carX >= letterX) {
                            gsap.to(letter, { opacity: 1, color: "#ffffff", duration: 0.3, overwrite: "auto" });
                        } else {
                            // Revert to initial subtle state if scrolled back
                            gsap.to(letter, { opacity: 0.15, color: "#111111", duration: 0.3, overwrite: "auto" });
                        }
                    });

                    // Expand trailing green bar
                    gsap.set(trail, { width: carX });
                },
                onEnter: attemptPlay,
                onEnterBack: attemptPlay,
                onLeave: attemptPause,
                onLeaveBack: attemptPause,
            });

            // 3. Stat Cards Scroll Reveal
            // Animate in the stats progressively based on scroll progress
            const cardScrollConfigs = [
                { id: "#box1", start: "top+=200 top", end: "top+=400 top" },
                { id: "#box2", start: "top+=400 top", end: "top+=600 top" },
                { id: "#box3", start: "top+=600 top", end: "top+=800 top" },
                { id: "#box4", start: "top+=800 top", end: "top+=1000 top" },
            ];

            cardScrollConfigs.forEach((config) => {
                gsap.to(config.id, {
                    scrollTrigger: {
                        trigger: sectionRef.current,
                        start: config.start,
                        end: config.end,
                        scrub: 1,
                    },
                    opacity: 1,
                    y: 0, // translates from 20px (set in CSS) to 0
                    ease: "power2.out"
                });
            });

        }, sectionRef);

        return () => {
            ctx.revert();
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = ""; // Clean up memory
                audioRef.current = null;
            }
        };
    }, []);

    const [hasStarted, setHasStarted] = useState(false);

    const handleStart = () => {
        // Create the audio object exactly at the moment of user interaction
        const audio = new Audio("/do_what_you_want-f1-racing-car-sound-430459.mp3");
        audio.loop = true;
        audioRef.current = audio;

        // The first play must happen synchronously inside this click handler
        const playPromise = audio.play();

        if (playPromise !== undefined) {
            playPromise.then(() => {
                // Successfully started, but since they haven't scrolled yet, pause it right after
                // This effectively "unlocks" the audio element for future programmatic plays in scroll triggers
                audio.pause();
                setHasStarted(true);
                document.body.style.overflowY = 'auto'; // Re-enable scrolling
            }).catch(e => {
                console.log("Audio unlock failed:", e);
                // Fallback: still let them scroll even if audio failed
                setHasStarted(true);
                document.body.style.overflowY = 'auto';
            });
        } else {
            setHasStarted(true);
            document.body.style.overflowY = 'auto';
        }
    };

    useEffect(() => {
        // Lock body scrolling until started
        document.body.style.overflowY = 'hidden';
        return () => {
            document.body.style.overflowY = 'auto';
        };
    }, []);

    const headline = "WELCOME ITZFIZZ";

    return (
        <section className="hero-section" ref={sectionRef}>
            {/* Start Overlay */}
            {!hasStarted && (
                <div className="start-overlay">
                    <button onClick={handleStart} className="start-btn">
                        Start Experience
                    </button>
                    <p>Scroll down after starting to see the animation and hear the audio.</p>
                </div>
            )}

            <div className="hero-track" ref={trackRef}>
                <div className="hero-road">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/car.png"
                        alt="Sports Car Top View"
                        className="hero-car"
                        ref={carRef}
                        style={{ width: "250px" }}
                    />
                    <div className="hero-trail" ref={trailRef} />

                    <div className="value-add" ref={valueAddRef}>
                        {headline.split("").map((char, index) => {
                            // "WELCOME " is 8 characters long. The rest is "ITZFIZZ".
                            // Make "ITZFIZZ" white so it shows up on the dark road
                            const isDarkSection = index >= 8;
                            return (
                                <span
                                    key={index}
                                    className={`value-letter ${isDarkSection ? 'text-white' : ''}`}
                                    style={{ color: isDarkSection ? 'white' : 'inherit' }}
                                    ref={(el) => {
                                        if (el) lettersRef.current[index] = el;
                                    }}
                                >
                                    {char === " " ? "\u00A0" : char}
                                </span>
                            );
                        })}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="stat-card" id="box1">
                    <span className="stat-num">58%</span>
                    <span className="stat-desc">Increase in pick up point use</span>
                </div>
                <div className="stat-card" id="box2">
                    <span className="stat-num">23%</span>
                    <span className="stat-desc">Decreased in customer phone calls</span>
                </div>
                <div className="stat-card" id="box3">
                    <span className="stat-num">27%</span>
                    <span className="stat-desc">Increase in online reservations</span>
                </div>
                <div className="stat-card" id="box4">
                    <span className="stat-num">40%</span>
                    <span className="stat-desc">Improved customer satisfaction</span>
                </div>
            </div>
        </section>
    );
};

export default HeroSection;
