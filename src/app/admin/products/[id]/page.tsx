import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { Brand } from "@/models/Brand";
import { Product } from "@/models/Product";
import { plain } from "@/lib/utils";
import ProductForm from "@/components/ProductForm";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await connectDB();
  const p = await Product.findById(params.id).lean().catch(() => null);
  if (!p) notFound();
  const [c, b] = await Promise.all([Category.find().sort({ name: 1 }).lean(), Brand.find().sort({ name: 1 }).lean()]);
  return <ProductForm product={plain(p)} categories={plain(c) as never} brands={plain(b) as never} />;
}
