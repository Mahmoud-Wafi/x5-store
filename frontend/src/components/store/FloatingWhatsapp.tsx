"use client";
import { usePathname } from "next/navigation";
import { IconWhatsapp } from "@/components/ui";
import { waLink } from "@/lib/data";

export function FloatingWhatsapp() {
  const path = usePathname();
  if (path.startsWith("/checkout") || path.startsWith("/admin")) return null;
  // ارفعه شوية فوق شريط التابات / زر الإضافة اللاصق في الموبايل
  const bottomCls = path.startsWith("/products/") ? "bottom-24 md:bottom-6" : "bottom-20 md:bottom-6";
  return (
    <a
      href={waLink("أهلاً Arabia Store، محتاج مساعدة")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا على واتساب"
      className={`fixed end-4 z-raised inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift transition-transform hover:scale-105 active:scale-95 ${bottomCls}`}
    >
      <IconWhatsapp size={24} />
    </a>
  );
}

