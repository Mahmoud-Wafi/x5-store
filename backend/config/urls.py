from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import AuthLogout, AuthMe, GoogleLogin, LinkOldOrder
from apps.catalog.views import BannerList, CollectionDetail, CollectionList, Filters, OffersPageAPI, ProductDetail, ProductList, PromotionList, SearchView
from apps.dashboard_api import admin_views as adm
from apps.dashboard_api import views as dash
from apps.orders.views import CartPrice, OrderCreate, OrderDetail, PaymentInfo, ShippingRates, TrackOrder
from apps.payments.views import ConfirmPayment, ProofUpload, RejectPayment

router = DefaultRouter(trailing_slash=False)
router.trailing_slash = "/?"  # يقبل بـslash وبدونه (Next بيشيله)
router.register("products", adm.ProductVS, basename="adm-products")
router.register("images", adm.ImageVS, basename="adm-images")
router.register("collections", adm.CollectionVS, basename="adm-collections")
router.register("colors", adm.ColorVS, basename="adm-colors")
router.register("sizes", adm.SizeVS, basename="adm-sizes")
router.register("banners", adm.BannerVS, basename="adm-banners")
router.register("shipping-rates", adm.ShippingVS, basename="adm-shipping")
router.register("promotions", adm.PromotionVS, basename="adm-promotions")

from apps.customers.views import MyAddressDetail, MyAddresses, MyCart, MyOrders, WishlistItemView, WishlistView  # noqa: E402

def healthz(request):
    from django.http import JsonResponse

    return JsonResponse({"ok": True})


urlpatterns = [
    path("django-admin/", admin.site.urls),
    # المتجر (عام)
    path("api/collections", CollectionList.as_view()),
    path("api/collections/<str:slug>", CollectionDetail.as_view()),
    path("api/banners", BannerList.as_view()),
    path("api/promotions", PromotionList.as_view()),
    path("api/offers", OffersPageAPI.as_view()),
    path("api/products", ProductList.as_view()),
    path("api/search", SearchView.as_view()),
    path("api/products/<str:slug>", ProductDetail.as_view()),
    path("api/filters", Filters.as_view()),
    path("api/cart/price", CartPrice.as_view()),
    path("api/shipping-rates", ShippingRates.as_view()),
    path("api/payment-info", PaymentInfo.as_view()),
    path("api/auth/google", GoogleLogin.as_view()),
    path("api/auth/link-order", LinkOldOrder.as_view()),
    path("api/auth/me", AuthMe.as_view()),
    path("api/auth/logout", AuthLogout.as_view()),
    path("api/me/wishlist", WishlistView.as_view()),
    path("api/me/wishlist/<str:slug>", WishlistItemView.as_view()),
    path("api/me/cart", MyCart.as_view()),
    path("api/me/orders", MyOrders.as_view()),
    path("api/me/addresses", MyAddresses.as_view()),
    path("api/me/addresses/<int:pk>", MyAddressDetail.as_view()),
    path("api/orders", OrderCreate.as_view()),
    path("api/orders/<int:number>", OrderDetail.as_view()),
    path("api/orders/<int:number>/proof", ProofUpload.as_view()),
    path("api/track", TrackOrder.as_view()),
    path("internal/cron/cleanup", adm.cron_cleanup),
    path("healthz", healthz),
    # الأدمن
    path("admin/api/orders", dash.OrderList.as_view()),
    path("admin/api/orders/export", adm.OrderExportCSV.as_view()),
    path("admin/api/overview", adm.AdminOverview.as_view()),
    path("admin/api/auth/csrf", adm.csrf),
    path("admin/api/auth/login", adm.admin_login),
    path("admin/api/auth/logout", adm.admin_logout),
    path("admin/api/auth/me", adm.admin_me),
    path("admin/api/payments", adm.PaymentQueueFull.as_view()),
    path("admin/api/proofs/<int:pk>/image", adm.ProofImage.as_view()),
    path("admin/api/orders/<int:pk>", adm.OrderAdminDetail.as_view()),
    path("admin/api/orders/<int:pk>/note", adm.OrderAddNote.as_view()),
    path("admin/api/inventory", adm.InventoryList.as_view()),
    path("admin/api/variants/<int:pk>/movements", adm.MovementList.as_view()),
    path("admin/api/customers", adm.CustomerList.as_view()),
    path("admin/api/settings", adm.SettingsView.as_view()),
    path("admin/api/reports/summary", adm.ReportSummary.as_view()),
    path("admin/api/products/import", adm.ProductImport.as_view()),
    path("admin/api/", include(router.urls)),
    path("admin/api/orders/<int:pk>/confirm-payment", ConfirmPayment.as_view()),
    path("admin/api/orders/<int:pk>/reject-payment", RejectPayment.as_view()),
    path("admin/api/orders/<int:pk>/status", dash.OrderStatus.as_view()),
    path("admin/api/variants/<int:pk>/stock", dash.VariantStock.as_view()),
]

# صور المنتجات بس (صور التحويل خاصة ومش بتتقدم من هنا).
# في التطوير، وفي الإنتاج لو مفيش R2/CDN (سيرفر واحد صغير). الأفضل في الإنتاج R2 أو PUBLIC_BASE_URL على CDN.
if settings.DEBUG or not settings.R2_ENDPOINT_URL:
    from django.urls import re_path
    from django.views.static import serve

    urlpatterns += [re_path(r"^media/(?P<path>products/.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
