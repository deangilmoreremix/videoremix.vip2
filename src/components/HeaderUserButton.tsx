// The Clerk avatar menu for the header. Kept in its own module so the header
// can load it on demand: it is only rendered for signed-in visitors, and the
// Clerk SDK should not be in the first bundle for everyone else.
import React from "react";
import { UserButton } from "@clerk/react";

const ClerkUserButton = UserButton as unknown as React.ComponentType<{
  appearance?: unknown;
  afterSignOutUrl?: string;
}>;

const HeaderUserButton: React.FC<{ appearance?: unknown }> = ({ appearance }) => (
  <ClerkUserButton appearance={appearance} afterSignOutUrl="/" />
);

export default HeaderUserButton;
