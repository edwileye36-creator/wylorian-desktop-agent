"use client";

import { useEffect, useState } from "react";
import { AvatarStage } from "@/components/avatar/AvatarStage";
import type { AvatarState } from "@/components/avatar/avatarState";
import { Header } from "@/components/layout/Header";

const STATES: { id: AvatarState; label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "listening", label: "Listening" },
  { id: "thinking", label: "Thinking" },
  { id: "talking", label: "Talking" },
  { id: "acting", label: "Acting on desktop" },
];

export default function AvatarPage() {
  const [state, setState] = useState<AvatarState>("idle");
  const [level, setLevel] = useState(0);

  // Stand-in for TTS amplitude until the voice pipeline is wired up.
  useEffect(() => {
    if (state !== "talking") {
      setLevel(0);
      return;
    }
    const id = setInterval(() => setLevel(0.25 + Math.random() * 0.75), 90);
    return () => clearInterval(id);
  }, [state]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header />

      <main className="flex flex-1 flex-col overflow-y-auto p-6">
        <div className="mx-auto w-full max-w-5xl">
          <h1 className="text-bytebot-bronze-light-12 mb-1 text-2xl">
            Wylorian body
          </h1>
          <p className="mb-6 max-w-2xl text-sm text-bytebot-bronze-light-11">
            A full-body rig driven by the agent&apos;s task state. The body
            thinks while a task runs, listens when it needs help, and reaches
            for the mouse when it is acting on the desktop.
          </p>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="overflow-hidden rounded-2xl border border-bytebot-bronze-light-7 bg-bytebot-bronze-light-2">
              <AvatarStage
                state={state}
                speechLevel={level}
                className="h-[520px] w-full"
              />
            </div>

            <div className="flex flex-col gap-3">
              <div className="text-xs font-medium uppercase tracking-wide text-bytebot-bronze-light-11">
                Agent state
              </div>
              {STATES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setState(option.id)}
                  className={`rounded-xl border px-4 py-2.5 text-left text-sm transition ${
                    state === option.id
                      ? "border-bytebot-bronze-light-9 bg-bytebot-bronze-light-4 text-bytebot-bronze-light-12"
                      : "border-bytebot-bronze-light-7 bg-white text-bytebot-bronze-light-11 hover:bg-bytebot-bronze-light-3"
                  }`}
                >
                  {option.label}
                </button>
              ))}

              <p className="mt-2 text-xs leading-relaxed text-bytebot-bronze-light-10">
                Drop a <code>.vrm</code> model at{" "}
                <code>public/avatar.vrm</code> and the stage swaps the
                placeholder for a rigged character with real bones and
                expressions. Without one it falls back to this procedural body.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
