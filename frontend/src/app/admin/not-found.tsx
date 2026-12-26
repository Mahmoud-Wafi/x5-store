import Link from "next/link";
export default function NotFound() {
  return <div className="p-10 text-center"><h2 className="mb-3 text-xl">الصفحة مش موجودة</h2><Link href="/admin" className="font-bold text-navy-600 underline">رجوع للوحة التحكم</Link></div>;
}
