"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FaFacebookF,
  FaYoutube,
  FaLinkedinIn,
  FaInstagram,
  FaArrowUp,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaClock,
  FaEnvelope,
  FaGlobe,
  FaWhatsapp,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";


import Image from "next/image";
import Gpimage from "../../public/assets/gp.png";
import GoogleTranslate from "./GoogleTranslate";
import axios from "axios";
import Swal from "sweetalert2";

const Footer = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [subscribe, setSubscribe] = useState("")

  const handlesubscribe = async (e) => {
    e.preventDefault(); // Prevent form submission

    try {
      if (!subscribe) {
        Swal.fire({
          icon: "error",
          title: "Oops...",
          text: "Please enter your email!",
        });
        return;
      }

      const response = await axios.post("/api/subscribers", { email: subscribe });

      if (response.status === 201) {
        Swal.fire({
          icon: "success",
          title: "Subscribed Successfully!",
          text: "You have been added to our mailing list.",
        });
        setSubscribe(""); // Clear input field
      }
    } catch (error) {
      console.error("Subscription Error:", error);

      if (error.response) {
        if (error.response.status === 409) {
          Swal.fire({
            icon: "info",
            title: "Already Subscribed",
            text: "This email is already subscribed to our mailing list.",
          });
        } else {
          Swal.fire({
            icon: "error",
            title: "Subscription Failed",
            text: error.response.data.message || "Something went wrong. Please try again later.",
          });
        }
      } else {
        Swal.fire({
          icon: "error",
          title: "Network Error",
          text: "Please check your internet connection and try again.",
        });
      }
    }
  };

  // Handle Scroll-to-Top Button Visibility
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 200) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  // Scroll-to-Top function
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

