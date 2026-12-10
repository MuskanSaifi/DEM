"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, HelpCircle, Mail, Phone, MessageSquare } from "lucide-react";

const faqs = [
  {
    q: "How do I add a product?",
    a: "Open Manage Products → Add New Product. Choose category and subcategory first — specification fields then match that product type. Quantity / MOQ is optional for services.",
  },
  {
    q: "Where can I see buyer enquiries?",
    a: "Go to Received Enquiry from the sidebar or dashboard. Each lead includes buyer contact details so you can follow up.",
  },
  {
    q: "How do I update business or bank details?",
    a: "Use Profile → Business Profile for company, GST and address. Bank Details is for account number and IFSC used on invoices.",
  },
  {
    q: "Where are my certificates?",
    a: "Open Certificates to view GRC issued by admin and to upload GST, IEC or other PDF documents to your locker.",
  },
  {
    q: "How do memberships work?",
    a: "Open Payments to see your current plan, or Become a Member to upgrade. Your assigned support person can also help with renewals.",
  },
];

export default function Help() {
  const [open, setOpen] = useState(0);

  return (
    <div className="seller-help">
      <div className="seller-help-hero">
        <HelpCircle size={28} />
        <div>
          <h2>Help & Support</h2>
          <p>Quick answers for selling on Dial Export Mart, plus ways to reach us.</p>
        </div>
      </div>

      <h3 className="seller-help-h">Frequently asked</h3>
      <div className="seller-help-faqs">
        {faqs.map((faq, i) => (
          <div key={faq.q} className="seller-help-faq">
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)}>
              <span>{faq.q}</span>
              {open === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {open === i && <p>{faq.a}</p>}
          </div>
        ))}
      </div>

      <div className="seller-help-cards">
        <a href="mailto:support@dialexportmart.com" className="seller-help-card">
          <Mail size={20} />
          <strong>Email</strong>
          <span>support@dialexportmart.com</span>
        </a>
        <a href="tel:+918448668076" className="seller-help-card">
          <Phone size={20} />
          <strong>Call</strong>
          <span>+91 84486 68076</span>
        </a>
        <Link href="/contact-us" className="seller-help-card">
          <MessageSquare size={20} />
          <strong>Contact form</strong>
          <span>Send a message from the website</span>
        </Link>
      </div>
    </div>
  );
}
