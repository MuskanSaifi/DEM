"use client";

import React, { useEffect, useState } from "react";
import "./dashboard.css";
import axios from "axios";
import Link from "next/link";
import {
  Package,
  Users,
  CreditCard,
  CheckCircle2,
  Plus,
  Briefcase,
  Landmark,
  Award,
  Headphones,
  Star,
  HelpCircle,
  Bell,
  UserRound,
  ChevronRight,
  Sun,
  CloudSun,
  Moon,
  ShoppingBag,
  MessageSquare,
} from "lucide-react";

const QUICK_ACTIONS = [
  { label: "Add Product", tab: "Add New Product", icon: Plus, tone: "violet" },
  { label: "My Products", tab: "My Product", icon: Package, tone: "orange" },
  { label: "Buyer Leads", tab: "Recieved Enquiry", icon: Users, tone: "green" },
  { label: "Business Profile", tab: "Business Profile", icon: Briefcase, tone: "blue" },
  { label: "Bank Details", tab: "Bank Details", icon: Landmark, tone: "teal" },
  { label: "Payments", tab: "Payments", icon: CreditCard, tone: "pink" },
  { label: "Certificates", tab: "Certificates", icon: Award, tone: "amber" },
  { label: "Support Person", tab: "Support Person", icon: Headphones, tone: "indigo" },
  { label: "Membership", href: "/become-a-member", icon: Star, tone: "yellow" },
  { label: "Help & Support", tab: "Help & Support", icon: HelpCircle, tone: "slate" },
  { label: "My Profile", tab: "User Profile", icon: UserRound, tone: "stone" },
];

