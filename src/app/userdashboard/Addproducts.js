// src/app/userdashboard/Addproducts.js
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Tab, Nav } from "react-bootstrap";
import { Country, State, City } from 'country-state-city';
import { useRouter, useSearchParams } from "next/navigation";
import { IndianLocation } from "./Indianlocation";
import { MOQ_UNIT_OPTIONS } from "@/lib/moqUnits";
import ProductImageManager from "@/components/ProductImageManager";
import {
  sanitizeCustomSpecs,
  parseMoqQuantity,
  getSpecProfile,
  emptyCustomSpecsFor,
  hydrateProductForForm,
} from "@/lib/productCustomSpecs";
import CategorySpecFields from "@/components/product/CategorySpecFields";


// Slug generator function
const generateSlug = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

const AddProduct = () => {
const router = useRouter();
const searchParams = useSearchParams();
const editId = searchParams.get("editId");
const isEdit = Boolean(editId);

const [selectedCountry, setSelectedCountry] = useState("");
const [availableStates, setAvailableStates] = useState([]);
const [availableCities, setAvailableCities] = useState([]);

const getMergedCitiesForState = (countryCode, stateCode, stateName) => {
  const libraryCities = City.getCitiesOfState(countryCode, stateCode) || [];
  const fallbackCities =
    IndianLocation.find((s) => s.state === stateName)?.cities || [];

  // Merge library + fallback list, avoid duplicates by case-insensitive name
  const seen = new Set();
  const merged = [...libraryCities.map((c) => c.name), ...fallbackCities].filter((name) => {
    const key = (name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return merged.map((name) => ({ name }));
};

    // category
    const [selectedCategory, setSelectedCategory] = useState([]);
    const [activeTab, setActiveTab] = useState("basicDetails");

    // Products
        const [product, setProduct] = useState({
            name: "",
            productslug: "",
            category: "",
            subCategory: "",
            price: "",
            currency: "",
            minimumOrderQuantity: "",
            moqUnit: "",
            description: "",
            country: "",
            state: "",
            city: "",

            stockQuantity: "",
            images: [],
            // ✅ Trade Information (Fix enum defaults)
            tradeInformation: {
                supplyAbility: "",
                deliveryTime: "",
                fobPort: "",
                samplePolicy: "",
                sampleAvailable: "No", // ✅ Default value
                mainExportMarkets: "",
                certifications: "",
                packagingDetails: "",
                paymentTerms: "",
                mainDomesticMarket: "",
            },

            // ✅ Product Specifications
            specifications: {
                productType: "",
                material: "",
                finish: "",
                thicknessTolerance: "",
                thicknessToleranceUnit: "",
                width: "",
                widthUnit: "",
                length: "",
                lengthUnit: "",
                weight: "",
                weightUnit: "",
                metalsType: "",
                widthTolerance: "",
                widthToleranceUnit: "",
                shape: "",
                size: "",
                productName: "",
                thickness: "",
                thicknessUnit: "",
                color: "",
                coating: "",
                woodType: "",
                usage: "",
                processorType: "",
                type: "",
                design: "",
                feature: "",
                metalType: "",
                application: "",
                finishing: "",
                origin: "",
                finishType: "",
                installationType: "",
                otherMaterial: "",
                coverMaterial: "",
                foldable: "",
                customSpecs: [{ label: "", value: "" }],
            },

        // ✅ Trade Shopping (Updated for Slab Pricing)
        tradeShopping: {
            brandName: "",
            gst: "",
            sellingPriceType: "", // ✅ Default value
            fixedSellingPrice: "", // ✅ Fixed Price Field
            slabPricing: [
                // ✅ Example Default Entry for Slab Pricing
                { minQuantity: "", maxQuantity: "", price: "" }
            ],
            unit: "",
            packSize: "",
            minOrderedPacks: "",
            isReturnable: "",
            stockQuantity: "",
            weightPerUnit: "",
            weightUnit: "kg", // ✅ Default unit
            shippingType: "Free",
            packageDimensions: {
                length: "",
                width: "",
                height: "",
                unit: "cm", // ✅ Default unit
            },
        },
        });

   // Handle country change
        const handleCountryChange = (e) => {
          const countryCode = e.target.value;
          setSelectedCountry(countryCode);
        
          setProduct((prev) => ({
            ...prev,
            country: countryCode, // Keep original case to match option values
            state: "",
            city: "",
          }));
        
          const states = State.getStatesOfCountry(countryCode);
          setAvailableStates(states);
          setAvailableCities([]);
        };
  
          
  // Handle state change
          const handleStateChange = (e) => {
            const stateName = e.target.value; // This will be the full state name
            // Find the state object to get its ISO code for fetching cities
            const selectedStateObj = availableStates.find(state => state.name === stateName);
            const stateCode = selectedStateObj ? selectedStateObj.isoCode : "";
            
            setProduct((prev) => ({
              ...prev,
              state: stateName, // Save full state name instead of ISO code
              city: "", // Reset city
            }));
          
            if (stateCode) {
              const cities = getMergedCitiesForState(
                product.country || selectedCountry,
                stateCode,
                stateName
              );
              setAvailableCities(cities);
            } else {
              setAvailableCities([]);
            }
          };
          
  // Handle city change
  const handleCityChange = (e) => {
    setProduct((prev) => ({
      ...prev,
      city: e.target.value, // Keep original case to match option values
    }));
  };
  
    // fetch category
    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const result = await axios.get(`/api/adminprofile/addcat`); // ✅ Use the correct route
            setSelectedCategory(result.data);
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    };

    const [loading, setLoading] = useState(false);

    const selectedCat = useMemo(
      () => selectedCategory.find((c) => c._id === product.category) || null,
      [selectedCategory, product.category]
    );
    const selectedSub = useMemo(
      () => selectedCat?.subcategories?.find((s) => s._id === product.subCategory) || null,
      [selectedCat, product.subCategory]
    );
    const categoryLabel = [selectedCat?.name, selectedSub?.name].filter(Boolean).join(" · ");
    const specProfile = useMemo(
      () => getSpecProfile(selectedCat?.name || "", selectedSub?.name || ""),
      [selectedCat?.name, selectedSub?.name]
    );

    useEffect(() => {
      if (!editId) return;
      let cancelled = false;
      (async () => {
        try {
          const token = localStorage.getItem("token");
          if (!token) return;
          const res = await axios.get(`/api/userprofile/manageproducts`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const found = (res.data.products || []).find((p) => String(p._id) === String(editId));
          if (cancelled) return;
          if (!found) {
            toast.error("Product not found");
            return;
          }
          setProduct((prev) => hydrateProductForForm(found, prev));
          const countryCode = String(found.country || "").length <= 3
            ? String(found.country || "").toUpperCase()
            : found.country;
          if (countryCode) {
            setSelectedCountry(countryCode);
            const states = State.getStatesOfCountry(countryCode);
            setAvailableStates(states);
            if (found.state) {
              const selectedStateObj = states.find((s) => s.name === found.state);
              if (selectedStateObj) {
                setAvailableCities(
                  getMergedCitiesForState(countryCode, selectedStateObj.isoCode, found.state)
                );
              }
            }
          }
        } catch (error) {
          console.error("Error loading product for edit:", error);
          toast.error("Could not load product for edit");
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [editId]);

    useEffect(() => {
      if (!product.category || isEdit) return;
      setProduct((prev) => {
        const filled = (prev.specifications.customSpecs || []).some((row) =>
          String(row.value || "").trim()
        );
        if (filled) return prev;
        return {
          ...prev,
          specifications: {
            ...prev.specifications,
            productType: prev.specifications.productType || selectedSub?.name || selectedCat?.name || "",
            customSpecs: emptyCustomSpecsFor(selectedCat?.name || "", selectedSub?.name || ""),
          },
        };
      });
    }, [product.category, product.subCategory, selectedCat?.name, selectedSub?.name]);

    // Handle form field changes
    const handleChange = (e) => {
        const { name, value } = e.target;
      
        if (name === "name") {
          const productslug = generateSlug(value);
          setProduct((prev) => ({ ...prev, name: value, productslug }));
        } else {
          setProduct((prev) => ({ ...prev, [name]: value }));
        }
      };
      
    const handleNestedChange = (e, field, subField = null) => {
        const { name, value, type } = e.target;
    
        let newValue = type === "number" ? (value ? Number(value) : null) : value; 
    
        setProduct((prev) => ({
            ...prev,
            [field]: {
                ...prev[field],
                ...(subField
                    ? {
                        [subField]: {
                            ...prev[field][subField],
                            [name]: newValue,
                        },
                    }
                    : {
                        [name]: newValue,
                    }),
            },
        }));
    };
      
      const updateSlabPricing = (index, key, value) => {
        const updatedSlabs = [...product.tradeShopping.slabPricing];
        updatedSlabs[index][key] = value;
        setProduct((prev) => ({
          ...prev,
          tradeShopping: { ...prev.tradeShopping, slabPricing: updatedSlabs },
        }));
      };
      
      const addNewSlab = () => {
        setProduct((prev) => ({
          ...prev,
          tradeShopping: {
            ...prev.tradeShopping,
            slabPricing: [...prev.tradeShopping.slabPricing, { minQuantity: "", maxQuantity: "", price: "" }],
          },
        }));
      };
      
      const customSpecs = Array.isArray(product.specifications?.customSpecs)
        ? product.specifications.customSpecs
        : [{ label: "", value: "" }];

      const updateCustomSpec = (index, key, value) => {
        const next = customSpecs.map((row, i) =>
          i === index ? { ...row, [key]: value } : row
        );
        setProduct((prev) => ({
          ...prev,
          specifications: { ...prev.specifications, customSpecs: next },
        }));
      };

      const addCustomSpec = (label = "") => {
        const exists = customSpecs.some(
          (row) => (row.label || "").trim().toLowerCase() === label.trim().toLowerCase() && label
        );
        if (exists) return;
        setProduct((prev) => ({
          ...prev,
          specifications: {
            ...prev.specifications,
            customSpecs: [...customSpecs, { label, value: "" }],
          },
        }));
      };

      const removeCustomSpec = (index) => {
        const next = customSpecs.filter((_, i) => i !== index);
        setProduct((prev) => ({
          ...prev,
          specifications: {
            ...prev.specifications,
            customSpecs: next.length ? next : [{ label: "", value: "" }],
          },
        }));
      };

      const removeSlab = (index) => {
        const updatedSlabs = product.tradeShopping.slabPricing.filter((_, i) => i !== index);
        setProduct((prev) => ({
          ...prev,
          tradeShopping: { ...prev.tradeShopping, slabPricing: updatedSlabs },
        }));
      };


      const handleImageChange = (nextImages) => {
        setProduct((prev) => ({ ...prev, images: nextImages }));
    };
    
const handleSubmit = async (e) => {
    e.preventDefault();
      // ✅ Manual validation for required fields
  if (!product.category) {
    toast.error("Please select a category.");
    return;
  }
  if (!product.subCategory) {
    toast.error("Please select a subcategory.");
    return;
  }

    setLoading(true);

    try {
        const token = localStorage.getItem("token");
        if (!token) {
            toast.error("User not authenticated");
            setLoading(false);
            return;
        }

        const {
            _id,
            userId,
            __v,
            strength,
            image,
            createdAt,
            updatedAt,
            salesCount,
            completeness,
            ...productFields
        } = product;

        const formattedProduct = {
            ...productFields,
            // ✅ Explicitly include moqUnit to ensure it's saved
            moqUnit: product.moqUnit || "Unit",
            minimumOrderQuantity: parseMoqQuantity(product.minimumOrderQuantity) || 1,
            images: (product.images || []).map((img) =>
              typeof img === "string" ? { url: img } : img
            ),
            specifications: {
                ...product.specifications,
                weight: Number(product.specifications.weight) || 0,
                metalsType: Array.isArray(product.specifications.metalsType)
                    ? product.specifications.metalsType
                    : [],
                foldable: product.specifications.foldable === "Yes",
                customSpecs: sanitizeCustomSpecs(product.specifications.customSpecs),
            },
            tradeInformation: {
                ...product.tradeInformation,
                mainExportMarkets: Array.isArray(product.tradeInformation.mainExportMarkets)
                    ? product.tradeInformation.mainExportMarkets
                    : product.tradeInformation.mainExportMarkets
                      ? product.tradeInformation.mainExportMarkets.split(",").map((m) => m.trim())
                      : [],
            },
            tradeShopping: {
                ...product.tradeShopping,
                fixedSellingPrice: Number(product.tradeShopping.fixedSellingPrice) || null,  
                packageDimensions: {
                    length: product.tradeShopping.packageDimensions.length 
                        ? Number(product.tradeShopping.packageDimensions.length) 
                        : null,
                    width: product.tradeShopping.packageDimensions.width 
                        ? Number(product.tradeShopping.packageDimensions.width) 
                        : null,
                    height: product.tradeShopping.packageDimensions.height 
                        ? Number(product.tradeShopping.packageDimensions.height) 
                        : null,
                    unit: product.tradeShopping.packageDimensions.unit || "cm",
                },
            },
        };
        
        // ✅ Debug: Log moqUnit to verify it's being sent
        console.log("🔍 moqUnit being sent:", formattedProduct.moqUnit);
      
        const editProductId = _id || editId;
        const response = editProductId
            ? await axios.patch(
                `/api/userprofile/manageproducts/${editProductId}`,
                { productId: editProductId, ...formattedProduct },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
              )
            : await axios.post(
                `/api/userprofile/manageproducts`,
                formattedProduct,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
              );

        if (response.data.success) {
            toast.success(editProductId ? "Product updated successfully!" : "Product created successfully!");
            // Reset form
            setProduct({
                name: "",
                productslug: "",
                category: "",
                subCategory: "",
                price: "",
                currency: "",
                minimumOrderQuantity: "",
                moqUnit: "",
                description: "",
                country: "",
                state: "",
                city: "",
                stockQuantity: "",
                images: [],
                tradeInformation: {
                    supplyAbility: "",
                    deliveryTime: "",
                    fobPort: "",
                    samplePolicy: "",
                    sampleAvailable: "No",
                    mainExportMarkets: "",
                    certifications: "",
                    packagingDetails: "",
                    paymentTerms: "",
                    mainDomesticMarket: "",
                },
                specifications: {
                    productType: "",
                    material: "",
                    finish: "",
                    thicknessTolerance: "",
                    thicknessToleranceUnit: "",
                    width: "",
                    widthUnit: "",
                    length: "",
                    lengthUnit: "",
                    weight: "",
                    weightUnit: "",
                    metalsType: "",
                    widthTolerance: "",
                    widthToleranceUnit: "",
                    shape: "",
                    size: "",
                    productName: "",
                    thickness: "",
                    thicknessUnit: "",
                    color: "",
                    coating: "",
                    woodType: "",
                    usage: "",
                    processorType: "",
                    type: "",
                    design: "",
                    feature: "",
                    metalType: "",
                    application: "",
                    finishing: "",
                    origin: "",
                    finishType: "",
                    installationType: "",
                    otherMaterial: "",
                    coverMaterial: "",
                    foldable: "",
                    customSpecs: [{ label: "", value: "" }],
                },
                tradeShopping: {
                    brandName: "",
                    gst: "",
                    sellingPriceType: "",
                    fixedSellingPrice: "",
                    slabPricing: [{ minQuantity: "", maxQuantity: "", price: "" }],
                    unit: "",
                    packSize: "",
                    minOrderedPacks: "",
                    isReturnable: "",
                    stockQuantity: "",
                    weightPerUnit: "",
                    weightUnit: "kg",
                    shippingType: "Free",
                    packageDimensions: {
                        length: "",
                        width: "",
                        height: "",
                        unit: "cm",
                    },
                },
            });
            setSelectedCountry("");
            setAvailableStates([]);
            setAvailableCities([]);
            // Redirect to My Products page
            setTimeout(() => {
                router.push("/userdashboard?activeTab=My Product");
            }, 400);
        } else {
            toast.error(`${response.data.message || (editProductId ? "Failed to update product." : "Failed to create product.")}`);
        }
    } catch (error) {
        console.error("❌ Error submitting product:", error);

        if (error.response) {
          // If the server responded with an error (like missing fields)
          toast.error(error.response.data.message || "Image Size Should be Less than 500 KB");
        } else if (error.request) {
          // If no response was received from the server
          toast.error("❌ No response from server. Please check your internet connection.");
        } else {
          // General error during request setup
          toast.error("❌ Error setting up the request. Please try again.");
        }
    } finally {
        setLoading(false);
    }
};  

    const STEPS = [
      { key: "basicDetails", label: "Basics", n: 1 },
      { key: "description", label: "Description", n: 2 },
      { key: "specifications", label: "Specs", n: 3 },
      { key: "tradeShopping", label: "Trade", n: 4 },
    ];

    return (
        <div className="max-w-4xl mx-auto mt-4 mb-10 px-3">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-gray-900">{isEdit ? "Edit product" : "Add product"}</h2>
              <p className="text-sm text-gray-500 mt-1">
                {isEdit
                  ? "Same steps as add — update basics, specs and trade, then save."
                  : "Category choose karo — specifications usi hisaab se khulenge."}
              </p>
            </div>
            <Tab.Container activeKey={activeTab} onSelect={(k) => k && setActiveTab(k)}>
                <Nav className="flex gap-2 mb-5 overflow-x-auto pb-1 border-0">
                    {STEPS.map((step) => {
                      const active = activeTab === step.key;
                      return (
                        <Nav.Item key={step.key}>
                          <Nav.Link
                            eventKey={step.key}
                            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold no-underline border ${
                              active
                                ? "bg-[#6D4AAE] text-white border-[#6D4AAE]"
                                : "bg-white text-gray-600 border-gray-200 hover:border-[#6D4AAE]"
                            }`}
                          >
                            <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center ${
                              active ? "bg-white text-[#6D4AAE]" : "bg-gray-100 text-gray-500"
                            }`}>{step.n}</span>
                            {step.label}
                          </Nav.Link>
                        </Nav.Item>
                      );
                    })}
                </Nav>

                <Tab.Content>
                    {/* Basic Details */}
                    <Tab.Pane eventKey="basicDetails">
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="mb-4">
                                <label className="text-gray-700 text-sm font-medium">Product Name</label>
                                <div className="relative mt-2 text-gray-500">
                                    <input
                                        type="text"
                                        className="w-full pl-3 pr-3 py-2 appearance-none bg-transparent outline-none border focus:border-slate-600 shadow-sm rounded-lg"
                                        name="name"
                                        value={product.name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>
                            {product.productslug ? (
                              <p className="text-xs text-gray-400 mb-4">URL: {product.productslug}</p>
                            ) : null}
                            <div className="mb-4 flex flex-col sm:flex-row gap-4">
                                {/* Category Dropdown */}
                                <div className="sm:w-1/2">
                                    <label className="text-gray-700 text-sm font-medium">Category</label>
                                    <div className="relative mt-2 text-gray-500">
                                        <select
                                            className="w-full pl-3 pr-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] shadow-sm rounded-xl"
                                            id="product-category"
                                            value={product.category}
                                            onChange={(e) =>
                                              setProduct((prev) => ({
                                                ...prev,
                                                category: e.target.value,
                                                subCategory: "",
                                              }))
                                            }
                                            required
                                        >
                                            <option value="">Select Category</option>
                                            {selectedCategory.map((category) => (
                                                <option key={category._id} value={category._id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Subcategory Dropdown */}
                                <div className="sm:w-1/2">
                                    <label className="text-gray-700 text-sm font-medium">Subcategory</label>
                                    <div className="relative mt-2 text-gray-500">
                                        <select
                                            className="w-full pl-3 pr-3 py-2 bg-transparent outline-none border focus:border-slate-600 shadow-sm rounded-lg"
                                            id="product-subcategory"
                                            value={product.subCategory}
                                            onChange={(e) => setProduct({ ...product, subCategory: e.target.value })}
                                            required
                                        >
                                            <option value="">Select Subcategory</option>
                                            {selectedCategory
                                                .find((cat) => cat._id === product.category)
                                                ?.subcategories?.map((sub) => (
                                                    <option key={sub._id} value={sub._id}>
                                                        {sub.name}
                                                    </option>
                                                ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-3 flex gap-4">
                                {/* Price Section */}
                                <div className="w-1/2">
                                    <label className="text-gray-600 text-sm">Price</label>
                                    <div className="relative mt-2 text-gray-500">
                                        {/* Price Input Field */}
                                        <input
                                            type="number"
                                            className="w-full pr-[6rem] pl-3 py-2 appearance-none bg-transparent outline-none border focus:border-slate-600 shadow-sm rounded-lg"
                                            name="price"
                                            value={product.price}
                                            onChange={handleChange}
                                            required
                                        />

                                        {/* Currency Dropdown on the Right */}
                                        <div className="absolute inset-y-0 right-3 my-auto flex items-center border-l pl-2">
                                            <select
                                                className="text-sm bg-transparent outline-none h-full appearance-none"
                                                name="currency"
                                                value={product.currency}
                                                onChange={handleChange}
                                                required
                                            >
                                                <option value="INR">INR (₹)</option>
                                                <option value="USD">USD ($)</option>
                                                <option value="EUR">EUR (€)</option>
                                                <option value="GBP">GBP (£)</option>
                                                <option value="AUD">AUD (A$)</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {specProfile.showMoq !== false ? (
                                <div className="w-1/2">
                                    <label className="text-gray-700 text-sm font-medium">Minimum Order Quantity <span className="text-gray-400 font-normal">(optional)</span></label>
                                    <div className="relative mt-2 text-gray-500">
                                        {/* MOQ Input Field */}
                                        <input
                                            type="number"
                                            className="w-full pr-[7rem] pl-3 py-2 appearance-none bg-transparent outline-none border focus:border-slate-600 shadow-sm rounded-lg"
                                            name="minimumOrderQuantity"
                                            value={product.minimumOrderQuantity}
                                            onChange={handleChange}
                                            min="0"
                                            placeholder="Skip if not applicable"
                                        />
                                        {/* Unit Dropdown on the Right */}
                                        <div className="absolute inset-y-0 right-3 my-auto flex items-center border-l pl-2">
                                            <select
                                                className="text-sm bg-transparent outline-none h-full appearance-none"
                                                name="moqUnit"
                                                value={product.moqUnit || ""}
                                                onChange={handleChange}
                                            >
  <option value="">Select Unit</option>
  {MOQ_UNIT_OPTIONS.map((opt) => (
    <option key={opt.value} value={opt.value}>
      {opt.label}
    </option>
  ))}

                                            </select>
                                        </div>
                                    </div>
                                </div>
                                ) : (
                                <div className="w-1/2 flex items-end">
                                  <p className="text-sm text-gray-500 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2.5">
                                    Service listing — quantity ki zaroorat nahi.
                                  </p>
                                </div>
                                )}
                            </div>

                            <ProductImageManager
                                images={product?.images || []}
                                onChange={handleImageChange}
                                max={6}
                                label="Product Images"
                            />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
  <div>
  <label className="text-gray-700 text-sm font-medium">Country</label>
  <select
    className="w-full mt-2 pl-3 pr-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] shadow-sm rounded-xl"
    value={product.country}
    onChange={handleCountryChange}
  >
    <option value="">Select Country</option>
    {Country.getAllCountries().map((country) => (
      <option key={country.isoCode} value={country.isoCode}>
        {country.name}
      </option>
    ))}
  </select>
</div>
<div>
  <label className="text-gray-700 text-sm font-medium">State</label>
  <select
    className="w-full mt-2 pl-3 pr-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] shadow-sm rounded-xl"
    value={product.state}
    onChange={handleStateChange}
    disabled={!product.country}
  >
    <option value="">Select State</option>
    {availableStates.map((state) => (
      <option key={state.isoCode} value={state.name}>
        {state.name}
      </option>
    ))}
  </select>
</div>
<div>
  <label className="text-gray-700 text-sm font-medium">City</label>
  <select
    className="w-full mt-2 pl-3 pr-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] shadow-sm rounded-xl"
    value={product.city}
    onChange={handleCityChange}
    disabled={!product.state}
  >
    <option value="">Select City</option>
    {availableCities.map((city, index) => (
      <option key={index} value={city.name}>
        {city.name}
      </option>
    ))}
  </select>
</div>
    </div>
                            <div className="flex justify-end mt-6">
                              <button
                                type="button"
                                onClick={() => setActiveTab("description")}
                                className="px-5 py-2.5 rounded-xl bg-[#6D4AAE] text-white text-sm font-semibold"
                              >
                                Next: Description
                              </button>
                            </div>
                        </div>
                    </Tab.Pane>

                    {/* Description */}
                    <Tab.Pane eventKey="description">
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                            <label className="text-gray-700 text-sm font-medium">Description</label>
                            <textarea
                              className="w-full mt-2 min-h-[160px] px-3 py-3 border border-gray-200 rounded-xl focus:border-[#6D4AAE] outline-none text-sm"
                              name="description"
                              placeholder="Buyers ko product / service clearly samjhao…"
                              value={product.description}
                              onChange={handleChange}
                            />
                            <div className="flex justify-between mt-6">
                              <button type="button" onClick={() => setActiveTab("basicDetails")} className="px-4 py-2.5 rounded-xl border text-sm">
                                Back
                              </button>
                              <button type="button" onClick={() => setActiveTab("specifications")} className="px-5 py-2.5 rounded-xl bg-[#6D4AAE] text-white text-sm font-semibold">
                                Next: Specs
                              </button>
                            </div>
                        </div>
                    </Tab.Pane>

                    {/* Specifications */}
                    <Tab.Pane eventKey="specifications">
                        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                          {!product.category ? (
                            <div className="text-center py-10 px-4">
                              <p className="text-gray-800 font-semibold">Pehle category choose karo</p>
                              <p className="text-sm text-gray-500 mt-1 mb-4">Basic Details me category / subcategory select karo, phir yahan uske fields khulenge.</p>
                              <button type="button" onClick={() => setActiveTab("basicDetails")} className="px-5 py-2.5 rounded-xl bg-[#6D4AAE] text-white text-sm font-semibold">
                                Go to Basics
                              </button>
                            </div>
                          ) : (
                            <CategorySpecFields
                              profile={specProfile}
                              specs={product.specifications}
                              categoryLabel={categoryLabel}
                              customSpecs={customSpecs}
                              onChange={(e) => handleNestedChange(e, "specifications")}
                              onCustomChange={updateCustomSpec}
                              onAddCustom={addCustomSpec}
                              onRemoveCustom={removeCustomSpec}
                            />
                          )}
                          <div className="flex justify-between mt-6">
                            <button type="button" onClick={() => setActiveTab("description")} className="px-4 py-2.5 rounded-xl border text-sm">
                              Back
                            </button>
                            <button type="button" onClick={() => setActiveTab("tradeShopping")} className="px-5 py-2.5 rounded-xl bg-[#6D4AAE] text-white text-sm font-semibold">
                              Next: Trade
                            </button>
                          </div>
                        </div>
                    </Tab.Pane>


                    {/* Trade Shopping */}
                    <Tab.Pane eventKey="tradeShopping">
  <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm w-full">
    <h3 className="text-lg font-semibold text-gray-900 mb-1">Trade details</h3>
    <p className="text-sm text-gray-500 mb-4">Brand, GST aur packing — sab optional.</p>

    {/* Grid Layout for 2 Columns */}
    <div className="grid grid-cols-2 gap-4">
      {/* Brand Name */}
      <div>
        <label className="text-gray-600 text-sm">Brand Name</label>
        <input
          type="text"
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="brandName"
          value={product.tradeShopping.brandName}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        />
      </div>

      {/* GST (%) */}
      <div>
        <label className="text-gray-600 text-sm">GST (%)</label>
        <select
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="gst"
          value={product.tradeShopping.gst}
          onChange={(e) =>
            handleNestedChange({ target: { name: "gst", value: Number(e.target.value) } }, "tradeShopping")
          }          
        >
          <option value="0">0%</option>
          <option value="5">5%</option>
          <option value="12">12%</option>
          <option value="18">18%</option>
          <option value="28">28%</option>
        </select>
      </div>

      {/* Selling Price Type */}
      <div className="col-span-2">
        <label className="text-gray-600 text-sm">Selling Price Type</label>
        <select
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="sellingPriceType"
          value={product.tradeShopping.sellingPriceType}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        >
          <option value="Fixed">Fixed</option>
          <option value="Slab Based">Slab Based</option>
        </select>
      </div>

      {/* Show Selling Price only for Fixed Price */}
      {/* {product.tradeShopping.sellingPriceType === "Fixed" && (
        <div>
        <label className="text-gray-600 text-sm">fixed Selling Price</label>
        <input
          type="number"
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="fixedSellingPrice"
          placeholder="MRP of 1 unit (with GST and in Rupees only)"
          value={product.tradeShopping.fixedSellingPrice}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        />
        </div>
      )} */}

      {/* Slab-Based Pricing Fields */}
      {product.tradeShopping.sellingPriceType === "Slab Based" && (
        <div className="col-span-2">
          <label className="text-gray-600 text-sm">Slab-Based Pricing</label>

          {product.tradeShopping.slabPricing.map((slab, index) => (
            <div key={index} className="grid grid-cols-4 gap-2 mt-2">
              <input
                type="number"
                placeholder="Min Quantity"
                className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
                value={slab.minQuantity}
                onChange={(e) => updateSlabPricing(index, "minQuantity", e.target.value)}
              />
              <input
                type="number"
                placeholder="Max Quantity"
                className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
                value={slab.maxQuantity}
                onChange={(e) => updateSlabPricing(index, "maxQuantity", e.target.value)}
              />
              <input
                type="number"
                placeholder="Price"
                className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
                value={slab.price}
                onChange={(e) => updateSlabPricing(index, "price", e.target.value)}
              />
              <button
                className="text-red-500 font-bold px-3 py-2 bg-gray-100 rounded-lg"
                onClick={() => removeSlab(index)}
              >
                ❌
              </button>
            </div>
          ))}

          <button
            className="mt-2 px-4 py-2 text-white bg-blue-600 rounded-lg shadow hover:bg-blue-700"
            onClick={addNewSlab}
          >
            ➕ Add More Slabs
          </button>
        </div>
      )}

{/* fixed Selling Price */}
      <div>
        <label className="text-gray-600 text-sm">fixed Selling Price</label>
        <input
          type="number"
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="fixedSellingPrice"
          placeholder="MRP of 1 unit (with GST and in Rupees only)"
          value={product.tradeShopping.fixedSellingPrice}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        />
      </div>

{/* Unit Dropdown */}
<div>
  <label className="text-gray-600 text-sm">Unit</label>
  <select
    className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
    name="unit"
    value={product.tradeShopping.unit}
    onChange={(e) => handleNestedChange(e, "tradeShopping")}
  >
<option value="">Select Unit</option>
<option value="Kilogram">Kilogram</option>
<option value="Grams">Grams</option>
<option value="Metric Tons">Metric Tons</option>
<option value="Ton/Tons">Ton/Tons</option>
<option value="Piece">Piece</option>
<option value="Pieces">Pieces</option>
<option value="Unit/Units">Unit/Units</option>
<option value="Watt">Watt</option>
<option value="Dozen">Dozen</option>
<option value="Pair/Pairs">Pair/Pairs</option>
<option value="Set/Sets">Set/Sets</option>
<option value="Box/Boxes">Box/Boxes</option>
<option value="Carton/Cartons">Carton/Cartons</option>
<option value="Bag/Bags">Bag/Bags</option>
<option value="Roll/Rolls">Roll/Rolls</option>
<option value="Sheet/Sheets">Sheet/Sheets</option>
<option value="Meter/Meters">Meter/Meters</option>
<option value="Centimeter">Centimeter</option>
<option value="Inch/Inches">Inch/Inches</option>
<option value="Square Feet">Square Feet</option>
<option value="Square Meter">Square Meter</option>
<option value="Cubic Feet">Cubic Feet</option>
<option value="Cubic Meter">Cubic Meter</option>
<option value="Liter/Liters">Liter/Liters</option>
<option value="Milliliter">Milliliter</option>
<option value="Gallon/Gallons">Gallon/Gallons</option>
<option value="Barrel/Barrels">Barrel/Barrels</option>
  </select>
</div>


      {/* Is Returnable? */}
      <div>
        <label className="text-gray-600 text-sm">Is Returnable?</label>
        <select
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="isReturnable"
          value={product.tradeShopping.isReturnable}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        >
          <option value="No">No</option>
          <option value="Yes">Yes</option>
        </select>
      </div>

      {/* Shipping Type */}
      <div>
        <label className="text-gray-600 text-sm">Shipping Type</label>
        <select
          className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
          name="shippingType"
          value={product.tradeShopping.shippingType}
          onChange={(e) => handleNestedChange(e, "tradeShopping")}
        >
          <option value="Free">Free</option>
          <option value="Flat Rate">Flat Rate</option>
          <option value="% of Order Value">% of Order Value</option>
          <option value="Actual">Actual</option>
        </select>
      </div>

{/* Package Dimensions */}
<div className="col-span-2">
  <label className="text-gray-600 text-sm font-medium">
    Package Dimensions <span className="text-gray-400 font-normal">(optional)</span>
  </label>
  <div className="grid grid-cols-4 gap-2 mt-1">
    {/* Length */}
    <input
      type="number"
      placeholder="Length"
      className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
      name="length"
      value={product.tradeShopping.packageDimensions.length}
      onChange={(e) => handleNestedChange(e, "tradeShopping", "packageDimensions")}
    />

    {/* Width */}
    <input
      type="number"
      placeholder="Width"
      className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
      name="width"
      value={product.tradeShopping.packageDimensions.width}
      onChange={(e) => handleNestedChange(e, "tradeShopping", "packageDimensions")}
    />

    {/* Height */}
    <input
      type="number"
      placeholder="Height"
      className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
      name="height"
      value={product.tradeShopping.packageDimensions.height}
      onChange={(e) => handleNestedChange(e, "tradeShopping", "packageDimensions")}
    />

    {/* Unit Dropdown */}
    <select
      className="w-full pl-3 pr-3 py-2 border focus:border-slate-600 shadow-sm rounded-lg"
      name="unit"
      value={product.tradeShopping.packageDimensions.unit}
      onChange={(e) => handleNestedChange(e, "tradeShopping", "packageDimensions")}
    >
      <option value="Inches">Inches</option>
      <option value="cm">cm</option>
    </select>
  </div>
</div>
    </div>
  </div>
</Tab.Pane>
                </Tab.Content>
            </Tab.Container>
            <button
              type="submit"
              className="mt-5 w-full py-3 rounded-2xl bg-[#6D4AAE] hover:bg-[#5b3d96] text-white font-semibold shadow-sm disabled:opacity-60"
              onClick={handleSubmit}
              disabled={loading}
            >
                {loading ? "Saving…" : isEdit ? "Save product" : "Publish product"}
            </button>
        </div>
    );
};
export default AddProduct;
