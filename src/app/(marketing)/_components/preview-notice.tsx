"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactElement, RefObject } from "react";
import { Button } from "@/components/ui/button";

const messages = {
  "Plan My Wedding":
    "Wedding workspaces are coming soon. For now, explore Aarav and Meera’s example wedding to see how planning will work.",
  "Log In":
    "Sign-in will be available when wedding workspaces open. You can explore the preview without an account.",
  "Privacy Policy": "Our privacy policy will be available before account registration opens.",
  "Terms of Service": "Our terms of service will be available before account registration opens.",
  Contact: "Our support inbox is coming soon. You can find answers to common questions in the FAQ.",
};

export function PreviewNotice({
  action,
  children,
  returnFocus,
}: {
  action: keyof typeof messages;
  children: ReactElement;
  returnFocus?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-emerald-deep/45" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            // The mobile menu hides the login trigger when the dialog opens.
            if (returnFocus?.current) {
              event.preventDefault();
              returnFocus.current.focus();
            }
          }}
          className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[min(26rem,90vw)] -translate-1/2 overflow-auto rounded-3xl bg-ivory p-7 shadow-preview"
        >
          <Dialog.Title className="pr-7 font-display text-4xl text-forest">{action}</Dialog.Title>
          <Dialog.Description className="my-5 leading-relaxed text-muted">
            {messages[action]}
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button>Got it</Button>
          </Dialog.Close>
          <Dialog.Close
            aria-label="Close"
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full text-forest hover:bg-sage"
          >
            <X size={20} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