function greetingFor(name = "there") {
  const hour = new Date().getHours();
  if (hour < 12) return { text: `Good morning, ${name}`, Icon: Sun };
  if (hour < 18) return { text: `Good afternoon, ${name}`, Icon: CloudSun };
  return { text: `Good evening, ${name}`, Icon: Moon };
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const Dashboard = ({ onNavigate }) => {
  const [products, setProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState("");
  const [userdetail, setUserdetail] = useState(null);
  const [totalPayments, setTotalPayments] = useState(0);
  const [totalBuyers, setTotalBuyers] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [businessOk, setBusinessOk] = useState(false);
  const [bankOk, setBankOk] = useState(false);

  useEffect(() => {
    const fetchAllData = async () => {
      const token = localStorage.getItem("token");
      const user = JSON.parse(localStorage.getItem("user") || "null");
      const userId = user?._id;

      if (!token || !userId) {
        setLoading(false);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };

      try {
        const [profileRes, leadsRes, notificationsRes, bizRes, bankRes] = await Promise.all([
          axios.get(`/api/userprofile/profile/userprofile`, { headers }),
          axios.get(`/api/userprofile/leadandwnquiry/recieveenquiry/${userId}`),
          axios
            .get(`/api/userprofile/notifications`, { headers })
            .catch(() => ({ data: { success: false, notifications: [], unreadCount: 0 } })),
          axios.get(`/api/userprofile/profile/businessprofile`, { headers }).catch(() => null),
          axios.get(`/api/userprofile/profile/bankdetails`, { headers }).catch(() => null),
        ]);

        const userData = profileRes.data.user;
        const enquiries = leadsRes.data.data || [];

        setUserdetail(userData);
        setProducts(profileRes.data.productsLength || 0);
        setTotalPayments(userData.userPackage?.length || 0);
        setTotalBuyers(enquiries.length);

        if (notificationsRes.data.success) {
          setNotifications(notificationsRes.data.notifications || []);
          setUnreadCount(notificationsRes.data.unreadCount || 0);
        }

        const biz = bizRes?.data?.data;
        setBusinessOk(Boolean(biz?.companyName && biz?.address));
        const bank = bankRes?.data?.data;
        setBankOk(Boolean(bank?.accountNumber && bank?.ifscCode));
      } catch (error) {
        console.error("Error in dashboard fetch:", error);
        setTotalBuyers(0);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  useEffect(() => {
    const tick = () => {
      setCurrentTime(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      );
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const markNotificationAsRead = async (notificationId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `/api/userprofile/notifications`,
        { notificationId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `/api/userprofile/notifications`,
        { markAllAsRead: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const go = (tab) => {
    if (typeof onNavigate === "function") onNavigate(tab);
  };

  const displayName = userdetail?.fullname || "there";
  const firstName = displayName.split(" ")[0];
  const greet = greetingFor(firstName);
  const GreetIcon = greet.Icon;
  const company = userdetail?.companyName || "";
  const latestPkg = userdetail?.userPackage?.[userdetail.userPackage.length - 1] || null;
  const pkgExpired =
    latestPkg?.packageExpiryDate && new Date(latestPkg.packageExpiryDate).getTime() < Date.now();
  const profileOk = Boolean(userdetail?.fullname && userdetail?.mobileNumber);
  const productsOk = products > 0;
  const checks = [
    { done: profileOk, label: "Complete user profile", tab: "User Profile" },
    { done: businessOk, label: "Add business details", tab: "Business Profile" },
    { done: bankOk, label: "Add bank details", tab: "Bank Details" },
    { done: productsOk, label: "Publish your first product", tab: "Add New Product" },
    { done: Boolean(latestPkg) && !pkgExpired, label: "Activate a membership", href: "/become-a-member" },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const setupPercent = Math.round((doneCount / checks.length) * 100);
  const pendingChecks = checks.filter((c) => !c.done);
  const unreadAlerts = notifications.filter((n) => !n.isRead).slice(0, 4);

  const stats = [
    { label: "Products", value: loading ? "—" : products, hint: "Listed on marketplace", icon: Package, tab: "My Product", tone: "orange" },
    { label: "Buyer leads", value: loading ? "—" : totalBuyers, hint: "Enquiries received", icon: Users, tab: "Recieved Enquiry", tone: "green" },
    { label: "Memberships", value: loading ? "—" : totalPayments, hint: "Packages purchased", icon: CreditCard, tab: "Payments", tone: "pink" },
    { label: "Setup", value: loading ? "—" : `${setupPercent}%`, hint: "Profile completeness", icon: CheckCircle2, tab: pendingChecks[0]?.tab || "User Profile", tone: "violet" },
  ];

  return (
    <div className="seller-dash">
      <section className="seller-hero">
        <div className="seller-hero-copy">
          <p className="seller-greet">
            <GreetIcon size={16} />
            {greet.text}
            {currentTime ? <span className="seller-time">{currentTime}</span> : null}
          </p>
          <h1>{company || displayName}</h1>
          <p className="seller-hero-sub">
            {company
              ? `Welcome back, ${firstName}. Manage products, leads and membership from one place.`
              : "Complete your profile and start listing products for global buyers."}
          </p>
          <div className="seller-pkg">
            <Star size={14} />
            {latestPkg
              ? `${latestPkg.packageName} · ${pkgExpired ? "Expired" : "Active"}${
                  latestPkg.packageExpiryDate ? ` · till ${formatDate(latestPkg.packageExpiryDate)}` : ""
                }`
              : "Free listing · Upgrade to get more leads"}
          </div>
        </div>
        <div className="seller-hero-actions">
          <button type="button" className="seller-btn-primary" onClick={() => go("Add New Product")}>
            <Plus size={16} /> Add product
          </button>
          <button type="button" className="seller-btn-ghost" onClick={() => go("Recieved Enquiry")}>
            <MessageSquare size={16} /> View leads
          </button>
        </div>
      </section>

      <section className="seller-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              className={`seller-stat seller-stat-${stat.tone}`}
              onClick={() => go(stat.tab)}
            >
              <span className="seller-stat-icon">
                <Icon size={18} />
              </span>
              <strong>{stat.value}</strong>
              <span className="seller-stat-label">{stat.label}</span>
              <small>{stat.hint}</small>
            </button>
          );
        })}
      </section>

      <section>
        <div className="seller-section-head">
          <h2>Quick actions</h2>
        </div>
        <div className="seller-actions">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            const inner = (
              <>
                <span className={`seller-action-icon tone-${action.tone}`}>
                  <Icon size={18} />
                </span>
                <span>{action.label}</span>
              </>
            );
            if (action.href) {
              return (
                <Link key={action.label} href={action.href} className="seller-action">
                  {inner}
                </Link>
              );
            }
            return (
              <button
                key={action.label}
                type="button"
                className="seller-action"
                onClick={() => go(action.tab)}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      <div className="seller-split">
        {pendingChecks.length > 0 && (
          <section className="seller-panel">
            <div className="seller-section-head">
              <h2>Complete your setup</h2>
              <span>
                {doneCount}/{checks.length} · {setupPercent}%
              </span>
            </div>
            <div className="seller-progress">
              <div style={{ width: `${setupPercent}%` }} />
            </div>
            <ul className="seller-checks">
              {pendingChecks.map((item) => (
                <li key={item.label}>
                  {item.href ? (
                    <Link href={item.href}>
                      {item.label}
                      <ChevronRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={() => go(item.tab)}>
                      {item.label}
                      <ChevronRight size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {unreadAlerts.length > 0 && (
          <section className="seller-panel seller-alerts">
            <div className="seller-section-head">
              <h2>
                <Bell size={16} /> Important alerts
                {unreadCount > 0 ? <span className="seller-unread">{unreadCount}</span> : null}
              </h2>
              {unreadCount > 0 && (
                <button type="button" className="seller-linkish" onClick={markAllAsRead}>
                  Mark all read
                </button>
              )}
            </div>
            <ul className="seller-alert-list">
              {unreadAlerts.map((n) => (
                <li key={n._id}>
                  <strong>{n.title}</strong>
                  <p>{n.message}</p>
                  <div className="seller-alert-meta">
                    <small>{formatDate(n.createdAt)}</small>
                    {n.productId ? (
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationAsRead(n._id);
                          go("My Product");
                        }}
                      >
                        Update product
                      </button>
                    ) : (
                      <button type="button" onClick={() => markNotificationAsRead(n._id)}>
                        Dismiss
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <section className="seller-shortcuts">
        <button type="button" className="seller-shortcut" onClick={() => go("My Product")}>
          <ShoppingBag size={18} />
          Manage catalogue
        </button>
        <button type="button" className="seller-shortcut" onClick={() => go("Certificates")}>
          <Award size={18} />
          Certificate locker
        </button>
        <Link href="/become-a-member" className="seller-shortcut">
          <Star size={18} />
          Upgrade membership
        </Link>
        <button type="button" className="seller-shortcut" onClick={() => go("Help & Support")}>
          <HelpCircle size={18} />
          Get help
        </button>
      </section>
    </div>
  );
};

export default Dashboard;
