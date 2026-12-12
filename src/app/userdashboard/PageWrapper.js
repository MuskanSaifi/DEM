'use client';

import React, { useEffect, useState } from "react";
import "./dashboard.css";
import { useRouter, useSearchParams } from 'next/navigation';
import Sidebar from "./Sidebar";
import Dashboard from "./Dashboard";
import Userprofile from "./Userprofile";
import BusinessProfile from "./Businessprofile";
import BankDetails from "./Bankdetails";
import AddProducts from "./Addproducts";
import AllProducts from "./Allproducts";
import Payments from "./Payments";
import Enquiry from "./Enquiry";
import Supportperson from "./Supportperson";
import { useDispatch, useSelector } from 'react-redux';
import { logout } from "@/app/store/userSlice";
import axios from "axios";
import UserAggrement from "./UserAggrement";
import Certificates from "./Certificates";
import Help from "./Help";

function DashboardPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeContent, setActiveContent] = useState("Dashboard");

  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.user || {});

  useEffect(() => {
    if (!token || !user) {
      router.push('/user/login');
      return undefined;
    }
    let cancelled = false;
    axios
      .get("/api/userprofile/profile/userprofile", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 401) {
          dispatch(logout());
          router.push("/user/login");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, user, router, dispatch]);

  useEffect(() => {
    const activeTab = searchParams.get('activeTab');
    if (activeTab) {
      setActiveContent(activeTab);
    }
  }, [searchParams]);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const goToTab = (tab) => {
    setActiveContent(tab);
    const params = new URLSearchParams();
    params.set("activeTab", tab);
    router.push(`/userdashboard?${params.toString()}`);
  };

  const headerTitle =
    activeContent === "Add New Product" && searchParams.get("editId")
      ? "Edit Product"
      : activeContent;

  return (
    <div className="resdes-dashboard">
      <Sidebar isSidebarOpen={isSidebarOpen} setActiveContent={goToTab} activeContent={activeContent} />
      <div className={`resdes-content ${isSidebarOpen ? "resdes-shrink" : "resdes-expand"}`}>
        <div className="resdes-header">
          <button onClick={toggleSidebar} className="resdes-hamburger" aria-label="Toggle Sidebar">
            &#9776;
          </button>
          <h1 className="text-lg mb-0">{headerTitle}</h1>
          <div className="seller-header-actions">
            <button type="button" className="seller-header-add" onClick={() => goToTab("Add New Product")}>
              + Add product
            </button>
          </div>
        </div>
        <div className="resdes-dynamic-content">
          {activeContent === "Dashboard" && <Dashboard onNavigate={goToTab} />}
          {activeContent === "Payments" && <Payments />}
          {activeContent === "User Profile" && <Userprofile />}
          {activeContent === "Business Profile" && <BusinessProfile />}
          {activeContent === "Bank Details" && <BankDetails />}
          {activeContent === "Add New Product" && (
            <AddProducts key={searchParams.get("editId") || "new"} />
          )}
          {activeContent === "My Product" && <AllProducts />}
          {activeContent === "Recieved Enquiry" && <Enquiry />}
          {activeContent === "Support Person" && <Supportperson />}
          {activeContent === "Certificates" && <Certificates />}
          {activeContent === "Help & Support" && <Help />}
         {activeContent === "Aggrement" && <UserAggrement user={user} />}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
