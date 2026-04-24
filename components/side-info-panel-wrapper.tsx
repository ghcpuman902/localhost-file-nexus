'use client'
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
    Star,
    InfoIcon,
    Heart,
    PanelRightClose
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "./ui/theme-toggle";
import { SyncedTextarea } from "@/app/components/SyncedTextarea";
export function SideInfoPanelWrapper({
    children,
    ipAddress,
    ipPort=3000,
    fileRoot
}: {
    children: React.ReactNode;
    ipAddress?: string;
    ipPort?: number;
    fileRoot?: string;
}) {
    const [isSidebarClosed, setIsSidebarClosed] = useState(true);
    const [touchSidebarPeek, setTouchSidebarPeek] = useState(false);
    const [isCoarsePointer, setIsCoarsePointer] = useState(false);

    // Credit to @sorenblank for the sidebar logic using pure CSS from Vercel
    // https://x.com/sorenblank/status/1976394237899047313
    useEffect(() => {
        console.log('Sidebar implementation inspired by @sorenblank - Pure CSS sidebar effect from Vercel');
    }, []);

    useEffect(() => {
        const mq = window.matchMedia("(pointer: coarse)");
        const apply = () => setIsCoarsePointer(mq.matches);
        apply();
        mq.addEventListener("change", apply);
        return () => mq.removeEventListener("change", apply);
    }, []);

    useEffect(() => {
        if (!isSidebarClosed) setTouchSidebarPeek(false);
    }, [isSidebarClosed]);

    const handleSidebarTriggerClick = () => {
        if (isCoarsePointer && isSidebarClosed) {
            setTouchSidebarPeek((p) => !p);
            return;
        }
        setTouchSidebarPeek(false);
        setIsSidebarClosed((c) => !c);
    };

    return (
        <main className="group relative flex min-h-dvh w-dvw flex-1 flex-row gap-0 overflow-x-hidden max-md:h-auto max-md:min-h-dvh md:h-dvh md:overflow-hidden">
            <div className="w-full p-1 sm:p-2 md:p-4 max-md:h-auto max-md:min-h-dvh max-md:overflow-visible md:h-full md:min-h-0 md:overflow-hidden">
                <div className="relative grid w-full grid-cols-2 bg-foreground/5 p-1 sm:p-2 rounded-2xl sm:rounded-3xl max-md:h-auto max-md:min-h-dvh max-md:grid-rows-[auto_auto_auto] md:h-full md:min-h-0 md:grid-rows-[auto_1fr_auto]">
                    {isCoarsePointer && touchSidebarPeek && isSidebarClosed && (
                        <button
                            type="button"
                            aria-label="Dismiss sidebar preview"
                            className="pointer-events-auto absolute inset-0 z-30 hidden touch-manipulation rounded-2xl bg-black/25 max-md:block sm:rounded-3xl"
                            onPointerDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setTouchSidebarPeek(false);
                            }}
                        />
                    )}
                    <header className="relative z-40 col-span-2 row-span-1 flex flex-row items-start justify-between">
                        <Link href="/" className="p-2">
                            <h1 className="scroll-m-20 text-2xl md:text-4xl lg:text-5xl flex items-center gap-2">
                                {ipAddress ? `http://${ipAddress}:${ipPort}` : 'localhost-file-nexus'}
                            </h1>
                            <p className="text-sm text-muted-foreground mt-2">
                            { ipAddress ? 
                                `From other devices:
                                ① Connect to the same network / wifi.
                                ② Visit: http://${ipAddress}:${ipPort}`
                                : `Can\'t find your ip address, are you connected to a network?`
                            }
                            </p>
                        </Link>
                        <button
                            type="button"
                            className={cn(
                                "sidebar-icon-trigger size-16 hover:bg-button-hover p-1 flex items-start justify-end shrink-0 touch-manipulation rounded-lg",
                                touchSidebarPeek && isSidebarClosed && "sidebar-touch-peek bg-button-hover",
                            )}
                            onClick={handleSidebarTriggerClick}
                            aria-label={
                                isCoarsePointer && isSidebarClosed
                                    ? touchSidebarPeek
                                        ? "Hide sidebar preview"
                                        : "Peek sidebar"
                                    : isSidebarClosed
                                        ? "Open sidebar"
                                        : "Close sidebar"
                            }
                        >
                            {/* positioning div */}
                            <div className="relative size-7">
                                <InfoIcon className={cn(
                                    "text-subdued size-7 absolute inset-0 opacity-100",
                                    !isSidebarClosed && "opacity-0"
                                )} />
                                <PanelRightClose className={cn(
                                    "text-subdued size-7 absolute inset-0 opacity-100",
                                    isSidebarClosed && "opacity-0"
                                )} />
                            </div>
                        </button>
                    </header>
                    <div className="col-span-2 row-span-1 flex flex-col gap-2 max-md:min-h-min md:grid md:min-h-0 md:grid-cols-subgrid md:grid-rows-subgrid md:gap-0">
                        <div className="col-span-1 row-span-1 min-h-0 shrink-0 overflow-x-hidden p-1 sm:p-2 max-md:h-auto max-md:max-h-none max-md:overflow-y-visible md:h-full md:max-h-none md:overflow-hidden">
                            {children}
                        </div>
                        <div className="col-span-1 row-span-1 min-h-0 shrink-0 overflow-x-hidden p-1 sm:p-2 max-md:h-auto max-md:max-h-none max-md:overflow-y-visible md:h-full md:max-h-none md:overflow-hidden">
                            <SyncedTextarea />
                        </div>
                    </div>
                    <footer className="col-span-2 row-span-1 grid grid-cols-1 gap-3 border-t-2 p-2 pt-3 mt-2 text-sm text-muted-foreground sm:grid-cols-3 sm:gap-4 sm:pt-4">
                        <div className="flex items-center justify-start">
                            <Link
                                className="flex items-center gap-2 hover:text-foreground transition-colors"
                                href="https://github.com/ghcpuman902/localhost-file-nexus"
                            >
                                <Star className="w-6 h-6" />
                                Star on Github
                            </Link>
                        </div>
                        <div className="flex items-center justify-center">
                            <Link
                                className="flex items-center gap-2 hover:text-foreground transition-colors"
                                href="https://manglekuo.com"
                            >
                                Made with <Heart className="w-6 h-6" /> by Mangle Kuo
                            </Link>
                        </div>
                        <div className="flex items-center justify-end">
                            <ThemeToggle />
                        </div>
                    </footer>
                </div>
            </div>

            <div
                className={cn(
                    "bg-background relative min-w-3xs transition-all duration-200 ease-in-out max-md:min-h-dvh max-md:h-auto md:h-full",
                    isSidebarClosed && "-mr-[calc(var(--container-3xs))]",
                )}
            >
                <div
                    className={cn(
                        "bg-transparent sidebar-wrapper absolute right-0 w-full transition-all duration-200 ease-in-out max-md:min-h-dvh max-md:h-auto md:h-full",
                        isSidebarClosed &&
                        "z-10 max-md:h-[calc(100dvh-7rem)] w-3xs translate-y-[5rem] p-0 md:h-[calc(100%-7rem)] group-has-[.sidebar-icon-trigger:hover]:mr-[calc(var(--container-3xs))] group-has-[.sidebar-wrapper:hover]:mr-[calc(var(--container-3xs))] group-has-[.sidebar-icon-trigger.sidebar-touch-peek]:mr-[calc(var(--container-3xs))]",
                        !isSidebarClosed && "right-0 mr-0 h-full p-4 py-8",
                    )}
                >
                    <div className={cn(
                        "flex h-full flex-col gap-4 transition-colors backdrop-blur-sm rounded-3xl",
                        isSidebarClosed ? 'bg-background/10 p-4 border border-foreground/10' : 'bg-background/0'
                    )}>
                        <div className="space-y-4">
                            <div>
                                <h3 className="text-lg font-semibold mb-2">File Exchange</h3>
                                <p className="text-sm text-muted-foreground">
                                    Web interface for browsing and uploading files to the host machine&apos;s uploads folder.
                                </p>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2">Shared Clipboard</h3>
                                <p className="text-sm text-muted-foreground">
                                    Sync text and commands in real-time to aid in debugging. Useful for terminal commands and code snippets.
                                </p>
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="text-sm font-medium mb-2">File Root Path</h4>
                                <code className="text-xs bg-muted px-2 py-1 rounded block break-all">
                                    {fileRoot || 'Not available'}
                                </code>
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="text-sm font-medium mb-2">Access from Other Devices</h4>
                                <div className="text-xs text-muted-foreground space-y-1">
                                    <p>① Connect to the same network / wifi</p>
                                    <p>② Visit: <code className="bg-muted px-1 rounded">http://{ipAddress || "localhost"}:{ipPort}</code></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    )
}
