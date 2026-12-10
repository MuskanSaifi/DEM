"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import ClientFilterModal from "@/components/ClientFilterModal";
import BulkImportLeads from "@/components/sales/BulkImportLeads";
import DuplicateImportModal from "@/components/sales/DuplicateImportModal";
import { useSalesChatSocket } from "@/lib/salesChatSocket";
import {
  SALES_LEAD_STATUS_OPTIONS,
  formatSalesLeadStatus,
} from "@/lib/salesLeadStatus";
import "@/components/styles/sales-dashboards.css";
import { FiSearch, FiMessageCircle, FiLogOut} from "react-icons/fi";
import MetaAdsBadge from "@/components/sales/MetaAdsBadge";

function formatLocalYMD(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toDatetimeLocalValue(date) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatReminderDisplay(date) {
  if (!date) return "";
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/** Fresh = status not updated yet (stays in Fresh Data table until status changes). */
function isFreshLead(lead) {
  return (lead.status || "new") === "new";
}

/** Admin-assigned vs employee self-import / self-added. */
function getLeadOrigin(lead) {
  if (lead.source === "meta_sheet") {
    return {
      label: "Meta Leads",
      title: "Meta Leads — Google Sheet se aaya data",
      className: "bg-fuchsia-600 text-white",
    };
  }
  if (lead.source === "website_seller") {
    return {
      label: "All Seller",
      title: "All Seller — website registered seller",
      className: "bg-indigo-600 text-white",
    };
  }
  if (lead.assignedBy) {
    const adminName =
      typeof lead.assignedBy === "object" && lead.assignedBy?.fullname
        ? lead.assignedBy.fullname
        : null;
    return {
      label: "Admin",
      title: adminName
        ? `Assigned / imported by admin (${adminName})`
        : "Assigned / imported by admin",
      className: "bg-indigo-100 text-indigo-800",
    };
  }
  if (lead.source === "bulk_import") {
    return {
      label: "Self Import",
      title: "Bulk imported by you",
      className: "bg-emerald-100 text-emerald-800",
    };
  }
  return {
    label: "Self Added",
    title: "Manually added by you",
    className: "bg-slate-100 text-slate-700",
  };
}

function statusSelectClass(status) {
  if (status === "converted") return "bg-green-100 text-green-800";
  if (status === "qualified") return "bg-blue-100 text-blue-800";
  if (status === "contacted") return "bg-yellow-100 text-yellow-800";
  if (status === "lost") return "bg-red-100 text-red-800";
  if (status === "followup") return "bg-sky-100 text-sky-800";
  if (status === "proposal") return "bg-violet-100 text-violet-800";
  if (status === "not_interested") return "bg-red-100 text-red-800";
  if (status === "ringing") return "bg-orange-100 text-orange-800";
  if (status === "hotfollowup") return "bg-rose-100 text-rose-800";
  if (status === "callback") return "bg-teal-100 text-teal-800";
  return "bg-gray-100 text-gray-800";
}

function paymentSelectClass(paymentStatus) {
  if (paymentStatus === "paid") return "bg-green-100 text-green-800";
  if (paymentStatus === "partial") return "bg-amber-100 text-amber-800";
  if (paymentStatus === "not_applicable") return "bg-gray-100 text-gray-600";
  return "bg-gray-100 text-gray-800";
}

function EmployeeLeadsTable({
  title,
  sectionId,
  leads,
  headerClassName = "bg-gray-50/50",
  emptyTitle,
  emptySubtitle,
  showEmptyActions = false,
  onAddLead,
  onBulkImport,
  onUpdateContact,
  onSaveReminder,
  onSelfAssign,
  onOpenRemark,
  onStatusChange,
  onPaymentChange,
  onError,
}) {
  return (
    <div
      id={sectionId}
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
    >
      <div className={`px-6 py-4 border-b border-gray-100 ${headerClassName}`}>
        <h2 className="text-lg font-bold text-gray-900">
          {title} ({leads.length})
        </h2>
      </div>
      <div
        className="overflow-x-auto overflow-y-auto border-t border-gray-100"
        style={{ height: "500px" }}
      >
        {leads.length === 0 ? (
          <div className="sales-empty-state">
            <div className="sales-empty-state-icon">📋</div>
            <p className="font-medium text-gray-600">{emptyTitle}</p>
            <p className="text-sm mt-1 text-gray-500">{emptySubtitle}</p>
            {showEmptyActions && (
              <div className="flex flex-wrap gap-3 justify-center mt-4">
                <button
                  type="button"
                  onClick={onAddLead}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-sm transition"
                >
                  ➕ Add New Lead
                </button>
                <button
                  type="button"
                  onClick={onBulkImport}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl shadow-sm transition"
                >
                  📥 Bulk Import Leads
                </button>
              </div>
            )}
          </div>
        ) : (
          <table className="min-w-full">
            <thead className="bg-gray-50 sticky top-0 z-10 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Company
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Mobile
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  GST
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Source
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Payment
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Call Reminder
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Remarks
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm divide-gray-100">
              {leads.map((lead) => {
                const origin = getLeadOrigin(lead);
                return (
                  <tr
                    key={lead._id}
                    className={`sales-table-row-hover transition ${
                      lead.source === "meta_sheet" ? "bg-fuchsia-50" : ""
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <span>{lead.clientName}</span>
                        <MetaAdsBadge lead={lead} />
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap align-top">
                      <input
                        type="text"
                        aria-label="Company name"
                        className="sales-input-focus w-full min-w-[7rem] max-w-[14rem] border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                        defaultValue={lead.companyName || ""}
                        key={`c-${lead._id}-${lead.companyName ?? ""}`}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          const prev = (lead.companyName || "").trim();
                          if (v !== prev) {
                            onUpdateContact(lead._id, { companyName: v });
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap align-top">
                      <input
                        type="tel"
                        aria-label="Mobile number"
                        className="sales-input-focus w-full min-w-[7rem] max-w-[10rem] border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                        defaultValue={lead.mobile}
                        key={`m-${lead._id}-${lead.mobile}`}
                        onBlur={(e) => {
                          const v = e.target.value.trim().replace(/\s+/g, "");
                          if (!v) {
                            onError?.("Mobile cannot be empty");
                            e.target.value = lead.mobile;
                            return;
                          }
                          if (v !== lead.mobile) {
                            onUpdateContact(lead._id, { mobile: v });
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4">{lead.product}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{lead.gst || "-"}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        title={origin.title}
                        className={`inline-flex px-2 py-1 rounded text-xs font-medium ${origin.className}`}
                      >
                        {origin.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={lead.status}
                        onChange={(e) => onStatusChange(lead._id, e.target.value)}
                        className={`px-2 py-1 rounded text-xs font-medium border-0 cursor-pointer ${statusSelectClass(lead.status)}`}
                      >
                        {SALES_LEAD_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={lead.paymentStatus || "pending"}
                        onChange={(e) => onPaymentChange(lead._id, e.target.value)}
                        className={`px-2 py-1 rounded text-xs font-medium border-0 cursor-pointer ${paymentSelectClass(lead.paymentStatus)}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="partial">Partial</option>
                        <option value="not_applicable">N/A</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap align-top min-w-[11rem]">
                      <input
                        type="datetime-local"
                        aria-label="Call reminder date and time"
                        className="sales-input-focus w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs"
                        defaultValue={toDatetimeLocalValue(lead.callReminderAt)}
                        key={`rem-${lead._id}-${lead.callReminderAt ?? ""}`}
                        onBlur={(e) => {
                          const v = e.target.value;
                          const prev = toDatetimeLocalValue(lead.callReminderAt);
                          if (v !== prev) {
                            onSaveReminder(lead._id, v);
                          }
                        }}
                      />
                      {lead.callReminderAt && (
                        <p className="text-[10px] text-indigo-600 mt-1">
                          {formatReminderDisplay(lead.callReminderAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => onOpenRemark(lead._id)}
                        className="text-indigo-600 hover:underline font-medium text-sm"
                      >
                        {lead.remarks?.length
                          ? `${lead.remarks.length} remark(s)`
                          : "Remark"}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap space-x-2">
                      <div className="flex gap-2">
                        {!lead.assignedTo && (
                          <button
                            type="button"
                            onClick={() => onSelfAssign(lead._id)}
                            className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                          >
                            ✋ Self Assign
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenRemark(lead._id)}
                          className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                        >
                          💬 Remark
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function SalesTeamDashboard() {
  const [employee, setEmployee] = useState(null);
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [freshLeads, setFreshLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddLead, setShowAddLead] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [duplicateLeads, setDuplicateLeads] = useState([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [chatContacts, setChatContacts] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [toast, setToast] = useState(null);
  const [callReminderAlert, setCallReminderAlert] = useState(null);

const [globalSearch, setGlobalSearch] = useState("");
const [searchResults, setSearchResults] = useState([]);
const [searchLoading, setSearchLoading] = useState(false);
const [hasSearched, setHasSearched] = useState(false);

  const [formData, setFormData] = useState({
    clientName: "",
    companyName: "",
    mobile: "",
    email: "",
    state: "",
    gst: "",
    product: "",
  });
  const [filters, setFilters] = useState({
    status: "",
    search: "",
    paymentStatus: "",
    gst: "",
    dateFrom: "",
    dateTo: "",
  });
  const [showClientFilterModal, setShowClientFilterModal] = useState(false);
  const [remarkData, setRemarkData] = useState({
    remark: "",
    remarkType: "general",
  });
  const [editingRemarkIndex, setEditingRemarkIndex] = useState(null);
  const [editingRemarkText, setEditingRemarkText] = useState("");
  const [editingRemarkType, setEditingRemarkType] = useState("general");
  const chatEndRef = useRef(null);
  const shownReminderIdsRef = useRef(new Set());
  const router = useRouter();

  const remarkTypes = [
    { value: "general", label: "General" },
    { value: "call", label: "Call" },
    { value: "email", label: "Email" },
    { value: "meeting", label: "Meeting" },
    { value: "followup", label: "Follow-up" },
    { value: "other", label: "Other" },
  ];

  const currentUserId = employee?.id;

  const freshDataCount = useMemo(
    () =>
      leads.filter(
        (l) => (l.paymentStatus || "pending") !== "paid" && isFreshLead(l)
      ).length,
    [leads]
  );

  // Chat list: admins to chat with, merged with conversation data; sort unread first, then recent
  const chatList = useMemo(() => {
    const list = chatContacts.map((contact) => {
      const conv = conversations.find(
        (c) => String(c.userId) === String(contact.userId)
      );
      return {
        userId: contact.userId,
        user: contact.user,
        lastMessage: conv?.lastMessage ?? null,
        unreadCount: conv?.unreadCount ?? 0,
      };
    });
    return list.sort((a, b) => {
      if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
      if (a.unreadCount === 0 && b.unreadCount > 0) return 1;
      const timeA = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [chatContacts, conversations]);

  const { connected: socketConnected, emitNewMessage, emitMarkRead } = useSalesChatSocket(
    currentUserId,
    {
      onNewMessage: (message) => {
        const fromId = message?.from?._id || message?.from;
        const toId = message?.to?._id || message?.to;
        const isForCurrentConversation =
          selectedConversation &&
          (String(fromId) === String(selectedConversation.userId) ||
            String(toId) === String(selectedConversation.userId));
        if (isForCurrentConversation) {
          setChatMessages((prev) => {
            if (prev.some((m) => m._id === message._id)) return prev;
            return [...prev, message];
          });
        }
        const token = localStorage.getItem("salesEmployeeToken");
        if (token) fetchConversations(token);
      },
      onMessagesRead: (payload) => {
        if (selectedConversation && String(payload?.readBy) === String(selectedConversation.userId)) {
          setChatMessages((prev) =>
            prev.map((m) => ({ ...m, isRead: true }))
          );
        }
      },
    }
  );

  useEffect(() => {
    const token = localStorage.getItem("salesEmployeeToken");
    const emp = localStorage.getItem("salesEmployee");
    if (!token || !emp) {
      router.push("/sales-team-login");
      return;
    }
    setEmployee(JSON.parse(emp));
    fetchLeads(token);
    fetchConversations(token);
    fetchChatContacts(token);
  }, []);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (loading || leads.length === 0) return undefined;
    const interval = setInterval(() => {
      const now = Date.now();
      const dueLead = leads.find((lead) => {
        if (!lead.callReminderAt || lead.callReminderNotified) return false;
        const reminderTime = new Date(lead.callReminderAt).getTime();
        if (Number.isNaN(reminderTime) || reminderTime > now) return false;
        return !shownReminderIdsRef.current.has(String(lead._id));
      });
      if (dueLead) {
        shownReminderIdsRef.current.add(String(dueLead._id));
        setCallReminderAlert(dueLead);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification("Call Reminder", {
            body: `Call ${dueLead.clientName} – ${dueLead.mobile}`,
          });
        }
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [leads, loading]);

  const fetchChatContacts = async (token) => {
    try {
      const res = await fetch("/api/sales/chat/contacts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setChatContacts(data.contacts || []);
    } catch (err) {
      console.error("Fetch chat contacts error:", err);
    }
  };

  useEffect(() => {
    // Paid leads are hidden from list: only show non-paid in tables
    const visibleLeads = leads.filter(
      (lead) => (lead.paymentStatus || "pending") !== "paid"
    );
    let filtered = [...visibleLeads];
    if (filters.paymentStatus) {
      if (filters.paymentStatus === "unpaid") {
        filtered = filtered.filter(
          (lead) => ["pending", "partial"].includes(lead.paymentStatus || "pending")
        );
      } else if (filters.paymentStatus === "paid") {
        // Paid are already excluded from visible; keep empty when paid filter selected
        filtered = [];
      } else {
        filtered = filtered.filter(
          (lead) => (lead.paymentStatus || "pending") === filters.paymentStatus
        );
      }
    }
    if (filters.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(
        (lead) =>
          lead.clientName?.toLowerCase().includes(search) ||
          lead.companyName?.toLowerCase().includes(search) ||
          lead.mobile?.includes(search) ||
          lead.email?.toLowerCase().includes(search) ||
          lead.product?.toLowerCase().includes(search)
      );
    }
    if (filters.gst) {
      const gstLower = filters.gst.toLowerCase();
      filtered = filtered.filter(
        (lead) => (lead.gst || "").toLowerCase().includes(gstLower)
      );
    }
    if (filters.dateFrom || filters.dateTo) {
      const parseLocal = (ymd) => {
        if (!ymd) return null;
        const parts = ymd.split("-").map(Number);
        const [y, m, d] = parts;
        if (!y || !m || !d) return null;
        return new Date(y, m - 1, d);
      };
      const from = parseLocal(filters.dateFrom);
      const to = parseLocal(filters.dateTo);
      const start = from
        ? new Date(from.getFullYear(), from.getMonth(), from.getDate(), 0, 0, 0, 0)
        : null;
      const end = to
        ? new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999)
        : null;
      filtered = filtered.filter((lead) => {
        if (!lead.createdAt) return false;
        const t = new Date(lead.createdAt).getTime();
        if (start && t < start.getTime()) return false;
        if (end && t > end.getTime()) return false;
        return true;
      });
    }

    // Fresh Data = status still "new" (admin or self). Moves to My Leads once status updates.
    // Always keep Fresh Data visible (ignore status filter except explicit "new" focus).
    const fresh = filtered.filter(isFreshLead);
    let my = filtered.filter((lead) => !isFreshLead(lead));

    if (filters.status === "new") {
      my = [];
    } else if (filters.status) {
      my = my.filter((lead) => lead.status === filters.status);
    }

    setFreshLeads(fresh);
    setFilteredLeads(my);
  }, [leads, filters]);

  useEffect(() => {
    if (selectedConversation) {
      const token = localStorage.getItem("salesEmployeeToken");
      if (token) {
        fetchChatMessages(token, selectedConversation.userId);
        if (currentUserId) emitMarkRead(currentUserId, selectedConversation.userId);
      }
    }
  }, [selectedConversation, currentUserId]);

  useEffect(() => {
    if (showChat) {
      const token = localStorage.getItem("salesEmployeeToken");
      if (token) {
        fetchConversations(token);
        fetchChatContacts(token);
      }
    }
  }, [showChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const fetchLeads = async (token) => {
    try {
      const perfRes = await fetch("/api/sales/team/performance-check", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (perfRes.status === 403) {
        const perfData = await perfRes.json();
        localStorage.removeItem("salesEmployeeToken");
        localStorage.removeItem("salesEmployee");
        alert(perfData.message || "Your account has been deactivated.");
        router.push("/sales-team-login");
        return;
      }

      const res = await fetch("/api/sales/leads", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads);
      }
    } catch (err) {
      console.error("Fetch leads error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversations = async (token) => {
    try {
      const res = await fetch("/api/sales/chat/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setConversations(data.conversations);
      }
    } catch (err) {
      console.error("Fetch conversations error:", err);
    }
  };

  const fetchChatMessages = async (token, withUserId) => {
    try {
      const res = await fetch(
        `/api/sales/chat?with=${withUserId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (data.success) {
        setChatMessages(data.messages);
      }
    } catch (err) {
      console.error("Fetch chat error:", err);
    }
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("salesEmployeeToken");
    const { clientName, companyName, mobile, email, state, gst, product } = formData;
    if (!clientName || !mobile || !product) {
      alert("Client name, mobile, and product are required");
      return;
    }
    try {
      const res = await fetch("/api/sales/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clientName, companyName, mobile, email, state, gst: gst || undefined, product }),
      });
      const data = await res.json();
      if (data.success) {
        setToast({ type: "success", message: "Lead added successfully!" });
        setShowAddLead(false);
        setFormData({
          clientName: "",
          companyName: "",
          mobile: "",
          email: "",
          state: "",
          gst: "",
          product: "",
        });
        fetchLeads(token);
        setTimeout(() => setToast(null), 3000);
      } else {
        setToast({ type: "error", message: data.message || "Failed to add lead" });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) {
      console.error("Add lead error:", err);
    }
  };

  const handleBulkImport = async (leadsData, _assignedTo, markAsPaid = false) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch("/api/sales/leads/bulk-import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leads: leadsData,
          markAsPaid: !!markAsPaid,
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.imported > 0) {
          setToast({
            type: "success",
            message:
              data.message ||
              `${data.imported} leads imported successfully${
                data.skipped > 0 ? `, ${data.skipped} duplicate skip` : ""
              }`,
          });
          setShowBulkImport(false);
          fetchLeads(token);
          setTimeout(() => setToast(null), 5000);
        }
        if (data.duplicateLeads?.length > 0) {
          setDuplicateLeads(data.duplicateLeads);
          setShowDuplicateModal(true);
          if (data.imported === 0) {
            setToast({
              type: "error",
              message: data.message || "Saare records duplicate hain — koi upload nahi hua.",
            });
            setTimeout(() => setToast(null), 5000);
          }
        }
      } else {
        setToast({ type: "error", message: data.message || "Import failed" });
        setTimeout(() => setToast(null), 5000);
      }
    } catch (err) {
      setToast({ type: "error", message: "Import failed: " + err.message });
      setTimeout(() => setToast(null), 5000);
    }
  };

  const handleAddRemark = async (leadId) => {
    if (!remarkData.remark.trim()) {
      alert("Please enter a remark");
      return;
    }
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch(`/api/sales/leads/${leadId}/remarks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(remarkData),
      });
      const data = await res.json();
      if (data.success) {
        setShowRemarkModal(null);
        setRemarkData({ remark: "", remarkType: "general" });
        fetchLeads(token);
      }
    } catch (err) {
      console.error("Add remark error:", err);
    }
  };

  const handleSaveEditRemark = async (leadId) => {
    if (editingRemarkIndex == null || !editingRemarkText.trim()) return;
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch(`/api/sales/leads/${leadId}/remarks`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          remarkIndex: editingRemarkIndex,
          remark: editingRemarkText.trim(),
          remarkType: editingRemarkType,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditingRemarkIndex(null);
        setEditingRemarkText("");
        setEditingRemarkType("general");
        fetchLeads(token);
      } else {
        setToast({ type: "error", message: data.message || "Could not edit remark" });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) {
      console.error("Edit remark error:", err);
    }
  };

  const handleUpdateLeadContact = async (leadId, payload) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        fetchLeads(token);
        setToast({ type: "success", message: "Saved" });
        setTimeout(() => setToast(null), 2000);
      } else {
        setToast({ type: "error", message: data.message || "Could not save" });
        setTimeout(() => setToast(null), 4000);
        fetchLeads(token);
      }
    } catch (err) {
      console.error("Update lead contact error:", err);
    }
  };

  const handleSaveCallReminder = async (leadId, datetimeLocalValue) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          callReminderAt: datetimeLocalValue
            ? new Date(datetimeLocalValue).toISOString()
            : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        shownReminderIdsRef.current.delete(String(leadId));
        fetchLeads(token);
        setToast({
          type: "success",
          message: datetimeLocalValue ? "Call reminder set" : "Call reminder cleared",
        });
        setTimeout(() => setToast(null), 2000);
      } else {
        setToast({ type: "error", message: data.message || "Could not set reminder" });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) {
      console.error("Save call reminder error:", err);
    }
  };

  const dismissCallReminder = async () => {
    if (!callReminderAlert) return;
    const token = localStorage.getItem("salesEmployeeToken");
    const leadId = callReminderAlert._id;
    setCallReminderAlert(null);
    try {
      await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ callReminderNotified: true }),
      });
      fetchLeads(token);
    } catch (err) {
      console.error("Dismiss call reminder error:", err);
    }
  };

  const handleStatusChange = async (leadId, status) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      fetchLeads(token);
      setToast({ type: "success", message: "Status updated" });
      setTimeout(() => setToast(null), 2000);
    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  const handlePaymentChange = async (leadId, paymentStatus) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paymentStatus }),
      });
      fetchLeads(token);
      setToast({
        type: "success",
        message:
          paymentStatus === "paid"
            ? "Marked paid. Lead will no longer show in list."
            : "Payment status updated",
      });
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      console.error("Payment update error:", err);
    }
  };

  const handleSelfAssign = async (leadId) => {
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch(`/api/sales/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ selfAssign: true }),
      });
      const data = await res.json();
      if (data.success) {
        setToast({ type: "success", message: "Lead assigned to you!" });
        fetchLeads(token);
        setTimeout(() => setToast(null), 3000);
      } else {
        setToast({ type: "error", message: data.message || "Failed to assign" });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) {
      console.error("Self assign error:", err);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    const token = localStorage.getItem("salesEmployeeToken");
    try {
      const res = await fetch("/api/sales/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: selectedConversation.userId,
          message: newMessage,
          toType: "SalesAdmin",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewMessage("");
        setChatMessages((prev) => [...prev, data.message]);
        if (currentUserId && selectedConversation)
          emitNewMessage(selectedConversation.userId, data.message);
        const token = localStorage.getItem("salesEmployeeToken");
        if (token) fetchConversations(token);
      }
    } catch (err) {
      console.error("Send message error:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("salesEmployeeToken");
    localStorage.removeItem("salesEmployee");
    router.push("/sales-team-login");
  };

const handleGlobalSearch = async () => {
  if (!globalSearch.trim()) return;

  const token = localStorage.getItem("salesEmployeeToken");
  setSearchLoading(true);
  setHasSearched(true);   // ✅ mark that search was triggered

  try {
    const res = await fetch(`/api/sales/leads/search?q=${globalSearch}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();

    if (data.success) {
      setSearchResults(data.leads);
    }
  } catch (err) {
    console.error("Search error:", err);
  } finally {
    setSearchLoading(false);
  }
};

const handleClearSearch = () => {
  setGlobalSearch("");
  setSearchResults([]);
  setHasSearched(false);   // ✅ reset search state
};
useEffect(() => {
  const token = localStorage.getItem("salesEmployeeToken");

  if (globalSearch.trim().length < 5) {
    setSearchResults([]);
    setHasSearched(false);
    return;
  }

  setSearchLoading(true);

  const debounce = setTimeout(async () => {
    try {
      const res = await fetch(
        `/api/sales/leads/search?q=${globalSearch}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (data.success) {
        setSearchResults(data.leads);
        setHasSearched(true);
      }
    } catch (err) {
      console.error("Live search error:", err);
    } finally {
      setSearchLoading(false);
    }
  }, 400);

  return () => clearTimeout(debounce);
}, [globalSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <div className="sales-spinner" />
        <p className="text-gray-500 font-medium">Loading dashboard…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`sales-toast-enter fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 ${
            toast.type === "success"
              ? "bg-emerald-500 text-white"
              : "bg-red-500 text-white"
          }`}
        >
          <span className="text-lg">{toast.type === "success" ? "✓" : "✕"}</span>
          <span className="font-medium">{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="ml-2 p-1 rounded-lg hover:bg-white/20 transition"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      <DuplicateImportModal
        open={showDuplicateModal}
        duplicates={duplicateLeads}
        onClose={() => {
          setShowDuplicateModal(false);
          setDuplicateLeads([]);
        }}
      />
      <header className="bg-gradient-to-r from-indigo-600 to-indigo-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap justify-between items-center gap-4">
      <div className="flex items-center gap-3">

<div className="flex items-center gap-4">

  {/* Avatar with Active Dot */}
  <div className="relative">
    <div className="h-11 w-11 flex items-center justify-center rounded-full 
        bg-gradient-to-br from-indigo-400 to-indigo-700 
        text-white font-bold text-sm shadow-lg">
      {employee?.fullname?.charAt(0)?.toUpperCase()}
    </div>

    {/* Active Indicator */}
    <span className="absolute bottom-0 right-0 h-3 w-3 
        bg-green-400 border-2 border-white rounded-full">
    </span>
  </div>

  {/* Employee Info */}
  <div className="flex flex-col leading-tight">
    <span className="text-xs text-indigo-200 tracking-wide uppercase">
      Sales Executive
    </span>
    <span className="text-xl font-semibold text-white">
      Welcome back, {employee?.fullname}
    </span>
  </div>

</div>

</div>
          <div className="flex items-center gap-3">
          <button
  type="button"
  onClick={() => setShowClientFilterModal(true)}
  className="group px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl font-medium transition border border-white/20 flex items-center gap-2"
>
  <FiSearch className="text-white text-lg transition-transform duration-200 group-hover:scale-110" />
  <span>Filter Paid Clients</span>
</button>
<div className="relative w-80">
  <input
    type="text"
    placeholder="Search by GST, Mobile, Company..."
    value={globalSearch}
    onChange={(e) => setGlobalSearch(e.target.value)}
    className="w-full px-4 py-2 rounded-xl border text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
  />

  {searchLoading && (
    <div className="absolute right-3 top-2.5">
      <div className="animate-spin h-4 w-4 border-2 border-indigo-500 border-t-transparent rounded-full"></div>
    </div>
  )}

  {globalSearch.length >= 5 && searchResults.length > 0 && (
    <div className="absolute top-full mt-2 w-full bg-white border rounded-xl shadow-xl z-50 max-h-80 overflow-y-auto">
      {searchResults.map((lead) => (
        <div
          key={lead._id}
          onClick={() => {
            setGlobalSearch(lead.mobile);
          }}
          className="px-4 py-3 hover:bg-indigo-50 cursor-pointer border-b last:border-none"
        >
          <div className="font-semibold text-gray-800">
            {lead.clientName}
          </div>

          <div className="text-sm text-gray-600">
            {lead.mobile}
          </div>

          <div className="text-xs text-gray-500">
            {lead.companyName}
          </div>
        </div>
      ))}
    </div>
  )}
</div>
            <ClientFilterModal
              isOpen={showClientFilterModal}
              onClose={() => setShowClientFilterModal(false)}
              onApply={(vals) => {
                const parts = [vals.name, vals.email, vals.phone, vals.businessName].filter(Boolean);
                setFilters((f) => ({
                  ...f,
                  search: parts.join(" "),
                  paymentStatus: vals.paymentStatus || "",
                }));
                // Modal stays open so user can see search result
              }}
            />
    <button
  onClick={() => setShowChat(!showChat)}
  className="group px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl font-medium transition relative border border-white/20 flex items-center gap-2"
>
  <FiMessageCircle className="text-lg transition-transform duration-200 group-hover:scale-110" />
  <span>Chat</span>

  {socketConnected && (
    <span className="h-2 w-2 rounded-full bg-green-400" title="Connected" />
  )}

  {chatList.some((c) => c.unreadCount > 0) && (
    <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full min-w-[1.25rem] h-5 px-1.5 text-xs flex items-center justify-center font-bold shadow">
      {chatList.reduce((sum, c) => sum + c.unreadCount, 0)}
    </span>
  )}
</button>
      
 <button
  onClick={handleLogout}
  className="group px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition shadow flex items-center gap-2"
>
  <FiLogOut className="text-lg transition-transform duration-200 group-hover:translate-x-1" />
  <span>Logout</span>
</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* SEARCH RESULT SECTION */}
<div className="mt-6 mb-6">

 {searchLoading && (
    <div className="text-center py-6 text-gray-500 font-medium">
      Searching records...
    </div>
  )}

  {!searchLoading && hasSearched && searchResults.length === 0 && (
    <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-xl text-center font-medium shadow-sm">
      No client found for "{globalSearch}"
    </div>
  )}

{!searchLoading && hasSearched && searchResults.length > 0 && (
      <div className="bg-white shadow-lg rounded-2xl overflow-hidden border border-gray-200">
      <div className="px-6 py-4 bg-indigo-600 text-white font-semibold text-lg">
        Existing Client Found
      </div>

      <table className="w-full text-sm text-left">
        <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
          <tr>
            <th className="px-6 py-3">Client</th>
            <th className="px-6 py-3">Company</th>
            <th className="px-6 py-3">Mobile</th>
            <th className="px-6 py-3">GST</th>
            <th className="px-6 py-3">Status</th>
            <th className="px-6 py-3">Payment</th>
            <th className="px-6 py-3">Assigned</th>
          </tr>
        </thead>

        <tbody>
          {searchResults.map((lead) => (
            <tr
              key={lead._id}
              className="border-t hover:bg-gray-50 transition"
            >
              <td className="px-6 py-4 font-medium text-gray-800">
                <div className="flex flex-col gap-1">
                  <span>{lead.clientName}</span>
                  <MetaAdsBadge lead={lead} />
                </div>
              </td>
              <td className="px-6 py-4">{lead.companyName}</td>
              <td className="px-6 py-4">{lead.mobile}</td>
              <td className="px-6 py-4">{lead.gst || "-"}</td>

              <td className="px-6 py-4">
                <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-600">
                  {formatSalesLeadStatus(lead.status)}
                </span>
              </td>

              <td className="px-6 py-4">
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    lead.paymentStatus === "paid"
                      ? "bg-green-100 text-green-600"
                      : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {lead.paymentStatus}
                </span>
              </td>

              <td className="px-6 py-4">
                {lead.assignedTo ? (
                  <span className="text-emerald-600 font-medium">
                    {lead.assignedTo.fullname}
                  </span>
                ) : (
                  <span className="text-red-500">
                    Unassigned
                    <br />
                    <small className="text-gray-500">
                      (Created by {lead.createdBy?.fullname})
                    </small>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
        {/* Filters */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value })
                }
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-gray-50/50 focus:bg-white transition"
              >
                <option value="">All Status</option>
                {SALES_LEAD_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Payment</label>
              <select
                value={filters.paymentStatus}
                onChange={(e) =>
                  setFilters({ ...filters, paymentStatus: e.target.value })
                }
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-gray-50/50 focus:bg-white transition"
              >
                <option value="">All</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
                <option value="not_applicable">N/A</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Search</label>
              <input
                type="text"
                placeholder="Name, email, phone, company, product…"
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm placeholder:text-gray-400 bg-gray-50/50 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">GST</label>
              <input
                type="text"
                value={filters.gst}
                onChange={(e) => setFilters({ ...filters, gst: e.target.value })}
                placeholder="Search by GST"
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm placeholder:text-gray-400 bg-gray-50/50 focus:bg-white transition"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() =>
                  setFilters({
                    status: "",
                    paymentStatus: "",
                    search: "",
                    gst: "",
                    dateFrom: "",
                    dateTo: "",
                  })
                }
                className="sales-btn-primary px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg border border-gray-200 transition"
              >
                Clear Filters
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">From date</label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) =>
                  setFilters({ ...filters, dateFrom: e.target.value })
                }
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-gray-50/50 focus:bg-white transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">To date</label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) =>
                  setFilters({ ...filters, dateTo: e.target.value })
                }
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-gray-50/50 focus:bg-white transition"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const t = formatLocalYMD();
                  setFilters((f) => ({ ...f, dateFrom: t, dateTo: t }));
                }}
                className="sales-btn-primary px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition text-sm"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilters((f) => ({ ...f, dateFrom: "", dateTo: "" }))
                }
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg border border-gray-200 transition text-sm"
              >
                All dates
              </button>
            </div>
          </div>
        </div>

        {/* My Summary – status cards clickable to filter */}
        {leads.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 xl:grid-cols-10 gap-3 mb-6">
            <button
              type="button"
              onClick={() => {
                setFilters((f) => ({ ...f, status: "new", paymentStatus: "" }));
                requestAnimationFrame(() => {
                  document
                    .getElementById("fresh-data-section")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                });
              }}
              className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-cyan-500 text-left"
            >
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fresh Data</div>
              <div className="mt-1 text-xl font-bold text-cyan-700">{freshDataCount}</div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "", paymentStatus: "" }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-indigo-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Assigned to me</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => (l.paymentStatus || "pending") !== "paid").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "contacted", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-amber-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Contacted</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "contacted").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: f.status, paymentStatus: "paid" }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-emerald-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Paid</div>
              <div className="mt-1 text-xl font-bold text-emerald-600">
                {leads.filter((l) => l.paymentStatus === "paid").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "converted", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-indigo-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Converted</div>
              <div className="mt-1 text-xl font-bold text-indigo-600">
                {leads.filter((l) => l.status === "converted").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "followup", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-sky-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Follow-up</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "followup").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "proposal", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-violet-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Proposal</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "proposal").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "not_interested", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-red-400 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Not interested</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "not_interested").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "ringing", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-orange-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Ringing</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "ringing").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "hotfollowup", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-rose-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Hot follow-up</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "hotfollowup").length}
              </div>
            </button>
            <button type="button" onClick={() => setFilters((f) => ({ ...f, status: "callback", paymentStatus: f.paymentStatus }))} className="sales-card-hover bg-white p-4 rounded-xl shadow-sm border-l-4 border-teal-500 text-left">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Call Back</div>
              <div className="mt-1 text-xl font-bold text-gray-900">
                {leads.filter((l) => l.status === "callback").length}
              </div>
            </button>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => {
              setShowAddLead(!showAddLead);
              setShowBulkImport(false);
            }}
            className="sales-btn-primary px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-sm transition flex items-center gap-2"
          >
            {showAddLead ? "✕ Cancel" : "➕ Add New Lead"}
          </button>
          <button
            onClick={() => {
              setShowBulkImport(!showBulkImport);
              setShowAddLead(false);
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl
            bg-gradient-to-r from-emerald-500 to-green-700
            text-white font-semibold shadow-md hover:shadow-xl
            hover:-translate-y-0.5 transition-all duration-200"
          >
            📥 {showBulkImport ? "Cancel Import" : "Bulk Import Leads"}
          </button>
        </div>

        {showBulkImport && (
          <div className="mb-6">
            <BulkImportLeads onImport={handleBulkImport} />
          </div>
        )}

        {showAddLead && (
          <form
            onSubmit={handleAddLead}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6"
          >
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add New Lead</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Client Name *"
                required
                value={formData.clientName}
                onChange={(e) =>
                  setFormData({ ...formData, clientName: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Company Name"
                value={formData.companyName}
                onChange={(e) =>
                  setFormData({ ...formData, companyName: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="tel"
                placeholder="Mobile *"
                required
                value={formData.mobile}
                onChange={(e) =>
                  setFormData({ ...formData, mobile: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="State"
                value={formData.state}
                onChange={(e) =>
                  setFormData({ ...formData, state: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="GST (optional)"
                value={formData.gst}
                onChange={(e) =>
                  setFormData({ ...formData, gst: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Product name *"
                required
                value={formData.product}
                onChange={(e) =>
                  setFormData({ ...formData, product: e.target.value })
                }
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2.5 text-sm sm:col-span-2"
              />
            </div>
            <button
              type="submit"
              className="mt-5 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-sm transition"
            >
              Add Lead
            </button>
          </form>
        )}

        <div className="space-y-6">
          <EmployeeLeadsTable
            sectionId="fresh-data-section"
            title="Fresh Data"
            headerClassName="bg-cyan-50/80"
            leads={freshLeads}
            emptyTitle={
              freshDataCount === 0
                ? "No fresh data"
                : "No fresh data match your filters"
            }
            emptySubtitle={
              freshDataCount === 0
                ? "New imports and assigned leads with status not updated will appear here."
                : "Try clearing search or date filters."
            }
            onUpdateContact={handleUpdateLeadContact}
            onSaveReminder={handleSaveCallReminder}
            onSelfAssign={handleSelfAssign}
            onOpenRemark={setShowRemarkModal}
            onStatusChange={handleStatusChange}
            onPaymentChange={handlePaymentChange}
            onError={(message) => {
              setToast({ type: "error", message });
              setTimeout(() => setToast(null), 3000);
            }}
          />
          <EmployeeLeadsTable
            sectionId="my-leads-section"
            title="My Leads"
            leads={filteredLeads}
            emptyTitle={
              leads.length === 0
                ? "No leads yet"
                : "No leads match your filters"
            }
            emptySubtitle={
              leads.length === 0
                ? "Add your first lead to get started."
                : "Fresh data stays above until you update status."
            }
            showEmptyActions={leads.length === 0}
            onAddLead={() => {
              setShowAddLead(true);
              setShowBulkImport(false);
            }}
            onBulkImport={() => {
              setShowBulkImport(true);
              setShowAddLead(false);
            }}
            onUpdateContact={handleUpdateLeadContact}
            onSaveReminder={handleSaveCallReminder}
            onSelfAssign={handleSelfAssign}
            onOpenRemark={setShowRemarkModal}
            onStatusChange={handleStatusChange}
            onPaymentChange={handlePaymentChange}
            onError={(message) => {
              setToast({ type: "error", message });
              setTimeout(() => setToast(null), 3000);
            }}
          />
        </div>
      </main>

      {/* Remark Modal – all remarks shown inside modal, same as admin */}
      {showRemarkModal && (() => {
        const leadForRemark = leads.find((l) => l._id === showRemarkModal);
        const remarksList = leadForRemark?.remarks || [];
        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
              <div className="px-6 py-4 border-b flex justify-between items-center flex-shrink-0">
                <h2 className="text-lg font-bold text-gray-900">Remarks {leadForRemark ? `– ${leadForRemark.clientName}` : ""}</h2>
                <button type="button" onClick={() => { setShowRemarkModal(null); setRemarkData({ remark: "", remarkType: "general" }); setEditingRemarkIndex(null); }} className="text-gray-500 hover:text-gray-700 rounded-full p-1" aria-label="Close">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 min-h-0">
                {remarksList.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase">All remarks</p>
                    {remarksList.map((r, idx) => {
                      const isFromTeam = r.addedByType === "SalesEmployee";
                      const canEdit = isFromTeam && (String(r.addedBy?._id ?? r.addedBy) === String(employee?.id));
                      const isEditing = editingRemarkIndex === idx;
                      return (
                        <div
                          key={idx}
                          className={`flex ${isFromTeam ? "justify-end" : "justify-start"}`}
                        >
                          <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm border ${
                            isFromTeam
                              ? "bg-indigo-50 border-indigo-200 text-indigo-900"
                              : "bg-gray-50 border-gray-200 text-gray-800"
                          }`}>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-gray-500">
                                {isFromTeam ? "Team" : "Admin"}
                              </span>
                              {canEdit && !isEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRemarkIndex(idx);
                                    setEditingRemarkText(r.remark || "");
                                    setEditingRemarkType(r.remarkType || "general");
                                  }}
                                  className="text-xs text-indigo-600 hover:underline"
                                >
                                  Edit
                                </button>
                              )}
                            </div>
                            {isEditing ? (
                              <div className="mt-2 space-y-2">
                                <select
                                  value={editingRemarkType}
                                  onChange={(e) => setEditingRemarkType(e.target.value)}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                >
                                  {remarkTypes.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                  ))}
                                </select>
                                <textarea
                                  value={editingRemarkText}
                                  onChange={(e) => setEditingRemarkText(e.target.value)}
                                  rows={2}
                                  className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                                />
                                <div className="flex gap-2">
                                  <button type="button" onClick={() => handleSaveEditRemark(showRemarkModal)} className="text-xs px-2 py-1 bg-indigo-600 text-white rounded">Save</button>
                                  <button type="button" onClick={() => { setEditingRemarkIndex(null); setEditingRemarkText(""); }} className="text-xs px-2 py-1 bg-gray-200 rounded">Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <span className="font-semibold text-indigo-600"> · {r.remarkType}:</span>{" "}
                                <span>{r.remark}</span>
                                {r.editedAt && (
                                  <span className="block text-xs text-gray-500 italic">Edited</span>
                                )}
                                {r.createdAt && (
                                  <span className="block text-xs text-gray-400 mt-1">
                                    {new Date(r.createdAt).toLocaleString()}
                                    {r.editedAt ? ` · Edited ${new Date(r.editedAt).toLocaleString()}` : ""}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No remarks yet.</p>
                )}
                <div className="border-t pt-4 mt-4 flex-shrink-0">
                  <p className="text-xs font-semibold text-gray-500 mb-2">Add new remark</p>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Remark Type</label>
                    <select value={remarkData.remarkType} onChange={(e) => setRemarkData({ ...remarkData, remarkType: e.target.value })} className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm">
                      {remarkTypes.map((type) => (<option key={type.value} value={type.value}>{type.label}</option>))}
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Remark</label>
                    <textarea value={remarkData.remark} onChange={(e) => setRemarkData({ ...remarkData, remark: e.target.value })} rows={3} className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm placeholder:text-gray-400" placeholder="Enter your remark…" />
                  </div>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => handleAddRemark(showRemarkModal)} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition">Add</button>
                    <button type="button" onClick={() => { setShowRemarkModal(null); setRemarkData({ remark: "", remarkType: "general" }); }} className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition">Cancel</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Chat Modal */}
      {showChat && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-2xl h-[600px] flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">Chat with Admin</h2>
              <button
                onClick={() => {
                  setShowChat(false);
                  setSelectedConversation(null);
                }}
                className="text-gray-500"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-1 overflow-hidden">
              <div className="w-1/3 border-r overflow-y-auto">
                {chatList.length === 0 ? (
                  <div className="p-4 text-sm text-gray-500 text-center">
                    Loading contacts…
                  </div>
                ) : (
                  chatList.map((conv) => (
                  <div
                    key={conv.userId}
                    onClick={() => setSelectedConversation(conv)}
                    className={`p-3 cursor-pointer hover:bg-gray-100 ${
                      selectedConversation?.userId === conv.userId
                        ? "bg-blue-50"
                        : ""
                    }`}
                  >
                    <div className="font-semibold">
                      {conv.user?.fullname || "Admin"}
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {conv.lastMessage?.message || "No messages yet"}
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="text-xs bg-red-500 text-white rounded-full px-2 py-1">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                )))}
              </div>
              <div className="flex-1 flex flex-col">
                {selectedConversation ? (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                      {chatMessages.map((msg) => (
                        <div
                          key={msg._id}
                          className={`flex ${
                            String(msg.from._id) === String(employee?.id)
                              ? "justify-end"
                              : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-xs rounded-lg p-2 ${
                              String(msg.from._id) === String(employee?.id)
                                ? "bg-blue-500 text-white"
                                : "bg-gray-200"
                            }`}
                          >
                            <div className="text-xs opacity-75">
                              {msg.from.fullname}
                            </div>
                            <div>{msg.message}</div>
                            <div className="text-xs opacity-75 mt-1 flex items-center justify-between gap-2">
                              <span>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                              {String(msg.from._id) === String(employee?.id) && (
                                <span className={msg.isRead ? "text-blue-200" : "text-white/80"}>
                                  {msg.isRead ? "✓✓ Read" : "✓ Sent"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="p-4 border-t flex gap-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === "Enter") handleSendMessage();
                        }}
                        placeholder="Type a message..."
                        className="flex-1 border rounded px-3 py-2"
                      />
                      <button
                        onClick={handleSendMessage}
                        className="px-4 py-2 bg-blue-600 text-white rounded"
                      >
                        Send
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-400">
                    Select a conversation
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Call reminder popup */}
      {callReminderAlert && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border-2 border-indigo-500 animate-pulse">
            <div className="px-6 py-4 bg-indigo-600 text-white rounded-t-2xl">
              <h2 className="text-lg font-bold">📞 Call Reminder</h2>
              <p className="text-sm text-indigo-100 mt-1">It&apos;s time to call this lead</p>
            </div>
            <div className="px-6 py-5 space-y-3 text-sm">
              <p>
                <span className="font-semibold text-gray-700">Client:</span>{" "}
                {callReminderAlert.clientName}
              </p>
              {callReminderAlert.companyName && (
                <p>
                  <span className="font-semibold text-gray-700">Company:</span>{" "}
                  {callReminderAlert.companyName}
                </p>
              )}
              <p>
                <span className="font-semibold text-gray-700">Mobile:</span>{" "}
                <a
                  href={`tel:${callReminderAlert.mobile}`}
                  className="text-indigo-600 font-medium hover:underline"
                >
                  {callReminderAlert.mobile}
                </a>
              </p>
              {callReminderAlert.product && (
                <p>
                  <span className="font-semibold text-gray-700">Product:</span>{" "}
                  {callReminderAlert.product}
                </p>
              )}
              <p className="text-xs text-gray-500">
                Scheduled: {formatReminderDisplay(callReminderAlert.callReminderAt)}
              </p>
            </div>
            <div className="px-6 pb-6 flex flex-wrap gap-3">
              <a
                href={`tel:${callReminderAlert.mobile}`}
                className="flex-1 min-w-[120px] text-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl transition"
              >
                Call Now
              </a>
              <button
                type="button"
                onClick={dismissCallReminder}
                className="flex-1 min-w-[120px] px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
