"use client";

import {MotionConfig} from "framer-motion";
import type {ReactNode} from "react";
import {Navbar} from "./Navbar";
import {Footer} from "./Footer";

export function AppShell({children}: {children: ReactNode}) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-white">
        <div className="container mx-auto flex max-w-7xl flex-1 flex-col px-4">
          <Navbar />
          <main className="flex-1">{children}</main>
        </div>
        <Footer />
      </div>
    </MotionConfig>
  );
}