const socialLinks = [
  { icon: <FaFacebookF />, link: "https://www.facebook.com/dialexportmart", colorClass: "bg-[#3b5998]", label: "Follow us on Facebook" },
  { icon: <FaYoutube />, link: "https://www.youtube.com/@DialExportMart", colorClass: "bg-[#ff0000]", label: "Subscribe to our YouTube channel" },
  { icon: <FaLinkedinIn />, link: "https://www.linkedin.com/company/dialexportmart", colorClass: "bg-[#0077b5]", label: "Follow us on LinkedIn" },
  { icon: <FaXTwitter />, link: "https://x.com/DialExportMart", colorClass: "bg-[#1da1f2]", label: "Follow us on X (Twitter)" },
  { icon: <FaInstagram />, link: "https://www.instagram.com/dialexportmart", colorClass: "bg-[#e1306c]", label: "Follow us on Instagram" },
];


  return (
    <>
      <footer className="site-footer bg-gray-900 text-gray-300 py-10">
        <div className="container mx-auto px-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Contact Info */}
            <div>
              <p className="text-lg font-semibold text-white mb-3">Contact</p>
              <p className="text-sm my-2 flex items-center gap-2">
  <FaMapMarkerAlt className="text-gray-400 shrink-0" />
  <span>
    <strong>Registered Office:</strong> 61, T/F, LAXMI NAGAR, THIRD FLOOR, VIJAY BLOCK, DELHI-110092
  </span>
</p>
              <p className="text-sm my-2 flex items-center gap-2">
                <FaPhoneAlt className="text-gray-400 shrink-0" />
                +91 8448668076
              </p>
              <p className="text-sm my-2 text-red-400 font-semibold flex items-center gap-2">
                <FaClock className="text-red-300 shrink-0" />
                Mon - Fri, 10 AM - 6:30 PM (IST)
              </p>
              <a
                href="https://wa.me/918448668076"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm my-2 text-emerald-400 font-semibold flex items-center gap-2 hover:text-emerald-300 transition text-decoration-none"
              >
                <FaWhatsapp className="text-emerald-400 shrink-0" />
                WhatsApp 24/7 — message anytime
              </a>
              <p className="text-sm my-2 flex items-center gap-2">
                <FaEnvelope className="text-gray-400 shrink-0" />
                info@dialexportmart.com
              </p>
              <p className="text-sm my-2 flex items-center gap-2">
                <FaGlobe className="text-gray-400 shrink-0" />
                www.dialexportmart.com
              </p>
            </div>
            {/* Directory Links */}
            <div>
              <p className="text-lg font-semibold text-white mb-3">Directory</p>
              <ul className="space-y-2 p-0 text-sm">
                <li>
                  <Link href="/become-a-member" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Become a Member
                  </Link>
                </li>
                <li>
                  <Link href="/about-us" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/what-we-do" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    What We Do
                  </Link>
                </li>
                <li>
                  <Link href="/user/register" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Join Us
                  </Link>
                </li>
                <li>
                  <Link href="/blogs" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Blogs
                  </Link>
                </li>
                <li>
                  <Link href="/grc-certificate" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Find Your Certificate
                  </Link>
                </li>
              </ul>
            </div>


            {/* Quick Links (Categories from API) */}
            <div>
              <p className="text-lg font-semibold text-white mb-3">Help & Support</p>
              <ul className="space-y-2 p-0 text-sm">
                <li>
                  <Link href="/contact-us" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Refund Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-use" className="hover:text-gray-200 transition text-gray-300 text-decoration-none">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
            {/* Social Media */}
            <div className="">
              <p className="text-lg font-semibold text-white mb-2">Follow Us</p>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((social, index) => (
<Link
  key={index}
  href={social.link}
  target="_blank"
   rel="nofollow noopener noreferrer"
  aria-label={social.label}
  className={`rounded-full text-white hover:opacity-80 transition-all flex items-center justify-center w-10 h-10 ${social.colorClass}`}
>
  {social.icon}
</Link>

                ))}
              </div>

              {/* Subscribe Section */}
              <p className="text-lg font-semibold text-white mb-2 mt-4">Subscribe</p>
              <form onSubmit={handlesubscribe} className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="p-2 rounded-md w-full text-black outline-none common-shad"
                  value={subscribe}
                  onChange={(e) => setSubscribe(e.target.value)}
                />
                <button type="submit" className="bg-red-500 hover:bg-red-600 fs-3 text-white px-2  rounded-md common-shad">➤</button>
              </form>
            </div>
          </div>

          {/* Divider */}
          <hr className="border-gray-700 my-6" />

          {/* Copyright & Apps */}
          <div className="flex flex-col md:flex-row items-center justify-between py-4 gap-4">
  {/* Text Section */}
  <p className="text-sm text-red-400 text-center md:text-left">
    &copy; {new Date().getFullYear()} Dial Export Mart. All Rights Reserved.
  </p>

  {/* Logo + Translate Section */}
  <div className="flex flex-col md:flex-row items-center gap-4">
    <GoogleTranslate />

    {/* Google Partner Logo */}
<Link
  href="https://www.google.com/partners/agency?id=7430369059"
  target="_blank"
  rel="noopener noreferrer"
  className="w-[70%] md:w-auto"
>
<div className="w-full md:w-[100px]">
<Image
      src={Gpimage}
      alt="Dial Export Mart Google Partner Certified Agency"
      layout="responsive"
      width={100}
      height={100}
      className="gp-img shadow" 
    />
  </div>
</Link>
{/* Google Play Logo */}
<a
  href="https://play.google.com/store/apps/details?id=com.nazim_saifi.dialexportmart"
  target="_blank"
  rel="nofollow noopener noreferrer"
  className="w-[70%] md:w-auto"
>
  <div className="w-full md:w-[128px]">
    <Image
      src="/assets/play-store.png"
      alt="Download Dial Export Mart App on Google Play Store"
      width={128}
      height={40}
    />
  </div>
</a>

{/* App Store Logo */}
<a
  href="https://apps.apple.com/in/app/dialexportmart/id6751717591?platform=iphone"
  target="_blank"
  rel="nofollow noopener noreferrer"
  className="w-[70%] md:w-auto"
>
  <div className="w-full md:w-[128px]">
    <Image
      src="/assets/app-store.png"
      alt="Download Dial Export Mart App on Apple App Store"
      width={128}
      height={40}
    />
  </div>
</a>
  </div>
</div>
        </div>
      </footer>

    </>
  );
};

export default Footer;
