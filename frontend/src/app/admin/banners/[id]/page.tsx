import { BannerForm } from "@/components/admin/BannerForm";
import { Title } from "@/components/admin/ui";

export default function EditBanner({ params }: { params: { id: string } }) { return (<><Title>تعديل بانر</Title><BannerForm id={params.id} /></>); }
