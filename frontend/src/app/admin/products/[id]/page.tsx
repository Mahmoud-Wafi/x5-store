import { Title } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export default function EditProduct({ params }: { params: { id: string } }) {
  return (<><Title>تعديل منتج</Title><ProductForm id={params.id} /></>);
}
