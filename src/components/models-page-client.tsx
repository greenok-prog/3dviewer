"use client";

import { useState, useEffect } from "react";
import AddStandDialog from "./add-stand-dialog";
import ModelsGrid from "./models-grid";
import PinPrompt from "./pin-prompt";
import { Button } from "./ui/button";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";
import { useT } from "@/lib/i18n";
import LangSwitch from "./lang-switch";

export default function ModelsPageClient() {
  const t = useT();
  const [authorized, setAuthorized] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  useEffect(() => {
    const verified = localStorage.getItem("pinVerified");
    if (verified === "true") {
      setAuthorized(true);
    }
  }, []);

  const handleAddSuccess = () => {};
  const authSuccess = () => {
    setAuthorized(true);
    setAuthModalOpen(false);
  };
  const handleAuthClick = () => {
    setAuthModalOpen(true);
  };

  if (authModalOpen) {
    return <PinPrompt onSuccess={() => authSuccess()} />;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between md:flex-row flex-col gap-4 items-center mb-8 px-2">
        <Link href="/build">
          <Button
            size="lg"
            className="h-14 px-8 text-lg font-semibold shadow-lg shadow-white/10"
          >
            {t("Build Your Stand")}
          </Button>
        </Link>

        <div className="md:flex-row flex-col flex items-center gap-4">
          <a
            href="https://wa.me/77071131139"
            className="flex gap-2 items-center hover:text-green-600  hover:fill-green-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              height="16"
              width="14.25"
              viewBox="0 0 448 512"
            >
              <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
            </svg>
            <span>+7 707 113 1139</span>
          </a>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex gap-2 items-end hover:text-blue-600  hover:fill-blue-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              height="18"
              width="18"
              viewBox="0 0 640 640"
              className="mb-0.5"
            >
              <path d="M125.4 128C91.5 128 64 155.5 64 189.4C64 190.3 64 191.1 64.1 192L64 192L64 448C64 483.3 92.7 512 128 512L512 512C547.3 512 576 483.3 576 448L576 192L575.9 192C575.9 191.1 576 190.3 576 189.4C576 155.5 548.5 128 514.6 128L125.4 128zM528 256.3L528 448C528 456.8 520.8 464 512 464L128 464C119.2 464 112 456.8 112 448L112 256.3L266.8 373.7C298.2 397.6 341.7 397.6 373.2 373.7L528 256.3zM112 189.4C112 182 118 176 125.4 176L514.6 176C522 176 528 182 528 189.4C528 193.6 526 197.6 522.7 200.1L344.2 335.5C329.9 346.3 310.1 346.3 295.8 335.5L117.3 200.1C114 197.6 112 193.6 112 189.4z" />
            </svg>
            <span>{CONTACT_EMAIL}</span>
          </a>
          <LangSwitch light />
          {!authorized ? (
            <Button onClick={handleAuthClick}>{t("Sign in")}</Button>
          ) : (
            <AddStandDialog onSuccess={handleAddSuccess} />
          )}
        </div>
      </div>
      <ModelsGrid />
    </div>
  );
}
