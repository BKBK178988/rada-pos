"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Image from "next/image"
import { 
  Package, 
  Plus,
  Edit,
  Trash2,
  Search,
  Tag,
  Loader2,
  Upload,
  X,
  ImageIcon,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  History,
  TrendingUp,
  TrendingDown,
  Minus,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Menu,
  Palette,
  ScanLine,
} from "lucide-react"
import { BarcodeScannerModal } from "@/components/barcode-scanner"
import { RoleGuard } from "@/components/role-guard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal, ModalFooter } from "@/components/ui/modal"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { Sidebar, useSidebar } from "@/components/sidebar"

type TabType = "products" | "categories" | "stock"

interface Category {
  id: string
  name: string
  icon?: string
  color?: string
  productCount?: number
  isActive?: boolean
}

interface Product {
  id: string
  sku: string
  barcode?: string | null
  name: string
  nameEn?: string | null
  nameZh?: string | null
  price: number
  cost: number
  categoryId: string
  imageUrl?: string | null
  stock: number
  minStock: number
  unit: string
  isActive: boolean
  category?: Category
  trackStock?: boolean
}

interface StockLog {
  id: string
  productId: string
  type: string
  quantity: number
  before: number
  after: number
  reason?: string | null
  reference?: string | null
  createdAt: string
  product?: {
    name: string
    sku: string
  } | null
}

interface StockStats {
  totalProducts: number
  lowStockProducts: number
  outOfStockProducts: number
  totalValue: number
}

