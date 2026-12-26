from rest_framework.pagination import PageNumberPagination


class StorePagination(PageNumberPagination):
    """نفس شكل رد DRF (count/next/previous/results) + ?page_size= لحد 48 (للريلز في الرئيسية)."""
    page_size = 24
    page_size_query_param = "page_size"
    max_page_size = 48
