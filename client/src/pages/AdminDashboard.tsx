import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  BarChart3,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MousePointerSquareDashed,
  Package,
  Pencil,
  Plus,
  Receipt,
  Save,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { formatNaira } from '@/lib/format';
import { cropImageDataUrl, fileToDataUrl, readFileAsDataUrl } from '@/lib/orderReceipt';
import ProductVisual from '@/components/ProductVisual';
import PageMeta from '@/components/PageMeta';
import {
  buildOptimizedArticleFields,
  buildOptimizedProductFields,
} from '@/lib/blogOptimization';
import { DEFAULT_ANNOUNCEMENT_TEXT } from '@shared/siteSettings';

type ProductFormState = {
  productId: string | null;
  name: string;
  categoryId: string;
  price: string;
  description: string;
  size: string;
  currentImage: string;
  imageUrl: string;
  imageFile: File | null;
  imageDataUrl: string;
  imageFileName: string;
  imageFileSize: number;
  imageFileType: string;
  isBestSeller: boolean;
  isNew: boolean;
  isActive: boolean;
  seoTitle: string;
  metaDescription: string;
  ingredients: string;
  deliveryNotes: string;
  imageAltText: string;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  workflowStatus: 'draft' | 'pending_review' | 'approved' | 'published' | 'rejected' | 'out_of_stock';
};

const initialProductForm: ProductFormState = {
  productId: null,
  name: '',
  categoryId: '',
  price: '',
  description: '',
  size: '',
  currentImage: '',
  imageUrl: '',
  imageFile: null,
  imageDataUrl: '',
  imageFileName: '',
  imageFileSize: 0,
  imageFileType: '',
  isBestSeller: false,
  isNew: false,
  isActive: true,
  seoTitle: '',
  metaDescription: '',
  ingredients: '',
  deliveryNotes: '',
  imageAltText: '',
  stockStatus: 'in_stock',
  workflowStatus: 'published',
};

const MAX_PRODUCT_IMAGE_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_PRODUCT_IMAGE_DATA_URL_LENGTH = 8_000_000;
const SUPPORTED_PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type ModeratorFormState = {
  userId: string | null;
  name: string;
  email: string;
  role: 'admin' | 'moderator' | 'content_manager';
  password: string;
};

const initialModeratorForm: ModeratorFormState = {
  userId: null,
  name: '',
  email: '',
  role: 'moderator',
  password: '',
};

type ArticleFormState = {
  articleId: string | null;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  featuredImage: string;
  imageAltText: string;
  seoTitle: string;
  metaDescription: string;
  status: 'draft' | 'pending_review' | 'published' | 'scheduled';
  scheduledFor: string;
};

const initialArticleForm: ArticleFormState = {
  articleId: null,
  title: '',
  excerpt: '',
  content: '',
  category: 'Nigerian food',
  tags: '',
  featuredImage: '',
  imageAltText: '',
  seoTitle: '',
  metaDescription: '',
  status: 'pending_review',
  scheduledFor: '',
};

function toDatetimeLocalValue(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return offsetDate.toISOString().slice(0, 16);
}

function buildAutoDescription(name: string, categoryName: string, size: string) {
  const cleanName = name.trim() || 'This product';
  const cleanCategory = categoryName.trim() || 'menu item';
  const cleanSize = size.trim();

  if (cleanSize) {
    return `${cleanName} is a freshly prepared ${cleanCategory.toLowerCase()} served in ${cleanSize}, made for customers who want great taste, clear portions, and reliable delivery.`;
  }

  return `${cleanName} is a freshly prepared ${cleanCategory.toLowerCase()} made for customers who want great taste, clear portions, and reliable delivery.`;
}

function compactText(value: string, maxLength?: number) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (!maxLength || clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength).trim();
}

function isSupportedProductImage(file: File) {
  return SUPPORTED_PRODUCT_IMAGE_TYPES.includes(file.type);
}

function formatUploadSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getProductImageOutputType(mimeType: string) {
  return mimeType === 'image/png' || mimeType === 'image/webp' ? 'image/webp' : 'image/jpeg';
}

function getProductSubmitErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '');

  if (/notreadable|could not be read|failed to read file|permission/i.test(message)) {
    return 'Your phone did not allow the selected image to be read. Please choose the image again from Gallery, Photos, Files, or Downloads and wait for the preview to appear before uploading.';
  }

  if (/unauthorized|forbidden|admin/i.test(message)) {
    return 'Your admin session may have expired. Please refresh, sign in again, and retry the upload.';
  }

  if (/cloudinary|storage|image upload/i.test(message)) {
    return 'The image could not be saved to storage. Please retry with a JPG, PNG, or WebP image.';
  }

  if (/too big|under 8mb|image/i.test(message)) {
    return 'The selected image is too large. Please choose a smaller JPG, PNG, or WebP image.';
  }

  if (/category not found/i.test(message)) {
    return 'Please choose a valid product category before uploading.';
  }

  return message || 'The product could not be saved. Please check the form and try again.';
}

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [productForm, setProductForm] = useState<ProductFormState>(initialProductForm);
  const [featuredStoryProductId, setFeaturedStoryProductId] = useState('');
  const [flashDealProductIds, setFlashDealProductIds] = useState<string[]>([]);
  const [announcementText, setAnnouncementText] = useState(DEFAULT_ANNOUNCEMENT_TEXT);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [descriptionTouched, setDescriptionTouched] = useState(false);
  const [imageCrop, setImageCrop] = useState({ zoom: 1, offsetX: 50, offsetY: 50 });
  const [moderatorForm, setModeratorForm] = useState<ModeratorFormState>(initialModeratorForm);
  const [logSearch, setLogSearch] = useState('');
  const [logActionFilter, setLogActionFilter] = useState('all');
  const [moderatorSearch, setModeratorSearch] = useState('');
  const [moderatorRoleFilter, setModeratorRoleFilter] = useState('all');
  const [moderatorStatusFilter, setModeratorStatusFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productWorkflowFilter, setProductWorkflowFilter] = useState('all');
  const [productStockFilter, setProductStockFilter] = useState('all');
  const [isProductSubmitting, setIsProductSubmitting] = useState(false);
  const [isPreparingProductImage, setIsPreparingProductImage] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [articleSearch, setArticleSearch] = useState('');
  const [articleStatusFilter, setArticleStatusFilter] = useState('all');
  const [articleForm, setArticleForm] = useState<ArticleFormState>(initialArticleForm);
  const [articleImageFile, setArticleImageFile] = useState<File | null>(null);
  const [aiArticleTopic, setAiArticleTopic] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const articleImageInputRef = useRef<HTMLInputElement | null>(null);
  const productImageSelectionRef = useRef(0);
  const productEditorRef = useRef<HTMLDivElement | null>(null);
  const productNameInputRef = useRef<HTMLInputElement | null>(null);
  const articleEditorRef = useRef<HTMLDivElement | null>(null);

  const statusQuery = trpc.admin.status.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (typeof statusQuery.data?.isAuthenticated === 'boolean') {
      setIsAuthenticated(statusQuery.data.isAuthenticated);
      setAdminUser(statusQuery.data.user ?? null);
    }
  }, [statusQuery.data]);

  const canManageUsers = ['super_admin', 'admin'].includes(adminUser?.role ?? '');
  const canApprove = ['super_admin', 'admin'].includes(adminUser?.role ?? '');
  const isSuperAdmin = adminUser?.role === 'super_admin';

  const summaryQuery = trpc.orders.dashboardSummary.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchOnWindowFocus: false,
  });
  const catalogQuery = trpc.catalog.getCatalog.useQuery(undefined, {
    enabled: true,
    refetchOnWindowFocus: false,
  });
  const usersQuery = trpc.admin.users.useQuery(undefined, {
    enabled: isAuthenticated && canManageUsers,
    refetchOnWindowFocus: false,
  });
  const auditLogsQuery = trpc.admin.auditLogs.useQuery({
    search: logSearch,
    action: logActionFilter === 'all' ? undefined : logActionFilter,
  }, {
    enabled: isAuthenticated && canManageUsers,
    refetchOnWindowFocus: false,
  });
  const notificationsQuery = trpc.admin.notifications.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchOnWindowFocus: false,
  });
  const articlesQuery = trpc.admin.articles.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchOnWindowFocus: false,
  });

  function beginEditArticle(article: NonNullable<typeof articlesQuery.data>[number]) {
    setArticleForm({
      articleId: article.id,
      title: article.title,
      excerpt: article.excerpt,
      content: article.content,
      category: article.category,
      tags: article.tags.join(', '),
      featuredImage: article.featuredImage,
      imageAltText: article.imageAltText,
      seoTitle: article.seoTitle,
      metaDescription: article.metaDescription,
      status:
        article.status === 'scheduled'
          ? 'scheduled'
          : article.status === 'published'
            ? 'published'
            : article.status === 'draft'
              ? 'draft'
              : 'pending_review',
      scheduledFor: toDatetimeLocalValue(article.scheduledFor),
    });
    setArticleImageFile(null);
    if (articleImageInputRef.current) {
      articleImageInputRef.current.value = '';
    }
    window.requestAnimationFrame(() => {
      articleEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  useEffect(() => {
    if (!catalogQuery.data?.settings) return;
    setFeaturedStoryProductId(catalogQuery.data.settings.featuredStoryProductId);
    setFlashDealProductIds(catalogQuery.data.settings.flashDealProductIds);
    setAnnouncementText(catalogQuery.data.settings.announcementText || DEFAULT_ANNOUNCEMENT_TEXT);
  }, [catalogQuery.data?.settings]);

  useEffect(() => {
    if (productForm.productId || descriptionTouched) return;

    const categoryName =
      catalogQuery.data?.categories.find((category) => category.id === productForm.categoryId)?.name ?? 'product';

    setProductForm((prev) => ({
      ...prev,
      description: buildAutoDescription(prev.name, categoryName, prev.size),
    }));
  }, [
    catalogQuery.data?.categories,
    descriptionTouched,
    productForm.categoryId,
    productForm.name,
    productForm.productId,
    productForm.size,
  ]);

  useEffect(() => {
    if (!productForm.name.trim() || !productForm.categoryId) return;

    const categoryName =
      catalogQuery.data?.categories.find((category) => category.id === productForm.categoryId)?.name ?? 'product';
    const optimized = buildOptimizedProductFields({
      name: productForm.name,
      categoryName,
      size: productForm.size,
      price: productForm.price,
      description: productForm.description,
    });

    setProductForm((prev) => ({
      ...prev,
      seoTitle: prev.productId && prev.seoTitle ? prev.seoTitle : optimized.seoTitle,
      metaDescription: prev.productId && prev.metaDescription ? prev.metaDescription : optimized.metaDescription,
      ingredients: prev.productId && prev.ingredients ? prev.ingredients : optimized.ingredients,
      deliveryNotes: prev.productId && prev.deliveryNotes ? prev.deliveryNotes : optimized.deliveryNotes,
      imageAltText: prev.productId && prev.imageAltText ? prev.imageAltText : optimized.imageAltText,
      stockStatus: prev.stockStatus || optimized.stockStatus,
      workflowStatus: prev.workflowStatus || optimized.workflowStatus,
    }));
  }, [
    catalogQuery.data?.categories,
    productForm.categoryId,
    productForm.description,
    productForm.name,
    productForm.price,
    productForm.size,
  ]);

  const loginMutation = trpc.admin.login.useMutation({
    onSuccess: async () => {
      await Promise.all([
        statusQuery.refetch(),
        summaryQuery.refetch(),
        catalogQuery.refetch(),
        usersQuery.refetch(),
        auditLogsQuery.refetch(),
        notificationsQuery.refetch(),
        articlesQuery.refetch(),
      ]);
      setEmail('');
      setPassword('');
      toast.success('Admin access granted');
    },
    onError: (error) => toast.error(error.message),
  });

  const logoutMutation = trpc.admin.logout.useMutation({
    onSuccess: async () => {
      setIsAuthenticated(false);
      setAdminUser(null);
      setProductForm(initialProductForm);
      await statusQuery.refetch();
      toast.success('Logged out');
    },
    onError: (error) => toast.error(error.message),
  });

  const createCategoryMutation = trpc.catalog.createCategory.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Category created successfully.');
      setCategoryForm({ name: '', description: '' });
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteCategoryMutation = trpc.catalog.deleteCategory.useMutation({
    onSuccess: async () => {
      await Promise.all([catalogQuery.refetch(), summaryQuery.refetch()]);
      toast.success('Category removed.');
    },
    onError: (error) => toast.error(error.message),
  });

  const createProductMutation = trpc.catalog.createProduct.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Product upload successful', {
        description: 'Your product has been saved to the dashboard and will follow the correct approval/visibility flow.',
      });
      setProductForm(initialProductForm);
      setDescriptionTouched(false);
    },
  });

  const updateProductMutation = trpc.catalog.updateProduct.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Product update successful', {
        description: 'Your product changes have been saved successfully.',
      });
      setProductForm(initialProductForm);
      setDescriptionTouched(false);
    },
  });

  const deleteProductMutation = trpc.catalog.deleteProduct.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Product removed.');
    },
    onError: (error) => toast.error(error.message),
  });

  const clearProductImageMutation = trpc.catalog.clearProductImage.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Product image removed.');
    },
    onError: (error) => toast.error(error.message),
  });

  const clearAllProductImagesMutation = trpc.catalog.clearAllProductImages.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('All current product images have been removed. Upload your own images from this dashboard.');
    },
    onError: (error) => toast.error(error.message),
  });

  const updateSiteSettingsMutation = trpc.catalog.updateSiteSettings.useMutation({
    onSuccess: async () => {
      await catalogQuery.refetch();
      toast.success('Public site settings updated.');
    },
    onError: (error) => toast.error(error.message),
  });

  const updateProductWorkflowMutation = trpc.catalog.updateProductWorkflow.useMutation({
    onSuccess: async () => {
      await Promise.all([catalogQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      toast.success('Product workflow updated.');
    },
    onError: (error) => toast.error(error.message),
  });

  const createUserMutation = trpc.admin.createUser.useMutation({
    onSuccess: async () => {
      await Promise.all([usersQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      setModeratorForm(initialModeratorForm);
      toast.success('Moderator/admin user saved.');
    },
    onError: (error) => toast.error(error.message),
  });

  const updateUserMutation = trpc.admin.updateUser.useMutation({
    onSuccess: async () => {
      await Promise.all([usersQuery.refetch(), auditLogsQuery.refetch()]);
      setModeratorForm(initialModeratorForm);
      toast.success('User updated.');
    },
    onError: (error) => toast.error(error.message),
  });

  const setUserStatusMutation = trpc.admin.setUserStatus.useMutation({
    onSuccess: async () => {
      await Promise.all([usersQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      toast.success('User status updated.');
    },
    onError: (error) => toast.error(error.message),
  });

  const createArticleMutation = trpc.admin.createArticle.useMutation({
    onSuccess: async (article) => {
      await Promise.all([articlesQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      setArticleForm(initialArticleForm);
      setArticleImageFile(null);
      if (articleImageInputRef.current) {
        articleImageInputRef.current.value = '';
      }
      toast.success(
        article.status === 'published'
          ? 'Post published successfully'
          : article.status === 'scheduled'
            ? 'Post scheduled successfully'
          : article.status === 'draft'
            ? 'Article draft saved successfully'
            : 'Article submitted successfully',
        {
          description:
            article.status === 'published'
              ? 'Your food blog post is now live on the website.'
              : article.status === 'scheduled'
                ? `Your food blog post will publish automatically on ${new Date(article.scheduledFor || Date.now()).toLocaleString()}.`
              : 'Your article has been saved in the dashboard workflow.',
        }
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const updateArticleMutation = trpc.admin.updateArticle.useMutation({
    onSuccess: async (article) => {
      await Promise.all([articlesQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      setArticleForm(initialArticleForm);
      setArticleImageFile(null);
      if (articleImageInputRef.current) {
        articleImageInputRef.current.value = '';
      }
      toast.success('Article changes saved successfully', {
        description:
          article.status === 'published'
            ? 'The updated article remains live on the blog.'
            : 'The edited article is ready for the next workflow action.',
      });
    },
    onError: (error) => toast.error(error.message),
  });

  const updateArticleStatusMutation = trpc.admin.updateArticleStatus.useMutation({
    onSuccess: async (article) => {
      await Promise.all([articlesQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      toast.success(
        article.status === 'published'
          ? 'Post published successfully'
          : article.status === 'rejected'
            ? 'Post rejected successfully'
            : 'Article workflow updated successfully',
        {
          description:
            article.status === 'published'
              ? 'The article is now visible on the blog page.'
              : 'The article status has been updated.',
        }
      );
    },
    onError: (error) => toast.error(error.message),
  });

  const generateArticleDraftMutation = trpc.admin.generateArticleDraft.useMutation({
    onSuccess: async (article) => {
      await Promise.all([articlesQuery.refetch(), auditLogsQuery.refetch(), notificationsQuery.refetch()]);
      setAiArticleTopic('');
      beginEditArticle(article);
      toast.success('Groq article draft created successfully', {
        description: `"${article.title}" is now open in the editor. Review and save it before approving or rejecting.`,
      });
    },
    onError: (error) => toast.error(error.message),
  });

  const summary = summaryQuery.data;
  const catalog = catalogQuery.data;

  useEffect(() => {
    if (!articleForm.title.trim() && !articleForm.excerpt.trim() && !articleForm.content.trim()) return;

    const optimized = buildOptimizedArticleFields({
      title: articleForm.title,
      excerpt: articleForm.excerpt,
      content: articleForm.content,
    });

    setArticleForm((prev) => ({
      ...prev,
      category: prev.articleId && prev.category ? prev.category : optimized.category,
      tags: prev.articleId && prev.tags ? prev.tags : optimized.tags,
      featuredImage: prev.featuredImage || optimized.featuredImage,
      imageAltText: prev.articleId && prev.imageAltText ? prev.imageAltText : optimized.imageAltText,
      seoTitle: prev.articleId && prev.seoTitle ? prev.seoTitle : optimized.seoTitle,
      metaDescription: prev.articleId && prev.metaDescription ? prev.metaDescription : optimized.metaDescription,
    }));
  }, [articleForm.content, articleForm.excerpt, articleForm.title]);

  const filteredModerators = useMemo(() => {
    const query = moderatorSearch.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((user) => {
      const matchesQuery = !query || [user.name, user.email].some((value) => value.toLowerCase().includes(query));
      const matchesRole = moderatorRoleFilter === 'all' || user.role === moderatorRoleFilter;
      const matchesStatus = moderatorStatusFilter === 'all' || user.status === moderatorStatusFilter;
      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [moderatorRoleFilter, moderatorSearch, moderatorStatusFilter, usersQuery.data]);

  const filteredAdminProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return (catalog?.products ?? []).filter((product) => {
      const category = catalog?.categories.find((item) => item.id === product.categoryId);
      const matchesQuery =
        !query ||
        [product.name, product.description, product.size, category?.name]
          .some((value) => value?.toLowerCase().includes(query));
      const matchesCategory = productCategoryFilter === 'all' || product.categoryId === productCategoryFilter;
      const matchesWorkflow =
        productWorkflowFilter === 'all' || (product.workflowStatus ?? 'published') === productWorkflowFilter;
      const matchesStock = productStockFilter === 'all' || (product.stockStatus ?? 'in_stock') === productStockFilter;
      return matchesQuery && matchesCategory && matchesWorkflow && matchesStock;
    });
  }, [
    catalog?.categories,
    catalog?.products,
    productCategoryFilter,
    productSearch,
    productStockFilter,
    productWorkflowFilter,
  ]);

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    return (summary?.recentOrders ?? []).filter((order) => {
      const matchesQuery =
        !query ||
        [order.customerName, order.orderNumber, order.items]
          .some((value) => value?.toLowerCase().includes(query));
      const matchesPayment = orderPaymentFilter === 'all' || order.paymentMethod === orderPaymentFilter;
      const matchesStatus = orderStatusFilter === 'all' || (order.status || 'pending') === orderStatusFilter;
      return matchesQuery && matchesPayment && matchesStatus;
    });
  }, [orderPaymentFilter, orderSearch, orderStatusFilter, summary?.recentOrders]);

  const filteredArticles = useMemo(() => {
    const query = articleSearch.trim().toLowerCase();
    return (articlesQuery.data ?? []).filter((article) => {
      const matchesQuery =
        !query ||
        [article.title, article.excerpt, article.category, ...article.tags]
          .some((value) => value.toLowerCase().includes(query));
      const matchesStatus = articleStatusFilter === 'all' || article.status === articleStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [articleSearch, articleStatusFilter, articlesQuery.data]);

  const stats = useMemo(() => {
    if (!summary) {
      return [
        { label: 'Orders', value: '-', icon: Package },
        { label: 'Revenue', value: '-', icon: BarChart3 },
        { label: 'Customers', value: '-', icon: Users },
        { label: 'Receipts', value: '-', icon: Receipt },
      ];
    }

    return [
      { label: 'Orders', value: summary.ordersCount.toString(), icon: Package },
      { label: 'Revenue', value: formatNaira(summary.totalRevenue), icon: BarChart3 },
      { label: 'Customers', value: summary.uniqueCustomers.toString(), icon: Users },
      { label: 'Receipts', value: summary.receiptUploadedOrders.toString(), icon: Receipt },
    ];
  }, [summary]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await loginMutation.mutateAsync({ email: email.trim() || undefined, password });
  };

  const openDownload = (type: 'orders' | 'inquiries') => {
    const url = type === 'orders' ? '/api/admin/export/orders' : '/api/admin/export/inquiries';
    window.location.assign(url);
  };

  const submitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCategoryMutation.mutateAsync(categoryForm);
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isProductSubmitting) return;

    const categoryExists = (catalog?.categories ?? []).some((category) => category.id === productForm.categoryId);
    const price = Number(productForm.price);
    const productImageUrl = productForm.imageDataUrl ? '' : productForm.imageUrl.trim();

    if (!compactText(productForm.name)) {
      toast.error('Product name is required.');
      return;
    }

    if (!productForm.categoryId || !categoryExists) {
      toast.error('Please choose a valid product category.');
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      toast.error('Please enter a valid product price.');
      return;
    }

    if (compactText(productForm.description).length < 8) {
      toast.error('Please add a short product description before uploading.');
      return;
    }

    if (productImageUrl) {
      try {
        const url = new URL(productImageUrl);
        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Invalid image URL');
        }
      } catch {
        toast.error('Please enter a valid image URL, or clear the Image URL field and upload a file.');
        return;
      }
    }

    if (productForm.imageFile && !isSupportedProductImage(productForm.imageFile)) {
      toast.error('Unsupported image type', {
        description: 'Please upload a JPG, PNG, or WebP product image.',
      });
      return;
    }

    if (productForm.imageFileSize > MAX_PRODUCT_IMAGE_UPLOAD_BYTES) {
      toast.error('Image is too large', {
        description: `Please choose an image under ${formatUploadSize(MAX_PRODUCT_IMAGE_UPLOAD_BYTES)}.`,
      });
      return;
    }

    if (productForm.imageFile && isPreparingProductImage) {
      toast.error('Image is still preparing', {
        description: 'Please wait for the image preview to finish loading, then tap Upload Product again.',
      });
      return;
    }

    if (productForm.imageFile && !productForm.imageDataUrl) {
      toast.error('Please reselect the product image', {
        description: 'Your phone did not keep the image readable. Choose the image again and wait for the preview before uploading.',
      });
      return;
    }

    const toastId = toast.loading(productForm.productId ? 'Saving product changes...' : 'Uploading product...', {
      description: productForm.imageFile
        ? 'Optimising your image and updating the live catalogue.'
        : 'Saving product details to the live catalogue.',
    });

    setIsProductSubmitting(true);

    try {
      let imageDataUrl: string | undefined;
      let imageFileName: string | undefined;
      if (productForm.imageDataUrl) {
        imageDataUrl = await cropImageDataUrl(productForm.imageDataUrl, {
          zoom: imageCrop.zoom,
          offsetX: imageCrop.offsetX,
          offsetY: imageCrop.offsetY,
          aspectRatio: 1,
        }, getProductImageOutputType(productForm.imageFileType));
        imageFileName = productForm.imageFileName || 'product-image.jpg';

        if (imageDataUrl.length > MAX_PRODUCT_IMAGE_DATA_URL_LENGTH) {
          throw new Error('Uploaded image must be under 8MB after optimisation.');
        }
      }

      const payload = {
        name: compactText(productForm.name, 120),
        categoryId: productForm.categoryId,
        price,
        description: compactText(productForm.description, 500),
        size: compactText(productForm.size, 60),
        clearImage: !productForm.imageFile && !productImageUrl && !productForm.currentImage,
        imageUrl: productImageUrl,
        imageDataUrl,
        imageFileName,
        isBestSeller: productForm.isBestSeller,
        isNew: productForm.isNew,
        isActive: productForm.isActive,
        seoTitle: compactText(productForm.seoTitle, 160),
        metaDescription: compactText(productForm.metaDescription, 220),
        ingredients: compactText(productForm.ingredients, 1200),
        deliveryNotes: compactText(productForm.deliveryNotes, 500),
        imageAltText: compactText(productForm.imageAltText, 160),
        stockStatus: productForm.stockStatus,
        workflowStatus: productForm.workflowStatus,
      };

      if (productForm.productId) {
        await updateProductMutation.mutateAsync({
          productId: productForm.productId,
          ...payload,
        });
      } else {
        await createProductMutation.mutateAsync(payload);
      }

      toast.dismiss(toastId);
    } catch (error) {
      toast.error(productForm.productId ? 'Product update failed' : 'Product upload failed', {
        id: toastId,
        description: getProductSubmitErrorMessage(error),
      });
    } finally {
      setIsProductSubmitting(false);
    }
  };

  const beginEditProduct = (product: NonNullable<typeof catalog>['products'][number]) => {
    setProductForm({
      productId: product.id,
      name: product.name,
      categoryId: product.categoryId,
      price: String(product.price),
      description: product.description,
      size: product.size ?? '',
      currentImage: product.image,
      imageUrl: product.image.startsWith('data:') ? '' : product.image,
      imageFile: null,
      imageDataUrl: '',
      imageFileName: '',
      imageFileSize: 0,
      imageFileType: '',
      isBestSeller: Boolean(product.isBestSeller),
      isNew: Boolean(product.isNew),
      isActive: product.isActive !== false,
      seoTitle: product.seoTitle ?? '',
      metaDescription: product.metaDescription ?? '',
      ingredients: product.ingredients ?? '',
      deliveryNotes: product.deliveryNotes ?? '',
      imageAltText: product.imageAltText ?? '',
      stockStatus: product.stockStatus ?? 'in_stock',
      workflowStatus: product.workflowStatus ?? 'published',
    });
    setDescriptionTouched(true);
    window.requestAnimationFrame(() => {
      productEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => productNameInputRef.current?.focus({ preventScroll: true }), 250);
    });
  };

  const setImageFile = async (file: File | null) => {
    productImageSelectionRef.current += 1;
    const selectionId = productImageSelectionRef.current;

    if (!file) {
      removeSelectedImage();
      return;
    }

    if (file && !isSupportedProductImage(file)) {
      toast.error('Unsupported image type', {
        description: 'Please upload a JPG, PNG, or WebP image for products.',
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    if (file.size > MAX_PRODUCT_IMAGE_UPLOAD_BYTES) {
      toast.error('Image is too large', {
        description: `Please choose an image under ${formatUploadSize(MAX_PRODUCT_IMAGE_UPLOAD_BYTES)}.`,
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setImageCrop({ zoom: 1, offsetX: 50, offsetY: 50 });
    setIsPreparingProductImage(true);
    setProductForm((prev) => ({
      ...prev,
      imageFile: file,
      imageDataUrl: '',
      imageFileName: file.name,
      imageFileSize: file.size,
      imageFileType: file.type,
      imageUrl: file ? '' : prev.imageUrl,
      currentImage: file ? '' : prev.currentImage,
    }));

    try {
      const imageDataUrl = await readFileAsDataUrl(file);
      if (productImageSelectionRef.current !== selectionId) return;

      setProductForm((prev) => ({
        ...prev,
        imageFile: file,
        imageDataUrl,
        imageFileName: file.name,
        imageFileSize: file.size,
        imageFileType: file.type,
        imageUrl: '',
        currentImage: '',
      }));
      toast.success('Image selected', {
        description: 'Preview is ready. Click Upload Product or Save Product Changes to publish it.',
      });
    } catch (error) {
      if (productImageSelectionRef.current !== selectionId) return;

      setProductForm((prev) => ({
        ...prev,
        imageFile: null,
        imageDataUrl: '',
        imageFileName: '',
        imageFileSize: 0,
        imageFileType: '',
      }));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      toast.error('Product image could not be read', {
        description: getProductSubmitErrorMessage(error),
      });
    } finally {
      if (productImageSelectionRef.current === selectionId) {
        setIsPreparingProductImage(false);
      }
    }
  };

  const removeSelectedImage = () => {
    productImageSelectionRef.current += 1;
    setIsPreparingProductImage(false);
    setProductForm((prev) => ({
      ...prev,
      imageFile: null,
      imageDataUrl: '',
      imageFileName: '',
      imageFileSize: 0,
      imageFileType: '',
      imageUrl: '',
      currentImage: '',
    }));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setImageCrop({ zoom: 1, offsetX: 50, offsetY: 50 });
  };

  const previewImage = useMemo(() => {
    if (productForm.imageDataUrl) {
      return productForm.imageDataUrl;
    }

    if (productForm.imageUrl.trim()) {
      return productForm.imageUrl.trim();
    }

    return productForm.currentImage;
  }, [productForm.currentImage, productForm.imageDataUrl, productForm.imageUrl]);

  useEffect(() => {
    if (!previewImage.startsWith('blob:')) return;

    return () => URL.revokeObjectURL(previewImage);
  }, [previewImage]);

  const articlePreviewImage = useMemo(() => {
    if (articleImageFile) {
      return URL.createObjectURL(articleImageFile);
    }

    return articleForm.featuredImage.trim();
  }, [articleForm.featuredImage, articleImageFile]);

  useEffect(() => {
    if (!articlePreviewImage.startsWith('blob:')) return;

    return () => URL.revokeObjectURL(articlePreviewImage);
  }, [articlePreviewImage]);

  const toggleFlashDeal = (productId: string) => {
    setFlashDealProductIds((current) => {
      if (current.includes(productId)) {
        return current.filter((id) => id !== productId);
      }
      if (current.length >= 6) {
        toast.error('Select up to 6 rotating flash deals.');
        return current;
      }
      return [...current, productId];
    });
  };

  const saveSettings = async () => {
    const nextAnnouncementText = announcementText.trim();
    if (nextAnnouncementText.length < 20) {
      toast.error('Enter a clear announcement of at least 20 characters.');
      return;
    }
    if (!featuredStoryProductId) {
      toast.error('Choose a featured story product.');
      return;
    }
    if (flashDealProductIds.length === 0) {
      toast.error('Choose at least one flash deal product.');
      return;
    }

    await updateSiteSettingsMutation.mutateAsync({
      featuredStoryProductId,
      flashDealProductIds,
      announcementText: nextAnnouncementText,
    });
  };

  const submitModerator = async (e: React.FormEvent) => {
    e.preventDefault();

    if (moderatorForm.userId) {
      await updateUserMutation.mutateAsync({
        userId: moderatorForm.userId,
        name: moderatorForm.name,
        email: moderatorForm.email,
        role: moderatorForm.role,
        password: moderatorForm.password || undefined,
      });
      return;
    }

    await createUserMutation.mutateAsync({
      name: moderatorForm.name,
      email: moderatorForm.email,
      role: moderatorForm.role,
      password: moderatorForm.password,
    });
  };

  const beginEditModerator = (user: NonNullable<typeof usersQuery.data>[number]) => {
    if (user.role === 'super_admin' && !isSuperAdmin) {
      toast.error('Only the super admin can edit a super admin account.');
      return;
    }

    setModeratorForm({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role === 'super_admin' ? 'admin' : user.role,
      password: '',
    });
  };

  const submitArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    let scheduledFor: string | undefined;
    let featuredImageDataUrl: string | undefined;
    let featuredImageFileName: string | undefined;

    if (articleForm.status === 'scheduled') {
      if (!articleForm.scheduledFor) {
        toast.error('Choose the date and time you want this post to publish.');
        return;
      }

      const scheduledDate = new Date(articleForm.scheduledFor);
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        toast.error('Choose a future date and time for scheduled publishing.');
        return;
      }

      scheduledFor = scheduledDate.toISOString();
    }

    if (articleImageFile) {
      featuredImageDataUrl = await fileToDataUrl(articleImageFile, {
        aspectRatio: 16 / 9,
      });
      featuredImageFileName = articleImageFile.name;
    }

    const payload = {
      title: articleForm.title,
      excerpt: articleForm.excerpt,
      content: articleForm.content,
      category: articleForm.category,
      tags: articleForm.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      featuredImage: articleForm.featuredImage,
      featuredImageDataUrl,
      featuredImageFileName,
      imageAltText: articleForm.imageAltText,
      seoTitle: articleForm.seoTitle,
      metaDescription: articleForm.metaDescription,
      status: articleForm.status,
      scheduledFor,
    };

    if (articleForm.articleId) {
      await updateArticleMutation.mutateAsync({
        articleId: articleForm.articleId,
        ...payload,
      });
      return;
    }

    await createArticleMutation.mutateAsync(payload);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background py-12">
        <PageMeta
          title="Admin Access"
          description="Secure admin access for Peaceful Taste."
          path="/admin"
          robots="noindex, nofollow"
        />
        <div className="container max-w-md">
          <Card className="glass-panel border-0 p-8">
            <div className="mb-6 flex justify-center">
              <Lock className="h-12 w-12 text-accent" />
            </div>
            <h1 className="mb-2 text-center text-3xl font-bold text-foreground">Admin Access</h1>
            <p className="mb-6 text-center text-muted-foreground">Enter the admin password to manage products, homepage features, receipts, and workbook exports.</p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-2 block font-semibold text-foreground">Email (moderators only)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Leave blank for owner password login"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                />
              </div>
              <div>
                <label className="mb-2 block font-semibold text-foreground">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full rounded-2xl border border-border bg-background px-4 py-3 pr-12 text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={loginMutation.isPending} className="btn-primary w-full text-white">
                Access Dashboard
              </Button>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12">
      <PageMeta
        title="Admin Dashboard"
        description="Secure Peaceful Taste admin dashboard."
        path="/admin"
        robots="noindex, nofollow"
      />
      <div className="container space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
              Operations dashboard
            </p>
            <h1 className="text-4xl font-bold text-foreground">Manage products, receipts, and business records</h1>
            <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
              Create categories, add or edit products, choose the homepage featured story, control rotating flash deals, and download order workbooks.
            </p>
            {adminUser && (
              <p className="mt-3 text-sm text-accent">
                Signed in as {adminUser.name} ({adminUser.role.replace('_', ' ')})
              </p>
            )}
          </div>
          <Button onClick={() => logoutMutation.mutate()} variant="outline" className="border-border text-foreground hover:bg-secondary">
            Logout
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => (
            <Card key={label} className="glass-panel border-0 p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{label}</span>
                <Icon className="h-5 w-5 text-accent" />
              </div>
              <p className="text-2xl font-bold text-foreground">{value}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
          <Card className="glass-panel border-0 p-6 xl:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <Receipt className="h-6 w-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">Approvals and operations</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="text-sm text-muted-foreground">Pending products</p>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {(catalog?.products ?? []).filter((product) => product.workflowStatus === 'pending_review').length}
                </p>
              </div>
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="text-sm text-muted-foreground">Published products</p>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {(catalog?.products ?? []).filter((product) => product.isActive !== false).length}
                </p>
              </div>
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="text-sm text-muted-foreground">Articles</p>
                <p className="mt-2 text-2xl font-bold text-foreground">{articlesQuery.data?.length ?? 0}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-panel border-0 p-6">
            <h2 className="mb-4 text-2xl font-bold text-foreground">Notifications</h2>
            <div className="space-y-3">
              {(notificationsQuery.data ?? []).slice(0, 4).map((notice) => (
                <div key={notice.id} className="rounded-2xl border border-border bg-background/60 p-3">
                  <p className="font-semibold text-foreground">{notice.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{notice.message}</p>
                  <p className="mt-2 text-xs text-accent">{new Date(notice.createdAt).toLocaleString()}</p>
                </div>
              ))}
              {!notificationsQuery.data?.length && (
                <p className="text-sm text-muted-foreground">No dashboard notifications yet.</p>
              )}
            </div>
          </Card>
        </div>

        {canManageUsers && (
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
            <Card className="glass-panel border-0 p-6">
              <div className="mb-5 flex items-center gap-3">
                <Users className="h-6 w-6 text-accent" />
                <h2 className="text-2xl font-bold text-foreground">
                  {moderatorForm.userId ? 'Edit admin user' : 'Add moderator/admin'}
                </h2>
              </div>
              <form onSubmit={submitModerator} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">Name</Label>
                    <Input value={moderatorForm.name} onChange={(e) => setModeratorForm((prev) => ({ ...prev, name: e.target.value }))} className="bg-background" required />
                  </div>
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">Email</Label>
                    <Input type="email" value={moderatorForm.email} onChange={(e) => setModeratorForm((prev) => ({ ...prev, email: e.target.value }))} className="bg-background" required />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">Role</Label>
                    <select value={moderatorForm.role} onChange={(e) => setModeratorForm((prev) => ({ ...prev, role: e.target.value as ModeratorFormState['role'] }))} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground">
                      <option value="moderator">Moderator</option>
                      <option value="content_manager">Content manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">
                      Password {moderatorForm.userId ? '(leave blank to keep)' : ''}
                    </Label>
                    <Input type="password" minLength={12} value={moderatorForm.password} onChange={(e) => setModeratorForm((prev) => ({ ...prev, password: e.target.value }))} className="bg-background" required={!moderatorForm.userId} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" disabled={createUserMutation.isPending || updateUserMutation.isPending} className="btn-primary text-white">
                    {moderatorForm.userId ? 'Save User' : 'Create User'}
                  </Button>
                  {moderatorForm.userId && (
                    <Button type="button" variant="outline" onClick={() => setModeratorForm(initialModeratorForm)} className="border-border text-foreground hover:bg-secondary">
                      Cancel edit
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            <Card className="glass-panel border-0 p-6">
              <h2 className="mb-4 text-2xl font-bold text-foreground">Moderators and admins</h2>
              <div className="mb-5 grid gap-3 md:grid-cols-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={moderatorSearch}
                    onChange={(event) => setModeratorSearch(event.target.value)}
                    placeholder="Search name or email"
                    aria-label="Search moderators"
                    className="bg-background pl-10"
                  />
                </div>
                <select
                  value={moderatorRoleFilter}
                  onChange={(event) => setModeratorRoleFilter(event.target.value)}
                  aria-label="Filter moderators by role"
                  className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="all">All roles</option>
                  <option value="super_admin">Super admin</option>
                  <option value="admin">Admin</option>
                  <option value="moderator">Moderator</option>
                  <option value="content_manager">Content manager</option>
                </select>
                <select
                  value={moderatorStatusFilter}
                  onChange={(event) => setModeratorStatusFilter(event.target.value)}
                  aria-label="Filter moderators by status"
                  className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="deleted">Deleted</option>
                </select>
              </div>
              <div className="space-y-3">
                {filteredModerators.map((user) => (
                  <div key={user.id} className="rounded-3xl border border-border bg-background/60 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-accent">
                          {user.role.replace('_', ' ')} • {user.status}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Not yet'} • Products: {user.productsAdded} • Articles: {user.articlesCreated}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="ghost" onClick={() => beginEditModerator(user)} className="text-accent hover:bg-accent/10 hover:text-accent">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {user.role !== 'super_admin' && (
                          <>
                            <Button type="button" variant="ghost" onClick={() => setUserStatusMutation.mutate({ userId: user.id, status: user.status === 'suspended' ? 'active' : 'suspended' })} className="text-amber-300 hover:bg-amber-500/10 hover:text-amber-200">
                              {user.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </Button>
                            <Button type="button" variant="ghost" onClick={() => setUserStatusMutation.mutate({ userId: user.id, status: 'deleted' })} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                              Soft delete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {!filteredModerators.length && (
                  <p className="text-sm text-muted-foreground">No moderators match these filters.</p>
                )}
              </div>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <Card className="glass-panel border-0 p-6">
            <div className="mb-4 flex items-center gap-3">
              <FileSpreadsheet className="h-6 w-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">Excel downloads</h2>
            </div>
            <p className="mb-6 text-sm text-muted-foreground">
              Download the latest order and inquiry workbooks for Excel, Google Sheets, and manual business analysis.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button onClick={() => openDownload('orders')} className="btn-primary text-white">
                <Download className="mr-2 h-4 w-4" />
                Download Orders Workbook
              </Button>
              <Button onClick={() => openDownload('inquiries')} variant="outline" className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10">
                <Download className="mr-2 h-4 w-4" />
                Download Inquiries Workbook
              </Button>
            </div>
          </Card>

          <Card className="glass-panel border-0 p-6">
            <div className="mb-4 flex items-center gap-3">
              <Mail className="h-6 w-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">Receipt status</h2>
            </div>
            <div className="space-y-4 text-sm text-muted-foreground">
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="font-semibold text-foreground">Customer PDF receipts</p>
                <p className="mt-1">Enabled with branded bank details, logo area, contact information, social handles, and full delivery address.</p>
              </div>
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="flex items-center gap-2 font-semibold text-foreground"><MessageCircle className="h-4 w-4 text-emerald-400" /> WhatsApp business copy</p>
                <p className="mt-1">Enabled through prefilled business-share links.</p>
              </div>
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <p className="font-semibold text-foreground">Automatic email sending</p>
                <p className="mt-1">Code is ready. Resend still needs an allowed sender domain before automatic email can go to all customers.</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <Card className="glass-panel border-0 p-6">
            <div className="mb-5 flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">Public site controls</h2>
            </div>
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="announcementText" className="font-semibold text-foreground">Floating announcement</Label>
                  <span className="text-xs text-muted-foreground">{announcementText.length}/280</span>
                </div>
                <textarea
                  id="announcementText"
                  value={announcementText}
                  onChange={(event) => setAnnouncementText(event.target.value.slice(0, 280))}
                  className="min-h-28 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                  placeholder="Enter the delivery or ordering notice shown across the public website"
                  maxLength={280}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Shown in the fixed bar at the top of every public page.</p>
                  <button
                    type="button"
                    onClick={() => setAnnouncementText(DEFAULT_ANNOUNCEMENT_TEXT)}
                    className="text-xs font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Restore default notice
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="featuredStoryProduct" className="mb-2 block font-semibold text-foreground">Featured story product</Label>
                <select
                  id="featuredStoryProduct"
                  value={featuredStoryProductId}
                  onChange={(e) => setFeaturedStoryProductId(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="">Select a product</option>
                  {(catalog?.products ?? []).map((product) => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="mb-3 block font-semibold text-foreground">Rotating flash deals (30s slider)</Label>
                <div className="grid gap-3 md:grid-cols-2">
                  {(catalog?.products ?? []).map((product) => {
                    const checked = flashDealProductIds.includes(product.id);
                    return (
                      <label key={product.id} className="flex items-start gap-3 rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground">
                        <input type="checkbox" checked={checked} onChange={() => toggleFlashDeal(product.id)} />
                        <span>
                          <span className="block font-medium">{product.name}</span>
                          <span className="block text-xs text-muted-foreground">{formatNaira(product.price)}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <Button onClick={saveSettings} disabled={updateSiteSettingsMutation.isPending} className="btn-primary text-white">
                <Save className="mr-2 h-4 w-4" />
                Save Public Site Settings
              </Button>
            </div>
          </Card>

          <Card className="glass-panel border-0 p-6">
            <div className="mb-5 flex items-center gap-3">
              <Plus className="h-6 w-6 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">Create category</h2>
            </div>
            <form onSubmit={submitCategory} className="space-y-4">
              <div>
                <Label htmlFor="categoryName" className="mb-2 block font-semibold text-foreground">Category name</Label>
                <Input id="categoryName" value={categoryForm.name} onChange={(e) => setCategoryForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="e.g. Fresh Juices" className="bg-background" required />
              </div>
              <div>
                <Label htmlFor="categoryDescription" className="mb-2 block font-semibold text-foreground">Description</Label>
                <textarea id="categoryDescription" value={categoryForm.description} onChange={(e) => setCategoryForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Short description shown on the shop page" className="min-h-28 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" required />
              </div>
              <Button type="submit" disabled={createCategoryMutation.isPending} className="btn-primary text-white">
                Create Category
              </Button>
            </form>

            <div className="mt-6 space-y-3">
              {(catalog?.categories ?? []).map((category) => (
                <div key={category.id} className="rounded-3xl border border-border bg-background/60 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-foreground">{category.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{category.description}</p>
                    </div>
                    <Button variant="ghost" onClick={() => deleteCategoryMutation.mutate({ categoryId: category.id })} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <div ref={productEditorRef} className="scroll-mt-6">
          <Card className="glass-panel border-0 p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ImagePlus className="h-6 w-6 text-accent" />
                <h2 className="text-2xl font-bold text-foreground">{productForm.productId ? 'Edit product' : 'Add product'}</h2>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => clearAllProductImagesMutation.mutate()}
                  disabled={clearAllProductImagesMutation.isPending}
                  className="border-destructive/40 bg-destructive/5 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remove All Site Images
                </Button>
                {productForm.productId && (
                  <Button variant="ghost" onClick={() => setProductForm(initialProductForm)} className="text-muted-foreground hover:text-foreground">
                    <X className="mr-2 h-4 w-4" />
                    Cancel edit
                  </Button>
                )}
              </div>
            </div>
            <form onSubmit={submitProduct} noValidate className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productName" className="mb-2 block font-semibold text-foreground">Product name</Label>
                <Input ref={productNameInputRef} id="productName" value={productForm.name} onChange={(e) => setProductForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="e.g. Mango Yoghurt 35cl" className="bg-background" required />
                </div>
                <div>
                  <Label htmlFor="productCategory" className="mb-2 block font-semibold text-foreground">Category</Label>
                  <select id="productCategory" value={productForm.categoryId} onChange={(e) => setProductForm((prev) => ({ ...prev, categoryId: e.target.value }))} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" required>
                    <option value="">Select category</option>
                    {(catalog?.categories ?? []).map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productPrice" className="mb-2 block font-semibold text-foreground">Price (NGN)</Label>
                  <Input id="productPrice" type="number" min="1" value={productForm.price} onChange={(e) => setProductForm((prev) => ({ ...prev, price: e.target.value }))} placeholder="3500" className="bg-background" required />
                </div>
                <div>
                  <Label htmlFor="productSize" className="mb-2 block font-semibold text-foreground">Size or pack</Label>
                  <Input id="productSize" value={productForm.size} onChange={(e) => setProductForm((prev) => ({ ...prev, size: e.target.value }))} placeholder="35cl, 330ml, 8 inch" className="bg-background" />
                </div>
              </div>

              <div>
                <Label htmlFor="productDescription" className="mb-2 block font-semibold text-foreground">Description</Label>
                <textarea id="productDescription" value={productForm.description} onChange={(e) => {
                  setDescriptionTouched(true);
                  setProductForm((prev) => ({ ...prev, description: e.target.value }));
                }} placeholder="Short clear description for customers" className="min-h-28 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" required />
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm">
                <p className="text-muted-foreground">
                  New products get an automatic description suggestion from the name, category, and size.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-accent hover:bg-accent/10 hover:text-accent"
                  onClick={() => {
                    const categoryName =
                      catalog?.categories.find((category) => category.id === productForm.categoryId)?.name ?? 'product';
                    setProductForm((prev) => ({
                      ...prev,
                      description: buildAutoDescription(prev.name, categoryName, prev.size),
                    }));
                    setDescriptionTouched(false);
                  }}
                >
                  Regenerate
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productSeoTitle" className="mb-2 block font-semibold text-foreground">SEO title</Label>
                  <Input id="productSeoTitle" value={productForm.seoTitle} onChange={(e) => setProductForm((prev) => ({ ...prev, seoTitle: e.target.value }))} placeholder="Search-friendly product title" className="bg-background" />
                </div>
                <div>
                  <Label htmlFor="productImageAlt" className="mb-2 block font-semibold text-foreground">Image alt text</Label>
                  <Input id="productImageAlt" value={productForm.imageAltText} onChange={(e) => setProductForm((prev) => ({ ...prev, imageAltText: e.target.value }))} placeholder="Describe the product image" className="bg-background" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                SEO title, meta description, ingredients, delivery notes, image alt text, stock status, and workflow are auto-optimized from the product name, category, size, price, description, and image details.
              </p>

              <div>
                <Label htmlFor="productMetaDescription" className="mb-2 block font-semibold text-foreground">Meta description</Label>
                <textarea id="productMetaDescription" value={productForm.metaDescription} onChange={(e) => setProductForm((prev) => ({ ...prev, metaDescription: e.target.value }))} placeholder="Short Google snippet for this product" className="min-h-20 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productIngredients" className="mb-2 block font-semibold text-foreground">Ingredients</Label>
                  <textarea id="productIngredients" value={productForm.ingredients} onChange={(e) => setProductForm((prev) => ({ ...prev, ingredients: e.target.value }))} placeholder="e.g. yoghurt, granola, fresh fruits" className="min-h-24 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" />
                </div>
                <div>
                  <Label htmlFor="productDeliveryNotes" className="mb-2 block font-semibold text-foreground">Delivery notes</Label>
                  <textarea id="productDeliveryNotes" value={productForm.deliveryNotes} onChange={(e) => setProductForm((prev) => ({ ...prev, deliveryNotes: e.target.value }))} placeholder="Freshness, handling, and next-day delivery notes" className="min-h-24 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productImageUrl" className="mb-2 block font-semibold text-foreground">Image URL</Label>
                  <Input id="productImageUrl" value={productForm.imageUrl} onChange={(e) => setProductForm((prev) => ({ ...prev, imageUrl: e.target.value }))} placeholder="Optional external image URL" className="bg-background" />
                </div>
                <div>
                  <Label htmlFor="productImageFile" className="mb-2 block font-semibold text-foreground">Upload your image</Label>
                  <div
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDraggingImage(true);
                    }}
                    onDragLeave={() => setIsDraggingImage(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDraggingImage(false);
                      setImageFile(event.dataTransfer.files?.[0] ?? null);
                    }}
                    className={`rounded-2xl border border-dashed px-4 py-5 text-center transition-colors ${
                      isDraggingImage ? 'border-accent bg-accent/10' : 'border-border bg-background'
                    }`}
                  >
                    <MousePointerSquareDashed className="mx-auto mb-3 h-6 w-6 text-accent" />
                    <p className="text-sm font-medium text-foreground">Drag and drop an image here</p>
                    <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or WebP only. Maximum {formatUploadSize(MAX_PRODUCT_IMAGE_UPLOAD_BYTES)}.</p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-4 border-accent/40 bg-card/30 text-accent hover:bg-accent/10"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus className="mr-2 h-4 w-4" />
                      Choose product image
                    </Button>
                    <input
                      ref={fileInputRef}
                      id="productImageFile"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                    {productForm.imageFileName && (
                      <p className="mt-3 text-xs font-semibold text-foreground" aria-live="polite">
                        {isPreparingProductImage
                          ? `Preparing ${productForm.imageFileName}...`
                          : `Selected: ${productForm.imageFileName} (${formatUploadSize(productForm.imageFileSize)})`}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border bg-background/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="font-semibold text-foreground">Image preview</p>
                  <div className="flex gap-2">
                    {productForm.productId && productForm.currentImage && !productForm.imageFile && !productForm.imageUrl && (
                      <Button
                        type="button"
                        variant="outline"
                        className="border-destructive/40 bg-destructive/5 text-destructive hover:bg-destructive/10"
                        onClick={async () => {
                          await clearProductImageMutation.mutateAsync({ productId: productForm.productId! });
                          removeSelectedImage();
                        }}
                      >
                        Remove saved image
                      </Button>
                    )}
                    {(productForm.imageFile || productForm.imageUrl || productForm.currentImage) && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-muted-foreground hover:text-foreground"
                        onClick={removeSelectedImage}
                      >
                        Clear selection
                      </Button>
                    )}
                  </div>
                </div>
                {previewImage ? (
                  <div className="overflow-hidden rounded-2xl">
                    <img
                      src={previewImage}
                      alt="Product preview"
                      className="h-64 w-full object-cover"
                      style={
                        productForm.imageFile
                          ? {
                              transform: `scale(${imageCrop.zoom})`,
                              transformOrigin: `${imageCrop.offsetX}% ${imageCrop.offsetY}%`,
                            }
                          : undefined
                      }
                    />
                  </div>
                ) : (
                  <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">
                    No product image selected yet
                  </div>
                )}
                {productForm.imageDataUrl && (
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <label className="text-sm">
                      <span className="mb-2 block font-semibold text-foreground">Zoom</span>
                      <input
                        type="range"
                        min="1"
                        max="2.5"
                        step="0.05"
                        value={imageCrop.zoom}
                        onChange={(event) =>
                          setImageCrop((current) => ({
                            ...current,
                            zoom: Number(event.target.value),
                          }))
                        }
                        className="w-full accent-[hsl(var(--accent))]"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="mb-2 block font-semibold text-foreground">Move left/right</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={imageCrop.offsetX}
                        onChange={(event) =>
                          setImageCrop((current) => ({
                            ...current,
                            offsetX: Number(event.target.value),
                          }))
                        }
                        className="w-full accent-[hsl(var(--accent))]"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="mb-2 block font-semibold text-foreground">Move up/down</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={imageCrop.offsetY}
                        onChange={(event) =>
                          setImageCrop((current) => ({
                            ...current,
                            offsetY: Number(event.target.value),
                          }))
                        }
                        className="w-full accent-[hsl(var(--accent))]"
                      />
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10 md:col-span-3"
                      onClick={() => setImageCrop({ zoom: 1, offsetX: 50, offsetY: 50 })}
                    >
                      Reset crop
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Uploaded images are now shown directly on the website. If you leave both fields empty, the product will show a clean placeholder until you upload your own photo.
              </p>

              <div className="grid gap-3 md:grid-cols-3">
                {[
                  { key: 'isBestSeller', label: 'Best seller' },
                  { key: 'isNew', label: 'New arrival' },
                  { key: 'isActive', label: 'Visible in shop' },
                ].map((option) => (
                  <label key={option.key} className="flex items-center gap-3 rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm[option.key as keyof ProductFormState])}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, [option.key]: e.target.checked }))}
                    />
                    {option.label}
                  </label>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="mb-2 block font-semibold text-foreground">Stock status</Label>
                  <select value={productForm.stockStatus} onChange={(e) => setProductForm((prev) => ({ ...prev, stockStatus: e.target.value as ProductFormState['stockStatus'] }))} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground">
                    <option value="in_stock">In stock</option>
                    <option value="low_stock">Low stock</option>
                    <option value="out_of_stock">Out of stock</option>
                  </select>
                </div>
                <div>
                  <Label className="mb-2 block font-semibold text-foreground">Workflow status</Label>
                  <select value={productForm.workflowStatus} onChange={(e) => setProductForm((prev) => ({ ...prev, workflowStatus: e.target.value as ProductFormState['workflowStatus'] }))} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground">
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending review</option>
                    {canApprove && <option value="approved">Approved</option>}
                    {canApprove && <option value="published">Published</option>}
                    <option value="out_of_stock">Out of stock</option>
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isPreparingProductImage || isProductSubmitting || createProductMutation.isPending || updateProductMutation.isPending}
                className="btn-primary text-white"
              >
                {(isPreparingProductImage || isProductSubmitting || createProductMutation.isPending || updateProductMutation.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isPreparingProductImage
                  ? 'Preparing Image...'
                  : isProductSubmitting || createProductMutation.isPending || updateProductMutation.isPending
                    ? productForm.productId
                      ? 'Saving Product...'
                      : 'Uploading Product...'
                  : productForm.productId
                    ? 'Save Product Changes'
                    : 'Upload Product'}
              </Button>
            </form>
          </Card>
          </div>

          <Card className="glass-panel border-0 p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Current products</h2>
                <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
                  Showing {filteredAdminProducts.length} of {catalog?.products.length ?? 0} products
                </p>
              </div>
              {(productSearch || productCategoryFilter !== 'all' || productWorkflowFilter !== 'all' || productStockFilter !== 'all') && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setProductSearch('');
                    setProductCategoryFilter('all');
                    setProductWorkflowFilter('all');
                    setProductStockFilter('all');
                  }}
                  className="text-accent hover:bg-accent/10 hover:text-accent"
                >
                  Clear filters
                </Button>
              )}
            </div>
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <div className="relative sm:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                  placeholder="Search product name, description, size, or category"
                  aria-label="Search products"
                  className="bg-background pl-10"
                />
              </div>
              <select
                value={productCategoryFilter}
                onChange={(event) => setProductCategoryFilter(event.target.value)}
                aria-label="Filter products by category"
                className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
              >
                <option value="all">All categories</option>
                {(catalog?.categories ?? []).map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
              <select
                value={productWorkflowFilter}
                onChange={(event) => setProductWorkflowFilter(event.target.value)}
                aria-label="Filter products by workflow"
                className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
              >
                <option value="all">All workflows</option>
                <option value="draft">Draft</option>
                <option value="pending_review">Pending review</option>
                <option value="approved">Approved</option>
                <option value="published">Published</option>
                <option value="rejected">Rejected</option>
                <option value="out_of_stock">Out of stock workflow</option>
              </select>
              <select
                value={productStockFilter}
                onChange={(event) => setProductStockFilter(event.target.value)}
                aria-label="Filter products by stock status"
                className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground sm:col-span-2"
              >
                <option value="all">All stock statuses</option>
                <option value="in_stock">In stock</option>
                <option value="low_stock">Low stock</option>
                <option value="out_of_stock">Out of stock</option>
              </select>
            </div>
            <div className="space-y-3">
              {filteredAdminProducts.map((product) => {
                const category = catalog?.categories.find((item) => item.id === product.categoryId);
                return (
                  <div key={product.id} className="rounded-3xl border border-border bg-background/60 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-4">
                        <ProductVisual product={product} variant="compact" className="h-20 w-20 border-0" />
                        <div>
                          <p className="font-semibold text-foreground">{product.name}</p>
                          <p className="text-sm text-accent">{formatNaira(product.price)}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.22em] text-muted-foreground">
                            {category?.name ?? product.categoryId}
                            {product.size ? ` • ${product.size}` : ''}
                          </p>
                          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-accent">
                            {product.workflowStatus ?? 'published'} • {product.stockStatus ?? 'in_stock'}
                          </p>
                          <p className="mt-2 text-sm text-muted-foreground">{product.description}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => beginEditProduct(product)} className="text-accent hover:bg-accent/10 hover:text-accent">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {canApprove && product.workflowStatus === 'pending_review' && (
                          <Button
                            variant="ghost"
                            onClick={() => updateProductWorkflowMutation.mutate({ productId: product.id, workflowStatus: 'published' })}
                            className="text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
                          >
                            Approve
                          </Button>
                        )}
                        {canApprove && product.workflowStatus === 'pending_review' && (
                          <Button
                            variant="ghost"
                            onClick={() => updateProductWorkflowMutation.mutate({ productId: product.id, workflowStatus: 'rejected', rejectionReason: 'Needs revision before publishing.' })}
                            className="text-amber-300 hover:bg-amber-500/10 hover:text-amber-200"
                          >
                            Reject
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          onClick={() => clearProductImageMutation.mutate({ productId: product.id })}
                          className="text-amber-400 hover:bg-amber-500/10 hover:text-amber-300"
                        >
                          <ImagePlus className="h-4 w-4" />
                        </Button>
                        {canApprove && (
                          <Button variant="ghost" onClick={() => deleteProductMutation.mutate({ productId: product.id })} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!filteredAdminProducts.length && (
                <p className="text-sm text-muted-foreground">No products match these filters.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <Card className="glass-panel border-0 p-6">
            <h2 className="mb-4 text-2xl font-bold text-foreground">Recent orders</h2>
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <div className="relative sm:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                  placeholder="Search customer, order number, or item"
                  aria-label="Search recent orders"
                  className="bg-background pl-10"
                />
              </div>
              <select
                value={orderPaymentFilter}
                onChange={(event) => setOrderPaymentFilter(event.target.value)}
                aria-label="Filter orders by payment method"
                className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
              >
                <option value="all">All payment methods</option>
                <option value="flutterwave">Flutterwave</option>
                <option value="bank_transfer">Bank transfer</option>
              </select>
              <select
                value={orderStatusFilter}
                onChange={(event) => setOrderStatusFilter(event.target.value)}
                aria-label="Filter orders by status"
                className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
              >
                <option value="all">All order statuses</option>
                <option value="pending">Pending</option>
                <option value="receipt_uploaded">Receipt uploaded</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            {summaryQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading order summary...</p>
            ) : filteredOrders.length ? (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div key={order.orderNumber} className="rounded-3xl border border-border bg-background/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{order.customerName}</p>
                        <p className="text-xs text-muted-foreground">{order.orderNumber}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
                          {order.paymentMethod === 'flutterwave'
                            ? 'Flutterwave'
                            : order.paymentMethod === 'bank_transfer'
                              ? 'Bank transfer'
                              : 'Payment method pending'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">{formatNaira(order.totalAmount)}</p>
                        <p className="text-xs uppercase tracking-[0.2em] text-accent">{order.status || 'pending'}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{order.items}</p>
                  </div>
                ))}
              </div>
            ) : summary?.recentOrders?.length ? (
              <p className="text-sm text-muted-foreground">No recent orders match these filters.</p>
            ) : (
              <p className="text-sm text-muted-foreground">No orders stored yet.</p>
            )}
          </Card>

          <Card className="glass-panel border-0 p-6">
            <h2 className="mb-4 text-2xl font-bold text-foreground">Recent inquiries</h2>
            {summaryQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading inquiry summary...</p>
            ) : summary?.recentInquiries?.length ? (
              <div className="space-y-3">
                {summary.recentInquiries.map((inquiry, index) => (
                  <div key={`${inquiry.email}-${index}`} className="rounded-3xl border border-border bg-background/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{inquiry.name}</p>
                        <p className="text-xs text-muted-foreground">{inquiry.email}</p>
                      </div>
                      <p className="text-xs uppercase tracking-[0.2em] text-accent">{inquiry.inquiryType}</p>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{inquiry.subject}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No inquiries stored yet.</p>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <Card ref={articleEditorRef} className="glass-panel scroll-mt-6 border-0 p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-foreground">
                {articleForm.articleId ? 'Edit and review article' : 'Article workflow'}
              </h2>
              {articleForm.articleId && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setArticleForm(initialArticleForm);
                    setArticleImageFile(null);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel edit
                </Button>
              )}
            </div>
            <p className="mb-5 text-sm text-muted-foreground">
              {articleForm.articleId
                ? 'Review and change any field below, then save your changes. Approval and rejection remain separate actions so nothing publishes accidentally.'
                : 'Add only the title, excerpt, and content. Category, tags, featured image fallback, image alt text, SEO title, and meta description are auto-filled and optimized, with internal links added on the public blog article page.'}
            </p>
            <div className="mb-5 rounded-3xl border border-accent/25 bg-accent/10 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                <div className="flex-1">
                  <Label htmlFor="ai-article-topic" className="text-sm font-semibold text-foreground">
                    Groq food journalist draft
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Enter a topic or leave blank for the daily Peaceful Taste food, nutrition, and Nigerian lifestyle topic. Drafts are not auto-published.
                  </p>
                  <Input
                    id="ai-article-topic"
                    value={aiArticleTopic}
                    onChange={(e) => setAiArticleTopic(e.target.value)}
                    placeholder="Example: healthy Nigerian breakfast for busy workers"
                    className="mt-3 bg-background"
                  />
                </div>
                <Button
                  type="button"
                  disabled={generateArticleDraftMutation.isPending}
                  onClick={() => generateArticleDraftMutation.mutate({ topic: aiArticleTopic || undefined, status: 'pending_review' })}
                  className="btn-primary whitespace-nowrap text-white"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  {generateArticleDraftMutation.isPending ? 'Generating...' : 'Generate Draft'}
                </Button>
              </div>
            </div>
            <form onSubmit={submitArticle} className="space-y-4">
              <Input value={articleForm.title} onChange={(e) => setArticleForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Article title" className="bg-background" required />
              <div className="grid gap-4 md:grid-cols-2">
                <Input value={articleForm.category} onChange={(e) => setArticleForm((prev) => ({ ...prev, category: e.target.value }))} placeholder="Category" className="bg-background" required />
                <Input value={articleForm.tags} onChange={(e) => setArticleForm((prev) => ({ ...prev, tags: e.target.value }))} placeholder="Tags separated by comma" className="bg-background" />
              </div>
              <textarea value={articleForm.excerpt} onChange={(e) => setArticleForm((prev) => ({ ...prev, excerpt: e.target.value }))} placeholder="Short SEO excerpt" className="min-h-20 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" required />
              <textarea value={articleForm.content} onChange={(e) => setArticleForm((prev) => ({ ...prev, content: e.target.value }))} placeholder="Full article content" className="min-h-40 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" required />
              <div className="rounded-3xl border border-border bg-background/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Label className="text-sm font-semibold text-foreground">Blog featured image</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Upload a clear food image for the blog card and article header. It will be compressed before upload.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => articleImageInputRef.current?.click()}
                    className="border-accent/40 text-accent hover:bg-accent/10"
                  >
                    <ImagePlus className="mr-2 h-4 w-4" />
                    Upload image
                  </Button>
                </div>
                <input
                  ref={articleImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setArticleImageFile(e.target.files?.[0] ?? null)}
                />
                {articlePreviewImage && (
                  <div className="mt-4 overflow-hidden rounded-3xl border border-border bg-card/40">
                    <img
                      src={articlePreviewImage}
                      alt={articleForm.imageAltText || articleForm.title || 'Blog featured image preview'}
                      className="aspect-[16/9] w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                )}
                {(articleImageFile || articleForm.featuredImage) && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setArticleImageFile(null);
                      setArticleForm((prev) => ({ ...prev, featuredImage: '' }));
                      if (articleImageInputRef.current) {
                        articleImageInputRef.current.value = '';
                      }
                    }}
                    className="mt-3 text-amber-300 hover:bg-amber-500/10 hover:text-amber-200"
                  >
                    Remove selected image
                  </Button>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Input value={articleForm.featuredImage} onChange={(e) => setArticleForm((prev) => ({ ...prev, featuredImage: e.target.value }))} placeholder="Featured image URL" className="bg-background" />
                <Input value={articleForm.imageAltText} onChange={(e) => setArticleForm((prev) => ({ ...prev, imageAltText: e.target.value }))} placeholder="Image alt text" className="bg-background" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Input value={articleForm.seoTitle} onChange={(e) => setArticleForm((prev) => ({ ...prev, seoTitle: e.target.value }))} placeholder="SEO title" className="bg-background" />
                <select value={articleForm.status} onChange={(e) => setArticleForm((prev) => ({ ...prev, status: e.target.value as ArticleFormState['status'] }))} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground">
                  <option value="draft">Save draft</option>
                  <option value="pending_review">Submit for review</option>
                  {canApprove && <option value="published">Publish</option>}
                  {canApprove && <option value="scheduled">Schedule publish</option>}
                </select>
              </div>
              {articleForm.status === 'scheduled' && (
                <div className="rounded-3xl border border-accent/30 bg-accent/10 p-4">
                  <Label htmlFor="article-scheduled-for" className="mb-2 block text-sm font-semibold text-foreground">
                    Publish date and time
                  </Label>
                  <Input
                    id="article-scheduled-for"
                    type="datetime-local"
                    value={articleForm.scheduledFor}
                    min={toDatetimeLocalValue(new Date(Date.now() + 60_000).toISOString())}
                    onChange={(e) => setArticleForm((prev) => ({ ...prev, scheduledFor: e.target.value }))}
                    className="bg-background"
                    required
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    The post will publish automatically when the blog or dashboard is loaded after this time.
                  </p>
                </div>
              )}
              <textarea value={articleForm.metaDescription} onChange={(e) => setArticleForm((prev) => ({ ...prev, metaDescription: e.target.value }))} placeholder="Meta description" className="min-h-20 w-full rounded-2xl border border-border bg-background px-4 py-3 text-foreground" />
              <Button
                type="submit"
                disabled={createArticleMutation.isPending || updateArticleMutation.isPending}
                className="btn-primary text-white"
              >
                {articleForm.articleId ? 'Save Article Changes' : 'Save Article'}
              </Button>
            </form>
            <div className="mt-8 border-t border-border pt-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-foreground">Saved articles</h3>
                  <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
                    Showing {filteredArticles.length} of {articlesQuery.data?.length ?? 0} articles
                  </p>
                </div>
              </div>
              <div className="mb-5 grid gap-3 md:grid-cols-[1fr_190px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={articleSearch}
                    onChange={(event) => setArticleSearch(event.target.value)}
                    placeholder="Search title, excerpt, category, or tag"
                    aria-label="Search articles"
                    className="bg-background pl-10"
                  />
                </div>
                <select
                  value={articleStatusFilter}
                  onChange={(event) => setArticleStatusFilter(event.target.value)}
                  aria-label="Filter articles by status"
                  className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending review</option>
                  <option value="approved">Approved</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="space-y-3">
              {filteredArticles.map((article) => (
                <div key={article.id} className="rounded-3xl border border-border bg-background/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{article.title}</p>
                      <p className="text-sm text-muted-foreground">{article.excerpt}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-accent">{article.status}</p>
                      {article.status === 'scheduled' && article.scheduledFor && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Publishes {new Date(article.scheduledFor).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => beginEditArticle(article)}
                        className="text-accent hover:bg-accent/10 hover:text-accent"
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit & review
                      </Button>
                      {canApprove && article.status === 'pending_review' && articleForm.articleId !== article.id && (
                        <>
                        <Button type="button" variant="ghost" onClick={() => updateArticleStatusMutation.mutate({ articleId: article.id, status: 'published' })} className="text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200">
                          Approve
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => updateArticleStatusMutation.mutate({ articleId: article.id, status: 'rejected', rejectionReason: 'Needs revision before publishing.' })} className="text-amber-300 hover:bg-amber-500/10 hover:text-amber-200">
                          Reject
                        </Button>
                        </>
                      )}
                      {articleForm.articleId === article.id && (
                        <span className="self-center text-xs font-semibold text-amber-300">
                          Save edits before approval
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {!filteredArticles.length && (
                <p className="text-sm text-muted-foreground">No articles match these filters.</p>
              )}
              </div>
            </div>
          </Card>

          {canManageUsers && (
            <Card className="glass-panel border-0 p-6">
              <h2 className="mb-4 text-2xl font-bold text-foreground">Activity logs</h2>
              <div className="mb-4 grid gap-3 md:grid-cols-[1fr_200px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search action, user, product, or summary"
                    aria-label="Search activity logs"
                    className="bg-background pl-10"
                  />
                </div>
                <select
                  value={logActionFilter}
                  onChange={(event) => setLogActionFilter(event.target.value)}
                  aria-label="Filter activity logs by action"
                  className="rounded-2xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="all">All actions</option>
                  <option value="login">Login</option>
                  <option value="failed_login">Failed login</option>
                  <option value="product_created">Product created</option>
                  <option value="product_updated">Product updated</option>
                  <option value="article_created">Article created</option>
                  <option value="article_updated">Article updated</option>
                  <option value="article_published">Article published</option>
                  <option value="article_rejected">Article rejected</option>
                </select>
              </div>
              <div className="max-h-[620px] space-y-3 overflow-y-auto pr-1">
                {(auditLogsQuery.data ?? []).map((log) => (
                  <div key={log.id} className="rounded-2xl border border-border bg-background/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">{log.action.replaceAll('_', ' ')}</p>
                      <p className="text-xs text-accent">{new Date(log.createdAt).toLocaleString()}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{log.summary}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{log.actorEmail} • {log.entityType}</p>
                  </div>
                ))}
                {!auditLogsQuery.data?.length && (
                  <p className="text-sm text-muted-foreground">No matching activity logs yet.</p>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