function ProductsPageContent() {
  const { isOpen: showMenu, open: openMenu, close: closeMenu, collapsed, toggleCollapse } = useSidebar()
  const [activeTab, setActiveTab] = useState<TabType>("products")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showProductModal, setShowProductModal] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  
  // Image upload
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Toast notification
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Form state
  const [productForm, setProductForm] = useState({
    name: "",
    nameEn: "",
    nameZh: "",
    sku: "",
    barcode: "",
    price: "",
    cost: "",
    categoryId: "",
    stock: "",
    minStock: "",
    unit: "ชิ้น",
    imageUrl: "",
    trackStock: true,
  })
  const [showBarcodeScanModal, setShowBarcodeScanModal] = useState(false)

  // Category form
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    icon: "📦",
    color: "#3b82f6",
  })

  // Stock management states
  const [stockStats, setStockStats] = useState<StockStats>({
    totalProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    totalValue: 0,
  })
  const [showLowStock, setShowLowStock] = useState(false)
  const [showOutOfStock, setShowOutOfStock] = useState(false)
  const [showAdjustModal, setShowAdjustModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [stockHistory, setStockHistory] = useState<StockLog[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [adjustType, setAdjustType] = useState<"in" | "out" | "adjustment">("in")
  const [adjustQuantity, setAdjustQuantity] = useState("")
  const [adjustReason, setAdjustReason] = useState("")

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Load data from API
  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [catResponse, prodResponse] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/products')
      ])
      
      if (catResponse.ok) {
        const catData = await catResponse.json()
        setCategories(catData)
      }
      
      if (prodResponse.ok) {
        const prodData = await prodResponse.json()
        setProducts(prodData)
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Load stock data
  const loadStockData = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append("search", searchQuery)
      if (selectedCategory) params.append("categoryId", selectedCategory)
      if (showLowStock) params.append("lowStock", "true")
      if (showOutOfStock) params.append("outOfStock", "true")

      const response = await fetch(`/api/stock?${params}`)
      const data = await response.json()
      
      if (data.success) {
        setProducts(data.products || [])
        setStockStats(data.stats || {
          totalProducts: 0,
          lowStockProducts: 0,
          outOfStockProducts: 0,
          totalValue: 0,
        })
      }
    } catch (error) {
      console.error("Error fetching stock:", error)
    }
  }, [searchQuery, selectedCategory, showLowStock, showOutOfStock])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (activeTab === "stock") {
      loadStockData()
    }
  }, [activeTab, loadStockData])

  // Product filtering
  const filteredProducts = products.filter((product) => {
    const matchesCategory = !selectedCategory || product.categoryId === selectedCategory
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCategory && matchesSearch
  })

  // Pagination for stock tab
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage)
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  // Product handlers
  const handleAddProduct = () => {
    setEditingProduct(null)
    setProductForm({
      name: "",
      nameEn: "",
      nameZh: "",
      sku: "",
      barcode: "",
      price: "",
      cost: "",
      categoryId: categories[0]?.id || "",
      stock: "999",
      minStock: "10",
      unit: "ชิ้น",
      imageUrl: "",
      trackStock: true,
    })
    setImagePreview(null)
    setShowProductModal(true)
  }

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product)
    setProductForm({
      name: product.name,
      nameEn: product.nameEn || "",
      nameZh: product.nameZh || "",
      sku: product.sku || "",
      barcode: product.barcode || "",
      price: product.price.toString(),
      cost: product.cost.toString(),
      categoryId: product.categoryId || "",
      stock: product.stock.toString(),
      minStock: (product.minStock || 10).toString(),
      unit: product.unit || "ชิ้น",
      imageUrl: product.imageUrl || "",
      trackStock: product.trackStock !== false,
    })
    setImagePreview(product.imageUrl || null)
    setShowProductModal(true)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setProductForm(prev => ({ ...prev, imageUrl: data.url }))
      } else {
        const error = await response.json()
        showToast('อัปโหลดไม่สำเร็จ: ' + (error.error || 'Unknown error'), 'error')
        setImagePreview(null)
      }
    } catch (error) {
      console.error('Upload error:', error)
      showToast('เกิดข้อผิดพลาดในการอัปโหลด', 'error')
      setImagePreview(null)
    } finally {
      setIsUploading(false)
    }
  }

  const handleRemoveImage = () => {
    setImagePreview(null)
    setProductForm(prev => ({ ...prev, imageUrl: "" }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price) {
      showToast('กรุณากรอกชื่อสินค้าและราคา', 'error')
      return
    }

    setIsSaving(true)
    try {
      const productData = {
        name: productForm.name,
        nameEn: productForm.nameEn || undefined,
        nameZh: productForm.nameZh || undefined,
        sku: productForm.sku || undefined,
        barcode: productForm.barcode || undefined,
        price: parseFloat(productForm.price) || 0,
        cost: parseFloat(productForm.cost) || 0,
        categoryId: productForm.categoryId || undefined,
        stock: parseInt(productForm.stock) || 0,
        minStock: parseInt(productForm.minStock) || 10,
        unit: productForm.unit || "ชิ้น",
        imageUrl: productForm.imageUrl || undefined,
        trackStock: productForm.trackStock,
      }

      let response
      if (editingProduct) {
        response = await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData)
        })
      } else {
        response = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData)
        })
      }

      if (response.ok) {
        setShowProductModal(false)
        loadData()
        showToast(editingProduct ? 'บันทึกสินค้าสำเร็จ' : 'เพิ่มสินค้าสำเร็จ')
      } else {
        const error = await response.json()
        showToast('บันทึกไม่สำเร็จ: ' + (error.error || 'Unknown error'), 'error')
      }
    } catch (error) {
      console.error('Save error:', error)
      showToast('เกิดข้อผิดพลาดในการบันทึก', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (product: Product) => {
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !product.isActive })
      })

      if (response.ok) {
        setProducts(prev => prev.map(p => 
          p.id === product.id ? { ...p, isActive: !p.isActive } : p
        ))
        showToast(`${product.name} ${!product.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}แล้ว`)
      }
    } catch (error) {
      console.error('Toggle error:', error)
    }
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('คุณต้องการลบสินค้านี้หรือไม่?')) return

    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setProducts(prev => prev.filter(p => p.id !== productId))
        showToast('ลบสินค้าสำเร็จ')
      } else {
        showToast('ลบสินค้าไม่สำเร็จ', 'error')
      }
    } catch (error) {
      console.error('Delete error:', error)
      showToast('เกิดข้อผิดพลาดในการลบ', 'error')
    }
  }

  // Category handlers
  const handleAddCategory = () => {
    setEditingCategory(null)
    setCategoryForm({ name: "", icon: "📦", color: "#3b82f6" })
    setShowCategoryModal(true)
  }

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category)
    setCategoryForm({
      name: category.name,
      icon: category.icon || "📦",
      color: category.color || "#3b82f6",
    })
    setShowCategoryModal(true)
  }

  const handleSaveCategory = async () => {
    if (!categoryForm.name) {
      showToast('กรุณากรอกชื่อหมวดหมู่', 'error')
      return
    }

    setIsSaving(true)
    try {
      let response
      if (editingCategory) {
        response = await fetch(`/api/categories/${editingCategory.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categoryForm)
        })
      } else {
        response = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categoryForm)
        })
      }

      if (response.ok) {
        setShowCategoryModal(false)
        loadData()
        showToast(editingCategory ? 'บันทึกหมวดหมู่สำเร็จ' : 'เพิ่มหมวดหมู่สำเร็จ')
      } else {
        const error = await response.json()
        showToast('บันทึกไม่สำเร็จ: ' + (error.error || 'Unknown error'), 'error')
      }
    } catch (error) {
      console.error('Save category error:', error)
      showToast('เกิดข้อผิดพลาดในการบันทึก', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('คุณต้องการลบหมวดหมู่นี้หรือไม่? สินค้าในหมวดหมู่นี้จะไม่ถูกลบ')) return

    try {
      const response = await fetch(`/api/categories/${categoryId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadData()
        showToast('ลบหมวดหมู่สำเร็จ')
      } else {
        showToast('ลบหมวดหมู่ไม่สำเร็จ', 'error')
      }
    } catch (error) {
      console.error('Delete category error:', error)
      showToast('เกิดข้อผิดพลาดในการลบ', 'error')
    }
  }

  // Stock handlers
  const quickAdjust = async (product: Product, adjustment: number) => {
    try {
      const newStock = product.stock + adjustment
      if (newStock < 0) {
        showToast('สต๊อกไม่สามารถติดลบได้', 'error')
        return
      }

      const response = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          type: adjustment > 0 ? "in" : "out",
          quantity: Math.abs(adjustment),
          reason: adjustment > 0 ? "รับเข้าด่วน" : "จ่ายออกด่วน",
        }),
      })

      const data = await response.json()
      if (data.success) {
        loadStockData()
        showToast(`${product.name}: ${product.stock} → ${newStock}`)
      } else {
        showToast(data.error || 'ไม่สามารถปรับสต๊อกได้', 'error')
      }
    } catch (error) {
      console.error("Quick adjust error:", error)
      showToast('เกิดข้อผิดพลาด', 'error')
    }
  }

  const fetchHistory = async (productId: string) => {
    try {
      setIsLoadingHistory(true)
      const response = await fetch(`/api/stock/history?productId=${productId}&limit=50`)
      const data = await response.json()
      if (data.success) {
        setStockHistory(data.logs || [])
      } else {
        setStockHistory([])
      }
    } catch (error) {
      console.error("Error fetching history:", error)
      setStockHistory([])
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const handleAdjustStock = async () => {
    if (!selectedProduct || !adjustQuantity) {
      showToast('กรุณาระบุจำนวน', 'error')
      return
    }

    try {
      setIsSaving(true)
      const response = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          type: adjustType,
          quantity: parseInt(adjustQuantity),
          reason: adjustReason || undefined,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setShowAdjustModal(false)
        setAdjustQuantity("")
        setAdjustReason("")
        setSelectedProduct(null)
        loadStockData()
        showToast(data.message || 'ปรับสต๊อกสำเร็จ')
      } else {
        showToast(data.error || 'ไม่สามารถปรับสต๊อกได้', 'error')
      }
    } catch (error) {
      console.error("Error adjusting stock:", error)
      showToast('เกิดข้อผิดพลาดในการปรับสต๊อก', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const openAdjustModal = (product: Product, type: "in" | "out" | "adjustment") => {
    setSelectedProduct(product)
    setAdjustType(type)
    setAdjustQuantity("")
    setAdjustReason("")
    setShowAdjustModal(true)
  }

  const openHistoryModal = (product: Product) => {
    setSelectedProduct(product)
    setShowHistoryModal(true)
    fetchHistory(product.id)
  }

  const getStockStatus = (product: Product) => {
    if (product.stock === 0) return { label: "หมด", color: "bg-red-100 text-red-700" }
    if (product.stock <= (product.minStock || 10)) return { label: "ใกล้หมด", color: "bg-orange-100 text-orange-700" }
    return { label: "ปกติ", color: "bg-green-100 text-green-700" }
  }

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return "ไม่มีหมวดหมู่"
    return categories.find(c => c.id === categoryId)?.name || "ไม่มีหมวดหมู่"
  }

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-green-600 mx-auto mb-4" />
          <p className="text-gray-500">กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg animate-in fade-in slide-in-from-top-2 ${
          toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? (
            <Check className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <header className="h-14 bg-green-500 text-white flex items-center justify-between px-4 shadow-lg">
        <div className="flex items-center gap-4">
          <button
            onClick={openMenu}
            className="p-2 hover:bg-green-400 rounded-lg transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Rada POS</h1>
        </div>
      </header>

      <Sidebar 
        isOpen={showMenu} 
        onClose={closeMenu}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {/* Page Title */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">สินค้าและคลังสินค้า</h2>
              <p className="text-gray-500">จัดการสินค้า หมวดหมู่ และสต๊อกสินค้า</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl shadow-sm mb-6">
            <div className="flex border-b">
              <button
                onClick={() => { setActiveTab("products"); setCurrentPage(1); }}
                className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                  activeTab === "products"
                    ? "text-green-600 border-b-2 border-green-600 bg-green-50"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Package className="h-5 w-5 inline-block mr-2" />
                รายการสินค้า
              </button>
              <button
                onClick={() => { setActiveTab("categories"); setCurrentPage(1); }}
                className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                  activeTab === "categories"
                    ? "text-green-600 border-b-2 border-green-600 bg-green-50"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Tag className="h-5 w-5 inline-block mr-2" />
                หมวดหมู่
              </button>
              <button
                onClick={() => { setActiveTab("stock"); setCurrentPage(1); loadStockData(); }}
                className={`flex-1 px-6 py-4 text-center font-medium transition-colors ${
                  activeTab === "stock"
                    ? "text-green-600 border-b-2 border-green-600 bg-green-50"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                <TrendingUp className="h-5 w-5 inline-block mr-2" />
                คลังสินค้า
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === "products" && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl p-4 shadow-sm">
                  <p className="text-gray-500 text-sm">สินค้าทั้งหมด</p>
                  <p className="text-2xl font-bold text-gray-800">{products.length}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm">
                  <p className="text-gray-500 text-sm">หมวดหมู่</p>
                  <p className="text-2xl font-bold text-gray-800">{categories.length}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm">
                  <p className="text-gray-500 text-sm">สินค้าใช้งาน</p>
                  <p className="text-2xl font-bold text-green-600">{products.filter(p => p.isActive).length}</p>
                </div>
                <div className="bg-white rounded-xl p-4 shadow-sm">
                  <p className="text-gray-500 text-sm">ไม่ใช้งาน</p>
                  <p className="text-2xl font-bold text-red-600">{products.filter(p => !p.isActive).length}</p>
                </div>
              </div>

              {/* Search & Filter & Add Button */}
              <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <Input
                      placeholder="ค้นหาสินค้า..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      leftIcon={<Search className="h-4 w-4" />}
                    />
                  </div>
                  <select
                    value={selectedCategory || ""}
                    onChange={(e) => setSelectedCategory(e.target.value || null)}
                    className="px-4 py-2 border rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">ทุกหมวดหมู่</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </option>
                    ))}
                  </select>
                  <Button onClick={handleAddProduct}>
                    <Plus className="h-4 w-4 mr-2" />
                    เพิ่มสินค้า
                  </Button>
                </div>
              </div>

              {/* Products Table */}
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">สินค้า</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">รหัส SKU</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">หมวดหมู่</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ต้นทุน</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">ราคาขาย</th>
                      <th className="text-right px-4 py-3 text-sm font-medium text-gray-600">กำไร</th>
                      <th className="text-center px-4 py-3 text-sm font-medium text-gray-600">สถานะ</th>
                      <th className="text-center px-4 py-3 text-sm font-medium text-gray-600">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className={`hover:bg-gray-50 ${!product.isActive ? "opacity-50" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {product.imageUrl ? (
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 relative">
                                <Image
                                  src={product.imageUrl}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                  sizes="40px"
                                />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-2xl">
                                📦
                              </div>
                            )}
                            <span className="font-medium text-gray-800">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{product.sku || '-'}</td>
                        <td className="px-4 py-3 text-gray-600">{getCategoryName(product.categoryId)}</td>
                        <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(product.cost)}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-800">{formatCurrency(product.price)}</td>
                        <td className="px-4 py-3 text-right text-green-600">{formatCurrency(product.price - product.cost)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleToggleActive(product)}
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              product.isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {product.isActive ? "ใช้งาน" : "ปิดใช้งาน"}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditProduct(product)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(product.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredProducts.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>ไม่พบสินค้า</p>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "categories" && (
            <>
              {/* Category Header */}
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                  <div className="bg-white rounded-xl p-4 shadow-sm">
                    <p className="text-gray-500 text-sm">หมวดหมู่ทั้งหมด</p>
                    <p className="text-2xl font-bold text-gray-800">{categories.length}</p>
                  </div>
                </div>
                <Button onClick={handleAddCategory}>
                  <Plus className="h-4 w-4 mr-2" />
                  เพิ่มหมวดหมู่
                </Button>
              </div>

              {/* Categories Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((category) => (
                  <div key={category.id} className="bg-white rounded-xl p-4 shadow-sm border hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
                          style={{ backgroundColor: `${category.color}20` }}
                        >
                          {category.icon || '📦'}
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-800">{category.name}</h3>
                          <p className="text-sm text-gray-500">
                            {products.filter(p => p.categoryId === category.id).length} สินค้า
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEditCategory(category)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {categories.length === 0 && (
                  <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl">
                    <Tag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>ยังไม่มีหมวดหมู่</p>
                    <Button onClick={handleAddCategory} className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      เพิ่มหมวดหมู่แรก
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "stock" && (
            <>
              {/* Stock Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">สินค้าทั้งหมด</p>
                      <p className="text-2xl font-bold text-gray-800">{stockStats.totalProducts}</p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Package className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </div>

                <div 
                  className={`bg-white rounded-xl border p-4 cursor-pointer hover:shadow-md transition-shadow ${showLowStock ? 'ring-2 ring-orange-500' : ''}`}
                  onClick={() => {
                    setShowLowStock(!showLowStock)
                    if (showOutOfStock) setShowOutOfStock(false)
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">สินค้าใกล้หมด</p>
                      <p className="text-2xl font-bold text-orange-600">{stockStats.lowStockProducts}</p>
                    </div>
                    <div className="p-3 bg-orange-100 rounded-lg">
                      <AlertTriangle className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </div>

                <div 
                  className={`bg-white rounded-xl border p-4 cursor-pointer hover:shadow-md transition-shadow ${showOutOfStock ? 'ring-2 ring-red-500' : ''}`}
                  onClick={() => {
                    setShowOutOfStock(!showOutOfStock)
                    if (showLowStock) setShowLowStock(false)
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">สินค้าหมด</p>
                      <p className="text-2xl font-bold text-red-600">{stockStats.outOfStockProducts}</p>
                    </div>
                    <div className="p-3 bg-red-100 rounded-lg">
                      <TrendingDown className="h-6 w-6 text-red-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">มูลค่าสต๊อก</p>
                      <p className="text-2xl font-bold text-green-600">{formatCurrency(stockStats.totalValue)}</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Stock Filters */}
              <div className="bg-white rounded-xl border p-4 mb-6">
                <div className="flex flex-wrap gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="ค้นหาสินค้า..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setCurrentPage(1)
                        }}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <select
                    value={selectedCategory || ""}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value || null)
                      setCurrentPage(1)
                    }}
                    className="px-4 py-2 border rounded-lg text-gray-700 min-w-[150px]"
                  >
                    <option value="">ทุกหมวดหมู่</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>

                  {(showLowStock || showOutOfStock) && (
                    <Button
                      variant="outline"
                      onClick={() => { setShowLowStock(false); setShowOutOfStock(false); }}
                      className="text-gray-600"
                    >
                      <X className="h-4 w-4 mr-2" />
                      ล้างตัวกรอง
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    onClick={loadStockData}
                    disabled={isLoading}
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                    รีเฟรช
                  </Button>
                </div>
              </div>

              {/* Stock Table */}
              <div className="bg-white rounded-xl border overflow-hidden">
                {filteredProducts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-gray-500">
                    <Package className="h-12 w-12 mb-4" />
                    <p>ไม่พบสินค้า</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                          <tr>
                            <th className="text-left p-4 text-gray-600 font-medium">สินค้า</th>
                            <th className="text-left p-4 text-gray-600 font-medium">รหัส SKU</th>
                            <th className="text-left p-4 text-gray-600 font-medium">หมวดหมู่</th>
                            <th className="text-right p-4 text-gray-600 font-medium">สต๊อก</th>
                            <th className="text-right p-4 text-gray-600 font-medium">ขั้นต่ำ</th>
                            <th className="text-center p-4 text-gray-600 font-medium">สถานะ</th>
                            <th className="text-right p-4 text-gray-600 font-medium">มูลค่า</th>
                            <th className="text-center p-4 text-gray-600 font-medium">จัดการ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedProducts.map((product) => {
                            const status = getStockStatus(product)
                            return (
                              <tr key={product.id} className="border-b hover:bg-gray-50">
                                <td className="p-4">
                                  <div className="flex items-center gap-3">
                                    {product.imageUrl ? (
                                      <img
                                        src={product.imageUrl}
                                        alt={product.name}
                                        className="w-10 h-10 rounded-lg object-cover"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                        <Package className="h-5 w-5 text-gray-400" />
                                      </div>
                                    )}
                                    <span className="font-medium text-gray-800">{product.name}</span>
                                  </div>
                                </td>
                                <td className="p-4 text-gray-600">{product.sku || "-"}</td>
                                <td className="p-4 text-gray-600">{product.category?.name || "-"}</td>
                                <td className="p-4 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      onClick={() => quickAdjust(product, -1)}
                                      disabled={product.stock === 0}
                                      className="p-1 hover:bg-red-100 rounded text-red-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                      title="ลด 1"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className={`font-bold min-w-[40px] text-center ${product.stock === 0 ? 'text-red-600' : product.stock <= (product.minStock || 10) ? 'text-orange-600' : 'text-gray-800'}`}>
                                      {product.stock}
                                    </span>
                                    <button
                                      onClick={() => quickAdjust(product, 1)}
                                      className="p-1 hover:bg-green-100 rounded text-green-600 transition-colors"
                                      title="เพิ่ม 1"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                    <span className="text-gray-400 ml-1">{product.unit || 'ชิ้น'}</span>
                                  </div>
                                </td>
                                <td className="p-4 text-right text-gray-600">{product.minStock || 10}</td>
                                <td className="p-4 text-center">
                                  <Badge className={status.color}>{status.label}</Badge>
                                </td>
                                <td className="p-4 text-right text-gray-600">
                                  {formatCurrency(product.stock * product.cost)}
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      onClick={() => openAdjustModal(product, "in")}
                                      className="p-2 hover:bg-green-100 rounded-lg text-green-600 transition-colors"
                                      title="รับเข้า"
                                    >
                                      <ArrowUp className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => openAdjustModal(product, "out")}
                                      className="p-2 hover:bg-red-100 rounded-lg text-red-600 transition-colors"
                                      title="จ่ายออก"
                                    >
                                      <ArrowDown className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => openAdjustModal(product, "adjustment")}
                                      className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
                                      title="ปรับยอด"
                                    >
                                      <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => openHistoryModal(product)}
                                      className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
                                      title="ประวัติ"
                                    >
                                      <History className="h-4 w-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between p-4 border-t">
                        <p className="text-sm text-gray-500">
                          แสดง {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredProducts.length)} จาก {filteredProducts.length} รายการ
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="p-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="px-4 py-2 text-sm">
                            หน้า {currentPage} / {totalPages}
                          </span>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Product Modal */}
      <Modal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        title={editingProduct ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
        size="lg"
      >
        <div className="space-y-4">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">รูปภาพสินค้า</label>
            <div className="flex items-start gap-4">
              <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-xl overflow-hidden relative bg-gray-50">
                {imagePreview ? (
                  <>
                    <Image
                      src={imagePreview}
                      alt="Preview"
                      fill
                      className="object-cover"
                      sizes="128px"
                    />
                    <button
                      onClick={handleRemoveImage}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                    <ImageIcon className="h-8 w-8 mb-1" />
                    <span className="text-xs">ไม่มีรูป</span>
                  </div>
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-green-600" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload">
                  <Button
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    อัปโหลดรูปภาพ
                  </Button>
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  รองรับ: JPG, PNG, GIF, WebP (สูงสุด 5MB)
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อสินค้า (ไทย) *</label>
            <Input
              value={productForm.name}
              onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="กรอกชื่อสินค้าภาษาไทย"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อสินค้า (อังกฤษ) 🇬🇧</label>
              <Input
                value={productForm.nameEn}
                onChange={(e) => setProductForm(prev => ({ ...prev, nameEn: e.target.value }))}
                placeholder="Product name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อสินค้า (จีน) 🇨🇳</label>
              <Input
                value={productForm.nameZh}
                onChange={(e) => setProductForm(prev => ({ ...prev, nameZh: e.target.value }))}
                placeholder="中文名称"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">รหัส SKU</label>
              <Input
                value={productForm.sku}
                onChange={(e) => setProductForm(prev => ({ ...prev, sku: e.target.value }))}
                placeholder="เช่น CF001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">หมวดหมู่</label>
              <select
                value={productForm.categoryId}
                onChange={(e) => setProductForm(prev => ({ ...prev, categoryId: e.target.value }))}
                className="w-full px-4 py-2 border rounded-lg text-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="">-- เลือกหมวดหมู่ --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Barcode field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">บาร์โค้ด</label>
            <div className="flex gap-2">
              <Input
                value={productForm.barcode}
                onChange={(e) => setProductForm(prev => ({ ...prev, barcode: e.target.value }))}
                placeholder="เช่น 8850718811234"
                className="flex-1"
              />
              <button
                type="button"
                onClick={() => setShowBarcodeScanModal(true)}
                title="สแกนบาร์โค้ดด้วยกล้อง"
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shrink-0 font-medium text-sm"
              >
                <ScanLine className="h-4 w-4" />
                สแกน
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">ใช้สแกนบาร์โค้ดที่หน้าขายสินค้าได้โดยตรง</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ต้นทุน</label>
              <Input
                type="number"
                value={productForm.cost}
                onChange={(e) => setProductForm(prev => ({ ...prev, cost: e.target.value }))}
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ราคาขาย *</label>
              <Input
                type="number"
                value={productForm.price}
                onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))}
                placeholder="0"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">จำนวนสต๊อก</label>
              <Input
                type="number"
                value={productForm.stock}
                onChange={(e) => setProductForm(prev => ({ ...prev, stock: e.target.value }))}
                placeholder="999"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">สต๊อกขั้นต่ำ</label>
              <Input
                type="number"
                value={productForm.minStock}
                onChange={(e) => setProductForm(prev => ({ ...prev, minStock: e.target.value }))}
                placeholder="10"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">หน่วย</label>
              <Input
                value={productForm.unit}
                onChange={(e) => setProductForm(prev => ({ ...prev, unit: e.target.value }))}
                placeholder="ชิ้น"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="trackStock"
              checked={productForm.trackStock}
              onChange={(e) => setProductForm(prev => ({ ...prev, trackStock: e.target.checked }))}
              className="rounded border-gray-300 text-green-600 focus:ring-green-500"
            />
            <label htmlFor="trackStock" className="text-sm text-gray-700">ติดตามสต๊อกสินค้า</label>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowProductModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSaveProduct} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                กำลังบันทึก...
              </>
            ) : (
              editingProduct ? "บันทึก" : "เพิ่มสินค้า"
            )}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title={editingCategory ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่ใหม่"}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อหมวดหมู่ *</label>
            <Input
              value={categoryForm.name}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="เช่น อาหาร, เครื่องดื่ม"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ไอคอน (Emoji)</label>
            <Input
              value={categoryForm.icon}
              onChange={(e) => setCategoryForm(prev => ({ ...prev, icon: e.target.value }))}
              placeholder="📦"
            />
            <p className="text-xs text-gray-500 mt-1">ใส่ Emoji เช่น 🍔 🍕 ☕ 🍰</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Palette className="h-4 w-4 inline mr-1" />
              สี
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={categoryForm.color}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, color: e.target.value }))}
                className="w-12 h-10 rounded border cursor-pointer"
              />
              <Input
                value={categoryForm.color}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, color: e.target.value }))}
                placeholder="#3b82f6"
                className="flex-1"
              />
            </div>
          </div>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowCategoryModal(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSaveCategory} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                กำลังบันทึก...
              </>
            ) : (
              editingCategory ? "บันทึก" : "เพิ่มหมวดหมู่"
            )}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={showAdjustModal}
        onClose={() => setShowAdjustModal(false)}
        title={
          adjustType === "in" ? "รับเข้าสต๊อก" :
          adjustType === "out" ? "จ่ายออกสต๊อก" :
          "ปรับยอดสต๊อก"
        }
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="font-medium text-gray-800">{selectedProduct.name}</p>
              <p className="text-sm text-gray-500">SKU: {selectedProduct.sku || "-"}</p>
              <p className="text-sm text-gray-500">
                สต๊อกปัจจุบัน: <span className="font-bold text-gray-800">{selectedProduct.stock} {selectedProduct.unit || 'ชิ้น'}</span>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {adjustType === "adjustment" ? "จำนวนใหม่" : "จำนวน"} ({selectedProduct.unit || 'ชิ้น'})
              </label>
              <Input
                type="number"
                value={adjustQuantity}
                onChange={(e) => setAdjustQuantity(e.target.value)}
                min={0}
                placeholder={adjustType === "adjustment" ? "ระบุจำนวนสต๊อกใหม่" : "ระบุจำนวน"}
              />
              {adjustQuantity && adjustType !== "adjustment" && (
                <p className="text-sm text-gray-500 mt-2">
                  สต๊อกหลังปรับ: {
                    adjustType === "in" 
                      ? selectedProduct.stock + parseInt(adjustQuantity || "0")
                      : Math.max(0, selectedProduct.stock - parseInt(adjustQuantity || "0"))
                  } {selectedProduct.unit || 'ชิ้น'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                เหตุผล (ไม่บังคับ)
              </label>
              <Input
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder={
                  adjustType === "in" ? "เช่น รับสินค้าเข้า, รับคืนจากลูกค้า" :
                  adjustType === "out" ? "เช่น สินค้าเสียหาย, ย้ายสาขา" :
                  "เช่น ตรวจนับสต๊อก"
                }
              />
            </div>
          </div>
        )}
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowAdjustModal(false)}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleAdjustStock}
            disabled={!adjustQuantity || isSaving}
            className={
              adjustType === "in" ? "bg-green-600 hover:bg-green-700" :
              adjustType === "out" ? "bg-red-600 hover:bg-red-700" :
              "bg-blue-600 hover:bg-blue-700"
            }
          >
            {isSaving ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-2" /> กำลังบันทึก...</>
            ) : (
              <>
                {adjustType === "in" && <ArrowUp className="h-4 w-4 mr-2" />}
                {adjustType === "out" && <ArrowDown className="h-4 w-4 mr-2" />}
                {adjustType === "adjustment" && <Edit3 className="h-4 w-4 mr-2" />}
                บันทึก
              </>
            )}
          </Button>
        </ModalFooter>
      </Modal>

      {/* History Modal */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        title="ประวัติการเคลื่อนไหวสต๊อก"
        size="lg"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="font-medium text-gray-800">{selectedProduct.name}</p>
              <p className="text-sm text-gray-500">
                สต๊อกปัจจุบัน: <span className="font-bold">{selectedProduct.stock} {selectedProduct.unit || 'ชิ้น'}</span>
              </p>
            </div>

            {isLoadingHistory ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-green-600" />
              </div>
            ) : stockHistory.length === 0 ? (
              <div className="text-center p-8 text-gray-500">
                <History className="h-10 w-10 mx-auto mb-3" />
                <p>ยังไม่มีประวัติการเคลื่อนไหว</p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="text-left p-3 font-medium text-gray-600">วันที่</th>
                      <th className="text-center p-3 font-medium text-gray-600">ประเภท</th>
                      <th className="text-right p-3 font-medium text-gray-600">จำนวน</th>
                      <th className="text-right p-3 font-medium text-gray-600">ก่อน</th>
                      <th className="text-right p-3 font-medium text-gray-600">หลัง</th>
                      <th className="text-left p-3 font-medium text-gray-600">เหตุผล</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockHistory.map((log) => (
                      <tr key={log.id} className="border-b">
                        <td className="p-3 text-gray-600">
                          {new Date(log.createdAt).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-3 text-center">
                          {log.type === "in" && (
                            <Badge className="bg-green-100 text-green-700">รับเข้า</Badge>
                          )}
                          {log.type === "out" && (
                            <Badge className="bg-red-100 text-red-700">จ่ายออก</Badge>
                          )}
                          {log.type === "adjustment" && (
                            <Badge className="bg-blue-100 text-blue-700">ปรับยอด</Badge>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <span className={log.quantity >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {log.quantity >= 0 ? '+' : ''}{log.quantity}
                          </span>
                        </td>
                        <td className="p-3 text-right text-gray-600">{log.before}</td>
                        <td className="p-3 text-right font-medium">{log.after}</td>
                        <td className="p-3 text-gray-600">{log.reason || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowHistoryModal(false)}>
            ปิด
          </Button>
        </ModalFooter>
      </Modal>

      {/* Barcode scanner modal for filling barcode field */}
      <BarcodeScannerModal
        isOpen={showBarcodeScanModal}
        onClose={() => setShowBarcodeScanModal(false)}
        onScan={(code) => {
          setProductForm(prev => ({ ...prev, barcode: code }))
          setShowBarcodeScanModal(false)
        }}
      />
    </div>
  )
}

// Main export with RoleGuard
export default function ProductsPage() {
  return (
    <RoleGuard permission="products.view" showAccessDenied>
      <ProductsPageContent />
    </RoleGuard>
  )
}
