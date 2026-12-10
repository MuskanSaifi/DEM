"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Skeleton from "react-loading-skeleton";
import GrcVerifiedBadge from "@/components/GrcVerifiedBadge";
import "react-loading-skeleton/dist/skeleton.css";
import Buyfrom from "./Buyfrom";
import Link from "next/link";

// Sanitize any rich text HTML so head-level tags can't appear in body content
const sanitizeRichTextHtml = (html) => {
  if (!html || typeof html !== "string") return "";
  return html
    // strip whole-document wrappers
    .replace(/<\/?(html|head|body)[^>]*>/gi, "")
    // strip titles
    .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, "")
    // strip all meta tags (robots, description, etc.)
    .replace(/<meta[^>]*>/gi, "")
    // strip canonical links
    .replace(/<link[^>]*rel=["']?canonical["']?[^>]*>/gi, "");
};

// Redux Imports
import { useDispatch, useSelector } from "react-redux";
import {
  addProductToWishlist,
  removeProductFromWishlist,
  fetchUserWishlist,
} from "../../store/wishlistSlice";

import { blockSeller } from "../../store/blockedSlice";

// 🔑 Helper function for masking sensitive data (e.g., GST/PAN/Aadhar)
const maskData = (data) => {
  if (!data || typeof data !== 'string' || data.length < 5) {
    return 'N/A'; // Return default for invalid or short data
  }
  const visibleLength = 4;
  // Ensure the data is treated as a string before slicing
  const dataString = String(data); 
  const maskedPart = '*'.repeat(dataString.length - visibleLength);
  const visiblePart = dataString.slice(-visibleLength);
  return `${maskedPart}${visiblePart}`; // Example: XXXXXXXXXXXXXXXX1234
};

// Show spec/trade row only when value is present and not empty/N/A
const hasSpecValue = (val) => {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  return s !== "" && s.toUpperCase() !== "N/A";
};

const formatMoqDisplay = (product) => {
  const qty = product?.minimumOrderQuantity;
  if (qty === null || qty === undefined || qty === "") return "N/A";
  return String(qty);
};

const formatStockDisplay = (product) => {
  const qty =
    product?.tradeShopping?.stockQuantity ?? product?.stockQuantity;
  if (qty === null || qty === undefined || qty === "") {
    return product?.tradeShopping?.stock || "In Stock";
  }
  const unit = (
    product?.moqUnit ||
    product?.tradeShopping?.unit ||
    product?.unit ||
    ""
  ).trim();
  return unit ? `${qty} ${unit}` : String(qty);
};

const ProductDetailPage = () => {
  const { id } = useParams();
  const router = useRouter();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedCategories, setRelatedCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredImage, setHoveredImage] = useState(null);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const [showZoomModal, setShowZoomModal] = useState(false);
  const [sellerCertified, setSellerCertified] = useState(false);
  const modalRef = useRef();

  // Redux Hooks
  const dispatch = useDispatch();
  const { items: wishlistItems, loading: wishlistLoading } = useSelector(
    (state) => state.wishlist
  );
  const user = useSelector((state) => state.user.user);
  const token = useSelector((state) => state.user.token);

  const buyer = useSelector((state) => state.buyer.buyer);
  const buyerToken = useSelector((state) => state.buyer.token);

  const { blockedByUser, blockedByBuyer } = useSelector((state) => state.blocked);

  // 🎯 Role-based blocked sellers
  const blockedSellers = user
    ? blockedByUser
    : buyer
    ? blockedByBuyer
    : [];

  // Fetch wishlist if logged in
 useEffect(() => {
  const id = user?._id || buyer?._id;
  if (id) dispatch(fetchUserWishlist());
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [dispatch, user?._id, buyer?._id]);


  const handleToggleWishlist = (productId) => {
    if (!user && !buyer) {
      alert("Please log in to manage your wishlist!");
      return;
    }

    const isInWishlist = wishlistItems.some((item) => item._id === productId);
    if (isInWishlist) {
      dispatch(removeProductFromWishlist(productId));
    } else {
      dispatch(addProductToWishlist(productId));
    }
  };

  // Fetch product details
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const authId = user?._id || buyer?._id;
        const authParam = user?._id ? "userId" : buyer?._id ? "buyerId" : null;

        const res = await fetch(
          `/api/products/${id}${authId && authParam ? `?${authParam}=${authId}` : ""}`
        );
        const data = await res.json();

        if (data.userId && blockedSellers.includes(data.userId._id)) {
          setError("This product is from a blocked seller and cannot be viewed.");
          setProduct(null);
          setRelatedProducts([]);
          setRelatedCategories([]);
        } else if (!res.ok) {
          throw new Error(data.error || "Error fetching product.");
        } else {
          setProduct(data);
          setRelatedProducts(data.relatedProducts || []);
          setRelatedCategories(data.relatedCategories || []);
          setSellerCertified(!!data.isCertified);
          setError(null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

     if (id) {
    fetchProduct();
    setHoveredImage(null);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [id, user?._id, buyer?._id]);

  // Set initial image
  useEffect(() => {
    if (product?.images?.length > 0 && !hoveredImage) {
      setHoveredImage(product.images[0]);
    }
  }, [product, hoveredImage]);

  // Zoom modal handlers
  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPosition({ x, y });
  };
  const handleZoomOpen = () => setShowZoomModal(true);
  const handleZoomClose = () => setShowZoomModal(false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        handleZoomClose();
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") handleZoomClose();
    };
    if (showZoomModal) {
      window.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("keydown", handleEsc);
    }
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [showZoomModal]);

  // Report seller
  const handleReportSeller = async (sellerId) => {
    const authRole = user ? "user" : buyer ? "buyer" : null;
    const authToken = user ? token : buyer ? buyerToken : null;
    const loginPath = user ? "/user/login" : "/buyer/login";

    if (!authToken) {
      alert("⚠️ Please login first!");
      router.push(loginPath);
      return;
    }

    const customMessage = prompt(
      "Please describe your reason for reporting this seller:",
      "Objectionable / fake content"
    );

    if (!customMessage || customMessage.trim() === "") {
      alert("❗ Report cancelled — no reason provided.");
      return;
    }

    try {
      const res = await fetch("/api/seller/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sellerId,
          reason: "Objectionable / fake content",
          customMessage,
          authRole,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        alert("✅ Report submitted successfully. Admin will review it.");
      } else {
        alert(data.error || "Something went wrong");
      }
    } catch (err) {
      console.error("Report Error:", err);
      alert("Network error. Please try again.");
    }
  };

  // Block seller
  const handleBlockSeller = async (sellerId) => {
    const authRole = user ? "user" : buyer ? "buyer" : null;
    const authToken = user ? token : buyer ? buyerToken : null;
    const loginPath = user ? "/user/login" : "/buyer/login";

    if (!authToken) {
      alert("⚠️ Please login first!");
      router.push(loginPath);
      return;
    }

    try {
      const res = await fetch("/api/seller/block", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ sellerId, role: authRole }),
      });

      const data = await res.json();
      if (res.ok) {
        alert(data.message || "🚫 Seller blocked");
        // Update Redux state
        dispatch(blockSeller({ sellerId, role: authRole }));
      } else {
        alert(data.error || "Something went wrong");
      }
    } catch (err) {
      console.error(err);
      alert("Network error. Please try again.");
    }
  };

  // Filter products and categories by blocked sellers
  const visibleRelatedProducts = relatedProducts.filter(
    (p) => !blockedSellers.includes(p.userId?._id)
  );

  const visibleRelatedCategories = relatedCategories.filter(
    (c) => !blockedSellers.includes(c._id)
  );

  const isProductInWishlist =
    product && wishlistItems.some((item) => item._id === product._id);

  if (loading) return <Skeleton count={5} />;
  if (error) return <p className="text-red-500">{error}</p>;
  if (!product) return <p>Product not found.</p>;

  // 🔒 Apply Masking here, after checking if product and businessProfile exist
  const maskedGstNumber = product.businessProfile 
    ? maskData(product.businessProfile.gstNumber)
    : 'N/A';

  return (
    <section className="min-h-screen bg-white py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 bg-blue-50 rounded-md p-3 inline-block w-full">
          <button
            onClick={() => router.back()}
            className="text-sm font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-4 py-2 transition-colors duration-200"
          >
            ← Back to Products
          </button>
        </div>

        <div className="bg-white rounded-3xl grid md:grid-cols-12 gap-8 p-6">
          {loading ? (
            <>
              <div className="md:col-span-6">
                <Skeleton height={400} className="rounded-2xl" />
                <div className="flex mt-4 space-x-3">
                  <Skeleton circle width={80} height={80} />
                  <Skeleton circle width={80} height={80} />
                  <Skeleton circle width={80} height={80} />
                </div>
              </div>
              <div className="md:col-span-6 space-y-4">
                <Skeleton height={30} width="80%" />
                <Skeleton count={2} width="60%" />
                <Skeleton height={20} width="40%" />
                <Skeleton height={50} width="70%" />
                <Skeleton count={5} />
                <Skeleton height={150} />
                <Skeleton height={150} />
                <Skeleton height={40} width="50%" />
              </div>
            </>
          ) : error ? (
            <p className="text-red-600 md:col-span-12 text-center">{error}</p>
          ) : product ? (
            <>
              {/* Thumbnails and Main Image Container - Made sticky */}
              <div className="md:col-span-6 md:sticky md:top-10 h-min flex flex-col md:flex-row gap-4">
                {/* Thumbnails */}
                <div className="md:w-1/6 space-y-3 hidden md:block">
                  {product.images?.map((img, index) => (
                    <Image
                      key={index}
                      src={img}
                      alt={`Thumbnail ${index}`}
                      width={100}
                      height={80}
                      className={`rounded-xl border object-cover cursor-pointer transition-all duration-300 ${
                        hoveredImage === img ? "ring-2 ring-blue-500" : ""
                      }`}
                      onMouseEnter={() => setHoveredImage(img)}
                      unoptimized
                    />
                  ))}
                </div>

                {/* Main Image */}
                <div className="md:w-5/6">
                  <div
                    className="relative overflow-hidden border rounded-2xl w-full cursor-zoom-in"
                    onClick={handleZoomOpen}
                  >
                    {sellerCertified && (
                      <div className="pointer-events-none absolute left-3 top-3 z-10">
                        <GrcVerifiedBadge />
                      </div>
                    )}
                    <Image
                      src={hoveredImage || product.images?.[0] || "/placeholder.png"}
                      alt={`${product.name} wholesale suppliers` || "Product Image"}
                      width={500}
                      height={500}
                      className="object-cover w-full h-auto"
                      unoptimized
                    />
                  </div>
                </div>
              </div>

              {/* Product Info - This will scroll */}
              <div className="md:col-span-6 space-y-6">
                <div>
               <div className="d-flex justify-between items-center">
  {/* Product Name */}
  <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>

  {/* Action Buttons (Wishlist, Report, Block) */}
  <div className="flex items-center gap-3">
    {/* Wishlist Button */}
    <button
      onClick={() => handleToggleWishlist(product._id)}
      disabled={wishlistLoading}
      className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 ${
        isProductInWishlist
          ? "bg-red-500 text-white hover:bg-red-600"
          : "bg-gray-200 text-gray-500 hover:bg-gray-300"
      }`}
      title={isProductInWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
      aria-label={isProductInWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
    >
      {wishlistLoading ? (
        <svg
          className="animate-spin h-4 w-4 text-white"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 
               0 0 5.373 0 12h4zm2 5.291A7.962 
               7.962 0 014 12H0c0 3.042 1.135 
               5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill={isProductInWishlist ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.84 4.61a5.5 5.5 
                   0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 
                   5.5 0 0 0-7.78 7.78l1.06 
                   1.06L12 21.23l7.78-7.78 
                   1.06-1.06a5.5 5.5 0 0 
                   0 0-7.78z"></path>
        </svg>
      )}
    </button>

    {/* Report Seller (🚩 icon only) */}
    <button
      onClick={() => handleReportSeller(product?.userId?._id)}
      className="w-8 h-8 flex items-center justify-center rounded-full bg-grey-300 text-white shadow hover:bg-grey-400 transition"
      title="Report Seller"
      aria-label="Report Seller"
    >
      🚩
    </button>

    {/* Block Seller (🚫 icon only) */}
    <button
      onClick={() => handleBlockSeller(product?.userId?._id)}
      className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-300 text-white shadow hover:bg-gray-400 transition"
      title="Block Seller"
      aria-label="Block Seller"
    >
      🚫
    </button>
  </div>
</div>

                  <div className="text-gray-500 d-flex text-sm mt-1 space-x-2">
                    {product.userId?.fullname && <span>
 <Link
    href={`/company/${product?.userId?.userProfileSlug}`}
    className="text-blue-600 hover:underline flex items-center gap-1"
  >
                      👤 {product.userId.fullname}
                      {sellerCertified && (
                        <span className="ml-2 align-middle inline-flex">
                          <GrcVerifiedBadge size="sm" />
                        </span>
                      )}
                        </Link>
                      </span>}

                  </div>

                  <div className="mt-4 flex items-center space-x-6">
                    <div className="bg-green-100 bg-opacity-40 text-green-700 text-4xl font-extrabold px-6 py-3 rounded-lg ">
                      ₹{product.price || "N/A"}
                    </div>
                    {hasSpecValue(product.minimumOrderQuantity) && (
                    <div className="text-gray-700 font-medium text-lg">
                      MOQ: <span className="font-bold text-gray-900">{formatMoqDisplay(product)}{product.moqUnit ? ` ${product.moqUnit}` : ""}</span>
                    </div>
                    )}
                  </div>

                  <div className="mt-6 border-t pt-4">
                    <h2 className="font-semibold text-lg mb-2">Description</h2>
                    <p className="text-gray-700 text-sm leading-relaxed">
                      {product.description || "No description available."}
                    </p>
                  </div>

                  <div className="mt-6 border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Specifications Table — only show rows with a value (hide empty/N/A) */}
                    <div>
                      <h2 className="font-semibold text-lg mb-4">Specifications</h2>
                      <table className="w-full text-sm text-left text-gray-700 border rounded overflow-hidden">
                        <tbody>
                          {hasSpecValue(product.specifications?.color) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Color</td>
                              <td className="py-2 px-3">{product.specifications.color}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.material) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Material</td>
                              <td className="py-2 px-3">{product.specifications.material}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.weight) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Weight</td>
                              <td className="py-2 px-3">{product.specifications.weight} kg</td>
                            </tr>
                          )}
                          {(hasSpecValue(product.tradeShopping?.stockQuantity) || hasSpecValue(product.stockQuantity) || product.stockQuantity === 0) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Stock</td>
                              <td className="py-2 px-3">{formatStockDisplay(product)}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.productType) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Product Type</td>
                              <td className="py-2 px-3">{product.specifications.productType}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.finish) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Finish</td>
                              <td className="py-2 px-3">{product.specifications.finish}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.design) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Design</td>
                              <td className="py-2 px-3">{product.specifications.design}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.usage) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Usage</td>
                              <td className="py-2 px-3">{product.specifications.usage}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.specifications?.application) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Application</td>
                              <td className="py-2 px-3">{product.specifications.application}</td>
                            </tr>
                          )}
                          {(product.specifications?.customSpecs || [])
                            .filter((row) => hasSpecValue(row?.label) && hasSpecValue(row?.value))
                            .map((row) => (
                            <tr key={row.label} className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">{row.label}</td>
                              <td className="py-2 px-3">{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Trade Info Table — only show rows with a value (hide empty/N/A) */}
                    <div>
                      <h2 className="font-semibold text-lg mb-4">Trade Info</h2>
                      <table className="w-full text-sm text-left text-gray-700 border rounded overflow-hidden">
                        <tbody>
                          {hasSpecValue(product.tradeInformation?.supplyAbility) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Supply Ability</td>
                              <td className="py-2 px-3">{product.tradeInformation.supplyAbility}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.deliveryTime) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Delivery Time</td>
                              <td className="py-2 px-3">{product.tradeInformation.deliveryTime}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.fobPort) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">FOB Port</td>
                              <td className="py-2 px-3">{product.tradeInformation.fobPort}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.samplePolicy) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Sample Policy</td>
                              <td className="py-2 px-3">{product.tradeInformation.samplePolicy}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.sampleAvailable) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Sample Available</td>
                              <td className="py-2 px-3">{product.tradeInformation.sampleAvailable}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.paymentTerms) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Payment Terms</td>
                              <td className="py-2 px-3">{product.tradeInformation.paymentTerms}</td>
                            </tr>
                          )}
                          {hasSpecValue(product.tradeInformation?.packagingDetails) && (
                            <tr className="even:bg-gray-50">
                              <td className="py-2 px-3 font-medium text-gray-600">Packaging Details</td>
                              <td className="py-2 px-3">{product.tradeInformation.packagingDetails}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {product.businessProfile && (
                    <div className="mt-6 border-t pt-4">
                      {/* <h2 className="font-semibold text-lg mb-4 text-gray-900 text-xl">Business Profile</h2>

                      {product.businessProfile.companyDescription && (
                        <div
                          className="mb-6 text-sm text-gray-600"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeRichTextHtml(
                              product.businessProfile.companyDescription
                            ),
                          }}
                        />
                      )} */}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Business Type */}
                        <div className="flex items-start space-x-4">
                          <div className="bg-orange-100 p-3 rounded-full">
                            🛍️
                          </div>
                          <div>
                            <p className="text-gray-700 font-semibold mb-0">Business Type</p>
                            <p className="text-gray-500 text-sm">{product.businessProfile.businessType?.join(", ") || "N/A"}</p>
                          </div>
                        </div>

                        {/* Employee Count */}
                        <div className="flex items-start space-x-4">
                          <div className="bg-orange-100 p-3 rounded-full">
                            👥
                          </div>
                          <div>
                            <p className="text-gray-700 font-semibold mb-0">Employee Count</p>
                            <p className="text-gray-500 text-sm">{product.businessProfile.numberOfEmployees || "N/A"}</p>
                          </div>
                        </div>

                        {/* Establishment */}
                        <div className="flex items-start space-x-4">
                          <div className="bg-orange-100 p-3 rounded-full">
                            🎖️
                          </div>
                          <div>
                            <p className="text-gray-700 font-semibold mb-0">Establishment</p>
                            <p className="text-gray-500 text-sm">{product.businessProfile.yearOfEstablishment || "N/A"}</p>
                          </div>
                        </div>

                  {/* GST Number (UPDATED FOR MASKING) */}
                        <div className="flex items-start space-x-4">
                          <div className="bg-orange-100 p-3 rounded-full">
                            ✅
                          </div>
                          <div>
                            <p className="text-gray-700 font-semibold mb-0">GST NO</p>
                            {/* Masked Value used here */}
                            <p className="text-gray-500 text-sm">{maskedGstNumber}</p>
                          </div>
                        </div>
                        {/* CLOSING DIVS WERE HERE */}

                        {/* Payment Mode (using samplePolicy as a placeholder based on previous context) */}
                        <div className="flex items-start space-x-4">
                          <div className="bg-orange-100 p-3 rounded-full">
                            💳
                          </div>
                          <div>
                            <p className="text-gray-700 font-semibold mb-0">Payment Mode</p>
                            <p className="text-gray-500 text-sm">
                              {product.tradeInformation?.samplePolicy || "N/A"}
                            </p>
                          </div>
                        </div>

{/* Working Days */}
<div className="flex items-start space-x-4">
  <div className="bg-orange-100 p-3 rounded-full">
    📅
  </div>
  <div>
    <p className="text-gray-700 font-semibold mb-0">Working Days</p>
    <p className="text-gray-500 text-sm">
      {product.businessProfile.workingDays?.join(", ") || "N/A"}
    </p>
  </div>
</div>

                      </div>

                      {/* Logo */}
                      {product.businessProfile.companyLogo && (
                        <div className="mt-6">
                          <Image
                            src={product.businessProfile.companyLogo}
                            alt="Company Logo"
                            width={120}
                            height={120}
                            className="rounded border "
                            unoptimized
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

<div className="pt-6 border-t">
    {/* Buy Button */}
    <Buyfrom product={product} sellerId={product?.userId?._id} />
  </div>


              </div>

              {/* Zoom Modal */}
              {showZoomModal && (
                <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center">
                  <div
                    ref={modalRef}
                    className="relative w-full max-w-5xl h-[80vh] bg-white rounded-xl overflow-hidden cursor-zoom-out"
                    onMouseMove={handleMouseMove}
                    onClick={handleZoomClose}
                  >
                    <div
                      className="w-full h-full"
                      style={{
                        backgroundImage: `url(${hoveredImage || product.images?.[0]})`,
                        backgroundSize: "200%",
                        backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                        backgroundRepeat: "no-repeat",
                      }}
                    />
                    <button
                      className="absolute top-2 right-2 text-white bg-black rounded-full p-2 text-xl"
                      onClick={handleZoomClose}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="md:col-span-12 text-center">No product found.</p>
          )}
        </div>

  {/* --- Related Products Section --- */}
{visibleRelatedProducts.length > 0 && (
  <div className="mt-10 bg-white rounded-2xl p-5">
    <h2 className="text-xl font-semibold text-gray-900 mb-5">
      Related Products
    </h2>

    {/* 5 cards per row */}
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {visibleRelatedProducts.map((relatedProduct) => {
        const isRelatedProductInWishlist = wishlistItems.some(
          (item) => item._id === relatedProduct._id
        );

        const price =
          relatedProduct.tradeShopping?.slabPricing?.[0]?.price || null;

        return (
          <Link
            key={relatedProduct._id}
            href={`/products/${relatedProduct._id}`}
            className="block h-full"
          >
            <div className="border border-gray-200 rounded-lg bg-white flex flex-col h-full hover:shadow-md transition">

              {/* IMAGE */}
              <div className="relative h-36 bg-gray-100 flex items-center justify-center p-2">
                {/* Image Count */}
                <span className="absolute top-1.5 left-1.5 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                  +{relatedProduct.images?.length || 0}
                </span>
                {relatedProduct.isCertified && (
                  <span className="absolute bottom-1.5 left-1.5 z-[1]">
                    <GrcVerifiedBadge size="sm" />
                  </span>
                )}

                {/* Wishlist Heart */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation(); // IMPORTANT
                    handleToggleWishlist(relatedProduct._id);
                  }}
                  disabled={wishlistLoading}
                  className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center shadow transition
                    ${
                      isRelatedProductInWishlist
                        ? "bg-red-500 text-white"
                        : "bg-white text-gray-400 hover:text-red-500"
                    }
                  `}
                  title={
                    isRelatedProductInWishlist
                      ? "Remove from Wishlist"
                      : "Add to Wishlist"
                  }
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill={isRelatedProductInWishlist ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-4 h-4"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>

                {/* Product Image */}
                <Image
                  src={relatedProduct.images?.[0] || "/placeholder.png"}
                  alt={relatedProduct.name}
                  width={140}
                  height={120}
                  className="object-contain max-h-full max-w-full"
                  unoptimized
                />
              </div>

              {/* CONTENT */}
              <div className="p-3 flex flex-col flex-grow text-sm">
              <h3 className="text-xs font-medium text-gray-800 leading-snug line-clamp-2 mb-1">
  {relatedProduct.name}
</h3>


                {/* Price */}
                <div className="text-blue-600 font-semibold text-base mb-1">
                  {price ? `₹${price}` : "Ask Price"}
                </div>

                {/* Minimal Specs */}
                <div className="text-[12px] text-gray-600 line-clamp-2">
                  {relatedProduct.specifications?.usage && (
                    <p>Usage: {relatedProduct.specifications.usage}</p>
                  )}
                </div>

                {/* Bottom */}
                <div className="mt-auto pt-2 border-t border-gray-100">
                  <div className="flex gap-1 mb-2">
                    {relatedProduct.businessProfile?.gstNumber && (
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        GST
                      </span>
                    )}
                    {relatedProduct.businessProfile?.yearOfEstablishment && (
                      <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {new Date().getFullYear() -
                          relatedProduct.businessProfile.yearOfEstablishment}{" "}
                        yrs
                      </span>
                    )}
                  </div>

                  <button className="w-full bg-green-500 text-white py-1.5 rounded text-sm hover:bg-green-600 transition">
                    Contact
                  </button>
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  </div>
)}


        {/* --- Related Categories Section --- */}
        {visibleRelatedCategories.length > 0 && (
          <div className="mt-12 bg-white rounded-3xl p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Explore More in Similar Categories</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {visibleRelatedCategories.map((rc) => (
                <Link
                  key={rc._id}
                  // Link logic: if type is product_as_category_display, link to product, else link to category
                  href={rc.type === 'product_as_category_display' ? `/manufacturers/${rc.slug}` : `/seller/${rc.slug}`}
                  className="block"
                >
                  <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 bg-white text-center flex flex-col items-center p-3 h-full">
                    <div className="relative w-24 h-24 sm:w-32 sm:h-32 bg-gray-100 rounded-full flex items-center justify-center mb-3 overflow-hidden">
                      <Image
                        src={rc.image || "/placeholder.png"} // Use rc.image as it's passed from API (which is icon or product image)
                        alt={rc.name}
                        width={96}
                        height={96}
                        className="object-cover rounded-full w-full h-full"
                        unoptimized
                      />
                    </div>
                    <h3 className="text-sm font-medium text-gray-800 line-clamp-2">
                      {rc.name}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductDetailPage;