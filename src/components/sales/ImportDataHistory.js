"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import MetaAdsBadge from "@/components/sales/MetaAdsBadge";

function formatDisplayDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function SourceBadge({ source }) {
  if (source === "meta_sheet") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-fuchsia-100 text-fuchsia-800">
        Meta Leads
      </span>
    );
  }
  if (source === "website_seller") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
        All Seller
      </span>
    );
  }
  if (source === "bulk_import") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
        Sheet Import
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-sky-100 text-sky-800">
      Single
    </span>
  );
}

function addedByLabel(lead) {
  if (lead?.source === "meta_sheet") return "Meta Leads";
  if (lead?.source === "website_seller") return "All Seller";
  if (lead?.createdBy?.fullname) return lead.createdBy.fullname;
  if (lead?.source === "bulk_import") return "Admin · Sheet";
  return "Admin";
}

function isPaidWebsiteSeller(lead) {
  if (lead?.source !== "website_seller") return false;
  return lead.sellerPayment === "paid" || lead.paymentStatus === "paid";
}

function sellerPaymentLabel(lead) {
  return isPaidWebsiteSeller(lead) ? "paid" : "unpaid";
}

function addedByKey(lead) {
  if (lead?.source === "meta_sheet") return "meta-sheet";
  if (lead?.source === "website_seller") return "all-seller";
  if (lead?.createdBy?._id) return String(lead.createdBy._id);
  if (lead?.source === "bulk_import") return "admin-sheet";
  return "admin";
}

function HeaderCheck({ allSelected, someSelected, onToggle, disabled }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = someSelected && !allSelected;
    }
  }, [someSelected, allSelected]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={allSelected}
      disabled={disabled}
      onChange={onToggle}
      className="rounded"
    />
  );
}

function BulkSelectBar({ selectableLeads, selectedLeadIds, onSelectIds }) {
  const [customN, setCustomN] = useState("");
  const total = selectableLeads.length;
  const selectedCount = selectedLeadIds.length;

  const selectCount = (n) => {
    const count = Math.min(Math.max(0, Number(n) || 0), total);
    onSelectIds(selectableLeads.slice(0, count).map((l) => l._id));
  };

  const applyCustom = () => {
    const n = parseInt(String(customN).replace(/,/g, "").trim(), 10);
    if (!Number.isFinite(n) || n < 1) return;
    selectCount(n);
  };

  const isPresetActive = (n) => selectedCount === n && n > 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        Quick select
      </span>
      {[50, 100, 500].map((n) => (
        <button
          key={n}
          type="button"
          disabled={total === 0}
          onClick={() => selectCount(n)}
          className={`px-2.5 py-1.5 text-sm font-semibold rounded-lg border disabled:opacity-50 ${
            isPresetActive(n)
              ? "bg-cyan-600 text-white border-cyan-600"
              : "bg-white border-gray-300 hover:bg-cyan-50 hover:border-cyan-400"
          }`}
        >
          {n}
        </button>
      ))}
      <div className="flex items-center gap-1">
        <input
          type="number"
          min="1"
          inputMode="numeric"
          placeholder="Custom"
          value={customN}
          disabled={total === 0}
          onChange={(e) => setCustomN(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applyCustom();
            }
          }}
          className="sales-input-focus w-[92px] border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
          aria-label="Custom lead count"
        />
        <button
          type="button"
          disabled={total === 0 || !String(customN).trim()}
          onClick={applyCustom}
          className="px-2.5 py-1.5 text-sm font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          Select
        </button>
      </div>
      <button
        type="button"
        onClick={() => selectCount(total)}
        disabled={total === 0}
        className={`px-2.5 py-1.5 text-sm font-medium rounded-lg border disabled:opacity-50 ${
          selectedCount === total && total > 0
            ? "bg-cyan-600 text-white border-cyan-600"
            : "bg-white border-gray-300 hover:bg-gray-50"
        }`}
      >
        All ({total})
      </button>
      <button
        type="button"
        onClick={() => onSelectIds([])}
        disabled={selectedCount === 0}
        className="px-2.5 py-1.5 text-sm font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
      >
        Clear
      </button>
      {selectedCount > 0 && (
        <span className="text-xs font-medium text-amber-800">
          {selectedCount} of {total} selected
        </span>
      )}
    </div>
  );
}

