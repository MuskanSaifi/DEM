// src/components/LayoutWrapper.js
"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";

const LayoutWrapper = ({ children }) => {
  const pathname = usePathname();

  const hideChrome =
    pathname === "/about" ||
    pathname === "/dashboard" ||
    pathname === "/support-dashboard" ||
    pathname === "/about/aboutstudent" ||
    pathname === "/about/aboutcollege";

  const isAppShell =
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/userdashboard") ||
    pathname?.startsWith("/buyerdashboard") ||
    pathname?.startsWith("/sales-admin") ||
    pathname?.startsWith("/sales-team") ||
    pathname?.startsWith("/support-dashboard");

  useEffect(() => {
    if (isAppShell) {
      document.body.classList.remove("ui-modern");
      return;
    }
    document.body.classList.add("ui-modern");
    return () => document.body.classList.remove("ui-modern");
  }, [isAppShell]);

  if (hideChrome) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />

      {children}

      {pathname !== "/userdashboard" && <Footer />}
    </>
  );
};

export default LayoutWrapper;
