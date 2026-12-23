import { PromotionForm } from "@/components/admin/PromotionForm";
import { Title } from "@/components/admin/ui";

export default function EditPromo({ params }: { params: { id: string } }) { return (<><Title>تعديل عرض</Title><PromotionForm id={params.id} /></>); }