function AssignBar({
  selectedCount,
  employees,
  assignTo,
  setAssignTo,
  employeeSearch,
  setEmployeeSearch,
  showAssignDropdown,
  setShowAssignDropdown,
  assigning,
  onAssign,
  onUnassign,
  showUnassign = false,
}) {
  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) => (e.fullname || "").toLowerCase().includes(q));
  }, [employees, employeeSearch]);

  const selectedAssignEmployee = employees.find((e) => e._id === assignTo);

  if (selectedCount === 0) return null;

  return (
    <div className="px-4 py-2.5 border-t bg-amber-50 flex flex-wrap items-center gap-3 flex-shrink-0">
      <span className="font-semibold text-amber-900 text-sm">
        {selectedCount} selected
      </span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowAssignDropdown((p) => !p)}
          className="sales-input-focus border-2 border-amber-400 rounded-xl px-4 py-2 bg-white min-w-[200px] font-medium text-sm flex items-center justify-between gap-2"
        >
          <span>{selectedAssignEmployee?.fullname || "Select salesperson"}</span>
          <span className="text-xs text-gray-500">▾</span>
        </button>
        {showAssignDropdown && (
          <div className="absolute bottom-12 left-0 w-64 max-h-72 bg-white rounded-xl shadow-2xl border border-amber-300 p-2 z-50">
            <input
              type="text"
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              placeholder="Search salesperson…"
              className="sales-input-focus w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm mb-2"
              autoFocus
            />
            <div className="max-h-48 overflow-y-auto">
              {filteredEmployees.length === 0 ? (
                <p className="px-3 py-2 text-sm text-gray-500">No match</p>
              ) : (
                filteredEmployees.map((emp) => (
                  <button
                    key={emp._id}
                    type="button"
                    onClick={() => {
                      setAssignTo(emp._id);
                      setEmployeeSearch(emp.fullname || "");
                      setShowAssignDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-sm hover:bg-amber-50 ${
                      assignTo === emp._id ? "bg-amber-100 font-semibold" : ""
                    }`}
                  >
                    {emp.fullname}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onAssign}
        disabled={!assignTo || assigning}
        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition"
      >
        {assigning ? "Assigning…" : `Assign ${selectedCount} Lead(s)`}
      </button>
      {showUnassign && onUnassign ? (
        <button
          type="button"
          onClick={onUnassign}
          disabled={assigning}
          className="px-5 py-2 bg-white border-2 border-amber-500 hover:bg-amber-100 disabled:opacity-50 text-amber-900 font-semibold rounded-xl text-sm transition"
        >
          {assigning ? "Updating…" : `Unassign ${selectedCount} Lead(s)`}
        </button>
      ) : null}
    </div>
  );
}

function FilterChip({ active, count, label, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-start min-w-[96px] px-3 py-2 rounded-xl border-2 text-left transition ${
        active
          ? "bg-cyan-600 border-cyan-600 text-white shadow-md"
          : "bg-white border-gray-200 text-gray-700 hover:border-cyan-300 hover:bg-cyan-50"
      }`}
    >
      <span className={`text-[11px] font-semibold uppercase tracking-wide ${active ? "text-cyan-100" : "text-gray-500"}`}>
        {label}
      </span>
      <span className="text-xl font-bold leading-tight mt-0.5">{count}</span>
      {hint ? (
        <span className={`text-[11px] mt-0.5 ${active ? "text-cyan-100" : "text-gray-400"}`}>
          {hint}
        </span>
      ) : null}
    </button>
  );
}

export default function ImportDataHistory({
  open,
  onClose,
  employees,
  onAssignSuccess,
  refreshKey = 0,
  initialSource = "",
}) {
  const [tab, setTab] = useState("unassigned");
  const [range, setRange] = useState("today");
  const [sourceFilter, setSourceFilter] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [counts, setCounts] = useState({
    all: 0,
    today: 0,
    last3days: 0,
    lastWeek: 0,
    sheetAll: 0,
    sheet: 0,
    single: 0,
    metaAll: 0,
    meta: 0,
    sellerAll: 0,
    sellerPaid: 0,
    sellerUnpaid: 0,
    seller: 0,
    filtered: 0,
  });
  const [unassignedLeads, setUnassignedLeads] = useState([]);
  const [unassignedLoading, setUnassignedLoading] = useState(false);

  const [employeeImports, setEmployeeImports] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedEmployeeInfo, setSelectedEmployeeInfo] = useState(null);
  const [dates, setDates] = useState([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [assignTo, setAssignTo] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [listEmployeeSearch, setListEmployeeSearch] = useState("");
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [addedByFilter, setAddedByFilter] = useState("");
  const [sellerPaymentFilter, setSellerPaymentFilter] = useState("unpaid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("salesAdminToken")
      : null;

  const fetchUnassigned = useCallback(async () => {
    if (!token) return;
    setUnassignedLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ view: "unassigned", range });
      if (sourceFilter) params.set("source", sourceFilter);
      if (range === "custom") {
        if (customFrom) params.set("from", customFrom);
        if (customTo) params.set("to", customTo);
      }
      const res = await fetch(`/api/sales/leads/import-history?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setUnassignedLeads(data.leads || []);
        setCounts(
          data.counts || {
            all: 0,
            today: 0,
            last3days: 0,
            lastWeek: 0,
            sheetAll: 0,
            sheet: 0,
            single: 0,
            metaAll: 0,
            meta: 0,
            sellerAll: 0,
            sellerPaid: 0,
            sellerUnpaid: 0,
            seller: 0,
            filtered: 0,
          }
        );
      } else {
        setError(data.message || "Failed to load new leads");
      }
    } catch (err) {
      setError("Failed to load new leads: " + err.message);
    } finally {
      setUnassignedLoading(false);
    }
  }, [token, range, sourceFilter, customFrom, customTo]);

  const fetchEmployeeImports = useCallback(async () => {
    if (!token) return;
    setEmployeesLoading(true);
    setError("");
    try {
      const res = await fetch("/api/sales/leads/import-history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setEmployeeImports(data.employees || []);
      } else {
        setError(data.message || "Failed to load employee import data");
      }
    } catch (err) {
      setError("Failed to load employee import data: " + err.message);
    } finally {
      setEmployeesLoading(false);
    }
  }, [token]);

  const fetchDatesForEmployee = useCallback(
    async (employeeId) => {
      if (!token || !employeeId) return;
      setDatesLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/sales/leads/import-history?employeeId=${encodeURIComponent(employeeId)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        if (data.success) {
          setDates(data.dates || []);
          setSelectedEmployeeInfo(data.employee || null);
        } else {
          setError(data.message || "Failed to load import dates");
        }
      } catch (err) {
        setError("Failed to load import dates: " + err.message);
      } finally {
        setDatesLoading(false);
      }
    },
    [token]
  );

  const fetchLeadsForEmployeeDate = useCallback(
    async (employeeId, date) => {
      if (!token || !employeeId || !date) return;
      setLeadsLoading(true);
      setError("");
      setSelectedLeadIds([]);
      setAssignTo("");
      setEmployeeSearch("");
      try {
        const res = await fetch(
          `/api/sales/leads/import-history?employeeId=${encodeURIComponent(employeeId)}&date=${encodeURIComponent(date)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        if (data.success) {
          setLeads(data.leads || []);
          if (data.employee) setSelectedEmployeeInfo(data.employee);
        } else {
          setError(data.message || "Failed to load imported leads");
        }
      } catch (err) {
        setError("Failed to load leads: " + err.message);
      } finally {
        setLeadsLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (!open) return;
    setTab("unassigned");
    setRange(initialSource === "website_seller" ? "all" : "today");
    setSourceFilter(initialSource || "");
    setSellerPaymentFilter("unpaid");
    setCustomFrom("");
    setCustomTo("");
    setSelectedEmployee(null);
    setSelectedEmployeeInfo(null);
    setSelectedDate(null);
    setDates([]);
    setLeads([]);
    setSelectedLeadIds([]);
    setListEmployeeSearch("");
    setTableSearch("");
    setAddedByFilter("");
    setFiltersOpen(false);
    setAssignTo("");
    setEmployeeSearch("");
    setError("");
  }, [open, refreshKey, initialSource]);

  useEffect(() => {
    if (!open) return;
    if (tab === "unassigned") {
      if (range === "custom" && (!customFrom || !customTo)) return;
      fetchUnassigned();
    }
  }, [open, tab, range, sourceFilter, customFrom, customTo, fetchUnassigned, refreshKey]);

  useEffect(() => {
    if (open && tab === "employee") {
      fetchEmployeeImports();
    }
  }, [open, tab, fetchEmployeeImports, refreshKey]);

  useEffect(() => {
    if (selectedEmployee) {
      fetchDatesForEmployee(selectedEmployee);
    }
  }, [selectedEmployee, fetchDatesForEmployee]);

  useEffect(() => {
    if (selectedEmployee && selectedDate) {
      fetchLeadsForEmployeeDate(selectedEmployee, selectedDate);
    }
  }, [selectedEmployee, selectedDate, fetchLeadsForEmployeeDate]);

  const filteredEmployeeImports = useMemo(() => {
    const q = listEmployeeSearch.trim().toLowerCase();
    if (!q) return employeeImports;
    return employeeImports.filter(
      (e) =>
        (e.fullname || "").toLowerCase().includes(q) ||
        (e.email || "").toLowerCase().includes(q)
    );
  }, [employeeImports, listEmployeeSearch]);

  const visibleLeads = tab === "unassigned" ? unassignedLeads : leads;

  const addedByOptions = useMemo(() => {
    const map = new Map();
    for (const lead of unassignedLeads) {
      const id = addedByKey(lead);
      const rec = map.get(id) || { id, name: addedByLabel(lead), count: 0 };
      rec.count += 1;
      map.set(id, rec);
    }
    return [...map.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [unassignedLeads]);

  const filteredLeads = useMemo(() => {
    let list = visibleLeads;
    if (tab === "unassigned" && addedByFilter) {
      list = list.filter((l) => addedByKey(l) === addedByFilter);
    }
    if (tab === "unassigned" && sourceFilter === "website_seller" && sellerPaymentFilter !== "all") {
      list = list.filter((l) =>
        sellerPaymentFilter === "paid" ? isPaidWebsiteSeller(l) : !isPaidWebsiteSeller(l)
      );
    }
    const q = tableSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (l) =>
        (l.clientName || "").toLowerCase().includes(q) ||
        (l.companyName || "").toLowerCase().includes(q) ||
        (l.mobile || "").includes(q) ||
        (l.email || "").toLowerCase().includes(q) ||
        (l.state || "").toLowerCase().includes(q) ||
        (l.product || "").toLowerCase().includes(q) ||
        (l.platform || "").toLowerCase().includes(q) ||
        (l.address || "").toLowerCase().includes(q) ||
        (l.remark || "").toLowerCase().includes(q) ||
        (l.sheetFeedback || "").toLowerCase().includes(q) ||
        sellerPaymentLabel(l).includes(q) ||
        addedByLabel(l).toLowerCase().includes(q)
    );
  }, [visibleLeads, tableSearch, tab, addedByFilter, sourceFilter, sellerPaymentFilter]);

  const selectableLeads = useMemo(
    () =>
      tab === "employee"
        ? filteredLeads
        : filteredLeads.filter((l) => !l.assignedTo && !isPaidWebsiteSeller(l)),
    [filteredLeads, tab]
  );

  const refreshAfterAssignChange = async () => {
    if (tab === "unassigned") {
      await fetchUnassigned();
    } else {
      await fetchLeadsForEmployeeDate(selectedEmployee, selectedDate);
      await fetchDatesForEmployee(selectedEmployee);
      await fetchEmployeeImports();
    }
  };

  const handleAssign = async () => {
    if (!assignTo || selectedLeadIds.length === 0) return;
    const assignableIds = selectedLeadIds.filter((id) => {
      const lead = filteredLeads.find((l) => l._id === id) || unassignedLeads.find((l) => l._id === id);
      return !isPaidWebsiteSeller(lead);
    });
    if (assignableIds.length === 0) {
      setError("Paid sellers assign nahi hote. Unpaid select karein.");
      return;
    }
    setAssigning(true);
    setError("");
    try {
      const res = await fetch("/api/sales/admin/assign-leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leadIds: assignableIds,
          assignedTo: assignTo,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const assignedName =
          employees.find((e) => e._id === assignTo)?.fullname || "salesperson";
        const count = assignableIds.length;
        setSelectedLeadIds([]);
        setAssignTo("");
        setEmployeeSearch("");
        await refreshAfterAssignChange();
        onAssignSuccess?.(
          data.message || `${count} leads assigned to ${assignedName}`
        );
      } else {
        setError(data.message || "Assignment failed");
      }
    } catch (err) {
      setError("Assignment failed: " + err.message);
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassign = async () => {
    if (selectedLeadIds.length === 0) return;
    const idsToUnassign = selectedLeadIds.filter((id) => {
      const lead = filteredLeads.find((l) => l._id === id);
      return Boolean(lead?.assignedTo);
    });
    if (idsToUnassign.length === 0) {
      setError("Select assigned leads to unassign");
      return;
    }
    setAssigning(true);
    setError("");
    try {
      const res = await fetch("/api/sales/admin/assign-leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leadIds: idsToUnassign,
          unassign: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const count = idsToUnassign.length;
        setSelectedLeadIds([]);
        setAssignTo("");
        setEmployeeSearch("");
        await refreshAfterAssignChange();
        onAssignSuccess?.(
          data.message || `${count} leads unassigned — New Data me wapas`
        );
      } else {
        setError(data.message || "Unassign failed");
      }
    } catch (err) {
      setError("Unassign failed: " + err.message);
    } finally {
      setAssigning(false);
    }
  };

  const handleClose = () => {
    setSelectedEmployee(null);
    setSelectedEmployeeInfo(null);
    setSelectedDate(null);
    setDates([]);
    setLeads([]);
    setSelectedLeadIds([]);
    setError("");
    onClose();
  };

  const selectRange = (nextRange) => {
    setRange(nextRange);
    setSelectedLeadIds([]);
    setTableSearch("");
    setAddedByFilter("");
    if (nextRange !== "custom") {
      setCustomFrom("");
      setCustomTo("");
    }
  };

  const employeeName = selectedEmployeeInfo?.fullname || "Employee";
  const employeeTitle = selectedDate
    ? `${employeeName} — ${formatDisplayDate(selectedDate)}`
    : selectedEmployee
      ? `${employeeName} — Select Date`
      : "Select Employee";

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] h-[94vh] flex flex-col">
        <div className="px-4 py-2.5 border-b flex-shrink-0">
          <div className="flex justify-between items-center gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900">
                New Data
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="text-gray-500 hover:text-gray-700 rounded-full p-1"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("unassigned");
                setSelectedLeadIds([]);
                setError("");
              }}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition ${
                tab === "unassigned"
                  ? "bg-cyan-600 text-white shadow"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              New Unassigned
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                tab === "unassigned" ? "bg-white/20" : "bg-white text-gray-700"
              }`}>
                {counts.all}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("employee");
                setSelectedLeadIds([]);
                setError("");
              }}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition ${
                tab === "employee"
                  ? "bg-cyan-600 text-white shadow"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              By Employee
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 px-4 py-2 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
            {error}
          </div>
        )}

        {tab === "unassigned" ? (
          <>
            <div className="px-4 pt-2 pb-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setFiltersOpen((p) => !p)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-left"
              >
                <span className="text-sm text-gray-700 truncate">
                  <span className="font-semibold">Filters</span>
                  <span className="text-gray-500">
                    {" · "}
                    {range === "all" && "All new"}
                    {range === "today" && "Today"}
                    {range === "3days" && "Last 3 days"}
                    {range === "week" && "Last week"}
                    {range === "custom" && "Calendar"}
                    {sourceFilter === "meta_sheet" && " · Meta Leads"}
                    {sourceFilter === "website_seller" && " · All Seller"}
                    {sourceFilter === "bulk_import" && " · Sheet Import"}
                    {sourceFilter === "manual" && " · Single"}
                    {addedByFilter &&
                      ` · ${addedByOptions.find((o) => o.id === addedByFilter)?.name || "Added by"}`}
                    {` · ${filteredLeads.length} leads`}
                  </span>
                </span>
                <span className="text-xs text-gray-500 flex-shrink-0">
                  {filtersOpen ? "▲ Hide" : "▼ Open"}
                </span>
              </button>
              {filtersOpen && (
              <div className="mt-2 space-y-2 border border-gray-200 rounded-xl p-3 bg-white max-h-[40vh] overflow-y-auto">
              <div className="flex flex-wrap gap-2">
                <FilterChip
                  active={range === "all"}
                  count={counts.all}
                  label="All new"
                  hint="Unassigned"
                  onClick={() => selectRange("all")}
                />
                <FilterChip
                  active={range === "today"}
                  count={counts.today}
                  label="Today"
                  hint="Added today"
                  onClick={() => selectRange("today")}
                />
                <FilterChip
                  active={range === "3days"}
                  count={counts.last3days}
                  label="Last 3 days"
                  onClick={() => selectRange("3days")}
                />
                <FilterChip
                  active={range === "week"}
                  count={counts.lastWeek}
                  label="Last week"
                  onClick={() => selectRange("week")}
                />
                <div
                  className={`flex flex-col justify-center min-w-[240px] px-4 py-2 rounded-2xl border-2 ${
                    range === "custom"
                      ? "bg-cyan-50 border-cyan-600"
                      : "bg-white border-gray-200" 
                  }`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                    Calendar
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={customFrom}
                      max={customTo || undefined}
                      onChange={(e) => {
                        setCustomFrom(e.target.value);
                        setRange("custom");
                        setSelectedLeadIds([]);
                      }}
                      className="sales-input-focus border border-gray-300 rounded-lg px-2 py-1 text-sm"
                    />
                    <span className="text-gray-400 text-xs">to</span>
                    <input
                      type="date"
                      value={customTo}
                      min={customFrom || undefined}
                      onChange={(e) => {
                        setCustomTo(e.target.value);
                        setRange("custom");
                        setSelectedLeadIds([]);
                      }}
                      className="sales-input-focus border border-gray-300 rounded-lg px-2 py-1 text-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 mr-1">
                  Source
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("");
                    setAddedByFilter("");
                    setSelectedLeadIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    sourceFilter === ""
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                  }`}
                > 
                  All ({(counts.sheet || 0) + (counts.single || 0) + (counts.meta || 0)})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("bulk_import");
                    setAddedByFilter("");
                    setSelectedLeadIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    sourceFilter === "bulk_import"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-400"
                  }`}
                >
                  Sheet Import ({counts.sheet || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("meta_sheet");
                    setAddedByFilter("");
                    setSelectedLeadIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    sourceFilter === "meta_sheet"
                      ? "bg-fuchsia-600 text-white border-fuchsia-600"
                      : "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200 hover:border-fuchsia-400"
                  }`}
                >
                  Meta Leads ({counts.meta || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("website_seller");
                    setAddedByFilter("");
                    setSellerPaymentFilter("unpaid");
                    setSelectedLeadIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    sourceFilter === "website_seller"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-indigo-50 text-indigo-800 border-indigo-200 hover:border-indigo-400"
                  }`}
                >
                  All Seller ({counts.sellerAll || counts.seller || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceFilter("manual");
                    setAddedByFilter("");
                    setSelectedLeadIds([]);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    sourceFilter === "manual"
                      ? "bg-sky-600 text-white border-sky-600"
                      : "bg-sky-50 text-sky-800 border-sky-200 hover:border-sky-400"
                  }`}
                >
                  Single ({counts.single || 0})
                </button>
                {(counts.metaAll || 0) > 0 && sourceFilter !== "meta_sheet" && (
                  <span className="text-xs text-fuchsia-700">
                    {counts.metaAll} unassigned Meta Leads{counts.metaAll === 1 ? "" : ""} total
                  </span>
                )}
                {(counts.sellerAll || 0) > 0 && sourceFilter !== "website_seller" && (
                  <span className="text-xs text-indigo-700">
                    {counts.sellerAll} unassigned All Seller{counts.sellerAll === 1 ? "" : ""} total
                  </span>
                )}
                {(counts.sheetAll || 0) > 0 && sourceFilter !== "bulk_import" && (
                  <span className="text-xs text-emerald-700">
                    {counts.sheetAll} unassigned sheet lead{counts.sheetAll === 1 ? "" : "s"} total
                  </span>
                )}
              </div>
              {sourceFilter === "website_seller" && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 mr-1">
                    Payment
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSellerPaymentFilter("unpaid");
                      setSelectedLeadIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      sellerPaymentFilter === "unpaid"
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-amber-50 text-amber-800 border-amber-200 hover:border-amber-400"
                    }`}
                  >
                    Unpaid ({counts.sellerUnpaid || counts.sellerAll || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSellerPaymentFilter("paid");
                      setSelectedLeadIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      sellerPaymentFilter === "paid"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-400"
                    }`}
                  >
                    Paid ({counts.sellerPaid || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSellerPaymentFilter("all");
                      setSelectedLeadIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      sellerPaymentFilter === "all"
                        ? "bg-gray-800 text-white border-gray-800"
                        : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    All Paid/Unpaid ({(counts.sellerUnpaid || 0) + (counts.sellerPaid || 0)})
                  </button>
                  <span className="text-xs text-gray-500">
                    Paid sellers assign nahi hote
                  </span>
                </div>
              )}
              {addedByOptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 max-h-24 overflow-y-auto">
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 mr-1">
                    Added by
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAddedByFilter("");
                      setSelectedLeadIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      addedByFilter === ""
                        ? "bg-violet-700 text-white border-violet-700"
                        : "bg-white text-gray-600 border-gray-200 hover:border-violet-300"
                    }`}
                  >
                    All ({unassignedLeads.length})
                  </button>
                  {addedByOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setAddedByFilter(opt.id);
                        setSelectedLeadIds([]);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                        addedByFilter === opt.id
                          ? "bg-violet-600 text-white border-violet-600"
                          : "bg-violet-50 text-violet-800 border-violet-200 hover:border-violet-400"
                      }`}
                    >
                      {opt.name} ({opt.count})
                    </button>
                  ))}
                </div>
              )}
              <p className="text-sm text-gray-600">
                Showing{" "}
                <span className="font-bold text-gray-900">{filteredLeads.length}</span>
                {" "}unassigned lead{filteredLeads.length === 1 ? "" : "s"}
                {sourceFilter === "bulk_import" && " from admin sheet import"}
                {sourceFilter === "meta_sheet" && " from Meta Leads Google Sheet"}
                {sourceFilter === "website_seller" && sellerPaymentFilter === "paid" && " from All Seller · Paid (assign nahi hoga)"}
                {sourceFilter === "website_seller" && sellerPaymentFilter === "unpaid" && " from All Seller · Unpaid"}
                {sourceFilter === "website_seller" && sellerPaymentFilter === "all" && " from All Seller · Paid/Unpaid"}
                {sourceFilter === "manual" && " added one-by-one"}
                {sourceFilter !== "website_seller" && range === "today" && " · today"}
                {sourceFilter !== "website_seller" && range === "3days" && " · last 3 days"}
                {sourceFilter !== "website_seller" && range === "week" && " · last 7 days"}
                {sourceFilter !== "website_seller" && range === "custom" && customFrom && customTo && (
                  <> · {formatDisplayDate(customFrom)} to {formatDisplayDate(customTo)}</>
                )}
                {(sourceFilter === "website_seller" || range === "all") && " · all unassigned"}
                {addedByFilter && (
                  <>
                    {" · added by "}
                    {addedByOptions.find((o) => o.id === addedByFilter)?.name || "selected"}
                  </>
                )}
                . 50 / 100 / 500 / custom select karke assign karein — list se hat jayengi.
              </p>
              </div>
              )}
            </div>

            <div className="px-4 py-2 border-y bg-gray-50/50 flex flex-wrap items-center gap-2 flex-shrink-0">
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search client, company, mobile, product, added by…"
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-[180px]"
              />
              <BulkSelectBar
                selectableLeads={selectableLeads}
                selectedLeadIds={selectedLeadIds}
                onSelectIds={setSelectedLeadIds}
              />
            </div>

            <div className="flex-1 overflow-auto">
              {unassignedLoading ? (
                <p className="text-center text-gray-500 py-12">Loading new leads…</p>
              ) : range === "custom" && (!customFrom || !customTo) ? (
                <div className="text-center py-16">
                  <span className="text-5xl block mb-3">📅</span>
                  <p className="text-gray-600 font-medium">From aur To date select karein</p>
                </div>
              ) : filteredLeads.length === 0 ? (
                <div className="text-center py-16">
                  <span className="text-5xl block mb-3">
                    {sourceFilter === "meta_sheet"
                      ? "📣"
                      : sourceFilter === "website_seller"
                        ? "🏪"
                        : sourceFilter === "bulk_import"
                          ? "📄"
                          : "✨"}
                  </span>
                  <p className="text-gray-600 font-medium">
                    {sourceFilter === "meta_sheet"
                      ? "Is period mein koi unassigned Meta Leads nahi hai"
                      : sourceFilter === "website_seller"
                        ? "Koi unassigned All Seller nahi hai"
                        : sourceFilter === "bulk_import"
                          ? "Is period mein koi unassigned sheet import nahi hai"
                          : "Is period mein koi unassigned new lead nahi hai"}
                  </p>
                  <p className="text-sm text-gray-400 mt-1 max-w-md mx-auto">
                    {sourceFilter === "meta_sheet"
                      ? "Google sheet Apps Script se sync hone ke baad Meta Leads yahan aayengi."
                      : sourceFilter === "website_seller"
                        ? "Jo sellers already kisi employee ko assign ho chuke hain woh yahan nahi aate."
                        : sourceFilter === "bulk_import"
                          ? "Bulk Import mein Assign to Employee Unassigned chhod kar sheet upload karein — woh yahan Sheet Import ki tarah dikhengi."
                          : "Today / Last 3 days / Last week / Calendar se dusra filter try karein"}
                  </p>
                </div>
              ) : (
                <table className="min-w-full">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2 w-10">
                        <HeaderCheck
                          allSelected={
                            selectableLeads.length > 0 &&
                            selectedLeadIds.length === selectableLeads.length
                          }
                          someSelected={
                            selectedLeadIds.length > 0 &&
                            selectedLeadIds.length < selectableLeads.length
                          }
                          disabled={selectableLeads.length === 0}
                          onToggle={(e) => {
                            if (e.target.checked) {
                              setSelectedLeadIds(selectableLeads.map((l) => l._id));
                            } else {
                              setSelectedLeadIds([]);
                            }
                          }}
                        />
                      </th> 
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Client</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Company</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Mobile</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Product</th>
                      {sourceFilter === "website_seller" ? (
                        <>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Payment</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Remark</th>
                        </>
                      ) : null}
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Source</th>
                      <th
                        className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase"
                        title="Jisne lead add ki — abhi unassigned hai, khud ko assign nahi ki"
                      >
                        Added by
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Added on</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead._id}
                        className={`hover:bg-gray-50 ${
                          selectedLeadIds.includes(lead._id)
                            ? "bg-indigo-50/40"
                            : lead.source === "meta_sheet"
                              ? "bg-fuchsia-50"
                              : lead.source === "website_seller"
                                ? "bg-indigo-50/70"
                              : lead.source === "bulk_import"
                                ? "bg-emerald-50/50"
                                : ""
                        }`}
                      >
                        <td className="px-3 py-1.5">
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.includes(lead._id)}
                            disabled={isPaidWebsiteSeller(lead)}
                            title={isPaidWebsiteSeller(lead) ? "Paid seller assign nahi hota" : undefined}
                            onChange={(e) => {
                              if (isPaidWebsiteSeller(lead)) return;
                              if (e.target.checked) {
                                setSelectedLeadIds((prev) => [...prev, lead._id]);
                              } else {
                                setSelectedLeadIds((prev) =>
                                  prev.filter((id) => id !== lead._id)
                                );
                              }
                            }}
                            className="rounded disabled:opacity-40"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-sm font-medium text-gray-900">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="truncate max-w-[180px]" title={lead.sheetFeedback || lead.clientName}>
                              {lead.clientName}
                            </span>
                            <MetaAdsBadge lead={lead} />
                            {lead.source === "website_seller" ? (
                              <span className="inline-flex items-center px-1.5 py-0 rounded-full text-[9px] font-bold uppercase tracking-wide bg-indigo-600 text-white whitespace-nowrap">
                                All Seller
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-1.5 text-sm text-gray-600 truncate max-w-[140px]">
                          {lead.companyName || "—"}
                        </td>
                        <td className="px-3 py-1.5 text-sm text-gray-600 whitespace-nowrap">
                          {lead.mobile}
                        </td>
                        <td className="px-3 py-1.5 text-sm text-gray-600 truncate max-w-[160px]" title={lead.address || lead.product || ""}>
                          {lead.product || "—"}
                        </td>
                        {sourceFilter === "website_seller" ? (
                          <>
                            <td className="px-3 py-1.5">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  isPaidWebsiteSeller(lead)
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {isPaidWebsiteSeller(lead) ? "Paid" : "Unpaid"}
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-sm text-gray-600 truncate max-w-[140px]" title={lead.remark || ""}>
                              {lead.remark || "—"}
                            </td>
                          </>
                        ) : null}
                        <td className="px-3 py-1.5 text-sm">
                          <div className="flex items-center gap-1 flex-wrap">
                            <SourceBadge source={lead.source} />
                            {lead.platform ? (
                              <span className="text-[10px] text-fuchsia-700 font-medium uppercase">
                                {lead.platform}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-1.5 text-sm">
                          {lead.source === "meta_sheet" ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-fuchsia-100 text-fuchsia-800">
                              Meta Leads
                            </span>
                          ) : lead.source === "website_seller" ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                              All Seller
                            </span>
                          ) : lead.source === "bulk_import" && !lead.createdBy?.fullname ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-white">
                              Admin · Sheet
                            </span>
                          ) : lead.createdBy?.fullname ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-violet-100 text-violet-800">
                              {lead.createdBy.fullname}
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                              Admin
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-sm text-gray-600 whitespace-nowrap">
                          {formatDateTime(lead.importedAt || lead.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <AssignBar
              selectedCount={selectedLeadIds.length}
              employees={employees}
              assignTo={assignTo}
              setAssignTo={setAssignTo}
              employeeSearch={employeeSearch}
              setEmployeeSearch={setEmployeeSearch}
              showAssignDropdown={showAssignDropdown}
              setShowAssignDropdown={setShowAssignDropdown}
              assigning={assigning}
              onAssign={handleAssign}
            />
          </>
        ) : !selectedEmployee ? (
          <div className="flex-1 overflow-auto p-4 flex flex-col">
            <div className="mb-4 px-2">
              <input
                type="text"
                value={listEmployeeSearch}
                onChange={(e) => setListEmployeeSearch(e.target.value)}
                placeholder="Search employee by name or email…"
                className="sales-input-focus w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            {employeesLoading ? (
              <p className="text-center text-gray-500 py-12">Loading employees…</p>
            ) : filteredEmployeeImports.length === 0 ? (
              <div className="text-center py-16">
                <span className="text-5xl block mb-3">👥</span>
                <p className="text-gray-600 font-medium">No employees found</p>
              </div>
            ) : (
              <div className="overflow-auto border border-gray-200 rounded-xl mx-2">
                <table className="min-w-full">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total Leads</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Sheet Import</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Admin Assigned</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Single Lead</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Last Activity</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredEmployeeImports.map((emp) => (
                      <tr
                        key={emp.employeeId}
                        onClick={() => setSelectedEmployee(emp.employeeId)}
                        className="hover:bg-indigo-50/60 cursor-pointer transition"
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{emp.fullname}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{emp.email || "—"}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">{emp.totalLeads || 0}</td>
                        <td className="px-4 py-3 text-sm">
                          {emp.sheetCount > 0 ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="font-medium text-emerald-700">{emp.sheetCount}</span>
                              <SourceBadge source="bulk_import" />
                            </span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {emp.adminAssignedCount > 0 ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                              {emp.adminAssignedCount} assigned
                            </span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {emp.singleCount > 0 ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="font-medium text-sky-700">{emp.singleCount}</span>
                              <SourceBadge source="manual" />
                            </span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {emp.lastActivityDate ? formatDisplayDate(emp.lastActivityDate) : "—"}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {emp.isActive ? (
                            <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full">Active</span>
                          ) : (
                            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">Inactive</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : !selectedDate ? (
          <div className="flex-1 overflow-auto p-4">
            <button
              type="button"
              onClick={() => {
                setSelectedEmployee(null);
                setSelectedEmployeeInfo(null);
                setDates([]);
              }}
              className="text-indigo-600 hover:text-indigo-800 text-sm font-medium mb-3"
            >
              ← Back to employees
            </button>
            <h3 className="text-base font-semibold text-gray-900 mb-3">{employeeTitle}</h3>
            {datesLoading ? (
              <p className="text-center text-gray-500 py-12">Loading dates…</p>
            ) : dates.length === 0 ? (
              <div className="text-center py-16">
                <span className="text-5xl block mb-3">📋</span>
                <p className="text-gray-600 font-medium">
                  {employeeName} ke liye abhi koi lead history nahi hai
                </p>
              </div>
            ) : (
              <div className="overflow-auto border border-gray-200 rounded-xl">
                <table className="min-w-full">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Sheet Import</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Admin Assigned</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Single Lead</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Unassigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {dates.map((item) => (
                      <tr
                        key={item.date}
                        onClick={() => setSelectedDate(item.date)}
                        className="hover:bg-indigo-50/60 cursor-pointer transition"
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {formatDisplayDate(item.date)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">{item.count}</td>
                        <td className="px-4 py-3 text-sm">{item.sheetCount || 0}</td>
                        <td className="px-4 py-3 text-sm">{item.adminAssignedCount || 0}</td>
                        <td className="px-4 py-3 text-sm">{item.singleCount || 0}</td>
                        <td className="px-4 py-3 text-sm">
                          {item.unassigned > 0 ? (
                            <span className="text-xs font-medium bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                              {item.unassigned}
                            </span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="px-6 pt-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(null);
                  setLeads([]);
                  setSelectedLeadIds([]);
                  setTableSearch("");
                }}
                className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
              >
                ← Back to dates
              </button>
              <div className="mt-2 px-4 py-3 bg-indigo-50 border border-indigo-100 rounded-xl text-sm text-indigo-900">
                <span className="font-semibold">{formatDisplayDate(selectedDate)}</span>
                {" — "}
                <span className="font-bold">{leads.length}</span> leads {employeeName} ke liye
              </div>
            </div>
            <div className="px-6 py-3 border-b bg-gray-50/50 flex flex-col gap-3 flex-shrink-0">
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search client, company, mobile, product…"
                className="sales-input-focus border border-gray-300 rounded-lg px-3 py-2 text-sm w-full"
              />
              <BulkSelectBar
                selectableLeads={selectableLeads}
                selectedLeadIds={selectedLeadIds}
                onSelectIds={setSelectedLeadIds}
              />
            </div>

            <div className="flex-1 overflow-auto">
              {leadsLoading ? (
                <p className="text-center text-gray-500 py-12">Loading records…</p>
              ) : filteredLeads.length === 0 ? (
                <p className="text-center text-gray-500 py-12">No records found</p>
              ) : (
                <table className="min-w-full">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 w-10">
                        <HeaderCheck
                          allSelected={
                            selectableLeads.length > 0 &&
                            selectedLeadIds.length === selectableLeads.length
                          }
                          someSelected={
                            selectedLeadIds.length > 0 &&
                            selectedLeadIds.length < selectableLeads.length
                          }
                          disabled={selectableLeads.length === 0}
                          onToggle={(e) => {
                            if (e.target.checked) {
                              setSelectedLeadIds(selectableLeads.map((l) => l._id));
                            } else {
                              setSelectedLeadIds([]);
                            }
                          }}
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Client</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Company</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Mobile</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Source</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Assigned To</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead._id}
                        className={`hover:bg-gray-50 ${
                          selectedLeadIds.includes(lead._id) ? "bg-indigo-50/40" : ""
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.includes(lead._id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedLeadIds((prev) => [...prev, lead._id]);
                              } else {
                                setSelectedLeadIds((prev) =>
                                  prev.filter((id) => id !== lead._id)
                                );
                              }
                            }}
                            className="rounded"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-sm font-medium text-gray-900">{lead.clientName}</td>
                        <td className="px-4 py-2.5 text-sm text-gray-600">{lead.companyName || "—"}</td>
                        <td className="px-4 py-2.5 text-sm text-gray-600">{lead.mobile}</td>
                        <td className="px-4 py-2.5 text-sm text-gray-600">{lead.product || "—"}</td>
                        <td className="px-4 py-2.5 text-sm">
                          <SourceBadge source={lead.source} />
                        </td>
                        <td className="px-4 py-2.5 text-sm">
                          {lead.assignedTo ? (
                            <span className="text-green-700 font-medium">{lead.assignedTo.fullname}</span>
                          ) : (
                            <span className="text-amber-600 font-medium">Unassigned</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <AssignBar
              selectedCount={selectedLeadIds.length}
              employees={employees}
              assignTo={assignTo}
              setAssignTo={setAssignTo}
              employeeSearch={employeeSearch}
              setEmployeeSearch={setEmployeeSearch}
              showAssignDropdown={showAssignDropdown}
              setShowAssignDropdown={setShowAssignDropdown}
              assigning={assigning}
              onAssign={handleAssign}
              onUnassign={handleUnassign}
              showUnassign
            />
          </>
        )}
      </div>
    </div>
  );
}
