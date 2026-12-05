import { connectDB } from "@/lib/db";
import { Category } from "@/models/Category";
import { Brand } from "@/models/Brand";
import { plain } from "@/lib/utils";
import ProductForm from "@/components/ProductForm";

export default async function NewProduct() {
  await connectDB();
  const [c, b] = await Promise.all([Category.find().sort({ name: 1 }).lean(), Brand.find().sort({ name: 1 }).lean()]);
  return <ProductForm categories={plain(c) as never} brands={plain(b) as never} />;
}
