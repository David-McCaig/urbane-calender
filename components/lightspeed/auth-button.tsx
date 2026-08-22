"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import {Button} from "@/components/ui/button"
import { ClientOnly } from "@/components/lightspeed/client-only"

// Actions
import { initiateLightspeedAuth } from "@/lib/actions/light-speed";

//data
import { isTokenValid } from "@/lib/actions/light-speed";

export default function AuthButton({ returnTo = "/protected" }: { returnTo?: string }) {
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        await initiateLightspeedAuth(returnTo);
    };

    useEffect(() => {
        if (returnTo !== "/protected") return;

        const checkTokenValidity = async () => {
            const tokenValid = await isTokenValid();
            if (tokenValid) {
                router.push(returnTo);
            }
        }
        checkTokenValidity();
    },[returnTo, router])

    return (
        <ClientOnly fallback={
            <Button
                type="submit"
                className="w-full cursor-pointer"
                disabled
            >
                Loading...
            </Button>
        }>
            <form onSubmit={handleSubmit}>
                <Button
                    type="submit"
                    className="w-full cursor-pointer"
                >
                    Connect to Lightspeed
                </Button>
            </form>
        </ClientOnly>
    )
}
